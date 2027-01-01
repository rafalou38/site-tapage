import { getDatabase } from './client';
import type { AuthenticatedUser } from '../auth';
import type { Document } from 'mongodb';

const DEFAULT_ADMIN_UID = 'rafael.martinez';

interface UserDocument extends Document, AuthenticatedUser {
	_id: string;
	createdAt: Date;
	updatedAt: Date;
}

// Refreshes profile fields while preserving existing roles and groups.
export async function upsertUser(
	user: Omit<AuthenticatedUser, 'roles' | 'groups'>
): Promise<AuthenticatedUser> {
	const database = await getDatabase();
	const users = database.collection<UserDocument>('users');
	const now = new Date();

	const savedUser = await users.findOneAndUpdate(
		{ _id: user.uid },
		[
			{
				$set: {
					uid: user.uid,
					firstName: user.firstName,
					lastName: user.lastName,
					email: user.email,
					updatedAt: now,
					createdAt: { $ifNull: ['$createdAt', now] },
					roles: {
						$setUnion: [
							{ $ifNull: ['$roles', []] },
							// { $cond: [{ $eq: [user.uid, DEFAULT_ADMIN_UID] }, ['admin'], []] }
						]
					},
					groups: { $ifNull: ['$groups', []] }
				}
			}
		],
		{ upsert: true, returnDocument: 'after' }
	);

	if (!savedUser) throw new Error(`Failed to save user ${user.uid}.`);

	return {
		uid: savedUser.uid,
		firstName: savedUser.firstName,
		lastName: savedUser.lastName,
		email: savedUser.email,
		roles: savedUser.roles,
		groups: savedUser.groups
	};
}

export async function getUsersByRoles(roles: string[]): Promise<AuthenticatedUser[]> {
	const database = await getDatabase();
	const users = database.collection<UserDocument>('users');
	const userDocs = await users.find({ roles: { $in: roles } }).toArray();

	return userDocs.map((doc) => ({
		uid: doc.uid,
		firstName: doc.firstName,
		lastName: doc.lastName,
		email: doc.email,
		roles: doc.roles,
		groups: doc.groups
	}));
}

export async function getUserByUid(uid: string): Promise<AuthenticatedUser | null> {
	const database = await getDatabase();
	const user = await database.collection<UserDocument>('users').findOne({ _id: uid });
	if (!user) return null;

	return {
		uid: user.uid,
		firstName: user.firstName,
		lastName: user.lastName,
		email: user.email,
		roles: user.roles ?? [],
		groups: user.groups ?? []
	};
}

// Returns distinct group names currently assigned to users.
export async function getAllGroups(): Promise<string[]> {
	const database = await getDatabase();
	const users = database.collection<UserDocument>('users');
	const [userGroups, configuredGroups] = await Promise.all([
		users.distinct('groups'),
		database.collection<Document>('groups').distinct('_id')
	]);

	return [
		...new Set(
			[...userGroups, ...configuredGroups].filter(
				(group): group is string => typeof group === 'string'
			)
		)
	].sort();
}

export async function isUserAdmin(uid: string): Promise<boolean> {
	const database = await getDatabase();
	const users = database.collection<UserDocument>('users');
	return (await users.findOne({ _id: uid, roles: 'admin' }, { projection: { _id: 1 } })) !== null;
}

export async function getUserAccess(
	uid: string
): Promise<Pick<AuthenticatedUser, 'roles' | 'groups'> | null> {
	const database = await getDatabase();
	const user = await database
		.collection<UserDocument>('users')
		.findOne({ _id: uid }, { projection: { roles: 1, groups: 1 } });

	if (!user) return null;
	return { roles: user.roles ?? [], groups: user.groups ?? [] };
}

// Each search term must match a name, email, or UID; users with a managed role are excluded.
export async function searchUsersToManage(
	query: string,
	allowedGroups: string[] | null = null
): Promise<AuthenticatedUser[]> {
	const terms = query.trim().split(/\s+/).filter(Boolean);
	if (terms.length === 0) return [];

	const database = await getDatabase();
	const users = database.collection<UserDocument>('users');
	const filter: Document = {
		roles: { $nin: ['admin', 'manager', 'seller'] },
		$and: terms.map((term) => {
			// Treat user input literally rather than as regular-expression syntax.
			const escapedTerm = term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
			const regex = new RegExp(escapedTerm, 'i');
			return {
				$or: [{ firstName: regex }, { lastName: regex }, { email: regex }, { uid: regex }]
			};
		})
	};
	if (allowedGroups !== null) {
		filter.groups = { $not: { $elemMatch: { $nin: allowedGroups } } };
	}
	const userDocs = await users.find(filter).sort({ lastName: 1, firstName: 1 }).limit(20).toArray();

	return userDocs.map((doc) => ({
		uid: doc.uid,
		firstName: doc.firstName,
		lastName: doc.lastName,
		email: doc.email,
		roles: doc.roles ?? [],
		groups: doc.groups ?? []
	}));
}

// Replaces managed roles and groups while retaining all other roles.
export async function replaceManagedUserAccess(
	uid: string,
	managedRoles: string[],
	groups: string[],
	preserveAdmin = false,
	preserveManager = false
): Promise<boolean> {
	const database = await getDatabase();
	const users = database.collection<UserDocument>('users');
	const existingUser = await users.findOne({ _id: uid });
	if (!existingUser) return false;

	const roles = [
		...(existingUser.roles ?? []).filter(
			(role) => role !== 'admin' && role !== 'manager' && role !== 'seller'
		),
		...new Set([
			...managedRoles,
			...(preserveAdmin ? ['admin'] : []),
			...(preserveManager ? ['manager'] : [])
		])
	];
	const result = await users.updateOne({ _id: uid }, { $set: { roles, groups } });
	return result.matchedCount > 0;
}

// Adds a managed role only if the user has no managed role already.
export async function addManagedUserRole(
	uid: string,
	role: string,
	groups: string[]
): Promise<boolean> {
	const database = await getDatabase();
	const users = database.collection<UserDocument>('users');
	const result = await users.updateOne(
		{ _id: uid, roles: { $nin: ['admin', 'manager', 'seller'] } },
		{ $addToSet: { roles: role }, $set: { groups } }
	);
	return result.matchedCount > 0;
}
