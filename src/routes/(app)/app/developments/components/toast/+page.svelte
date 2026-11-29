<script lang="ts">
	import { t } from '#lib/app/localization/index.js';
	import { Page } from '#lib/components/templates/index.js';
	import { Button } from '#lib/components/ui/inputs/index.js';
	import { Toasts, createToaster, getToaster } from '#lib/components/ui/toast/index.js';
	import type { Toast } from '#lib/components/ui/toast/types.js';

	// İki toaster: sayfaya ait (alt ortada, sayfadan çıkınca kaybolur) ve uygulamanın ortak toaster'ı (kök layout).
	// Türler ve seçenekler (eylem düğmesi, kapatılamaz, kalıcı) her ikisinde aynı.
	const toasters = [
		{ id: 'page', title: 'dev_toast_page', desc: 'dev_toast_page_desc', toaster: createToaster({ name: 'page-toaster', position: 'bottom-center' }) },
		{ id: 'app', title: 'dev_toast_app', desc: 'dev_toast_app_desc', toaster: getToaster('app-toaster') }
	];

	const TYPES = [
		{ type: 'info', color: 'info' },
		{ type: 'success', color: 'success' },
		{ type: 'warning', color: 'warning' },
		{ type: 'error', color: 'danger' },
		{ type: 'default', color: 'neutral' },
		{ type: 'loading', color: 'neutral' }
	] as const;

	type Toaster = (typeof toasters)[number]['toaster'];
	const show = (toaster: Toaster, toast: Toast) => toaster.add(toast);
	const sample = (type: Toast['type']) => ({ type, title: t(`dev_toast_type_${type}`), description: t('dev_toast_sample') });
	// Aynı id ile eklenen toast yenisi açılmadan güncellenir (ör. "yükleniyor" → "tamamlandı", sayaç)
	let updates = $state(0);

	// promise(): "yükleniyor" toast'u, işlem bitince aynı toast sonuçla güncellenir
	const work = (ok: boolean) => new Promise<void>((resolve, reject) => setTimeout(() => (ok ? resolve() : reject(new Error('demo'))), 2000));
	const runPromise = (toaster: Toaster, ok: boolean) =>
		toaster
			.promise(work(ok), {
				loading: t('dev_toast_loading'),
				success: t('dev_toast_done'),
				error: { title: t('dev_toast_failed'), description: t('dev_toast_failed_desc') }
			})
			.catch(() => {});
	let dialog = $state<HTMLDialogElement>();

	// Görünür sınır (3): fazlası kuyrukta bekler, yer açıldıkça çıkar
	const burst = (toaster: Toaster) => {
		for (let i = 1; i <= 5; i++) toaster.add({ type: 'default', title: t('dev_toast_burst_item', { n: i }) });
	};
</script>

<Toasts toasterName="page-toaster" />

<Page>
	<Page.Header><Page.Header.Title /></Page.Header>
	<Page.Main>
		<Page.Main.Panel>
			<div class="mx-auto flex w-3xl max-w-full flex-col gap-6 p-4 sm:p-6">
				<p class="text-fg-muted text-sm">{t('dev_toast_desc')}</p>
				{#each toasters as { id, title, desc, toaster } (id)}
					<section aria-label={t(title)} class="slc-card flex flex-col gap-4 p-4">
						<div>
							<h2 class="font-semibold">{t(title)}</h2>
							<p class="text-fg-muted text-sm">{t(desc)}</p>
						</div>
						<div class="flex flex-wrap gap-2">
							{#each TYPES as { type, color } (type)}
								<Button variant="light" {color} label={t(`dev_toast_type_${type}`)} onclick={() => show(toaster, sample(type))} />
							{/each}
						</div>
						<div class="flex flex-wrap gap-2">
							<Button
								variant="ghost"
								color="neutral"
								label={t('dev_toast_with_action')}
								onclick={() => show(toaster, { ...sample('info'), action: { label: t('close'), onClick: (toastId) => toaster.remove(toastId) } })}
							/>
							<Button variant="ghost" color="neutral" label={t('dev_toast_not_closable')} onclick={() => show(toaster, { ...sample('warning'), closable: false })} />
							<Button
								variant="ghost"
								color="neutral"
								label={t('dev_toast_persistent')}
								onclick={() => show(toaster, { ...sample('info'), duration: 0, closable: true })}
							/>
							<Button
								variant="ghost"
								color="neutral"
								label={t('dev_toast_long')}
								onclick={() => show(toaster, { ...sample('info'), description: t('dev_toast_long_text') })}
							/>
							<Button
								variant="ghost"
								color="neutral"
								label={t('dev_toast_update')}
								onclick={() =>
									show(toaster, { id: `demo-${id}`, type: 'info', title: t('dev_toast_update'), description: t('dev_toast_update_count', { count: ++updates }) })}
							/>
							<Button variant="ghost" color="neutral" label={t('dev_toast_promise')} onclick={() => runPromise(toaster, true)} />
							<Button variant="ghost" color="neutral" label={t('dev_toast_promise_fail')} onclick={() => runPromise(toaster, false)} />
							<Button variant="ghost" color="neutral" label={t('dev_toast_burst')} onclick={() => burst(toaster)} />
							<Button variant="ghost" color="danger" label={t('dev_toast_clear')} onclick={() => toaster.removeAll()} />
						</div>
					</section>
				{/each}

				<!-- Üst katman: modal diyalog açıkken toast diyaloğun üstünde ve tıklanabilir (toaster diyaloğun içine taşınır) -->
				<section aria-label={t('dev_toast_in_dialog')} class="slc-card flex flex-col gap-3 p-4">
					<div>
						<h2 class="font-semibold">{t('dev_toast_in_dialog')}</h2>
						<p class="text-fg-muted text-sm">{t('dev_toast_in_dialog_desc')}</p>
					</div>
					<div><Button variant="light" label={t('dev_tooltip_open_dialog')} onclick={() => dialog?.showModal()} /></div>
				</section>
			</div>
		</Page.Main.Panel>
	</Page.Main>
</Page>

<dialog bind:this={dialog} class="bg-overlay text-fg border-line backdrop:bg-backdrop/50 m-auto w-sm max-w-[calc(100%-2rem)] rounded-xl border p-6 shadow-2xl">
	<div class="flex flex-col gap-4">
		<p class="text-sm">{t('dev_toast_dialog_body')}</p>
		<div class="flex justify-end gap-2">
			<Button
				variant="light"
				label={t('dev_toast_show')}
				onclick={() => show(toasters[0].toaster, { ...sample('info'), action: { label: t('close'), onClick: (id) => toasters[0].toaster.remove(id) } })}
			/>
			<Button variant="ghost" color="neutral" label={t('close')} onclick={() => dialog?.close()} />
		</div>
	</div>
</dialog>
