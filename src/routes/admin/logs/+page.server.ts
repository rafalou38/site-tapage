import { error } from '@sveltejs/kit';
import type { PageServerLoad } from './$types';
import { getAllGroups, getAuditEvents, getUserAccess } from '#lib/server/database.ts';

export const load: PageServerLoad = async ({ locals, url }) => {
	const uid = locals.user?.uid;
	if (!uid) error(403, 'Accès réservé à l’équipe de gestion.');

	const [user, allGroups] = await Promise.all([getUserAccess(uid), getAllGroups()]);
	if (!user || (!user.roles.includes('admin') && !user.roles.includes('manager'))) {
		error(403, 'Accès réservé aux admins et aux managers.');
	}

	const groups = user.roles.includes('admin')
		? null
		: user.groups.filter((group) => allGroups.includes(group));
	const productPath = url.searchParams.get('product')?.trim() || undefined;
	if (productPath && productPath.length > 500) error(400, 'Chemin de produit invalide.');

	return {
		events: await getAuditEvents(groups, productPath),
		productPath
	};
};
