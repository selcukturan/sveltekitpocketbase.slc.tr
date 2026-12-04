<script lang="ts">
	import { isHttpError } from '@sveltejs/kit';
	import { t, getSelectedLang } from '#lib/app/localization/index.js';
	import { can } from '#lib/app/acl/access.js';
	import { getMyAccess } from '#lib/remotes/acl.remote.js';
	import { seedDemoRecords } from '#lib/remotes/demo.remote.js';
	import { confirm } from '#lib/components/ui/confirm/index.js';
	import { getToaster } from '#lib/components/ui/toast/index.js';
	import { Icon } from '#lib/components/icons/index.js';

	// Demo verisi: demo_crud'a 10.000 rastgele kayıt (lib/remotes/demo.remote.ts). Yalnızca 'demo.seed' izni olanlar
	// görür (Herkes'e verilmez; developer/system rolleri her şeye izinli). Asıl denetim sunucuda (requirePermission).
	type Props = { list: { refresh: () => unknown } };
	let { list }: Props = $props();

	const toaster = getToaster('app-toaster');
	const allowed = $derived(can(getMyAccess().current?.access ?? {}, 'demo.seed'));
	let running = $state(false);

	async function seed() {
		if (!(await confirm({ message: t('dt_seed_confirm'), yes: t('dt_seed'), no: t('cancel') }))) return;
		running = true;
		try {
			await toaster.promise(seedDemoRecords(), {
				loading: t('dt_seed_running'),
				success: (result) => t('dt_seed_done', { count: result.created.toLocaleString(getSelectedLang()) }),
				error: (error) => ({ title: t('error'), description: isHttpError(error) ? t(error.body.message, undefined, error.body.message) : t('error_generic') })
			});
			void list.refresh();
		} catch {
			// bildirim toaster.promise'ta
		} finally {
			running = false;
		}
	}
</script>

{#if allowed}
	<button type="button" class="slc-btn-outline h-9 px-3" onclick={seed} disabled={running}>
		<Icon name={running ? 'loader' : 'plus'} size={16} class={running ? 'animate-spin' : ''} />
		{t('dt_seed')}
	</button>
{/if}
