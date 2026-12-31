import { error, json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { isUserAdmin, searchUsersToManage } from '#lib/server/database.ts';

export const GET: RequestHandler = async ({ locals, url }) => {
	const user = locals.user;
	if (!user?.roles.includes('admin') || !(await isUserAdmin(user.uid))) {
		error(403, 'Accès réservé aux administrateurs.');
	}

	const query = url.searchParams.get('q')?.trim() ?? '';
	if (query.length < 2) return json({ users: [] });
	if (query.length > 100) error(400, 'La recherche est trop longue.');

	const users = await searchUsersToManage(query);
	return json({
		users: users.map(({ uid, firstName, lastName, email }) => ({
			uid,
			firstName,
			lastName,
			email
		}))
	});
};
