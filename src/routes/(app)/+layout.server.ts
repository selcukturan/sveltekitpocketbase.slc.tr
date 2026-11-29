import { redirect } from '@sveltejs/kit';
import type { LayoutServerLoad } from './$types';
import { getAcl } from '#lib/server/acl.js';
import { getAppSettings } from '#lib/server/settings.js';
import { can } from '#lib/app/acl/access.js';

// Bakım modunu kapatabilenler (ayarları güncelleme izni) uygulamayı kullanmaya devam eder; diğerleri bakım ekranını görür.
const SETTINGS_RESOURCE = 'settings.system.application';

export const load: LayoutServerLoad = async ({ locals }) => {
	if (!locals.user?.id) {
		redirect(302, '/login');
	}

	const settings = await getAppSettings(locals.pb);
	const maintenance = settings.maintenance_mode && !can((await getAcl()).access, SETTINGS_RESOURCE, 'update');

	return { maintenance };
};
