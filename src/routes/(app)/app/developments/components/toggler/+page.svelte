<script lang="ts">
	import { t } from '#lib/app/localization/index.js';
	import { Page } from '#lib/components/templates/index.js';
	import { Button } from '#lib/components/ui/inputs/index.js';
	import { Toggler } from '#lib/components/base/toggler/index.js';

	// Toggler (native popover): 12 konum, tetikleyici genişliğine eşitleme ve dışarıdan açma/kapama
	const PLACEMENTS = ['top', 'bottom', 'left', 'right'].flatMap((side) =>
		['start', 'center', 'end'].map((align) => `${side}-${align}`)
	) as Array<`${'top' | 'bottom' | 'left' | 'right'}-${'start' | 'center' | 'end'}`>;
	const CITIES = ['İstanbul', 'Ankara', 'İzmir', 'Bursa', 'Antalya', 'Konya', 'Adana', 'Trabzon'];

	let external = $state<ReturnType<typeof Toggler>>();
	let lastPick = $state('');
</script>

{#snippet menu(close: () => void)}
	<ul class="flex flex-col p-1">
		{#each CITIES as city (city)}
			<li>
				<button
					type="button"
					class="hover:bg-hover w-full cursor-pointer rounded-md px-3 py-1.5 text-left text-sm"
					onclick={() => {
						lastPick = city;
						close();
					}}
				>
					{city}
				</button>
			</li>
		{/each}
	</ul>
{/snippet}

<Page>
	<Page.Header><Page.Header.Title /></Page.Header>
	<Page.Main>
		<Page.Main.Panel>
			<div class="mx-auto flex w-4xl max-w-full flex-col gap-6 p-4 sm:p-6">
				<p class="text-fg-muted text-sm">{t('dev_toggler_desc')}</p>
				<p class="text-sm" role="status">{t('dev_toggler_last', { city: lastPick || '—' })}</p>

				<section aria-label={t('dev_toggler_placements')} class="slc-card flex flex-col gap-4 p-4">
					<h2 class="font-semibold">{t('dev_toggler_placements')}</h2>
					<div class="grid grid-cols-2 gap-x-4 gap-y-8 py-8 sm:grid-cols-3">
						{#each PLACEMENTS as placement (placement)}
							<div class="flex justify-center">
								<Toggler {placement} --min-width="180px">
									{#snippet trigger({ attr })}
										<button {...attr} class="slc-btn-outline aria-expanded:bg-selected h-9">{placement}</button>
									{/snippet}
									{#snippet children({ close })}{@render menu(close)}{/snippet}
								</Toggler>
							</div>
						{/each}
					</div>
				</section>

				<section aria-label={t('dev_toggler_match_width')} class="slc-card flex flex-col gap-4 p-4">
					<div>
						<h2 class="font-semibold">{t('dev_toggler_match_width')}</h2>
						<p class="text-fg-muted text-sm">{t('dev_toggler_match_width_desc')}</p>
					</div>
					<Toggler placement="bottom-start" matchTriggerWidth>
						{#snippet trigger({ attr })}
							<button {...attr} class="slc-btn-outline w-full justify-start">{t('dev_toggler_wide_trigger')}</button>
						{/snippet}
						{#snippet children({ close })}{@render menu(close)}{/snippet}
					</Toggler>
				</section>

				<section aria-label={t('dev_toggler_external')} class="slc-card flex flex-col gap-4 p-4">
					<div>
						<h2 class="font-semibold">{t('dev_toggler_external')}</h2>
						<p class="text-fg-muted text-sm">{t('dev_toggler_external_desc')}</p>
					</div>
					<div class="flex flex-wrap items-center gap-2">
						<!-- controlAttr: tarayıcı bu düğmeleri panelin kontrolcüsü sayar (dışarı tıklama gibi kapatmaz) -->
						<Button variant="light" label={t('dev_toggler_open')} {...external?.controlAttr('show')} />
						<Button variant="light" color="neutral" label={t('dev_toggler_toggle')} {...external?.controlAttr('toggle')} />
						<Toggler bind:this={external} placement="right-start" --min-width="180px">
							{#snippet trigger({ attr })}
								<button {...attr} class="slc-btn-outline h-9">{t('dev_toggler_target')}</button>
							{/snippet}
							{#snippet children({ close })}{@render menu(close)}{/snippet}
						</Toggler>
					</div>
				</section>
			</div>
		</Page.Main.Panel>
	</Page.Main>
</Page>
