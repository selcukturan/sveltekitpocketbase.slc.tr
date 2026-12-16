import type { SvelteHTMLElements } from 'svelte/elements';
import { Collections } from '#lib/types/pocketbase-types.js';
import type { IconName } from '#lib/components/icons/Icon.svelte';
import type { Snippet } from 'svelte';
import type { SvelteMap } from 'svelte/reactivity';

// ################# BEGIN Text.svelte Props ###############################
export type TextValueChangeArgs = { value: string; beforeValue: string; initial: boolean };
export type TextProps = Omit<SvelteHTMLElements['input'], 'type' | 'value' | 'size'> & {
	type?: 'text' | 'email' | 'password' | 'search' | 'tel' | 'url';
	value?: string;
	status?: 'default' | 'success' | 'error' | 'warning' | 'info' | 'with-field';
	size?: 'sm' | 'md' | 'lg';
	disabled?: boolean;
	dev?: boolean;
	onValueChange?: ({ value, beforeValue, initial }: TextValueChangeArgs) => void;
};
// ################# END Text.svelte Props ###############################

// ################# BEGIN Textarea.svelte Props ###############################
export type TextareaValueChangeArgs = { value: string; beforeValue: string; initial: boolean };
export type TextareaProps = Omit<SvelteHTMLElements['textarea'], 'value' | 'size'> & {
	value?: string;
	status?: 'default' | 'success' | 'error' | 'warning' | 'info' | 'with-field';
	size?: 'sm' | 'md' | 'lg';
	disabled?: boolean;
	dev?: boolean;
	onValueChange?: ({ value, beforeValue, initial }: TextareaValueChangeArgs) => void;
};
// ################# END Textarea.svelte Props ###############################

// ################# BEGIN Select.svelte Props ###############################
type Placement = `${'top' | 'bottom'}-${'start' | 'center' | 'end'}` | `${'left' | 'right'}-${'start' | 'center' | 'end'}`;

type SelectBasePropsType = {
	placement?: Placement;
	required?: boolean;
	matchTriggerWidth?: boolean;
	status?: 'default' | 'success' | 'error' | 'warning' | 'info' | 'with-field';
	size?: 'sm' | 'md' | 'lg';
	options: {
		value: string;
		label: string;
	}[];
	triggerClass?: string;
	listboxClass?: string;
	optionClass?: string;
	escClose?: boolean;
	disabled?: boolean;
	readonly?: boolean;
	inform?: boolean;
	deSelectText?: string;
	'aria-label'?: string; // görünür etiket yoksa erişilebilir ad (verilmezse seçili değer okunur)
	'aria-invalid'?: boolean; // dışarıdan doğrulama (form); verilmezse zorunlu ve boş seçim hatalı sayılır
};

export type SelectValueTypeChoice<T extends boolean> = T extends true ? string[] : string;

export type SelectValueChangeArgs<T extends boolean> = {
	value: SelectValueTypeChoice<T>;
	beforeValue: SelectValueTypeChoice<T>;
	initial: boolean;
};

export type SelectPropsType<Tmultiple extends boolean> = SelectBasePropsType & {
	multiple?: Tmultiple;
	value?: SelectValueTypeChoice<Tmultiple>;
	onValueChange?: (args: SelectValueChangeArgs<Tmultiple>) => void;
};
// ################# END Select.svelte Props ###############################

// ################# BEGIN Relation.svelte Props ###############################
export type RelationValueTypeChoice<T extends boolean> = T extends true ? string[] : string;
export type ItemDetailCacheType = SvelteMap<string, Record<string, string>>;

export type RelationValueChangeArgs<T extends boolean> = {
	value: RelationValueTypeChoice<T>;
	beforeValue: RelationValueTypeChoice<T>;
	initial: boolean;
};

export type CollectionName = Exclude<`${Collections}`, `_${string}`>;

export type RelationPropsType<Tmultiple extends boolean> = {
	collection: CollectionName;
	id?: string;
	name?: string;
	label?: string;
	message?: string;
	yes?: string;
	no?: string;
	class?: string;
	inform?: boolean;
	status?: 'default' | 'success' | 'error' | 'warning' | 'info' | 'with-field';
	size?: 'sm' | 'md' | 'lg';
	animationDuration?: number;
	multiple?: Tmultiple;
	value?: RelationValueTypeChoice<Tmultiple>;
	defaultSearch?: string;
	disabled?: boolean;
	readonly?: boolean;
	onValueChange?: (args: RelationValueChangeArgs<Tmultiple>) => void;
};

export type RelationDialogContentPropsType<Tmultiple extends boolean> = {
	hide: HideFuncType;
	yes?: string;
	no?: string;
	multiple?: Tmultiple;
};
// ################# END Relation.svelte Props ###############################

// ################# BEGIN Number.svelte Props ###############################
// nullable: true ise boş alan null (değer tipi number | null); değilse 0 (number)
export type NumberValue<N extends boolean = false> = N extends true ? number | null : number;
export type NumberValueChangeArgs<N extends boolean = false> = { value: NumberValue<N>; beforeValue: NumberValue<N>; initial: boolean };

export type NumberProps<N extends boolean = false> = Omit<SvelteHTMLElements['input'], 'type' | 'value' | 'size'> & {
	value?: NumberValue<N>;
	nullable?: N;
	status?: 'default' | 'success' | 'error' | 'warning' | 'info' | 'with-field';
	size?: 'sm' | 'md' | 'lg';
	disabled?: boolean;
	dev?: boolean;
	onValueChange?: ({ value, beforeValue, initial }: NumberValueChangeArgs<N>) => void;
};
// ################# END Number.svelte Props ###############################

export type HiddenValueChangeArgs = { value: string | number | boolean; beforeValue: string | number | boolean; initial: boolean };

export type HiddenProps = Omit<SvelteHTMLElements['input'], 'type' | 'value'> & {
	value?: string | number | boolean;
	onValueChange?: (args: HiddenValueChangeArgs) => void;
};

// ################# BEGIN File.svelte Props ###############################
export type FileValueTypeChoice<T extends boolean> = T extends true ? string[] : string;
export type FileFileTypeChoice<T extends boolean> = T extends true ? File[] : File | undefined;

export type FileValueChangeArgs<T extends boolean> = {
	value: FileValueTypeChoice<T>;
	beforeValue: FileValueTypeChoice<T>;
	initial: boolean;
	selectedFiles: FileFileTypeChoice<T>;
	beforeSelectedFiles: FileFileTypeChoice<T>;
	deletedFileNames: FileValueTypeChoice<T>;
};

export type FileDisplayType = {
	name: string;
	uploaded: boolean;
	deleted: boolean;
	size?: number;
	fileObj?: File;
};
// Dışarıdan sadece `value` değeri güncellenebilir. (veritabanından gelen kayıtlı dosya isimleri)
// Yeni dosyalar (selectedFiles) yalnızca bileşen içerisinden kullanıcı etkileşimiyle (Gözat butonu veya sürükle-bırak yöntemiyle) eklenebilir.
export type FilePropsType<Tmultiple extends boolean> = {
	multiple?: Tmultiple;
	value?: FileValueTypeChoice<Tmultiple>; // database dosya isimleri
	id?: string;
	name?: string;
	accept?: string;
	maxSize?: number; // Bytes cinsinden limit (örn: 5 * 1024 * 1024)
	maxCount?: number; // Maksimum dosya sayısı
	class?: string;
	selectedFiles?: File[]; // yerel seçilen dosyalar
	status?: 'default' | 'success' | 'error' | 'warning' | 'info' | 'with-field';
	size?: 'sm' | 'md' | 'lg';
	inform?: boolean;
	disabled?: boolean;
	readonly?: boolean;
	onValueChange?: (args: FileValueChangeArgs<Tmultiple>) => void;
	onFilesChange?: (files: File[]) => void;
};
// ################# END File.svelte Props ###############################

// ################# BEGIN Datetime.svelte Props ###############################
export type DatetimeValueChangeArgs = { value: string; beforeValue: string; initial: boolean };

export type DatetimeProps = Omit<SvelteHTMLElements['input'], 'type' | 'value' | 'size'> & {
	value?: string;
	status?: 'default' | 'success' | 'error' | 'warning' | 'info' | 'with-field';
	size?: 'sm' | 'md' | 'lg';
	disabled?: boolean;
	dev?: boolean;
	onValueChange?: ({ value, beforeValue, initial }: DatetimeValueChangeArgs) => void;
};
// ################# END Datetime.svelte Props ###############################

// ################# BEGIN Date.svelte Props ###############################
export type DateValueChangeArgs = { value: string; beforeValue: string; initial: boolean };

export type DateProps = Omit<SvelteHTMLElements['input'], 'type' | 'value' | 'size'> & {
	value?: string;
	status?: 'default' | 'success' | 'error' | 'warning' | 'info' | 'with-field';
	size?: 'sm' | 'md' | 'lg';
	disabled?: boolean;
	dev?: boolean;
	onValueChange?: ({ value, beforeValue, initial }: DateValueChangeArgs) => void;
};
// ################# END Date.svelte Props ###############################

// ################# BEGIN Button.svelte Props ###############################
type ButtonVariant = 'filled' | 'light' | 'ghost';
type ButtonColor = 'accent' | 'neutral' | 'success' | 'warning' | 'danger' | 'info';
type ButtonSize = 'sm' | 'md' | 'lg';

export type ButtonProps = Omit<SvelteHTMLElements['button'], 'type'> & {
	variant?: ButtonVariant;
	color?: ButtonColor;
	size?: ButtonSize;
	label?: string;
	startIcon?: IconName;
	endIcon?: IconName;
	icon?: IconName;
	iconOnly?: boolean;
	type?: 'button' | 'submit' | 'reset';
	loading?: boolean; // işlem sürüyor: başta dönen halka (startIcon yerine), düğme pasif, aria-busy
	children?: Snippet;
};
// ################# END Button.svelte Props ###############################

// ################# BEGIN Bool.svelte Props ###############################
export type BoolValueChangeArgs = { value: boolean; beforeValue: boolean; initial: boolean };
export type BoolProps = Omit<SvelteHTMLElements['button'], 'type' | 'value' | 'checked'> & {
	value?: boolean;
	text?: string;
	id?: string;
	name?: string;
	disabled?: boolean;
	readonly?: boolean;
	onValueChange?: (args: BoolValueChangeArgs) => void;
};
// ################# END Bool.svelte Props ###############################
