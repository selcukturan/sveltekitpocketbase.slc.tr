/**
 * Diyaloğun kendi CSS geçişleri (kendisi ve ::backdrop) bitince çözülür. Animasyon yoksa (azaltılmış hareket,
 * desteklemeyen tarayıcı) hemen çözülür. İçerideki öğelerin animasyonları (ör. sonsuz dönen yükleniyor simgesi)
 * sayılmaz. close() sonrası çağrılır: kapanış animasyonu bitmeden içerik/bileşen kaldırılmasın diye.
 *
 * Açılış/kapanış animasyonu CSS'tedir (transition + `display`/`overlay` allow-discrete + @starting-style); JS
 * kapanmayı beklemez, dialog.close() hemen çağrılır. Yalnızca kaldırma işlemi bu sözle ertelenir.
 */
export const afterDialogTransitions = (dialog: HTMLDialogElement | null | undefined): Promise<void> => {
	if (!dialog) return Promise.resolve();
	const own = dialog.getAnimations({ subtree: true }).filter((a) => a.effect instanceof KeyframeEffect && a.effect.target === dialog);
	return Promise.allSettled(own.map((a) => a.finished)).then(() => undefined);
};
