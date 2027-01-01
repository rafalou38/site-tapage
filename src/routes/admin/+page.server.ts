import { redirect } from '@sveltejs/kit';
import type { PageServerLoad } from './$types';
import { isUserAdmin } from '#lib/server/database.ts';

export const load: PageServerLoad = async ({ locals }) => {
	if (!locals.user || !(await isUserAdmin(locals.user.uid))) {
		// const redirectTo = encodeURIComponent(url.pathname + url.search);
		redirect(302, `/`);
	}

	return {
		user: locals.user
	};
};
