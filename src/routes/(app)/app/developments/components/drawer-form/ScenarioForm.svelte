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
	// svelte-ignore state_referenced_locally
	let data = $state<Data>(scenario.start === 'a' ? makeData('a', ids) : {});
	let changed = $state(false);
	let isChanged = $state(false);
	let touched = $state(false); // kullanıcı formun içinde bir şey yaptı (tıklama, tuş): değerlendirme yapılmaz

	function apply(kind: 'replace' | 'assign', to: DataKey) {
		const next = makeData(to, ids);
		if (kind === 'replace') data = next;
		else Object.assign(data, next);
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

	// Görünen hatalar: alanların altındaki mesajlar (gölge alanlar dahil)
	const issueCount = $derived(form.fields.allIssues()?.length ?? 0);
	const waiting = $derived(Boolean(scenario.change) && !changed);
	// Kullanıcı bir şey yapmadan ve gönderilmeden: hata yok, değişiklik yok beklenir
	const judged = $derived(!touched && !form.submitted && !waiting);
	const issuesOk = $derived(issueCount === 0);
	const changeOk = $derived(!isChanged);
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
			{@render verdict(issuesOk, 'dform-issues', t('dev_dform_issues', { count: issueCount }))}
			{@render verdict(changeOk, 'dform-changed', isChanged ? t('dev_dform_changed_yes') : t('dev_dform_changed_no'))}
			<span class="text-fg-muted" data-testid="dform-phase">
				{#if waiting}
					{t('dev_dform_waiting', { ms: CHANGE_DELAY })}
				{:else if form.submitted}
					{t('dev_dform_submitted')}
				{:else if touched}
					{t('dev_dform_touched')}
				{:else if changed}
					{t('dev_dform_applied')}
				{:else}
					{t('dev_dform_expect')}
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
				onIsChange={(value) => {
					isChanged = value;
					onIsChange(value);
				}}
				{...form.preflight(schema).enhance(save)}
			>
				{#snippet inputs()}
					<formInput.Text label="dev_dform_f_text" field={form.fields.text} value={data.text} />
					<formInput.Email label="dev_dform_f_email" field={form.fields.email} value={data.email} />
					<formInput.Url label="dev_dform_f_url" field={form.fields.url} value={data.url} />
					<formInput.Password label="dev_dform_f_password" field={form.fields._password} value={data._password} />
					<formInput.Number label="dev_dform_f_number" field={form.fields.number} value={data.number} />
					<formInput.Textarea label="dev_dform_f_textarea" field={form.fields.textarea} value={data.textarea} />
					<formInput.Date label="dev_dform_f_date" field={form.fields.date} value={data.date} />
					<formInput.Datetime label="dev_dform_f_datetime" field={form.fields.datetime} value={data.datetime} />
					<formInput.Bool label="dev_dform_f_bool" text={t('dev_dform_f_bool_text')} field={form.fields.bool} value={data.bool} />
					<formInput.Select label="dev_dform_f_select_single" field={form.fields.select_single} value={data.select_single} />
					<formInput.Select label="dev_dform_f_select_multiple" field={form.fields.select_multiple} value={data.select_multiple} />
					<formInput.Relation label="dev_dform_f_relation_single" field={form.fields.relation_single} value={data.relation_single} />
					<formInput.Relation label="dev_dform_f_relation_multiple" field={form.fields.relation_multiple} value={data.relation_multiple} />
					<formInput.File label="dev_dform_f_file_single" field={form.fields.file_single} value={data.file_single} />
					<formInput.File label="dev_dform_f_file_multiple" field={form.fields.file_multiple} value={data.file_multiple} />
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
