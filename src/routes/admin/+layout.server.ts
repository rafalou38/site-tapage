import { error } from '@sveltejs/kit';
import type { LayoutServerLoad } from './$types';
import { getUserAccess } from '#lib/server/database.ts';

export const load: LayoutServerLoad = async ({ locals }) => {
	const uid = locals.user?.uid;
	if (!uid) error(403, 'Accès réservé à l’équipe de gestion.');
	const access = await getUserAccess(uid);
	const roles = access?.roles ?? [];
	if (!roles.some((role) => ['admin', 'manager', 'seller'].includes(role))) {
		error(403, 'Accès réservé à l’équipe de gestion.');
	}
	return { roles };
};
