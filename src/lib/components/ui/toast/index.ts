import type { createToaster } from './toaster.svelte';

export { default as Toasts } from './toasts.svelte';
export { createToaster, getToaster, errorToast } from './toaster.svelte';
export type Toaster = ReturnType<typeof createToaster>;
