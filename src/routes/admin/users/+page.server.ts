import { error, fail, redirect } from '@sveltejs/kit';
import type { Actions, PageServerLoad } from './$types';
import {
	addManagedUserRole,
	getAllGroups,
	getGroupProfiles,
	getUserByUid,
	getUsersByRoles,
	isUserAdmin,
	recordAuditEvent,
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
	const profiles = await getGroupProfiles(groups);
	const groupColors = Object.fromEntries(profiles.map((profile) => [profile.name, profile.color]));

	return { users, groups, groupColors, currentAdminUid: admin.uid };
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

		const existingUser = await getUserByUid(uid);
		if (!existingUser) return fail(404, { message: 'Cet utilisateur est introuvable.' });

		const effectiveRoles = [
			...new Set([
				...selectedRoleStrings,
				...(uid === admin.uid && existingUser.roles.includes('admin') ? ['admin'] : [])
			])
		].sort();
		const previousManagedRoles = existingUser.roles.filter((role) => isManagedRole(role)).sort();
		const changes: Record<string, { before: unknown; after: unknown }> = {};
		if (JSON.stringify(previousManagedRoles) !== JSON.stringify(effectiveRoles)) {
			changes.roles = { before: previousManagedRoles, after: effectiveRoles };
		}
		const previousGroups = [...existingUser.groups].sort();
		const nextGroups = [...groups].sort();
		if (JSON.stringify(previousGroups) !== JSON.stringify(nextGroups)) {
			changes.groups = { before: previousGroups, after: nextGroups };
		}

		const updated = await replaceManagedUserAccess(
			uid,
			[...new Set(selectedRoleStrings)],
			groups,
			uid === admin.uid
		);
		if (!updated) return fail(404, { message: 'Cet utilisateur est introuvable.' });
		if (Object.keys(changes).length > 0) {
			await recordAuditEvent({
				event: 'user.access.updated',
				userUid: existingUser.uid,
				userName: `${existingUser.firstName} ${existingUser.lastName}`.trim(),
				userEmail: existingUser.email,
				actorUid: admin.uid,
				actorName: `${admin.firstName} ${admin.lastName}`.trim(),
				changes
			});
		}

		redirect(303, '/admin/users');
	},

	addUser: async ({ request, locals }) => {
		const admin = await requireAdmin(locals.user);
		const formData = await request.formData();
		const uid = formData.get('uid');
		const role = formData.get('role');

		if (typeof uid !== 'string' || !uid || typeof role !== 'string' || !isManagedRole(role)) {
			return fail(400, { message: 'Sélectionnez un utilisateur et un rôle valides.' });
		}

		const existingUser = await getUserByUid(uid);
		if (!existingUser) return fail(404, { message: 'Cet utilisateur est introuvable.' });
		const added = await addManagedUserRole(uid, role);
		if (!added) {
			return fail(409, { message: 'Cet utilisateur possède déjà un rôle d’administration.' });
		}
		await recordAuditEvent({
			event: 'user.added',
			userUid: existingUser.uid,
			userName: `${existingUser.firstName} ${existingUser.lastName}`.trim(),
			userEmail: existingUser.email,
			actorUid: admin.uid,
			actorName: `${admin.firstName} ${admin.lastName}`.trim(),
			changes: {
				roles: {
					before: existingUser.roles.filter((existingRole) => isManagedRole(existingRole)),
					after: [
						...existingUser.roles.filter((existingRole) => isManagedRole(existingRole)),
						role
					].sort()
				}
			}
		});

		redirect(303, '/admin/users');
	}
};
