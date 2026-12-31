import { env } from 'node:process';
import { MongoClient, MongoServerError, type Document } from 'mongodb';
import type { AuthenticatedUser } from './auth';
import type { Product, ProductInput } from '../product';

interface UserDocument extends Document, AuthenticatedUser {
	_id: string;
	createdAt: Date;
	updatedAt: Date;
}

interface ProductDocument extends Document, Omit<Product, 'path'> {
	_id: string;
}

let clientPromise: Promise<MongoClient> | undefined;

async function getMongoClient(): Promise<MongoClient> {
	const uri = env.MONGODB_URI;
	if (!uri) throw new Error('MONGODB_URI is not configured.');

	if (clientPromise === undefined) {
		const client = new MongoClient(uri);
		clientPromise = client.connect().catch((cause: unknown) => {
			clientPromise = undefined;
			throw cause;
		});
	}

	return clientPromise;
}

export async function upsertUser(
	user: Omit<AuthenticatedUser, 'roles' | 'groups'>
): Promise<AuthenticatedUser> {
	const client = await getMongoClient();
	const database = client.db(env.MONGODB_DB_NAME || 'tapage');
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
					roles: { $ifNull: ['$roles', []] },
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
	const client = await getMongoClient();
	const database = client.db(env.MONGODB_DB_NAME || 'tapage');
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

export async function getAllGroups(): Promise<string[]> {
	const client = await getMongoClient();
	const database = client.db(env.MONGODB_DB_NAME || 'tapage');
	const users = database.collection<UserDocument>('users');
	const groups: unknown[] = await users.distinct('groups');

	return groups.filter((group): group is string => typeof group === 'string').sort();
}

export async function isUserAdmin(uid: string): Promise<boolean> {
	const client = await getMongoClient();
	const database = client.db(env.MONGODB_DB_NAME || 'tapage');
	const users = database.collection<UserDocument>('users');
	return (await users.findOne({ _id: uid, roles: 'admin' }, { projection: { _id: 1 } })) !== null;
}

export async function getUserAccess(
	uid: string
): Promise<Pick<AuthenticatedUser, 'roles' | 'groups'> | null> {
	const client = await getMongoClient();
	const database = client.db(env.MONGODB_DB_NAME || 'tapage');
	const user = await database
		.collection<UserDocument>('users')
		.findOne({ _id: uid }, { projection: { roles: 1, groups: 1 } });

	if (!user) return null;
	return { roles: user.roles ?? [], groups: user.groups ?? [] };
}

export async function getProductsForGroups(groups: string[] | null): Promise<Product[]> {
	const client = await getMongoClient();
	const database = client.db(env.MONGODB_DB_NAME || 'tapage');
	const products = database.collection<ProductDocument>('products');
	const filter = groups === null ? {} : { group: { $in: groups } };
	const documents = await products.find(filter).sort({ updatedAt: -1 }).toArray();

	return documents.map(({ _id, ...product }) => ({ ...product, path: _id }));
}

export async function getProductByPath(path: string): Promise<Product | null> {
	const client = await getMongoClient();
	const database = client.db(env.MONGODB_DB_NAME || 'tapage');
	const document = await database.collection<ProductDocument>('products').findOne({ _id: path });
	if (!document) return null;

	const { _id, ...product } = document;
	return { ...product, path: _id };
}

export async function insertProduct(product: ProductInput, createdBy: string): Promise<boolean> {
	const client = await getMongoClient();
	const database = client.db(env.MONGODB_DB_NAME || 'tapage');
	const now = new Date();

	try {
		await database.collection<ProductDocument>('products').insertOne({
			_id: product.path,
			group: product.group,
			name: product.name,
			description: product.description,
			variants: product.variants,
			images: product.images,
			createdAt: now,
			updatedAt: now,
			createdBy
		});
		return true;
	} catch (cause) {
		if (cause instanceof MongoServerError && cause.code === 11000) return false;
		throw cause;
	}
}

export async function updateProduct(
	path: string,
	product: Pick<ProductInput, 'name' | 'description' | 'variants' | 'images'>
): Promise<boolean> {
	const client = await getMongoClient();
	const database = client.db(env.MONGODB_DB_NAME || 'tapage');
	const result = await database.collection<ProductDocument>('products').updateOne(
		{ _id: path },
		{
			$set: {
				name: product.name,
				description: product.description,
				variants: product.variants,
				images: product.images,
				updatedAt: new Date()
			}
		}
	);
	return result.matchedCount > 0;
}

export async function deleteProduct(path: string): Promise<boolean> {
	const client = await getMongoClient();
	const database = client.db(env.MONGODB_DB_NAME || 'tapage');
	const result = await database.collection<ProductDocument>('products').deleteOne({ _id: path });
	return result.deletedCount > 0;
}

export async function searchUsersToManage(query: string): Promise<AuthenticatedUser[]> {
	const terms = query.trim().split(/\s+/).filter(Boolean);
	if (terms.length === 0) return [];

	const client = await getMongoClient();
	const database = client.db(env.MONGODB_DB_NAME || 'tapage');
	const users = database.collection<UserDocument>('users');
	const userDocs = await users
		.find({
			roles: { $nin: ['admin', 'manager'] },
			$and: terms.map((term) => {
				const escapedTerm = term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
				const regex = new RegExp(escapedTerm, 'i');
				return {
					$or: [{ firstName: regex }, { lastName: regex }, { email: regex }, { uid: regex }]
				};
			})
		})
		.sort({ lastName: 1, firstName: 1 })
		.limit(20)
		.toArray();

	return userDocs.map((doc) => ({
		uid: doc.uid,
		firstName: doc.firstName,
		lastName: doc.lastName,
		email: doc.email,
		roles: doc.roles ?? [],
		groups: doc.groups ?? []
	}));
}

export async function replaceManagedUserAccess(
	uid: string,
	managedRoles: string[],
	groups: string[],
	preserveAdmin = false
): Promise<boolean> {
	const client = await getMongoClient();
	const database = client.db(env.MONGODB_DB_NAME || 'tapage');
	const users = database.collection<UserDocument>('users');
	const existingUser = await users.findOne({ _id: uid });
	if (!existingUser) return false;

	const roles = [
		...(existingUser.roles ?? []).filter((role) => role !== 'admin' && role !== 'manager'),
		...new Set([...managedRoles, ...(preserveAdmin ? ['admin'] : [])])
	];
	const result = await users.updateOne({ _id: uid }, { $set: { roles, groups } });
	return result.matchedCount > 0;
}

export async function addManagedUserRole(uid: string, role: string): Promise<boolean> {
	const client = await getMongoClient();
	const database = client.db(env.MONGODB_DB_NAME || 'tapage');
	const users = database.collection<UserDocument>('users');
	const result = await users.updateOne(
		{ _id: uid, roles: { $nin: ['admin', 'manager'] } },
		{ $addToSet: { roles: role } }
	);
	return result.matchedCount > 0;
}
