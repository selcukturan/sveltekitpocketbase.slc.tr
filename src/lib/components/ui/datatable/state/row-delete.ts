import { t } from '#lib/app/localization/index.js';
import { confirm } from '#lib/components/ui/confirm/index.js';
import { demoQuota } from '#lib/app/demo-quota.js';
import { errorToast, type Toaster } from '#lib/components/ui/toast/index.js';

/**
 * Satır silme: onay sorusu, silme komutu, listeyi tazeleme, silinenleri seçimden çıkarma ve bildirim (promise toast:
 * "Siliniyor…" toast'u silme bitince aynı yerde başarıya ya da hataya döner).
 *
 * @example
 * // page.remote.ts — tek komut (tek kayıt da bir elemanlı liste olarak gelir)
 * export const deleteRecords = command(deleteManySchema, async ({ ids }) => { … });
 * // +page.svelte
 * let table = $state<ReturnType<typeof dt.DataTable<Item>>>();
 * const rowDelete = dt.createRowDelete({ list, table: () => table, remove: deleteRecords, toaster });
 * <dt.DataTable bind:this={table} {list} onKeyDown={rowDelete.onKeyDown}>
 *   {#snippet actions(row)} <dt.ActionButton onclick={() => rowDelete.remove([row.id])} /> {/snippet}
 *
 * - remove(ids): onay sorulur (tek kayıtta id ile, çokta sayıyla); onaylanırsa silinir ve seçimden çıkarılır
 *   (table.helpers.deselect). Demo kullanıcısında günlük sınır (app/demo-quota.ts): her silme işlemi bir hak, kaç
 *   kayıt silindiğinden bağımsız; sınır dolunca onay sorulmaz, hata toast'u gösterilir.
 * - targetsOf(rowId): sağ tık menüsü için hedefler: satır seçimdeyse tüm seçim, değilse yalnızca o satır.
 * - onKeyDown: Delete tuşu seçili satırları, seçim yoksa aktif hücrenin satırını siler (DataTable onKeyDown).
 */

// Sunucu komutu (command) çağrısının döndürdüğü: .updates(...sorgular) ile tazelenecek sorgular verilir
type Command<TQuery> = (args: { ids: string[] }) => { updates: (...queries: TQuery[]) => Promise<unknown> };

export type RowDeleteOptions<TQuery> = {
	// refresh: hata olunca liste tazelenir (toplu silmede önceki parçalar silinmiş olabilir; hata yanıtı tazeleme taşımaz)
	list: { updates: TQuery[]; refresh?: () => unknown };
	// Tablo (bind:this): seçim buradan okunur ve silinenler seçimden çıkarılır
	table: () => { helpers: { getSelected: () => string[]; deselect: (ids: string[]) => void } } | undefined;
	remove: Command<TQuery>;
	// Sayfanın toaster'ı (createToaster): silme süresince yükleniyor, sonra başarı ya da hata
	toaster: Pick<Toaster, 'promise' | 'error'>;
};

// DataTable onKeyDown bağlamının burada gereken kısmı
type KeyInfo = { cell: { row: { id: string } } | undefined; selected: string[] };

export function createRowDelete<TQuery>({ list, table, remove: command, toaster }: RowDeleteOptions<TQuery>) {
	const remove = async (ids: string[]) => {
		if (ids.length === 0) return;
		if (!(await demoQuota.allows('delete'))) return toaster.error(null, demoQuota.message());
		const one = ids.length === 1;
		const message = one ? t('delete_confirm_with_id', { id: ids[0] }) : t('delete_confirm_many', { count: ids.length });
		if (!(await confirm({ message, yes: t('delete'), no: t('cancel'), danger: true }))) return;
		const pending = command({ ids }).updates(...list.updates);
		toaster.promise(pending, {
			loading: { title: t('toast_deleting_title'), description: one ? t('toast_deleting_description', { id: ids[0] }) : t('toast_deleting_many', { count: ids.length }) },
			success: { title: t('toast_deleted_title'), description: one ? t('toast_deleted_description', { id: ids[0] }) : t('toast_deleted_many', { count: ids.length }) },
			error: (error) => errorToast(error)
		});
		try {
			await pending;
			table()?.helpers.deselect(ids);
			void demoQuota.use('delete');
		} catch {
			void list.refresh?.(); // hata toast'u promise'ta
		}
	};

	return {
		remove,
		targetsOf: (rowId: string) => {
			const selected = table()?.helpers.getSelected() ?? [];
			return selected.includes(rowId) ? selected : [rowId];
		},
		// Yerleşik bir Delete davranışı olmadığı için preventDefault yalnızca işlenince
		onKeyDown: (e: KeyboardEvent, { cell, selected }: KeyInfo) => {
			if (e.key !== 'Delete') return;
			const ids = selected.length > 0 ? selected : cell ? [cell.row.id] : [];
			if (ids.length === 0) return;
			e.preventDefault();
			remove(ids);
		}
	};
}
