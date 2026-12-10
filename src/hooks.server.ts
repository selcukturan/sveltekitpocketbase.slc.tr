import '#lib/server/eventSource.js'; // required for notifications remote and nodejs pocketbase subscribe SSE
import type { Handle } from '@sveltejs/kit/hooks';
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

	// 🚀 PB ve AuthStore örneği oluştur ##############################################################################################
	const { pb, auth } = createPocketBaseInstance(event);
	event.locals.pb = pb;
	event.locals.auth = auth;
	// Çerezden okunan oturum; istek sonunda değişmediyse set-cookie gönderilmez
	const sessionAtStart = sessionKey(auth);

	// ⌛🔒 Token kontrolü ve yenileme ################################################################################################
	try {
		if (event.locals.auth.isValid) {
			if (!shouldSkipAuthRefresh(event)) {
				await event.locals.pb.collection(Collections.SysUsers).authRefresh();
			}
		} else {
			event.locals.auth.clear();
		}
	} catch (_) {
		event.locals.auth.clear();
	}

	event.locals.user = structuredClone(event.locals.auth.record);

	// 📡 before resolving the request ################################################################################################
	// 🔼 - istek sunucu tarafından işlenmeden önceki kodlar yukarıdadır.
	// Geçerli dil ve tema: kullanıcının çerezdeki tercihi, yoksa uygulama ayarlarındaki varsayılan (app/preferences.ts).
	// HTML'e yazılır (app.html: %slc.lang%, %slc.theme%, %slc.themeClass%): ilk boyama tercih edilen dilde ve temada,
	// tam sayfa yenilemede dil sıçraması yok. 'system' temasını sunucu bilemez; app.html'deki betik çözer.
	const settings = await getAppSettings(event.locals.pb);
	const lang = pick(event.cookies.get(LANG_COOKIE), LANGS) ?? settings.default_language;
	const theme = pick(event.cookies.get(THEME_COOKIE), THEMES) ?? settings.default_theme;
	event.locals.lang = lang;

	// 🚪 Oturumsuz uygulama sayfası: sunucuda doğrudan girişe ##########################################################################
	// (app) ssr=false: yönlendirme yalnızca (app)/+layout.server.ts'te olsaydı sunucu önce boş uygulama kabuğunu gönderir,
	// yönlendirme JS yüklenip veri isteği yapılınca olurdu (çıkıştan sonra geri tuşunda uygulama bir an görünüyordu).
	// Yalnızca sayfa isteği: veri (__data.json) ve remote istekleri kendi yönlendirmelerini yapar (layout load,
	// checkAuthenticated). Yanıt aşağıdaki çerez adımından geçer (geçersiz çerez silinir).
	const toLogin = !event.locals.user && event.route.id?.startsWith('/(app)') && !event.isDataRequest && !event.isRemoteRequest;
	const response = toLogin
		? new Response(null, { status: 302, headers: { location: '/login' } })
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

	// 🚫💾 Uygulama sayfaları önbelleğe alınmaz ##########################################################################################
	// (app) ssr=false: sunucu boş bir kabuk döner, oturum denetimi ((app)/+layout.server.ts) sonradan veri isteğinde çalışır;
	// bu yüzden başlık load'daki setHeaders ile değil burada. no-store: tarayıcı geri/ileri önbelleğine (bfcache) almaz,
	// çıkıştan sonra geri tuşu eski sayfayı bellekten getirmez, sunucuya sorar. Yedeği: (app)/+layout.svelte pageshow.
	if (event.route.id?.startsWith('/(app)')) response.headers.set('cache-control', 'no-store');

	// 🏆 ############################################################################################################################
	return response;
};
