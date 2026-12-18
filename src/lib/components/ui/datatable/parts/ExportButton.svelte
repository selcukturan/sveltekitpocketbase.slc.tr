<script lang="ts" generics="TData extends Row">
	import { tooltip } from '#lib/attachments/index.js';
	import { t } from '#lib/app/localization/index.js';
	import { Icon } from '#lib/components/icons/index.js';
	import { getTableContext } from '../state/context.svelte.js';
	import type { Row } from '../types';

	const context = getTableContext<TData>();

	// Sayfalı listede yalnızca açık sayfa aktarılır: ipucu bunu söyler
	const label = $derived(context.exportPartial ? t('dt_export_page', { count: context.dataLength }) : t('dt_export'));
</script>

<!-- Devre dışıyken de ipucu görünsün diye disabled yerine aria-disabled (disabled düğme fare olaylarını almaz) -->
<button
	type="button"
	class="slc-dt-control"
	aria-label={label}
	aria-disabled={!context.canExport}
	aria-busy={context.exporting || undefined}
	data-slc-export
	onclick={() => context.canExport && context.helpers.exportXlsx()}
	{@attach tooltip(label)}
>
	<Icon name={context.exporting ? 'loader' : 'download'} size={15} class={context.exporting ? 'animate-spin' : ''} />
</button>

<style>
	/* TableSettings / ColumnToggler ile aynı tetikleyici görünümü */
	.slc-dt-control {
		display: inline-flex;
		align-items: center;
		justify-content: center;
		width: 2rem;
		height: 2rem;
		border: 1px solid var(--_dt-border-strong);
		border-radius: 0.375rem;
		background-color: var(--_dt-bg);
		color: var(--_dt-header-text);
		cursor: pointer;
	}
	.slc-dt-control:hover:not([aria-disabled='true']) {
		background-color: var(--_dt-header-bg);
	}
	.slc-dt-control[aria-disabled='true'] {
		cursor: not-allowed;
		opacity: 0.5;
	}
	.slc-dt-control:focus-visible {
		outline: 2px solid var(--_dt-accent);
		outline-offset: 1px;
	}
</style>
