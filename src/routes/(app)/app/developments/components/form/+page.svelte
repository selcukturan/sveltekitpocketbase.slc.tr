<script lang="ts">
	import { t } from '#lib/app/localization/index.js';
	import { resolve } from '$app/paths';
	import { Page } from '#lib/components/templates/index.js';
	import * as formInput from '#lib/components/ui/form_inputs/index.js';
	import { Toasts, createToaster } from '#lib/components/ui/toast/index.js';
	import { Icon } from '#lib/components/icons/index.js';
	import { recordSchema } from './page.shared';
	import { createRecord } from './page.remote';

	const toaster = createToaster({ name: 'form-toaster' });

	// Her kayıttan sonra yeni form örneği (alanlar temizlenir); son kaydın id'si Basit CRUD bağlantısı için tutulur
	let round = $state(0);
	let lastId = $state('');
	const save = formInput.createFormSave<never>({
		demoQuota: 'form', // demo kullanıcısı günde 5 kez
		onSuccess: (title, description) => {
			lastId = createRecord.for(String(round)).result?.id ?? '';
			round++;
			toaster.success(title, description);
		},
		onError: toaster.error
	});
	const crudHref = resolve('/(app)/app/data-table/crud/simple');
</script>

<Toasts toasterName="form-toaster" />

<Page>
	<Page.Header><Page.Header.Title /></Page.Header>
	<Page.Main>
		<Page.Main.Panel>
			<div class="mx-auto flex w-2xl max-w-full flex-col gap-4 p-4 sm:p-6">
				<p class="text-fg-muted text-sm">{t('dev_form_desc')}</p>
				{#if lastId}
					<p class="bg-success-soft text-success-text flex items-center gap-2 rounded-lg px-3 py-2 text-sm" role="status">
						<Icon name="check" size={16} />
						{t('dev_form_saved', { id: lastId })}
						<!-- eslint-disable-next-line svelte/no-navigation-without-resolve -- resolve ile kuruldu; hash ekli -->
						<a href="{crudHref}#cmd=view&id={lastId}" class="ml-auto font-semibold underline">{t('dev_form_open_in_crud')}</a>
					</p>
				{/if}
				{#key round}
					{const form = $derived(createRecord.for(String(round)))}
					<div class="slc-card">
						<formInput.Form schema={recordSchema} {form} formClass="overflow-visible!" {...form.preflight(recordSchema).enhance(save)}>
							{#snippet inputs()}
								<formInput.Text label="dt_text_required" field={form.fields.text_required} />
								<formInput.Email label="dt_email_optional" field={form.fields.email_optional} />
								<formInput.Number label="dt_number_optional" field={form.fields.number_optional} />
								<formInput.Select label="dt_select_optional_single" field={form.fields.select_optional_single} />
								<formInput.Date label="dt_date_optional" field={form.fields.date_optional} />
								<formInput.Bool label="dt_bool_optional" text={t('do_not_disturb')} field={form.fields.bool_optional} />
								<formInput.Textarea label="dt_textarea_optional" field={form.fields.textarea_optional} />
							{/snippet}
							{#snippet buttons({ isChanged } = {})}
								<formInput.Button type="reset" variant="ghost" color="neutral" label={t('form_reset')} disabled={!isChanged} />
								<formInput.Button type="submit" label={t('create')} disabled={Boolean(form.pending)} />
							{/snippet}
						</formInput.Form>
					</div>
				{/key}
			</div>
		</Page.Main.Panel>
	</Page.Main>
</Page>
