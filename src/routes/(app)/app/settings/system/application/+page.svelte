<script lang="ts">
	import { t } from '#lib/app/localization/index.js';
	import { invalidateAll } from '$app/navigation';
	import { Page } from '#lib/components/templates/index.js';
	import * as formInput from '#lib/components/ui/form_inputs/index.js';
	import { Toasts, createToaster } from '#lib/components/ui/toast/index.js';
	import { settingsFormSchema } from './page.shared';
	import { getSettings, updateSettings } from './page.remote';
	import { can } from '#lib/app/acl/access.js';
	import { getMyAccess } from '#lib/remotes/acl.remote.js';

	const toaster = createToaster({ name: 'settings-toaster', position: 'bottom-center' });

	// Kaydetme: gönderim, ayarları tazeleme, bildirim (form sayfada açık kalır; drawer yok). Ayarlar her sayfada
	// kullanıldığı için (ad, logo, bakım modu) kök layout'un verisi de tazelenir.
	const save = formInput.createFormSave({
		updates: () => [getSettings()],
		onSuccess: (title, description) => {
			void invalidateAll();
			toaster.success(title, description);
		},
		onError: toaster.error
	});

	const languageOptions = [
		{ value: 'tr', label: 'Türkçe' },
		{ value: 'en', label: 'English' }
	];
	const themeOptions = $derived([
		{ value: 'system', label: t('settings_theme_system') },
		{ value: 'light', label: t('settings_theme_light') },
		{ value: 'dark', label: t('settings_theme_dark') }
	]);

	// await en sonda: await'ten sonraki kod bileşen bağlamında çalışmaz (getContext: createToaster… hata verir)
	// Güncelleme izni yoksa form salt görüntülenir (asıl kontrol: page.remote.ts → requirePermission)
	await getMyAccess(); // ilk yükleme; tazelemeler senkron (bkz. app-layout)
	const canUpdate = $derived(can(getMyAccess().current?.access ?? {}, 'settings.system.application', 'update'));
</script>

{#snippet group(title: string, description: string)}
	<div class="border-line mt-6 border-t pt-4 first:mt-0 first:border-t-0 first:pt-0">
		<h2 class="font-semibold">{title}</h2>
		<p class="text-fg-muted text-sm">{description}</p>
	</div>
{/snippet}

<Toasts toasterName="settings-toaster" />

<Page>
	<Page.Header><Page.Header.Title /></Page.Header>
	<Page.Main>
		<Page.Main.Panel boundary>
			{@const settings = await getSettings()}
			<div class="mx-auto w-3xl max-w-full">
				<!-- Sayfa içinde açık kalan form; kayıttan sonra "değişiklik yok" durumuna döner -->
				<formInput.Form
					enctype="multipart/form-data"
					schema={settingsFormSchema}
					form={updateSettings}
					formClass="overflow-visible!"
					{...updateSettings.preflight(settingsFormSchema).enhance(save)}
				>
					{#snippet inputs()}
						{@render group(t('settings_group_general'), t('settings_group_general_desc'))}
						<formInput.Text label="settings_application_name" field={updateSettings.fields.application_name} value={settings.application_name} />
						<formInput.File label="settings_logo" field={updateSettings.fields.logo} value={settings.logo} />

						{@render group(t('settings_group_appearance'), t('settings_group_appearance_desc'))}
						<formInput.Select
							label="settings_default_language"
							field={updateSettings.fields.default_language}
							options={languageOptions}
							value={settings.default_language}
						/>
						<formInput.Select label="settings_default_theme" field={updateSettings.fields.default_theme} options={themeOptions} value={settings.default_theme} />

						{@render group(t('settings_group_maintenance'), t('settings_group_maintenance_desc'))}
						<formInput.Bool
							label="settings_maintenance_mode"
							text={t('settings_maintenance_mode_text')}
							field={updateSettings.fields.maintenance_mode}
							value={settings.maintenance_mode}
						/>
						<formInput.Text label="settings_maintenance_message" field={updateSettings.fields.maintenance_message} value={settings.maintenance_message} />
					{/snippet}
					{#snippet buttons({ isChanged } = {})}
						<formInput.Button type="reset" variant="ghost" color="neutral" label={t('form_reset')} disabled={!isChanged} />
						<formInput.Button type="submit" label={t('update')} disabled={!canUpdate || Boolean(updateSettings.pending) || !isChanged} />
					{/snippet}
				</formInput.Form>
			</div>
		</Page.Main.Panel>
	</Page.Main>
</Page>
