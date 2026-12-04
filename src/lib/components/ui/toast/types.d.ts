export type Toast = {
	id?: string;
	type?: 'default' | 'info' | 'success' | 'warning' | 'error' | 'loading';
	title?: string;
	description?: string;
	closable?: boolean;
	duration?: number;
	action?: {
		label: string;
		onClick: (id: string) => void;
	};
	count?: number; // aynı mesaj kaç kez geldi (birleştirme; 2 ve üstü rozetle gösterilir)
};

// promise(): her durumun metni; başarı/hata sonuca göre üretilebilir
export type ToastPromiseOptions<T> = {
	loading: string | Toast;
	success: string | Toast | ((value: T) => string | Toast);
	error: string | Toast | ((error: unknown) => string | Toast);
};

export type ToasterOptions = {
	name: string;
	// Varsayılan 'bottom-center' (sayfa toast'ları ortada). 'top-right' üst çubuğun altında (uygulama toaster'ı: bildirimler zilin altında)
	position?: 'top-center' | 'top-right' | 'bottom-center' | 'bottom-right' | 'bottom-left' | 'top-left';
	max?: number; // aynı anda en fazla görünen toast (fazlası kuyrukta); varsayılan 3
	dedupe?: boolean; // id'siz aynı mesajı birleştir (×n); varsayılan true. false: her add ayrı toast
};

export type ToastsProps = {
	toasterName: ToasterOptions['name'];
};

// Her bir toast'ın zamanlayıcı verileri; süre durmuşken timeoutId yok
export type ToastTimerData = {
	timeoutId: ReturnType<typeof setTimeout> | undefined;
	remainingMs: number;
	startedAt: number;
};
