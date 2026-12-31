import { env } from 'node:process';
import { MongoClient, type Db } from 'mongodb';

let clientPromise: Promise<MongoClient> | undefined;

// Clear a failed connection so the next request can retry.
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

export async function getDatabase(): Promise<Db> {
	const client = await getMongoClient();
	return client.db(env.MONGODB_DB_NAME || 'tapage');
}
