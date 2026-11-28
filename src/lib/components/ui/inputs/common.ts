// Girdilerin ortak görünümü (Text, Textarea, Number, Date, Datetime, Select tetikleyicisi, File, Relation).
// Form alanı kutusuyla (.slc-field, s07_base.css) aynı dil: açık zemin, kenarlık, üzerine gelince koyulaşan kenarlık,
// odakta marka renginde kenarlık ve halka. Durum renkleri yalnızca kenarlık ve halkada; metin her durumda okunur.
const focus = 'focus:outline-none focus-visible:outline-none focus:ring-3';

export const inputClasses = {
	// Temel yapı, hizalama, tipografi ve genel durumlar
	base: 'm-0 block w-full min-w-0 transition-colors disabled:cursor-not-allowed disabled:opacity-50',

	// Durum (variant): kenarlık ve odak halkası rengi
	variants: {
		default: `bg-input text-fg placeholder-fg-subtle border border-line-strong hover:border-fg/30 focus:border-accent focus:ring-accent/20 ${focus}`,
		success: `bg-input text-fg placeholder-fg-subtle border border-success focus:ring-success/20 ${focus}`,
		error: `bg-input text-fg placeholder-fg-subtle border border-danger focus:ring-danger/20 ${focus}`,
		warning: `bg-input text-fg placeholder-fg-subtle border border-warning focus:ring-warning/20 ${focus}`,
		info: `bg-input text-fg placeholder-fg-subtle border border-info focus:ring-info/20 ${focus}`,
		// Form alanı kutusunun (.slc-field) içinde: kutu çerçeveyi ve odağı çizer, girdi saydam
		'with-field': 'outline-none focus-visible:outline-none bg-transparent text-fg placeholder-fg-subtle'
	},

	// Boyut (padding, yazı boyutu, köşe)
	sizes: {
		sm: 'px-3 py-1.5 text-sm rounded-lg',
		md: 'px-3 py-2 text-sm rounded-lg',
		lg: 'px-4 py-2.5 text-base rounded-lg'
	}
};
