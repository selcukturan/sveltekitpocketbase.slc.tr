<script lang="ts">
	import { t } from '#lib/app/localization/index.js';
	import { Drawer } from '#lib/components/ui/drawer/index.js';
	import { confirm } from '#lib/components/ui/confirm/index.js';
	import { Page } from '#lib/components/templates/index.js';
	import { Button, Text } from '#lib/components/ui/inputs/index.js';
	import type { Snippet } from 'svelte';

	// Drawer: sağdan açılan native <dialog>; odak içeride kalır, Esc kapatır. İkinci panel kapanırken onay sorar
	// (onBeforeClose), panel içi bildirim drawer.toast() ile.
	let first = $state<Drawer>();
	let second = $state<Drawer>();
</script>

<Page>
	<Page.Header><Page.Header.Title /></Page.Header>
	<Page.Main>
		<Page.Main.Panel>
			<div class="mx-auto flex w-2xl max-w-full flex-col gap-4 p-4 sm:p-6">
				<p class="text-fg-muted text-sm">{t('dev_drawer_desc')}</p>
				<div class="slc-card p-4">
					<Button variant="filled" startIcon="panel_right_open" label={t('dev_drawer_open')} onclick={() => first?.open()} />
				</div>
			</div>
		</Page.Main.Panel>
	</Page.Main>
</Page>

{#snippet panel(drawer: Drawer | undefined, title: string, body: string, extra?: Snippet)}
	<div class="flex h-full flex-col">
		<header class="border-line flex items-center justify-between border-b px-4 py-3">
			<h2 class="text-lg font-semibold">{title}</h2>
			<Button icon="close" iconOnly label={t('close')} variant="ghost" color="neutral" class="rounded-full!" onclick={() => drawer?.close()} />
		</header>
		<div class="flex flex-1 flex-col gap-4 overflow-y-auto p-4">
			<p class="text-fg-muted text-sm">{body}</p>
			<Text placeholder={t('dev_drawer_field')} />
			{@render extra?.()}
		</div>
		<footer class="border-line flex justify-end border-t px-4 py-3">
			<Button variant="ghost" color="neutral" label={t('close')} onclick={() => drawer?.close()} />
		</footer>
	</div>
{/snippet}

<!-- İlk panelin ek düğmeleri (Drawer'ın dışında tanımlı: içinde tanımlanan snippet Drawer'a prop olarak geçerdi) -->
{#snippet firstExtra()}
	<div class="flex flex-wrap gap-2">
		<Button variant="light" label={t('dev_drawer_open_second')} onclick={() => second?.open()} />
		<Button
			variant="light"
			color="info"
			label={t('dev_drawer_toast')}
			onclick={() => first?.toast({ type: 'info', title: t('dev_drawer_toast_title'), closable: true })}
		/>
	</div>
{/snippet}

<Drawer bind:this={first}>
	{@render panel(first, t('dev_drawer_title'), t('dev_drawer_body'), firstExtra)}
</Drawer>

<Drawer bind:this={second} onBeforeClose={() => confirm({ message: t('dev_drawer_close_confirm') })}>
	{@render panel(second, t('dev_drawer_second_title'), t('dev_drawer_second_body'))}
</Drawer>
