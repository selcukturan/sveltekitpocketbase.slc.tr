<script lang="ts">
	import { appName, appLogo } from '#lib/app/settings.js';
	import { ThemeToggle } from '#lib/components/ui/theme-toggle/index.js';
	import { LangToggle } from '#lib/components/ui/lang-toggle/index.js';
	import { config } from '#lib/app/config.js';
	import { features } from '#lib/app/features.js';
	import { t } from '#lib/app/localization/index.js';
	import { resolve } from '$app/paths';
	import { fromAction } from 'svelte/attachments';
	import { enhance, applyAction } from '$app/forms';
	import { Icon } from '#lib/components/icons/index.js';

	// Giriş: geniş ekranda solda marka paneli (öne çıkan üç bölüm, illüstrasyon), sağda form kartı; dar ekranda yalnızca form.
	// Form action'a (+page.server.ts) enhance ile gönderilir. Başarıda sunucu /app'e yönlendirir; goto değil tam sayfa
	// yüklemesi yapılır (önceki kullanıcının tarayıcıdaki sorguları kalmaz). Hatada form.message formda gösterilir.
	let { form } = $props();

	const highlights = features.filter((f) => ['settings.acl.permissions', 'data_table.demos.basic', 'developments.components.notifications'].includes(f.key));

	// Demo bilgileri hazır gelir (canlı demo; kendi uygulamanızda kaldırın)
	let email = $state('demo@slc.tr');
	let password = $state('SLc1234567');
	// Gönderilirken düğme kilitlenir. Girişten sonra geri tuşuyla sayfa tarayıcı belleğinden dönerse (bfcache) kilit kalkar.
	let submitting = $state(false);

	const onSubmit: Parameters<typeof enhance>[1] = () => {
		submitting = true;
		return async ({ result }) => {
			// Başarı: tam sayfa yüklemesi (bkz. yukarı)
			if (result.type === 'redirect') return location.assign(result.location);
			submitting = false;
			// fail(): form.message; beklenmedik hata: hata sayfası
			await applyAction(result);
		};
	};

	const inputClass =
		'border-line-strong bg-input text-fg placeholder:text-fg-subtle hover:border-fg/30 focus-visible:border-accent h-11 w-full rounded-lg border px-3 text-base sm:text-sm';
</script>

<svelte:window onpageshow={() => (submitting = false)} />

<svelte:head>
	<title>{`${t('login_page_title')} - ${appName()}`}</title>
	<meta name="description" content={`${t('login_page_title')} - ${appName()}`} />
</svelte:head>

<!-- body overflow: hidden (uygulama iskeleti için); sayfa kendi içinde kayar -->
<div class="bg-canvas grid min-h-dvh lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]">
	<!-- Marka paneli (≥ 1140 px) -->
	<aside class="bg-chrome relative hidden flex-col overflow-hidden border-r p-10 lg:flex">
		<div class="from-accent-glow pointer-events-none absolute -top-40 -left-40 size-128 rounded-full bg-radial to-transparent blur-2xl" aria-hidden="true"></div>

		<a href={resolve('/(site)')} class="relative flex items-center gap-3 self-start">
			<img class="size-10 select-none" src={appLogo()} alt="" />
			<span class="text-fg font-semibold">{appName()}</span>
		</a>

		<div class="relative my-auto flex flex-col gap-8 py-10">
			<div>
				<h1 class="text-fg text-3xl font-bold tracking-tight xl:text-4xl">{t('login_page_welcome_message')}</h1>
				<p class="text-fg-muted mt-3 max-w-md">{t('login_brand_desc')}</p>
			</div>
			<ul class="flex flex-col gap-4">
				{#each highlights as f (f.key)}
					<li class="flex items-center gap-3">
						<span class="{f.tone} inline-flex size-9 shrink-0 items-center justify-center rounded-lg" aria-hidden="true"><Icon name={f.icon} size={18} /></span>
						<span class="text-fg text-sm font-medium">{t(f.title)}</span>
					</li>
				{/each}
			</ul>
			<img class="max-w-md select-none xl:max-w-lg" alt="" src="/images/ui/illustrations/illustration_dashboard.png" />
		</div>

		<p class="text-fg-subtle relative text-xs tabular-nums">{config.version}</p>
	</aside>

	<!-- Form -->
	<main class="flex min-h-dvh flex-col p-4 sm:p-6">
		<div class="flex items-center justify-between">
			<a href={resolve('/(site)')} class="text-fg-muted hover:text-fg inline-flex items-center gap-1 text-sm">
				<Icon name="chevron_left" size={16} />
				{t('login_back_home')}
			</a>
			<div class="flex items-center gap-1">
				<ThemeToggle />
				<LangToggle />
			</div>
		</div>

		<div class="flex flex-1 items-center justify-center py-8">
			<div class="slc-card w-full max-w-sm p-6 sm:p-8">
				<img class="mb-6 size-10 select-none lg:hidden" src={appLogo()} alt={appName()} />
				<h2 class="text-fg text-2xl font-bold tracking-tight">{t('login_title')}</h2>
				<p class="text-fg-muted mt-1 text-sm">{t('login_subtitle')}</p>

				<p class="border-info-line bg-info-soft text-info-text mt-5 flex gap-2 rounded-lg border p-3 text-xs">
					<Icon name="info" size={16} class="mt-px" />
					<span>{t('login_demo_hint')}</span>
				</p>

				<!-- action açık: adres çubuğunda başka bir yol kalsa da (ileri/geri, istemci yönlendirmesi) form /login'e gider -->
				<form method="POST" action={resolve('/(auth)/login')} class="mt-5 flex flex-col gap-4" {@attach fromAction(enhance, () => onSubmit)}>
					<label class="flex flex-col gap-1.5">
						<span class="text-fg text-sm font-medium select-none">{t('login_page_email_label')}</span>
						<input name="email" type="email" required bind:value={email} autocomplete="username" class={inputClass} />
					</label>

					<label class="flex flex-col gap-1.5">
						<span class="text-fg text-sm font-medium select-none">{t('login_page_password_label')}</span>
						<input name="password" type="password" required bind:value={password} autocomplete="current-password" class={inputClass} />
					</label>

					<!-- Sunucudan dönen hata (fail: doğrulama, hatalı e-posta/şifre): çeviri anahtarı -->
					{#if form?.message}
						<p role="alert" class="border-danger-line bg-danger-soft text-danger-text flex items-center gap-2 rounded-lg border p-3 text-sm">
							<Icon name="circle_x" size={16} />{t(form.message, undefined, form.message)}
						</p>
					{/if}

					<button type="submit" class="slc-btn-primary mt-2 h-11 w-full" disabled={submitting}>
						<Icon name={submitting ? 'loader' : 'user'} size={18} class={submitting ? 'animate-spin' : ''} />
						{t('login_page_submit_button')}
					</button>
				</form>
			</div>
		</div>

		<p class="text-fg-subtle text-center text-xs tabular-nums lg:hidden">{`${appName()} · ${config.version}`}</p>
	</main>
</div>
