<script lang="ts">
	import { Button } from '#lib/components/ui/inputs/index.js';
	import type { ButtonProps } from '#lib/components/ui/inputs/type.js';
	import { findFormInputsContext } from './context.svelte.js';

	// Gönder düğmesi formun ana eylemi: varsayılan dolu marka düğmesi (parlak turuncu, koyu yazı)
	// Gönderim sürerken (form.pending) gönder düğmesinde dönen halka görünür ve düğme pasifleşir; loading ile ezilebilir.
	let { variant, loading, ...restProps }: ButtonProps = $props();

	const context = findFormInputsContext();
	const pending = $derived(restProps.type === 'submit' && Boolean(context?.props.form.pending));
</script>

<Button variant={variant ?? (restProps.type === 'submit' ? 'filled' : 'light')} loading={loading ?? pending} {...restProps} />
