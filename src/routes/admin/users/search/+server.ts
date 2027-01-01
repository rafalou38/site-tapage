import { error, json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { getUserAccess, searchUsersToManage } from '#lib/server/database.ts';

export const GET: RequestHandler = async ({ locals, url }) => {
	const user = locals.user;
	if (!user) error(403, 'Accès réservé à l’équipe de gestion.');
	const access = await getUserAccess(user.uid);
	const isAdmin = access?.roles.includes('admin') ?? false;
	if (!access || (!isAdmin && !access.roles.includes('manager'))) {
		error(403, 'Accès réservé aux admins et aux managers.');
	}

	const query = url.searchParams.get('q')?.trim() ?? '';
	if (query.length < 2) return json({ users: [] });
	if (query.length > 100) error(400, 'La recherche est trop longue.');

	const users = await searchUsersToManage(query, isAdmin ? null : access.groups);
	return json({
		users: users.map(({ uid, firstName, lastName, email }) => ({
			uid,
			firstName,
			lastName,
			email
		}))
	});
};
