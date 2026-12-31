import type { Document } from 'mongodb';
import { getDatabase } from './client';
import type { GroupProfile } from '../../product';

interface GroupDocument extends Document, GroupProfile {
	_id: string;
	updatedAt?: Date;
}

export async function getGroupProfiles(names: string[]): Promise<GroupProfile[]> {
	if (names.length === 0) return [];

	const database = await getDatabase();
	const documents = await database
		.collection<GroupDocument>('groups')
		.find({ _id: { $in: names } })
		.toArray();
	const profiles = new Map(
		documents.map(({ _id, logo, color }) => [
			_id,
			{ name: _id, logo: logo ?? null, color: color ?? null }
		])
	);

	return names.map((name) => profiles.get(name) ?? { name, logo: null, color: null });
}

export async function saveGroupProfile(
	name: string,
	profile: Pick<GroupProfile, 'logo' | 'color'>
): Promise<void> {
	const database = await getDatabase();
	await database
		.collection<GroupDocument>('groups')
		.updateOne(
			{ _id: name },
			{ $set: { name, ...profile, updatedAt: new Date() } },
			{ upsert: true }
		);
}

export async function createGroup(name: string): Promise<boolean> {
	const database = await getDatabase();
	try {
		await database.collection<GroupDocument>('groups').insertOne({
			_id: name,
			name,
			logo: null,
			color: null,
			updatedAt: new Date()
		});
		return true;
	} catch (cause) {
		if (typeof cause === 'object' && cause !== null && 'code' in cause && cause.code === 11000) {
			return false;
		}
		throw cause;
	}
}
