<script lang="ts">
	import { t } from '#lib/app/localization/index.js';
	import { Page } from '#lib/components/templates/index.js';

	// Renk sistemi (docs/tr/d02_layout.md "Renk sistemi"): anlamsal roller geçerli temada, altında sabit palet
	const SEMANTIC = [
		{ title: 'dev_colors_surfaces', names: ['bg-chrome', 'bg-canvas', 'bg-card', 'bg-overlay', 'bg-input', 'bg-muted', 'bg-subtle', 'bg-sunken', 'bg-inverse'] },
		{ title: 'dev_colors_text_lines', names: ['fg', 'fg-muted', 'fg-subtle', 'fg-inverse', 'line', 'line-strong', 'focus'] },
		{ title: 'dev_colors_interaction', names: ['bg-hover', 'bg-active', 'bg-selected'] },
		...['accent', 'danger', 'success', 'warning', 'info'].map((k) => ({
			title: k,
			names: [k, `${k}-fg`, `${k}-soft`, `${k}-text`, `${k}-line`, ...(k === 'accent' ? ['accent-hover', 'accent-active'] : [])]
		}))
	];
	const STEPS = [50, 100, 200, 300, 400, 500, 600, 700, 800, 900, 950];
	const PALETTE = [...['orange', 'slate', 'blue', 'lime', 'amber', 'red'].map((name) => ({ name, steps: STEPS })), { name: 'night', steps: [100, 200, 300, 400, 500] }];
</script>

<Page>
	<Page.Header><Page.Header.Title /></Page.Header>
	<Page.Main>
		<Page.Main.Panel>
			<div class="flex flex-col gap-8 p-4 sm:p-6">
				<!-- Anlamsal renkler (s04_semantic.css): geçerli temadaki değerler; tema değişince kutular da değişir -->
				<section class="flex flex-col gap-3">
					<div>
						<h2 class="font-semibold">{t('dev_colors_semantic')}</h2>
						<p class="text-fg-muted text-sm">{t('dev_colors_semantic_desc')}</p>
					</div>
					{#each SEMANTIC as group (group.title)}
						<div class="flex flex-col gap-2">
							<p class="text-fg-subtle text-xs font-semibold tracking-wider uppercase">{t(group.title, undefined, group.title)}</p>
							<div class="flex flex-wrap gap-2">
								{#each group.names as name (name)}
									<div class="border-line w-36 overflow-hidden rounded-lg border text-xs">
										<div class="h-10" style="background: var(--{name})"></div>
										<code class="text-fg-muted block px-2 py-1">--{name}</code>
									</div>
								{/each}
							</div>
						</div>
					{/each}
				</section>

				<!-- Palet (s03_palette.css): sabit, temaya göre değişmez; yalnızca anlamsal katman ve özel durumlar kullanır -->
				<section class="flex flex-col gap-3">
					<div>
						<h2 class="font-semibold">{t('dev_colors_palette')}</h2>
						<p class="text-fg-muted text-sm">{t('dev_colors_palette_desc')}</p>
					</div>
					{#each PALETTE as { name, steps } (name)}
						<div class="flex flex-col gap-1">
							<p class="text-fg-subtle text-xs font-semibold">{name}</p>
							<div class="border-line flex w-fit max-w-full flex-row overflow-x-auto rounded-lg border text-sm">
								{#each steps as step (step)}
									<div
										class="p-3 whitespace-nowrap"
										style="background: var(--palette-{name}-{step}); color: var(--palette-slate-{step >= 500 || name === 'night' ? 50 : 950})"
									>
										{step}
									</div>
								{/each}
							</div>
						</div>
					{/each}
				</section>
			</div>
		</Page.Main.Panel>
	</Page.Main>
</Page>
