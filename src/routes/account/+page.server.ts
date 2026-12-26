import { redirect } from '@sveltejs/kit';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = ({ locals, url }) => {
	if (!locals.user) {
		// const redirectTo = encodeURIComponent(url.pathname + url.search);
		redirect(302, `/`);
	}

	return {
		user: locals.user
	};
};