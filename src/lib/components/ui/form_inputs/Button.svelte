<script lang="ts">
	import { Button } from '#lib/components/ui/inputs/index.js';
	import type { ButtonProps } from '#lib/components/ui/inputs/type.js';

	// Gönder düğmesi formun ana eylemi: varsayılan dolu marka düğmesi (parlak turuncu, koyu yazı)
	let { variant, ...restProps }: ButtonProps = $props();
</script>

<Button variant={variant ?? (restProps.type === 'submit' ? 'filled' : 'light')} {...restProps} />
