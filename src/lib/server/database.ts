import { env } from 'node:process';
import { MongoClient, type Document } from 'mongodb';
import type { AuthenticatedUser } from './auth';

interface UserDocument extends Document, AuthenticatedUser {
	_id: string;
	createdAt: Date;
	updatedAt: Date;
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

export async function upsertUser(user: AuthenticatedUser): Promise<void> {
	const client = await getMongoClient();
	const database = client.db(env.MONGODB_DB_NAME || 'tapage');
	const users = database.collection<UserDocument>('users');
	const now = new Date();

	await users.updateOne(
		{ _id: user.uid },
		{
			$set: {
				firstName: user.firstName,
				lastName: user.lastName,
				email: user.email,
				updatedAt: now
			},
			$setOnInsert: {
				uid: user.uid,
				createdAt: now
			}
		},
		{ upsert: true }
	);
}
