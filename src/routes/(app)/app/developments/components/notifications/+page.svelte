<script lang="ts">
	import { t } from '#lib/app/localization/index.js';
	import { Page } from '#lib/components/templates/index.js';
	import * as formInput from '#lib/components/ui/form_inputs/index.js';
	import { Toasts, createToaster } from '#lib/components/ui/toast/index.js';
	import { sendSchema } from './page.shared';
	import { sendToMe } from './page.remote';

	const toaster = createToaster({ name: 'notify-toaster' });

	// Her gönderimden sonra yeni form örneği: alanlar temizlenir
	let round = $state(0);
	const send = formInput.createFormSave<never>({
		demoQuota: 'notify', // demo kullanıcısı günde 5 kez
		onSuccess: () => {
			round++;
			toaster.success(t('dev_notify_sent_title'), t('dev_notify_sent_desc'));
		},
		onError: toaster.error
	});
	const typeOptions = [
		{ value: 'notification', label: t('notif_type_notification') },
		{ value: 'message', label: t('notif_type_message') }
	];
</script>

<Toasts toasterName="notify-toaster" />

<Page>
	<Page.Header><Page.Header.Title /></Page.Header>
	<Page.Main>
		<Page.Main.Panel>
			<div class="mx-auto flex w-2xl max-w-full flex-col gap-4 p-4 sm:p-6">
				<p class="text-fg-muted text-sm">{t('dev_notify_desc')}</p>
				{#key round}
					{@const form = sendToMe.for(String(round))}
					<div class="slc-card">
						<formInput.Form schema={sendSchema} {form} formClass="overflow-visible!" {...form.preflight(sendSchema).enhance(send)}>
							{#snippet inputs()}
								<formInput.Text label="dev_notify_title" field={form.fields.title} />
								<formInput.Textarea label="dev_notify_message" field={form.fields.message} />
								<formInput.Select label="dev_notify_type" field={form.fields.type} options={typeOptions} value="notification" />
							{/snippet}
							{#snippet buttons({ isChanged } = {})}
								<formInput.Button type="reset" variant="ghost" color="neutral" label={t('form_reset')} disabled={!isChanged} />
								<formInput.Button type="submit" startIcon="bell" label={t('dev_notify_send')} disabled={Boolean(form.pending)} />
							{/snippet}
						</formInput.Form>
					</div>
				{/key}
			</div>
		</Page.Main.Panel>
	</Page.Main>
</Page>
