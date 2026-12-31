import { error, fail, redirect } from '@sveltejs/kit';
import type { Actions, PageServerLoad } from './$types';
import {
	addManagedUserRole,
	getAllGroups,
	getUsersByRoles,
	isUserAdmin,
	replaceManagedUserAccess
} from '#lib/server/database.ts';

const managedRoles = ['admin', 'manager'] as const;

type ManagedRole = (typeof managedRoles)[number];

function isManagedRole(role: string): role is ManagedRole {
	return role === 'admin' || role === 'manager';
}

async function requireAdmin(user: App.Locals['user']): Promise<NonNullable<App.Locals['user']>> {
	if (!user?.roles.includes('admin') || !(await isUserAdmin(user.uid))) {
		error(403, 'Accès réservé aux administrateurs.');
	}
	return user;
}

export const load: PageServerLoad = async ({ locals }) => {
	const admin = await requireAdmin(locals.user);

	const [users, groups] = await Promise.all([getUsersByRoles([...managedRoles]), getAllGroups()]);

	return { users, groups, currentAdminUid: admin.uid };
};

export const actions: Actions = {
	saveAccess: async ({ request, locals }) => {
		const admin = await requireAdmin(locals.user);
		const formData = await request.formData();
		const uid = formData.get('uid');
		const selectedRoles = formData.getAll('roles');
		const selectedRoleStrings = selectedRoles.filter(
			(role): role is string => typeof role === 'string'
		);
		const selectedGroups = formData.getAll('groups');

		if (
			typeof uid !== 'string' ||
			!uid ||
			selectedRoleStrings.length !== selectedRoles.length ||
			selectedRoleStrings.some((role) => !isManagedRole(role)) ||
			selectedGroups.some((group) => typeof group !== 'string')
		) {
			return fail(400, { message: 'Les rôles ou les groupes transmis sont invalides.' });
		}

		const groups = [
			...new Set(selectedGroups.filter((group): group is string => typeof group === 'string'))
		];
		const availableGroups = new Set(await getAllGroups());
		if (groups.some((group) => !availableGroups.has(group))) {
			return fail(400, { message: 'Un groupe sélectionné n’existe plus.' });
		}

		const updated = await replaceManagedUserAccess(
			uid,
			[...new Set(selectedRoleStrings)],
			groups,
			uid === admin.uid
		);
		if (!updated) return fail(404, { message: 'Cet utilisateur est introuvable.' });

		redirect(303, '/admin/users');
	},

	addUser: async ({ request, locals }) => {
		await requireAdmin(locals.user);
		const formData = await request.formData();
		const uid = formData.get('uid');
		const role = formData.get('role');

		if (typeof uid !== 'string' || !uid || typeof role !== 'string' || !isManagedRole(role)) {
			return fail(400, { message: 'Sélectionnez un utilisateur et un rôle valides.' });
		}

		const added = await addManagedUserRole(uid, role);
		if (!added) {
			return fail(409, { message: 'Cet utilisateur possède déjà un rôle d’administration.' });
		}

		redirect(303, '/admin/users');
	}
};
