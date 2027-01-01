import { error, fail, redirect } from '@sveltejs/kit';
import type { Actions, PageServerLoad } from './$types';
import {
	addManagedUserRole,
	getAllGroups,
	getGroupProfiles,
	getUserAccess,
	getUserByUid,
	getUsersByRoles,
	isUserAdmin,
	recordAuditEvent,
	replaceManagedUserAccess
} from '#lib/server/database.ts';

const managedRoles = ['admin', 'manager', 'seller'] as const;
type ManagedRole = (typeof managedRoles)[number];

interface UserManagementAccess {
	uid: string;
	firstName: string;
	lastName: string;
	isAdmin: boolean;
	groups: string[];
}

function isManagedRole(role: string): role is ManagedRole {
	return managedRoles.includes(role as ManagedRole);
}

async function requireUserManagementAccess(
	user: App.Locals['user']
): Promise<UserManagementAccess> {
	if (!user) error(403, 'Accès réservé à l’équipe de gestion.');
	const currentAccess = await getUserAccess(user.uid);
	const isAdmin = currentAccess?.roles.includes('admin') ?? false;
	const isManager = currentAccess?.roles.includes('manager') ?? false;
	if (!currentAccess || (!isAdmin && !isManager)) {
		error(403, 'Accès réservé aux admins et aux managers.');
	}

	return {
		uid: user.uid,
		firstName: user.firstName,
		lastName: user.lastName,
		isAdmin,
		groups: currentAccess.groups
	};
}

function hasOnlyAllowedGroups(groups: string[], allowedGroups: Set<string>) {
	return groups.every((group) => allowedGroups.has(group));
}

export const load: PageServerLoad = async ({ locals }) => {
	const access = await requireUserManagementAccess(locals.user);
	const allGroups = await getAllGroups();
	const groups = access.isAdmin
		? allGroups
		: access.groups.filter((group) => allGroups.includes(group));
	const allowedGroups = new Set(groups);
	const [allManagedUsers, profiles] = await Promise.all([
		getUsersByRoles([...managedRoles]),
		getGroupProfiles(groups)
	]);
	const users = access.isAdmin
		? allManagedUsers
		: allManagedUsers.filter(
				(user) =>
					!user.roles.includes('admin') &&
					user.groups.length > 0 &&
					user.groups.some((group) => allowedGroups.has(group)) &&
					hasOnlyAllowedGroups(user.groups, allowedGroups)
			);

	return {
		users,
		groups,
		isAdmin: access.isAdmin,
		currentUserUid: access.uid,
		groupColors: Object.fromEntries(profiles.map((profile) => [profile.name, profile.color]))
	};
};

export const actions: Actions = {
	saveAccess: async ({ request, locals }) => {
		const access = await requireUserManagementAccess(locals.user);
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

		if (!access.isAdmin && selectedRoleStrings.includes('admin')) {
			error(403, 'Seuls les administrateurs peuvent attribuer le rôle admin.');
		}

		const existingUser = await getUserByUid(uid);
		if (!existingUser) return fail(404, { message: 'Cet utilisateur est introuvable.' });
		if (
			!access.isAdmin &&
			(existingUser.roles.includes('admin') ||
				existingUser.groups.length === 0 ||
				!existingUser.groups.some((group) => access.groups.includes(group)) ||
				!hasOnlyAllowedGroups(existingUser.groups, new Set(access.groups)))
		) {
			error(403, 'Vous ne pouvez gérer que les utilisateurs de vos groupes.');
		}

		const submittedGroups = [
			...new Set(selectedGroups.filter((group): group is string => typeof group === 'string'))
		];
		const availableGroups = access.isAdmin ? new Set(await getAllGroups()) : new Set(access.groups);
		if (!hasOnlyAllowedGroups(submittedGroups, availableGroups)) {
			error(403, 'Vous ne pouvez attribuer que les groupes auxquels vous avez accès.');
		}

		const preserveAdmin =
			access.isAdmin && uid === access.uid && existingUser.roles.includes('admin');
		const preserveManager =
			!access.isAdmin && uid === access.uid && existingUser.roles.includes('manager');
		if (preserveManager && !selectedRoleStrings.includes('manager')) {
			return fail(400, { message: 'Vous ne pouvez pas retirer votre propre rôle de manager.' });
		}

		const effectiveRoles = [
			...new Set([
				...selectedRoleStrings,
				...(preserveAdmin ? ['admin'] : []),
				...(preserveManager ? ['manager'] : [])
			])
		].sort();
		const groups = preserveManager ? existingUser.groups : submittedGroups;
		if (
			effectiveRoles.some((role) => role === 'manager' || role === 'seller') &&
			groups.length === 0
		) {
			return fail(400, {
				message: 'Un manager ou un vendeur doit être affecté à au moins un groupe.'
			});
		}

		const previousManagedRoles = existingUser.roles.filter(isManagedRole).sort();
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
			selectedRoleStrings,
			groups,
			preserveAdmin,
			preserveManager
		);
		if (!updated) return fail(404, { message: 'Cet utilisateur est introuvable.' });
		if (Object.keys(changes).length > 0) {
			await recordAuditEvent({
				event: 'user.access.updated',
				userUid: existingUser.uid,
				userName: `${existingUser.firstName} ${existingUser.lastName}`.trim(),
				userEmail: existingUser.email,
				actorUid: access.uid,
				actorName: `${access.firstName} ${access.lastName}`.trim(),
				changes
			});
		}

		redirect(303, '/admin/users');
	},

	addUser: async ({ request, locals }) => {
		const access = await requireUserManagementAccess(locals.user);
		const formData = await request.formData();
		const uid = formData.get('uid');
		const role = formData.get('role');
		const selectedGroups = formData.getAll('groups');

		if (
			typeof uid !== 'string' ||
			!uid ||
			typeof role !== 'string' ||
			!isManagedRole(role) ||
			selectedGroups.some((group) => typeof group !== 'string')
		) {
			return fail(400, { message: 'Sélectionnez un utilisateur, un rôle et des groupes valides.' });
		}
		if (!access.isAdmin && role === 'admin') {
			error(403, 'Seuls les administrateurs peuvent créer des administrateurs.');
		}

		const groups = [
			...new Set(selectedGroups.filter((group): group is string => typeof group === 'string'))
		];
		const availableGroups = access.isAdmin ? new Set(await getAllGroups()) : new Set(access.groups);
		if (!hasOnlyAllowedGroups(groups, availableGroups)) {
			error(403, 'Vous ne pouvez attribuer que les groupes auxquels vous avez accès.');
		}
		if (role !== 'admin' && groups.length === 0) {
			return fail(400, {
				message: 'Un manager ou un vendeur doit être affecté à au moins un groupe.'
			});
		}

		const existingUser = await getUserByUid(uid);
		if (!existingUser) return fail(404, { message: 'Cet utilisateur est introuvable.' });
		if (!access.isAdmin && !hasOnlyAllowedGroups(existingUser.groups, availableGroups)) {
			error(403, 'Vous ne pouvez affecter un rôle qu’à un utilisateur de vos groupes.');
		}
		const added = await addManagedUserRole(uid, role, groups);
		if (!added) {
			return fail(409, { message: 'Cet utilisateur possède déjà un rôle d’administration.' });
		}
		await recordAuditEvent({
			event: 'user.added',
			userUid: existingUser.uid,
			userName: `${existingUser.firstName} ${existingUser.lastName}`.trim(),
			userEmail: existingUser.email,
			actorUid: access.uid,
			actorName: `${access.firstName} ${access.lastName}`.trim(),
			changes: {
				roles: {
					before: existingUser.roles.filter(isManagedRole),
					after: [...existingUser.roles.filter(isManagedRole), role].sort()
				},
				groups: { before: existingUser.groups, after: groups }
			}
		});

		redirect(303, '/admin/users');
	}
};
