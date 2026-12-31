import { redirect } from '@sveltejs/kit';
import type { PageServerLoad } from './$types';
import { getGroupProfiles, getShopOrdersForUser } from '#lib/server/database.ts';

export const load: PageServerLoad = async ({ locals }) => {
	if (!locals.user) {
		redirect(302, `/`);
	}

	const orders = await getShopOrdersForUser(locals.user.uid);
	const profiles = await getGroupProfiles([...new Set(orders.map((order) => order.group))]);
	return {
		user: locals.user,
		orders,
		groupColors: Object.fromEntries(profiles.map((profile) => [profile.name, profile.color]))
	};
};
