import type { RemoteForm, RemoteFormInput } from '$app/server';
import type { SvelteHTMLElements } from 'svelte/elements';
import { getContext, setContext, type Snippet } from 'svelte';
import { untrack } from 'svelte';
import { SvelteMap } from 'svelte/reactivity';
import * as v from 'valibot';
import type { ObjectSchema, ObjectEntries, ErrorMessage, ObjectIssue } from 'valibot';

// record: formun gösterdiği kayıt (bkz. MainProps.record)
type SnippetArgs<TRecord = unknown> = { isChanged?: boolean; record?: TRecord };

export type MainProps<
	TInput extends RemoteFormInput,
	TOutput,
	TSchema extends ObjectSchema<ObjectEntries, ErrorMessage<ObjectIssue> | undefined>,
	TRecord = unknown
> = Omit<SvelteHTMLElements['form'], 'class'> & {
	form: Omit<RemoteForm<TInput, TOutput>, 'for'>; // `form.for(key)` ile oluşturulan örnekler de kabul edilir
	schema: TSchema;
	inputs?: Snippet<[args?: SnippetArgs<TRecord>]>;
	children?: Snippet<[args?: SnippetArgs<TRecord>]>;
	buttons?: Snippet<[args?: SnippetArgs<TRecord>]>;
	formClass?: SvelteHTMLElements['form']['class'];
	buttonsClass?: SvelteHTMLElements['div']['class']; // buton alanının hizalaması (varsayılan: 'justify-between')
	onIsChange?: (isChanged: boolean) => void;
	confirmLeave?: boolean; // değişiklik varken sayfadan ayrılırken uyar (varsayılan: true)
	// Formun kaydı (ör. getOne sonucu). Girdiler değerlerini snippet'in `record` argümanından okur. Kayıt başka bir nesneyle
	// değişince (yeniden okundu) girdiler yeniden kurulur ve yeni değerler ilk değer sayılır: hata ve "değişiklik var"
	// çıkmaz. Kullanıcının kaydedilmemiş değişikliği varsa yazdığı silinmez; yeni kayıt, değişiklik kalmayınca (Sıfırla,
	// geri alma, kayıt) uygulanır ve o zamana kadar onStaleRecord(true) bildirilir. Alanı kodla değiştirmek (record.x = …)
	// ise düzenlemedir: değişiklik sayılır.
	record?: TRecord;
	onStaleRecord?: (stale: boolean) => void;
};

class FormInputsContext<TInput extends RemoteFormInput, TOutput, TSchema extends ObjectSchema<ObjectEntries, ErrorMessage<ObjectIssue> | undefined>, TRecord = unknown> {
	// ############### BEGIN PROPS ###############
	props!: MainProps<TInput, TOutput, TSchema, TRecord>;

	readonly formAttributes = $derived.by(() => {
		const { form, schema, inputs, children, buttons, formClass, buttonsClass, onIsChange, confirmLeave, record, onStaleRecord, ...attributes } = this.props;
		return attributes;
	});

	constructor(initialProps: MainProps<TInput, TOutput, TSchema, TRecord>) {
		this.props = initialProps;
	}
	// ############### END PROPS ###############

	// ############### BEGIN STATES ###############
	// Sarmalayıcılar `useFormField().write()` ile ilk değerlerini (initial) ve her değişiklikte güncel değerlerini yazar.
	readonly initialData = new SvelteMap<string, unknown>();
	readonly currentData = new SvelteMap<string, unknown>();

	// Formda değişiklik olup olmadığının kontrolü
	// Yalnızca ilk değerini yazmış alanlar karşılaştırılır (şemadaki gölge alanlar, örn. File `_Plus`/`_Minus`, takip edilmez).
	// Değer ilk hâline geri getirilirse alan değişmemiş sayılır.
	readonly isChanged = $derived.by(() => {
		for (const [key, val] of this.currentData) {
			if (!this.initialData.has(key)) continue;
			const initialVal = this.initialData.get(key);

			// Eğer değer bir dizi (Array) ise (örneğin çoklu seçim) elemanlarını karşılaştır
			if (Array.isArray(val) && Array.isArray(initialVal)) {
				if (val.length !== initialVal.length || val.some((v, i) => v !== initialVal[i])) {
					return true;
				}
			} else if (val !== initialVal) {
				return true;
			}
		}

		return false;
	});

	readonly watchIsChanged = () => {
		void this.isChanged;
		return untrack(() => this.props.onIsChange?.(this.isChanged));
	};

	// Güncel değerleri yeni ilk değer kabul eder (örn: kayıttan sonra açık kalan formlar için)
	markClean() {
		for (const [key, val] of this.currentData) this.initialData.set(key, val);
	}
	// ############### END STATES ###############

	getValibotMetadata(key?: unknown) {
		if (typeof key !== 'string' || !key) return;

		const schemaEntry = this.props.schema?.entries?.[key];
		if (!schemaEntry) return;

		const metadata = v.getMetadata(schemaEntry);
		return metadata;
	}
}

// ################################## BEGIN Export Form Context ##############################################
const key = Symbol('SLC-FORM-INPUTS-CONTEXT');

export function createFormInputsContext<
	TInput extends RemoteFormInput,
	TOutput,
	TSchema extends ObjectSchema<ObjectEntries, ErrorMessage<ObjectIssue> | undefined>,
	TRecord = unknown
>(props: MainProps<TInput, TOutput, TSchema, TRecord>) {
	const instance = new FormInputsContext<TInput, TOutput, TSchema, TRecord>(props);
	setContext(key, instance);
	return instance;
}

export function getFormInputsContext<TInput extends RemoteFormInput, TOutput, TSchema extends ObjectSchema<ObjectEntries, ErrorMessage<ObjectIssue> | undefined>>() {
	const instance = getContext<FormInputsContext<TInput, TOutput, TSchema>>(key);
	if (!instance) {
		throw new Error('FormInputsContext not found');
	}
	return instance;
}
// Form dışında da kullanılabilen bileşenler için (ör. Button): bağlam yoksa hata yerine undefined
export function findFormInputsContext<TInput extends RemoteFormInput, TOutput, TSchema extends ObjectSchema<ObjectEntries, ErrorMessage<ObjectIssue> | undefined>>() {
	return getContext<FormInputsContext<TInput, TOutput, TSchema> | undefined>(key);
}
// ################################## END Export Form Context ##############################################
