import { ObjectId, type Document } from 'mongodb';
import { getDatabase } from './client';
import type { AuditEvent } from '../../product';

interface AuditDocument extends Document, Omit<AuditEvent, 'id'> {
	_id?: ObjectId;
}

type AuditEventInput = Omit<AuditEvent, 'id' | 'createdAt'>;

export async function recordAuditEvent(event: AuditEventInput): Promise<void> {
	const database = await getDatabase();
	await database.collection<AuditDocument>('logs').insertOne({
		...event,
		createdAt: new Date()
	});
}

export async function getAuditEvents(
	groups: string[] | null,
	filters: {
		productPath?: string;
		event?: AuditEvent['event'];
		group?: string;
		target?: string;
		actor?: string;
	} = {}
): Promise<AuditEvent[]> {
	const database = await getDatabase();
	const filter: Document = {};
	if (groups !== null) filter.group = { $in: groups };
	if (filters.group) filter.group = filters.group;
	if (filters.productPath) filter.productPath = filters.productPath;
	if (filters.event) filter.event = filters.event;
	if (filters.target) {
		const targetRegex = { $regex: escapeRegex(filters.target), $options: 'i' };
		filter.$or = [
			{ productName: targetRegex },
			{ productPath: targetRegex },
			{ orderId: targetRegex },
			{ userName: targetRegex },
			{ userEmail: targetRegex },
			{ userUid: targetRegex }
		];
	}
	if (filters.actor) {
		const actorRegex = { $regex: escapeRegex(filters.actor), $options: 'i' };
		filter.$and = [
			{
				$or: [{ actorName: actorRegex }, { actorUid: actorRegex }]
			}
		];
	}

	const documents = await database
		.collection<AuditDocument>('logs')
		.find(filter)
		.sort({ createdAt: -1 })
		.limit(200)
		.toArray();

	return documents.map(({ _id, ...event }) => {
		if (!_id) throw new Error('Audit event is missing its MongoDB identifier.');
		return { ...event, id: _id.toHexString() };
	});
}

function escapeRegex(value: string) {
	return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}
