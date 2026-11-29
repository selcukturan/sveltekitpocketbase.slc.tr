<script lang="ts">
	import { t } from '#lib/app/localization/index.js';
	import { Page } from '#lib/components/templates/index.js';
	import * as input from '#lib/components/ui/inputs/index.js';
	import DemoSection from './DemoSection.svelte';
	import { Track } from './track.svelte.js';

	// Girdi bileşenleri: değer bağlama (bind:value), değişim olayı (onValueChange) ve dışarıdan değer atama.
	// Her bölüm DemoSection'da; bölge adları (ör. "File (tekli)") testlerde kullanılır (file-input, relation-value).
	const options = 'abcdefghijklmnopqrstuvwxyz'.split('').map((v) => ({ label: v, value: v }));
	const native = 'border-line-strong bg-input rounded border p-2';

	const randomText = () => Math.random().toString(36).substring(2, 12);
	const randomDate = () => new Date(Date.UTC(2020, 0, 1) + Math.random() * 10 * 365 * 86_400_000);
	const randomDay = () => `${randomDate().toISOString().slice(0, 10)} 00:00:00.000Z`;
	const randomDatetime = () => `${randomDate().toISOString().replace('T', ' ').slice(0, 16)}:00.000Z`;
	const randomOption = () => options[Math.floor(Math.random() * options.length)].value;
	const randomOptions = () => options.filter(() => Math.random() > 0.7).map((o) => o.value);

	let text = $state('initial value');
	let textarea = $state('initial textarea value');
	let number = $state(128);
	let selectSingle = $state('b');
	let selectMulti = $state<string[]>(['b', 'c']);
	let datetime = $state('2024-11-17 18:45:00.000Z');
	let date = $state('2024-11-13 00:00:00.000Z');
	let fileSingle = $state('');
	let fileSingleSelected = $state<File[]>([]);
	let fileMulti = $state<string[]>([]);
	let fileMultiSelected = $state<File[]>([]);
	let relationSingle = $state('');
	let relationMulti = $state<string[]>([]);
	let bool = $state(false);

	const track = {
		text: new Track<string>(),
		textarea: new Track<string>(),
		number: new Track<number>(),
		selectSingle: new Track<string>(),
		selectMulti: new Track<string[]>(),
		datetime: new Track<string>(),
		date: new Track<string>(),
		fileSingle: new Track<string>(),
		fileMulti: new Track<string[]>(),
		relationSingle: new Track<string>(),
		relationMulti: new Track<string[]>(),
		bool: new Track<boolean>()
	};

	const random = (set: () => void) => ({ label: t('dev_inputs_random'), primary: true, onclick: set });
	const clear = (set: () => void) => ({ label: t('dev_inputs_clear'), onclick: set });
	const defaults = (set: () => void) => ({ label: t('dev_inputs_load_defaults'), primary: true, onclick: set });

	// Düğme vitrini
	const COLORS = ['accent', 'neutral', 'success', 'warning', 'danger', 'info'] as const;
	const VARIANTS = ['filled', 'light', 'ghost'] as const;
</script>

<Page>
	<Page.Header><Page.Header.Title /></Page.Header>
	<Page.Main>
		<Page.Main.Panel boundary>
			<div class="mx-auto flex w-6xl max-w-full flex-col gap-8 p-4 sm:p-6">
				<p class="text-fg-muted text-sm">{t('dev_inputs_desc')}</p>

				<DemoSection name="Text" value={text} track={track.text} actions={[random(() => (text = randomText())), clear(() => (text = ''))]}>
					<input.Text bind:value={text} onValueChange={track.text.on} />
					{#snippet extra()}<input type="text" bind:value={text} class={native} />{/snippet}
				</DemoSection>

				<DemoSection name="Textarea" value={textarea} track={track.textarea} actions={[random(() => (textarea = randomText())), clear(() => (textarea = ''))]}>
					<input.Textarea bind:value={textarea} onValueChange={track.textarea.on} />
					{#snippet extra()}<textarea bind:value={textarea} class={native}></textarea>{/snippet}
				</DemoSection>

				<DemoSection
					name="Number"
					value={number}
					track={track.number}
					actions={[random(() => (number = Math.round(Math.random() * 10000) / 100)), clear(() => (number = 0))]}
				>
					<input.Number bind:value={number} onValueChange={track.number.on} />
					{#snippet extra()}<input.Number bind:value={number} />{/snippet}
				</DemoSection>

				<DemoSection
					name="Select"
					variant={t('dev_inputs_single')}
					value={selectSingle}
					track={track.selectSingle}
					actions={[random(() => (selectSingle = randomOption())), clear(() => (selectSingle = ''))]}
				>
					<input.Select deSelectText={`-- ${t('select_deselect')} --`} {options} bind:value={selectSingle} onValueChange={track.selectSingle.on} />
					{#snippet extra()}
						<select bind:value={selectSingle} class={native}>
							{#each options as o (o.value)}<option value={o.value}>{o.label}</option>{/each}
						</select>
					{/snippet}
				</DemoSection>

				<DemoSection
					name="Select"
					variant={t('dev_inputs_multiple')}
					value={selectMulti}
					track={track.selectMulti}
					actions={[random(() => (selectMulti = randomOptions())), clear(() => (selectMulti = []))]}
				>
					<input.Select multiple deSelectText={`-- ${t('select_deselect')} --`} {options} bind:value={selectMulti} onValueChange={track.selectMulti.on} />
					{#snippet extra()}
						<select bind:value={selectMulti} multiple class={native}>
							{#each options as o (o.value)}<option value={o.value}>{o.label}</option>{/each}
						</select>
					{/snippet}
				</DemoSection>

				<DemoSection name="Datetime" value={datetime} track={track.datetime} actions={[random(() => (datetime = randomDatetime())), clear(() => (datetime = ''))]}>
					<input.Datetime bind:value={datetime} onValueChange={track.datetime.on} />
					{#snippet extra()}<input.Datetime bind:value={datetime} />{/snippet}
				</DemoSection>

				<DemoSection name="Date" value={date} track={track.date} actions={[random(() => (date = randomDay())), clear(() => (date = ''))]}>
					<input.Date bind:value={date} onValueChange={track.date.on} />
					{#snippet extra()}<input.Date bind:value={date} />{/snippet}
				</DemoSection>

				<!-- Tekli: .png .jpg .jpeg .pdf, en fazla 2 MB; çoklu: en fazla 3 dosya, 5 MB -->
				<DemoSection
					name="File"
					variant={t('dev_inputs_single')}
					value={fileSingle}
					track={track.fileSingle}
					files={fileSingleSelected}
					actions={[defaults(() => (fileSingle = 'ornek-dosya-1.pdf')), clear(() => (fileSingle = ''))]}
				>
					<input.File
						accept=".png,.jpg,.jpeg,.pdf"
						maxSize={2 * 1024 * 1024}
						bind:value={fileSingle}
						bind:selectedFiles={fileSingleSelected}
						onValueChange={track.fileSingle.on}
					/>
				</DemoSection>

				<DemoSection
					name="File"
					variant={t('dev_inputs_multiple')}
					value={fileMulti}
					track={track.fileMulti}
					files={fileMultiSelected}
					actions={[defaults(() => (fileMulti = ['eski-dosya.png', 'sertifika.pdf'])), clear(() => (fileMulti = []))]}
				>
					<input.File
						multiple
						accept="*"
						maxSize={5 * 1024 * 1024}
						maxCount={3}
						bind:value={fileMulti}
						bind:selectedFiles={fileMultiSelected}
						onValueChange={track.fileMulti.on}
					/>
				</DemoSection>

				<!-- Varsayılanlar demo_relation_input_* koleksiyonlarındaki kayıtlar: etiketleri sunucudan okunur -->
				<DemoSection
					name="Relation"
					variant={t('dev_inputs_single')}
					value={relationSingle}
					track={track.relationSingle}
					actions={[defaults(() => (relationSingle = 'cq1gn5si46ouenc')), clear(() => (relationSingle = ''))]}
				>
					<input.Relation collection="demo_relation_input_single" label={t('dev_inputs_relation')} bind:value={relationSingle} onValueChange={track.relationSingle.on} />
				</DemoSection>

				<DemoSection
					name="Relation"
					variant={t('dev_inputs_multiple')}
					value={relationMulti}
					track={track.relationMulti}
					actions={[defaults(() => (relationMulti = ['zcojn5spf0p81rx', 'jk4tray3vzpk2mx'])), clear(() => (relationMulti = []))]}
				>
					<input.Relation
						multiple
						collection="demo_relation_input_multiple"
						label={t('dev_inputs_relation')}
						bind:value={relationMulti}
						onValueChange={track.relationMulti.on}
					/>
				</DemoSection>

				<DemoSection name="Bool" value={bool} track={track.bool} actions={[random(() => (bool = Math.random() > 0.5)), clear(() => (bool = false))]}>
					<input.Bool bind:value={bool} text={t('do_not_disturb')} onValueChange={track.bool.on} />
				</DemoSection>

				<!-- Düğme vitrini: niyet renkleri × varyantlar, boyutlar, ikonlar, devre dışı -->
				<section aria-label="Button" class="flex flex-col gap-4">
					<h2 class="text-lg font-semibold"><span class="text-accent-text">Button.svelte</span></h2>
					{#each VARIANTS as variant (variant)}
						<div class="flex flex-col gap-2">
							<h3 class="text-fg-muted text-sm font-medium">{t(`dev_inputs_variant_${variant}`)}</h3>
							<div class="flex flex-wrap gap-2">
								{#each COLORS as color (color)}<input.Button {variant} {color} label={color} />{/each}
							</div>
						</div>
					{/each}
					<div class="flex flex-col gap-2">
						<h3 class="text-fg-muted text-sm font-medium">{t('dev_inputs_sizes_icons')}</h3>
						<div class="flex flex-wrap items-center gap-2">
							<input.Button size="sm" variant="filled" label="sm" />
							<input.Button size="md" variant="filled" label="md" />
							<input.Button size="lg" variant="filled" label="lg" />
							<input.Button variant="filled" startIcon="grape" label={t('dev_inputs_start_icon')} />
							<input.Button variant="light" color="info" endIcon="grape" label={t('dev_inputs_end_icon')} />
							<input.Button variant="light" color="success" icon="grape" iconOnly label={t('dev_inputs_icon_only')} />
						</div>
					</div>
					<div class="flex flex-col gap-2">
						<h3 class="text-fg-muted text-sm font-medium">{t('dev_inputs_disabled')}</h3>
						<div class="flex flex-wrap gap-2">
							{#each VARIANTS as variant (variant)}<input.Button {variant} disabled label={variant} />{/each}
						</div>
					</div>
				</section>
			</div>
		</Page.Main.Panel>
	</Page.Main>
</Page>
