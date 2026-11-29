<script lang="ts">
	import { AppLayout } from '#lib/components/layouts/app/index.js';
	import { initGlobalContext } from '#lib/app/global.svelte.js';
	import { navigating } from '$app/state';
	import { ProgressBar } from '#lib/components/base/app-progress-bar/index.js';
	import Maintenance from '#lib/components/layouts/app/maintenance.svelte';

	let { children, data } = $props();

	initGlobalContext();
</script>

{#if data.maintenance}
	<Maintenance />
{:else}
	<ProgressBar navigate={navigating}>
		<AppLayout>
			{@render children?.()}
		</AppLayout>
	</ProgressBar>
{/if}
