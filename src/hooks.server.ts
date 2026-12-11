import '#lib/server/eventSource.js'; // required for notifications remote and nodejs pocketbase subscribe SSE
import type { Handle } from '@sveltejs/kit/hooks';
import { ClientResponseError } from 'pocketbase';
import { NODE_ENV } from '$app/env/private';
import { Collections } from '#lib/types/pocketbase-types.js';
import { createPocketBaseInstance } from '#lib/server/pb.js';
import { shouldSkipAuthRefresh } from '#lib/server/authRefresh.js';
import { getAppSettings } from '#lib/server/settings.js';
import { LANG_COOKIE, LANGS, THEME_COOKIE, THEMES, pick } from '#lib/app/preferences.js';

// Çerezin içeriği: token ve kullanıcı kaydı (exportToCookie ikisini de yazar)
const sessionKey = (auth: App.Locals['auth']) => auth.token + JSON.stringify(auth.record);

export const handle: Handle = async ({ event, resolve }) => {
	const isProduction = NODE_ENV === 'production';

	// Route grubu: (site), (auth), (app), (public). route.id bulunamayan adreste null'dır (group undefined; token yenilenmesi
	// zararsız, seyrek bir iş). Remote isteklerde route.id güvenilir değildir: query'de null (/_app/remote/... bir route'la
	// eşleşmez), command ve form'da çağıran sayfanın route'u (istemcinin gönderdiği x-sveltekit-pathname başlığından).
	// Bu yüzden remote isteklerle ilgili kararlar route.id'ye değil isRemoteRequest'e bakar: remote istek (public) sayılmaz.
	const group = event.route.id?.split('/')[1];
	const isPublic = !event.isRemoteRequest && group === '(public)';

	// 🚀 PB ve AuthStore örneği oluştur ##############################################################################################
	// (public) oturum bilmez: çerez hiç okunmaz; locals.auth boş, locals.user null, locals.pb anonim. Yanıtları herkese
	// açık önbelleklenir; oturum değişmediği için set-cookie de yazılmaz (oturumu silmek çerezi silerdi).
	const { pb, auth } = createPocketBaseInstance(event, !isPublic);
	event.locals.pb = pb;
	event.locals.auth = auth;
	// Çerezden okunan oturum; istek sonunda değişmediyse set-cookie gönderilmez
	const sessionAtStart = sessionKey(auth);

	// ⌛🔒 Token kontrolü ve yenileme ################################################################################################
	// Hata: PocketBase token'ı reddettiyse (401/403/404: geçersiz token, silinmiş ya da kapatılmış hesap) oturum silinir.
	// Geçici hatada (PocketBase kapalı ya da yeniden başlıyor, ağ, 5xx, 429 istek sınırı) çerez korunur, yalnızca bu istek
	// oturumsuz sayılır: kesinti herkesin oturumunu kapatmaz, doğrulanamayan çerezle de kapıdan geçilmez. Token locals.pb'de
	// kalır (çerez korunsun); korumalı yollar locals.user'a baktığı için kapanır, PocketBase çağrıları token'ı kendisi
	// doğrular. Arka plan istekleri (shouldSkipAuthRefresh) de yenilemez: boşta kalan oturumun süresi dolsun diye.
	let unverified = false;
	try {
		if (event.locals.auth.isValid) {
			if (!shouldSkipAuthRefresh(event)) {
				await event.locals.pb.collection(Collections.SysUsers).authRefresh();
			}
		} else {
			event.locals.auth.clear();
		}
	} catch (err) {
		const status = err instanceof ClientResponseError ? err.status : 0;
		if (status === 401 || status === 403 || status === 404) event.locals.auth.clear();
		else unverified = true;
	}

	event.locals.user = unverified ? null : structuredClone(event.locals.auth.record);

	// 📡 before resolving the request ################################################################################################
	// 🔼 - istek sunucu tarafından işlenmeden önceki kodlar yukarıdadır.
	// Geçerli dil ve tema: kullanıcının çerezdeki tercihi, yoksa uygulama ayarlarındaki varsayılan (app/preferences.ts).
	// HTML'e yazılır (app.html: %slc.lang%, %slc.theme%, %slc.themeClass%): ilk boyama tercih edilen dilde ve temada,
	// tam sayfa yenilemede dil sıçraması yok. 'system' temasını sunucu bilemez; app.html'deki betik çözer.
	const settings = await getAppSettings(event.locals.pb);
	const lang = pick(event.cookies.get(LANG_COOKIE), LANGS) ?? settings.default_language;
	const theme = pick(event.cookies.get(THEME_COOKIE), THEMES) ?? settings.default_theme;
	event.locals.lang = lang;

	// 🚪 Sayfa kapısı: oturumsuz uygulama sayfası → giriş, oturumlu giriş sayfası → uygulama ###########################################
	// (app) ve (auth) ssr=false: yönlendirme yalnızca layout load'da olsaydı sunucu önce boş kabuğu gönderir, yönlendirme
	// JS yüklenip veri isteği yapılınca olurdu (geri/ileri tuşunda sayfa bir an görünüyordu). Yalnızca sayfa isteği: veri
	// (__data.json) ve remote istekleri kendi yönlendirmelerini yapar (layout load'lar, requireUser / requirePermission). (auth)'ta yalnızca
	// GET: çıkış (POST /logout) ve giriş formu gönderimi yönlendirilmez. Yanıt aşağıdaki çerez adımından geçer.
	const isPage = !event.isDataRequest && !event.isRemoteRequest;
	const toLogin = isPage && !event.locals.user && group === '(app)';
	const toApp = isPage && !!event.locals.user && group === '(auth)' && event.request.method === 'GET';
	const response =
		toLogin || toApp
			? new Response(null, { status: 302, headers: { location: toLogin ? '/login' : '/app' } })
			: await resolve(event, {
					transformPageChunk: ({ html }) =>
						html
							.replaceAll('%slc.lang%', lang)
							.replaceAll('%slc.theme%', theme)
							.replaceAll('%slc.themeClass%', theme === 'dark' ? 'dark' : '')
				});
	// 🔽 - istek sunucu tarafından işlendikten sonraki kodlar aşağıdadır.
	// 📡 after resolving the request #################################################################################################

	// ⌛🍪 Set Cookie ################################################################################################################
	// Yalnızca oturum değiştiyse (giriş, çıkış, token yenileme, geçersiz çerezin silinmesi). Herkese açık önbelleklenen
	// yanıtlara (/app-logo) kişiye özel çerez eklenmez: proxy/CDN önbelleği bozulur; yenilenen token sonraki istekte yazılır.
	const isPublicCacheable = /\bpublic\b/.test(response.headers.get('cache-control') ?? '');
	if (sessionKey(event.locals.auth) !== sessionAtStart && !isPublicCacheable) {
		response.headers.append(
			'set-cookie',
			event.locals.auth.exportToCookie({
				httpOnly: true,
				secure: isProduction,
				sameSite: 'lax', // lax | strict - strict olduğunda bazı tarayıcılarda sorun çıkabilir mi?
				priority: 'high'
			})
		);
	}

	// 🚫💾 Sayfalar önbelleğe alınmaz ###################################################################################################
	// Her sayfa oturuma bağlı: (app) ve (auth) yukarıdaki kapıdan geçer, (site) oturuma göre farklı çizilir ("Uygulamaya git"
	// / "Demoyu dene"). no-store: tarayıcı geri/ileri önbelleğine (bfcache) almaz; giriş ya da çıkıştan sonra geri/ileri
	// tuşu eski sayfayı bellekten getirmez, sunucuya sorar. (app) ve (auth) ssr=false olduğundan başlık load'daki setHeaders
	// ile değil burada (sayfa isteğinde load çalışmaz). Bulunamayan adres (404) de no-store. İstisnalar: (public) herkese açık
	// önbelleklenen yanıtlar (/app-logo); remote yanıtlarına SvelteKit kendisi 'private, no-store' verir, dokunulmaz.
	// Yedeği: kök +layout.svelte pageshow.
	if (!event.isRemoteRequest && !isPublic) response.headers.set('cache-control', 'no-store');

	// 🛡️ Güvenlik başlıkları (CSP vite.config.ts'te, SvelteKit verir) ##################################################################
	// nosniff: dosya türü tahmin edilmez; Referrer-Policy: başka sitelere yalnızca adresimizin kökü gider; X-Frame-Options: başka
	// site sayfayı çerçeveye alamaz (eski tarayıcılar için; yenileri CSP frame-ancestors); Permissions-Policy: kamera, mikrofon,
	// konum kapalı. HSTS yalnızca canlıda (tarayıcı bir yıl boyunca yalnızca https ile bağlanır; http'de tarayıcı yok sayar).
	response.headers.set('x-content-type-options', 'nosniff');
	response.headers.set('referrer-policy', 'strict-origin-when-cross-origin');
	response.headers.set('x-frame-options', 'DENY');
	response.headers.set('permissions-policy', 'camera=(), microphone=(), geolocation=()');
	if (isProduction) response.headers.set('strict-transport-security', 'max-age=31536000');

	// 🏆 ############################################################################################################################
	return response;
};
