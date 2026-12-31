import { error } from '@sveltejs/kit';
import type { PageServerLoad } from './$types';
import {
	getAllGroups,
	getGroupProfiles,
	getShopOrders,
	getUserAccess
} from '#lib/server/database.ts';

export const load: PageServerLoad = async ({ locals }) => {
	const uid = locals.user?.uid;
	if (!uid) error(403, 'Accès réservé à l’équipe de gestion.');

	const [user, allGroups] = await Promise.all([getUserAccess(uid), getAllGroups()]);
	if (!user || (!user.roles.includes('admin') && !user.roles.includes('manager'))) {
		error(403, 'Accès réservé aux admins et aux managers.');
	}

	const groups = user.roles.includes('admin')
		? null
		: user.groups.filter((group) => allGroups.includes(group));
	const visibleGroups = groups ?? allGroups;
	const [orders, profiles] = await Promise.all([
		getShopOrders(groups),
		getGroupProfiles(visibleGroups)
	]);
	return {
		orders,
		groupColors: Object.fromEntries(profiles.map((profile) => [profile.name, profile.color]))
	};
};
