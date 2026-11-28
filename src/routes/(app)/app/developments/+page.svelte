<script lang="ts">
	import { Page } from '#lib/components/templates/index.js';
	import { getGlobalContext } from '#lib/app/global.svelte.js';
	import { getUser } from '#lib/remotes/guarded.remote.js';
	import { resolve } from '$app/paths';
	import { goto } from '$app/navigation';

	const global = getGlobalContext();

	// Hızlı testler (önceden ana sayfadaydı)
	const user = getUser();
	const crudWithHash = resolve('/(app)/app/grapes/crud/create-read-update-delete') + '#cmd=create&id=ogakwsw3aeym0u9';
	const testButton = 'bg-accent-soft text-accent-text hover:bg-accent-soft-hover active:bg-accent/30 rounded-md p-3 text-center';

	const SEMANTIC = [
		{ title: 'Zemin', names: ['bg-chrome', 'bg-canvas', 'bg-card', 'bg-overlay', 'bg-input', 'bg-muted', 'bg-subtle', 'bg-sunken', 'bg-inverse'] },
		{ title: 'Metin ve kenarlık', names: ['fg', 'fg-muted', 'fg-subtle', 'fg-inverse', 'line', 'line-strong', 'focus'] },
		{ title: 'Etkileşim', names: ['bg-hover', 'bg-active', 'bg-selected'] },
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
			<div class="flex h-full w-full flex-col overflow-hidden">
				<div class="relative flex-1 overflow-x-hidden overflow-y-auto p-1">
					<!-- Hızlı testler -->
					<div class="flex flex-col gap-2 p-4">
						<h2 class="font-semibold">Hızlı testler</h2>
						<button class={testButton} onclick={() => user.refresh()}>Check getUser(): {user.current?.email}</button>
						<p>1 - FancyInput'ların içinde orjinal input değerlerini değiştirirken `field?.set('new value');` kullan.</p>
						<!-- eslint-disable-next-line svelte/no-navigation-without-resolve -- resolve ile kuruldu; hash ekli -->
						<button class={testButton} onclick={() => goto(crudWithHash)}>BUTTON: Go DataTable with filter and recordId in hash</button>
						<!-- eslint-disable-next-line svelte/no-navigation-without-resolve -- resolve ile kuruldu; hash ekli -->
						<a href={crudWithHash} class={testButton} target="_blank" rel="noopener noreferrer">LINK: Go DataTable with filter and recordId in hash</a>
					</div>
					<div class="p-4">
						<div class="p-4">isMobileBreakpoint: {global.isMobileBreakpoint}</div>
						<!-- <div class="p-4">
				<button type="button" onclick={() => localStorage.removeItem('slc:splitpane')}>Clear localStorage</button>
			</div> -->
						<div class="p-4">
							<span class="slc-screen-test bg-danger sm:bg-info md:bg-success lg:bg-warning h-3 w-3"></span>
							<span> ====== </span>
							<span class="bg-danger h-3 w-3">mobile</span>
							<span class="bg-info h-3 w-3">sm</span>
							<span class="bg-success h-3 w-3">md</span>
							<span class="bg-warning h-3 w-3">lg</span>
						</div>

						<!-- Anlamsal renkler (s04_semantic.css): geçerli temadaki değerler; tema değişince kutular da değişir -->
						<h2 class="p-4 font-semibold">Anlamsal renkler</h2>
						{#each SEMANTIC as group (group.title)}
							<p class="text-fg-muted px-4 pt-2 text-xs font-semibold tracking-wider uppercase">{group.title}</p>
							<div class="flex flex-wrap gap-2 p-4">
								{#each group.names as name (name)}
									<div class="border-line w-36 overflow-hidden rounded-lg border text-xs">
										<div class="h-10" style="background: var(--{name})"></div>
										<code class="text-fg-muted block px-2 py-1">--{name}</code>
									</div>
								{/each}
							</div>
						{/each}

						<!-- Palet (s03_palette.css): sabit, temaya göre aynalanmaz; yalnızca anlamsal katman ve özel durumlar kullanır -->
						<h2 class="p-4 font-semibold">Palet (sabit)</h2>
						{#each PALETTE as { name, steps } (name)}
							<p class="text-fg-muted px-4 pt-2 text-xs font-semibold">{name}</p>
							<div class="border-line m-4 mt-1 flex flex-row overflow-hidden rounded-lg border text-sm">
								{#each steps as step (step)}
									<div
										class="p-4 whitespace-nowrap"
										style="background: var(--palette-{name}-{step}); color: var(--palette-slate-{step >= 500 || name === 'night' ? 50 : 950})"
									>
										{step}
									</div>
								{/each}
							</div>
						{/each}
					</div>
				</div>
			</div>
		</Page.Main.Panel>
	</Page.Main>
</Page>
