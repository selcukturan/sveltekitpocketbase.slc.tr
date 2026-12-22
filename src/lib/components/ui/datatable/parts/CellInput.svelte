<script lang="ts" module>
	import type { Attachment } from 'svelte/attachments';
	import { on } from 'svelte/events';
	import type { Row, Column, Align } from '../types.js';
	import { getTableContext } from '../state/context.svelte.js';
</script>

<script lang="ts" generics="TData extends Row">
	// Hücre düzenleyicisi (DataCell, düzenlenen hücrede bunu çizer). Durum context.editor'da (bkz. editing.svelte.ts).
	// align: kolonun hizası (sayı/tarih sağda): düzenlerken metin yerinden oynamasın
	// id: hücrenin id'si (hata mesajının bağlanacağı çapa adı ve aria-describedby için)
	// row: hücrenin satır sırası (satır taşınınca eskiyen input'u ayırt etmek için)
	let { id, row, options, align = 'left' }: { id: string; row: number; options?: Column<TData>['options']; align?: Align } = $props();

	const context = getTableContext<TData>();
	const editor = context.editor;
	const editing = $derived(editor.editing);
	const kind = $derived(editing?.kind);

	const anchor = $derived(`--${id}`);
	const errorId = $derived(`${id}-error`);
	const error = $derived(editing?.error);

	// Hata mesajı popover'da (üst katman): tablonun overflow'u kesmez; CSS anchor positioning ile hücrenin altında durur
	const errorPopover: Attachment<HTMLElement> = (node) => {
		node.showPopover();
		return () => node.hidePopover();
	};

	// Tuşlar doğrudan elemana bağlanır (Svelte'in onkeydown'u kökte toplanır; grid'in dinleyicisi önce yakalardı).
	// Enter/Shift+Enter alt/üst, Tab/Shift+Tab yan hücreye kaydeder; ↑ ↓ (metin/sayı) kaydedip taşır; Esc iptal.
	// Dışarı tıklama (blur) yerinde kaydeder ama odağı geri çekmez (kullanıcı başka bir alana geçiyor olabilir).
	const control: Attachment<HTMLInputElement | HTMLSelectElement> = (node) => {
		node.focus({ preventScroll: true });
		if (node instanceof HTMLInputElement && node.type === 'text') {
			const caret = editor.takeCaret(); // tazelemede satır taşındı: kaldığı yerden
			if (caret) node.setSelectionRange(...caret);
			else if (editing?.selectAll) node.select();
			else node.setSelectionRange(node.value.length, node.value.length);
		}

		const offKey = on(node, 'keydown', (e: KeyboardEvent) => {
			e.stopPropagation(); // grid'in gezinme/seçim tuşları çalışmasın
			const commit = (dr: number, dc: number) => {
				e.preventDefault();
				editor.commit({ dr, dc });
			};
			switch (e.key) {
				case 'Enter':
					return commit(e.shiftKey ? -1 : 1, 0);
				case 'Tab':
					return commit(0, e.shiftKey ? -1 : 1);
				case 'Escape':
					e.preventDefault();
					return editor.cancel();
				case 'ArrowUp':
				case 'ArrowDown':
					if (kind === 'text' || kind === 'number') commit(e.key === 'ArrowUp' ? -1 : 1, 0); // tarihte oklar parçayı değiştirir
			}
		});
		const offBlur = on(node, 'blur', () => {
			// Satırı taşındığı için DOM'dan kalkan input da blur gönderir: düzenleme bitmedi, yeni yerinde sürer
			if (editor.isAt(row)) editor.commit(undefined, false);
		});
		return () => {
			if (node instanceof HTMLInputElement && node.type === 'text') editor.keepCaret(node.selectionStart ?? 0, node.selectionEnd ?? 0);
			offKey();
			offBlur();
		};
	};
</script>

{#if editing}
	{#if kind === 'select'}
		<select
			class="slc-table-editor"
			style:text-align={align}
			style:anchor-name={anchor}
			aria-invalid={error !== undefined}
			aria-describedby={error !== undefined ? errorId : undefined}
			value={editing.draft}
			onchange={(e) => editor.setDraft(e.currentTarget.value)}
			{@attach control}
		>
			<option value="">—</option>
			{#each options ?? [] as option (typeof option === 'string' ? option : option.value)}
				{const value = $derived(typeof option === 'string' ? option : option.value)}
				<option {value}>{typeof option === 'string' ? option : option.label}</option>
			{/each}
		</select>
	{:else}
		<!-- sayı için type=text + inputmode: type=number'da ↑ ↓ değeri değiştirirdi -->
		<input
			class="slc-table-editor"
			style:text-align={align}
			style:anchor-name={anchor}
			aria-invalid={error !== undefined}
			aria-describedby={error !== undefined ? errorId : undefined}
			type={kind === 'date' ? 'date' : kind === 'datetime' ? 'datetime-local' : 'text'}
			inputmode={kind === 'number' ? 'decimal' : undefined}
			value={editing.draft}
			oninput={(e) => editor.setDraft(e.currentTarget.value, e.currentTarget.validity.badInput)}
			{@attach control}
		/>
	{/if}
	{#if error !== undefined}
		<div id={errorId} class="slc-table-editor-error" popover="manual" role="alert" style:position-anchor={anchor} {@attach errorPopover}>
			{error}
		</div>
	{/if}
{/if}

<style>
	.slc-table-editor {
		/* Hücrenin çizgileri (alt: satır, sağ: kolon) dahil tüm kutusunu kaplar: çerçevesi hücrenin aktif çerçevesiyle
		   (outline, -2px, çizgiler dahil) tam örtüşür. inset: 0 olsaydı çizginin üstünde biterdi; iki çerçeve 1 px kayık
		   üst üste biner, alt kenar kalın görünürdü. Hücrenin outline'ı input'un altında kalır, çerçeveyi input çizer. */
		position: absolute;
		inset: 0 calc(0px - var(--_dt-col-line-w, 0px)) calc(0px - var(--_dt-row-line-w, 0px)) 0;
		margin: 0;
		/* çizgi kadar iç boşluk: metin hücredeki gibi çizgisiz alana ortalanır, düzenlemeye girince kaymaz */
		padding: 0 calc(10px + var(--_dt-col-line-w, 0px)) var(--_dt-row-line-w, 0px) 10px;
		border: 2px solid var(--_dt-accent);
		border-radius: 0;
		outline: none;
		background-color: var(--_dt-bg);
		color: var(--_dt-text);
		font: inherit;
		text-align: inherit;
		box-sizing: border-box;
		user-select: text;
	}
	.slc-table-editor[aria-invalid='true'] {
		border-color: var(--danger);
	}
	.slc-table-editor-error {
		position-area: block-end span-inline-end;
		margin: 2px 0 0;
		padding: 0.25rem 0.5rem;
		border: 1px solid var(--danger-line);
		border-radius: 0.375rem;
		background-color: color-mix(in oklab, var(--danger) 14%, var(--_dt-bg));
		color: var(--danger-text);
		font-size: 0.8125rem;
		box-shadow: 0 4px 12px -4px color-mix(in oklab, var(--palette-black) 25%, transparent);
	}
</style>
