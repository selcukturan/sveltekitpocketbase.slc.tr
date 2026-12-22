import { t, getSelectedLang } from '#lib/app/localization/index.js';
import { config } from '#lib/app/config.js';
import { onMount, untrack } from 'svelte';
import { SvelteSet } from 'svelte/reactivity';
import {
	notificationsBG,
	closeNotificationsBG,
	updateNotificationReadStatus,
	removeNotification,
	markAllNotificationsRead,
	removeAllNotifications,
	type PublicNotificationResponse
} from '#lib/remotes/notifications.remote.js';

export type NotificationItem = PublicNotificationResponse;

// Akış kurulduğu andaki token'ı kullanır. Periyodik reconnect, gerçek kullanıcı istekleriyle yenilenen
// güncel token'ı akışa taşır (bu istek token'ı yenilemez, bkz. authRefresh.ts) ve listeyi tazeler.
const RECONNECT_INTERVAL_MS = 240_000;
// Bağlantı bu süreden uzun koparsa "bağlantı yok" sayılır (zilde işaret) ve kendiliğinden yeniden bağlanılır. Periyodik
// reconnect sırasındaki kısa kopukluk görünmez. 3 saniye.
const OFFLINE_AFTER_MS = 3_000;
// Kopukken yeniden bağlanma denemeleri arası (sunucu hatası, bakım, akışın bitmesi). 15 saniye.
const RETRY_INTERVAL_MS = 15_000;
// Komut bittikten sonra canlı güncelleme gelmezse (ör. değişiklik olmadı) gösterge en geç bu süre sonra kalkar. 2 saniye.
const SETTLE_FALLBACK_MS = 2_000;

// Bekleyen işlem anahtarları: satır işlemleri için bildirim id'si, toplu işlemler için sabitler.
export const PENDING_READ_ALL = 'all:read';
export const PENDING_REMOVE_ALL = 'all:remove';
export const PENDING_RECONNECT = 'reconnect';

type Options = {
	// Gerçekten yeni gelen okunmamış bildirimler (ör. toast göstermek için).
	onNew?: (items: NotificationItem[]) => void;
	// Komut hataları (ör. Update kuralı reddetti).
	onError?: (message: string) => void;
};

// Bildirimlerin canlı akışını ve işlemlerini yönetir. Bileşen başlatılırken çağrılmalıdır (onMount/$effect kullanır).
export function createNotificationStream({ onNew, onError }: Options = {}) {
	const connectionId = crypto.randomUUID();
	const live = notificationsBG({ connectionId });

	// Sunucu listeyi en yeni en üstte gönderir; filter sırayı korur.
	const all = $derived(live.current ?? []);
	const unread = $derived(all.filter((n) => !n.read));
	const read = $derived(all.filter((n) => n.read));

	// Bağlantı durumu. query.live akış bitince (done) ya da sunucu hatasında (error) kendiliğinden yeniden bağlanmaz; ağ
	// hatasında kısa aralıklarla dener, çevrimdışıyken durur. Kopukluk OFFLINE_AFTER_MS'den uzun sürerse `offline` olur
	// (zilde işaret) ve RETRY_INTERVAL_MS'de bir yeniden bağlanılır; sekmeye dönülünce (uyku, arka plan) hemen denenir.
	let offline = $state(false);
	let retrying = false;
	const retry = () => {
		if (live.connected || retrying) return;
		retrying = true;
		// Başarısızlık durumu live.error'da görünür; tekrar RETRY_INTERVAL_MS sonra denenir
		live
			.reconnect()
			.catch(() => {})
			.finally(() => (retrying = false));
	};
	// İlk yükleme (loading) kopukluk sayılmaz: ilk bağlantı kesilmesin, panel zaten iskelet gösterir.
	$effect(() => {
		if (live.connected || live.loading) {
			offline = false;
			return;
		}
		const timer = setTimeout(() => {
			offline = true;
			retry();
		}, OFFLINE_AFTER_MS);
		return () => clearTimeout(timer);
	});

	onMount(() => {
		const reconnectInterval = setInterval(() => live.reconnect(), RECONNECT_INTERVAL_MS);
		const retryInterval = setInterval(() => offline && retry(), RETRY_INTERVAL_MS);
		const onVisible = () => {
			if (document.visibilityState === 'visible' && offline) retry();
		};
		document.addEventListener('visibilitychange', onVisible);
		// Bileşen yok olunca (SPA geçişi/çıkış) sunucudaki canlı bağlantıyı GC'yi beklemeden kapat.
		return () => {
			clearInterval(reconnectInterval);
			clearInterval(retryInterval);
			document.removeEventListener('visibilitychange', onVisible);
			void closeNotificationsBG({ connectionId });
		};
	});

	// İşlem göstergesi komut bitince değil, sonucu canlı akıştan gelince kalkar; aksi halde eski durum bir an görünürdü.
	// Aynı anahtarla bekleyen işlem varken yenisi başlamaz (çift tıklama). Hata olursa gösterge kalkar ve bildirilir.
	const pending = new SvelteSet<string>();
	let settled: string[] = [];
	const fallbackTimers: Record<string, ReturnType<typeof setTimeout>> = {};
	const clearPending = (key: string) => {
		clearTimeout(fallbackTimers[key]); // önceki işlemin süresi, aynı anahtarla başlayan yenisini erken bitirmesin
		delete fallbackTimers[key];
		pending.delete(key);
		settled = settled.filter((k) => k !== key);
	};
	const track = (key: string, action: () => Promise<unknown>) => {
		if (pending.has(key)) return;
		pending.add(key);
		action().then(
			() => {
				settled.push(key);
				fallbackTimers[key] = setTimeout(() => clearPending(key), SETTLE_FALLBACK_MS);
			},
			(err: unknown) => {
				clearPending(key);
				onError?.((err as { body?: { message?: string } })?.body?.message ?? 'error_action_failed');
			}
		);
	};

	// Yeni bildirim yalnızca:
	// - id daha önce görülmemişse (reconnect listeyi yeniden gönderdiğinde sahte bildirim olmasın)
	// - görülen en yeni kayıttan daha yeniyse (silme sonrası reconnect, listeye alttan eski bir kaydı soktuğunda olmasın)
	// İlk liste yalnızca görüldü olarak işaretlenir. `created` sabit biçimli UTC metni olduğu için metin karşılaştırması yeterli.
	let seenIds: Set<string> | null = null;
	let newestCreated = '';
	$effect(() => {
		const current = live.current;
		if (!current) return;
		untrack(() => {
			// Komutu bitmiş işlemlerin sonucu bu güncellemeyle geldi; göstergeleri kaldır.
			for (const key of settled) clearPending(key);
			const fresh = seenIds ? current.filter((n) => !n.read && !seenIds!.has(n.id) && n.created > newestCreated) : [];
			// Reaktif olmaması bilinçli: yalnızca bir sonraki karşılaştırma için tutulur, arayüze bağlı değil.
			// eslint-disable-next-line svelte/prefer-svelte-reactivity
			seenIds = new Set(current.map((n) => n.id));
			if (current[0] && current[0].created > newestCreated) newestCreated = current[0].created;
			if (fresh.length) onNew?.(fresh);
		});
	});

	return {
		connectionId,
		get all() {
			return all;
		},
		get unread() {
			return unread;
		},
		get read() {
			return read;
		},
		get ready() {
			return live.ready;
		},
		get loading() {
			return live.loading;
		},
		get connected() {
			return live.connected;
		},
		// Bağlantı OFFLINE_AFTER_MS'den uzun süredir yok (kendiliğinden yeniden deneniyor)
		get offline() {
			return offline;
		},
		get done() {
			return live.done;
		},
		get error() {
			return live.error;
		},
		isPending: (key: string) => pending.has(key),
		reconnect: () => track(PENDING_RECONNECT, () => live.reconnect()),
		toggleRead: (n: NotificationItem) => track(n.id, () => updateNotificationReadStatus({ id: n.id, read: !n.read })),
		markRead: (n: NotificationItem) => {
			if (!n.read) track(n.id, () => updateNotificationReadStatus({ id: n.id, read: true }));
		},
		remove: (n: NotificationItem) => track(n.id, () => removeNotification({ id: n.id })),
		markAllRead: () => track(PENDING_READ_ALL, () => markAllNotificationsRead()),
		removeAll: () => track(PENDING_REMOVE_ALL, () => removeAllNotifications())
	};
}

// Değerler çeviri anahtarıdır; bileşende `t()` ile çevrilir
export const typeLabels: Record<NotificationItem['type'], string> = {
	notification: 'notif_type_notification',
	message: 'notif_type_message'
};

// Gönderen yoksa (sistem bildirimi) varsayılan etiket.
export const senderLabel = (n: NotificationItem) => n.from_label || t('notif_system');

// Tarih biçimi seçili dile göre; saat, uygulamanın diğer tarihleri gibi uygulama saat diliminde (tarayıcınınkinde değil)
const dateFormats = {
	tr: new Intl.DateTimeFormat('tr-TR', { dateStyle: 'short', timeStyle: 'short', timeZone: config.timezone }),
	en: new Intl.DateTimeFormat('en-US', { dateStyle: 'short', timeStyle: 'short', timeZone: config.timezone })
};
// PB tarihi "2026-10-21 12:00:00.000Z" biçiminde; boşluğu `T` yapmak tüm tarayıcılarda ayrıştırılmasını garanti eder.
export const formatDate = (pbDate: string) => dateFormats[getSelectedLang()].format(Date.parse(pbDate.replace(' ', 'T')));
