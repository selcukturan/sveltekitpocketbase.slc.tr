<script lang="ts">
	import { t } from '#lib/app/localization/index.js';
	import { DrawerFormContent } from '#lib/components/templates/index.js';
	import * as formInput from '#lib/components/ui/form_inputs/index.js';
	import { Button } from '#lib/components/ui/inputs/index.js';
	import { CHANGE_DELAY, makeData, type Data, type DataKey, type Mode, type RelationIds, type Scenario } from './scenarios';
	import type { saveOptional } from './page.remote';
	import type { optionalSchema } from './page.shared';

	// İki şemanın alan tipleri aynı (gerekli/isteğe bağlı yalnızca metadata'da); form ve şema isteğe bağlı olanın tipiyle
	type Props = {
		scenario: Scenario;
		mode: Mode;
		form: ReturnType<typeof saveOptional.for>;
		schema: typeof optionalSchema;
		ids: RelationIds;
		save: Parameters<ReturnType<typeof saveOptional.for>['enhance']>[0];
		onIsChange: (isChanged: boolean) => void;
		close: () => void;
	};
	let { scenario, mode, form, schema, ids, save, onIsChange, close }: Props = $props();

	// Açılış verisi; senaryonun değişikliği CHANGE_DELAY ms sonra uygulanır. Elle değiştirme düğmeleri de aynı yolu kullanır.
	// Kayıt Form'a record olarak verilir, girdiler değeri snippet'in record argümanından okur (bkz. Form: kaydın yeniden gelmesi):
	// - veri (replace, data = yeniKayıt): kayıt yeniden okundu → yeni ilk değer; hata ve değişiklik beklenmez
	// - değer (assign, data.x = …): kodla düzenleme → değişiklik beklenir; gerekli şemada boşalan alanda hata beklenir
	// svelte-ignore state_referenced_locally
	let data = $state<Data>(scenario.start === 'a' ? makeData('a', ids) : {});
	// Formun ilk değer kabul ettiği kayıt (beklentinin dayanağı): replace'te değişiklik yoksa hemen, varsa değişiklik kalmayınca
	// (Form'un davranışıyla aynı; onStaleRecord)
	// svelte-ignore state_referenced_locally
	let base = $state.raw<Data>($state.snapshot(data));
	let stale = $state(false);
	let lastKind = $state<'replace' | 'assign'>('replace'); // son değişikliğin türü (durum metni)
	let changed = $state(false);
	let isChanged = $state(false);
	let touched = $state(false); // kullanıcı formun içinde bir şey yaptı (tıklama, tuş): değerlendirme yapılmaz

	function apply(kind: 'replace' | 'assign', to: DataKey) {
		const next = makeData(to, ids);
		lastKind = kind;
		if (kind === 'assign') return Object.assign(data, next);
		data = next;
		if (!isChanged) base = $state.snapshot(next);
	}

	$effect(() => {
		const change = scenario.change;
		if (!change) return;
		const timer = setTimeout(() => {
			apply(change.kind, change.to);
			changed = true;
		}, CHANGE_DELAY);
		return () => clearTimeout(timer);
	});

	// Beklenen: ilk değerden farklı alanlar değişiklik sayılır; gerekli şemada bunlardan boş olanlar hata gösterir.
	// Boş: '', 0, false, [] ve verilmemiş değer (create gibi açılış) aynı sayılır.
	const KEYS = Object.keys(makeData('empty', { single: [], multiple: [] })) as (keyof Data)[];
	const blank = (value: unknown) => value === undefined || value === '' || value === 0 || value === false || (Array.isArray(value) && value.length === 0);
	const same = (a: unknown, b: unknown) => (blank(a) && blank(b)) || (Array.isArray(a) && Array.isArray(b) ? a.join('\u0000') === b.join('\u0000') : a === b);
	const diff = $derived(KEYS.filter((key) => !same(data[key], base[key])));
	const expectedChanged = $derived(diff.length > 0);
	const expectedIssues = $derived(mode === 'required' ? diff.filter((key) => blank(data[key])).length : 0);

	// Görünen hatalar: alanların altındaki mesajlar (gölge alanlar dahil)
	const issueCount = $derived(form.fields.allIssues()?.length ?? 0);
	const waiting = $derived(Boolean(scenario.change) && !changed);
	// Değerlendirme: kullanıcı bir şey yapmadan, gönderilmeden ve bekleyen kayıt yokken
	const judged = $derived(!touched && !form.submitted && !waiting && !stale);
	const issuesOk = $derived(issueCount === expectedIssues);
	const changeOk = $derived(isChanged === expectedChanged);
</script>

{#snippet verdict(ok: boolean, testid: string, text: string)}
	<span
		data-testid={testid}
		data-ok={judged ? String(ok) : 'skip'}
		class="rounded px-1.5 py-0.5 font-medium {!judged ? 'bg-muted text-fg-muted' : ok ? 'bg-success-soft text-success-text' : 'bg-danger-soft text-danger-text'}"
	>
		{text}{#if judged}{ok ? ' ✓' : ' ✗'}{/if}
	</span>
{/snippet}

<DrawerFormContent>
	<DrawerFormContent.Header label={`${t(scenario.label)} · ${t(`dev_dform_mode_${mode}`)}`}>
		<Button icon="close" iconOnly label={t('close')} class="rounded-full!" variant="ghost" color="neutral" onclick={close} />
	</DrawerFormContent.Header>

	<!-- Durum: beklenen ve görülen. Değerlendirme yalnızca kullanıcı forma dokunmadan ve gönderilmeden yapılır. -->
	<div class="border-line bg-sunken flex flex-col gap-2 border-b px-6 py-3 text-xs" data-testid="dform-status">
		<div class="flex flex-wrap items-center gap-2">
			{@render verdict(issuesOk, 'dform-issues', t('dev_dform_issues', { count: issueCount, expected: expectedIssues }))}
			{@render verdict(changeOk, 'dform-changed', t('dev_dform_changed', { value: t(isChanged ? 'yes' : 'no'), expected: t(expectedChanged ? 'yes' : 'no') }))}
			<span class="text-fg-muted" data-testid="dform-phase">
				{#if waiting}
					{t('dev_dform_waiting', { ms: CHANGE_DELAY })}
				{:else if stale}
					{t('dev_dform_stale')}
				{:else if form.submitted}
					{t('dev_dform_submitted')}
				{:else if touched}
					{t('dev_dform_touched')}
				{:else}
					{t(lastKind === 'assign' ? 'dev_dform_expect_assign' : 'dev_dform_expect_replace')}
				{/if}
			</span>
		</div>
		<div class="flex flex-wrap items-center gap-1">
			<span class="text-fg-muted mr-1">{t('dev_dform_manual')}</span>
			{#each ['replace', 'assign'] as const as kind (kind)}
				{#each ['a', 'b', 'empty'] as const as to (to)}
					<Button size="sm" variant="light" color="neutral" label={t(`dev_dform_${kind}_${to}`)} onclick={() => apply(kind, to)} />
				{/each}
			{/each}
		</div>
	</div>

	<DrawerFormContent.Content>
		<!-- Kullanıcının forma dokunması: tıklama ve tuş (düğmeler dahil; elle değiştirme düğmeleri formun dışında) -->
		<div class="contents" onpointerdown={() => (touched = true)} onkeydown={() => (touched = true)} role="presentation">
			<DrawerFormContent.Content.Form
				enctype="multipart/form-data"
				{schema}
				{form}
				confirmLeave={false}
				record={data}
				onStaleRecord={(value) => {
					if (stale && !value) base = $state.snapshot(data); // bekleyen kayıt uygulandı
					stale = value;
				}}
				onIsChange={(value) => {
					isChanged = value;
					onIsChange(value);
				}}
				{...form.preflight(schema).enhance(save)}
			>
				{#snippet inputs({ record } = {})}
					<formInput.Text label="dev_dform_f_text" field={form.fields.text} value={record?.text} />
					<formInput.Email label="dev_dform_f_email" field={form.fields.email} value={record?.email} />
					<formInput.Url label="dev_dform_f_url" field={form.fields.url} value={record?.url} />
					<formInput.Password label="dev_dform_f_password" field={form.fields._password} value={record?._password} />
					<formInput.Number label="dev_dform_f_number" field={form.fields.number} value={record?.number} />
					<formInput.Textarea label="dev_dform_f_textarea" field={form.fields.textarea} value={record?.textarea} />
					<formInput.Date label="dev_dform_f_date" field={form.fields.date} value={record?.date} />
					<formInput.Datetime label="dev_dform_f_datetime" field={form.fields.datetime} value={record?.datetime} />
					<formInput.Bool label="dev_dform_f_bool" text={t('dev_dform_f_bool_text')} field={form.fields.bool} value={record?.bool} />
					<formInput.Select label="dev_dform_f_select_single" field={form.fields.select_single} value={record?.select_single} />
					<formInput.Select label="dev_dform_f_select_multiple" field={form.fields.select_multiple} value={record?.select_multiple} />
					<formInput.Relation label="dev_dform_f_relation_single" field={form.fields.relation_single} value={record?.relation_single} />
					<formInput.Relation label="dev_dform_f_relation_multiple" field={form.fields.relation_multiple} value={record?.relation_multiple} />
					<formInput.File label="dev_dform_f_file_single" field={form.fields.file_single} value={record?.file_single} />
					<formInput.File label="dev_dform_f_file_multiple" field={form.fields.file_multiple} value={record?.file_multiple} />
				{/snippet}
				{#snippet buttons({ isChanged } = {})}
					<formInput.Button variant="ghost" color="neutral" label={t('close')} onclick={close} />
					<formInput.ButtonGroup>
						<formInput.Button type="reset" variant="ghost" color="neutral" label={t('form_reset')} disabled={!isChanged} />
						<formInput.Button type="submit" label={t('dev_dform_save')} disabled={Boolean(form.pending)} />
					</formInput.ButtonGroup>
				{/snippet}
			</DrawerFormContent.Content.Form>
		</div>
	</DrawerFormContent.Content>
</DrawerFormContent>
