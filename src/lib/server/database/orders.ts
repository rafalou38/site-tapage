import { ObjectId, type Document } from 'mongodb';
import type { ShopOrder } from '../../product';
import { getDatabase } from './client';
import { fulfillShopStock, releaseShopStock, reserveShopStock } from './stocks';

interface OrderDocument extends Document, Omit<ShopOrder, 'id'> {
	_id: ObjectId;
}

export async function createShopOrder(
	order: Omit<ShopOrder, 'id' | 'createdAt' | 'type' | 'unitPriceCents' | 'totalPriceCents'> & {
		unitPriceCents: number;
		allowPreorder: boolean;
	}
): Promise<ShopOrder | null> {
	const database = await getDatabase();
	const type = await reserveShopStock(
		order.productPath,
		order.group,
		order.variant,
		order.quantity,
		order.allowPreorder
	);
	if (!type) return null;

	const document: OrderDocument = {
		_id: new ObjectId(),
		productPath: order.productPath,
		productName: order.productName,
		group: order.group,
		variant: order.variant,
		quantity: order.quantity,
		unitPriceCents: order.unitPriceCents,
		totalPriceCents: order.unitPriceCents * order.quantity,
		type,
		status: 'pending',
		userUid: order.userUid,
		userName: order.userName,
		userEmail: order.userEmail,
		createdAt: new Date()
	};

	try {
		await database.collection<OrderDocument>('orders').insertOne(document);
	} catch (cause) {
		try {
			await releaseShopStock(order.productPath, order.variant, order.quantity, type);
		} catch (rollbackCause) {
			throw new AggregateError(
				[cause, rollbackCause],
				'Order creation failed and the stock reservation could not be released.'
			);
		}
		throw cause;
	}

	const { _id, ...savedOrder } = document;
	return { ...savedOrder, id: _id.toHexString() };
}

export interface ShopOrderFilters {
	group?: string;
	product?: string;
	path?: string;
	user?: string;
	status?: 'pending' | 'delivered';
	type?: 'order' | 'preorder';
}

export async function getShopOrders(
	groups: string[] | null,
	filters: ShopOrderFilters = {}
): Promise<ShopOrder[]> {
	const database = await getDatabase();
	const filter: Document = groups === null ? {} : { group: { $in: groups } };
	if (filters.group) filter.group = filters.group;
	if (filters.path) filter.productPath = { $regex: escapeRegex(filters.path), $options: 'i' };
	if (filters.product) {
		filter.productName = { $regex: escapeRegex(filters.product), $options: 'i' };
	}
	if (filters.user) {
		const userRegex = { $regex: escapeRegex(filters.user), $options: 'i' };
		filter.$or = [{ userName: userRegex }, { userEmail: userRegex }, { userUid: userRegex }];
	}
	if (filters.type) filter.type = filters.type;
	if (filters.status === 'delivered') {
		filter.status = 'delivered';
	} else if (filters.status === 'pending') {
		filter.status = { $in: [null, 'pending', 'processing', 'deleting'] };
	}
	const documents = await database
		.collection<OrderDocument>('orders')
		.find(filter)
		.sort({ createdAt: -1 })
		.limit(500)
		.toArray();

	return documents.map(({ _id, ...order }) => ({
		...order,
		status: order.status ?? 'pending',
		id: _id.toHexString()
	}));
}

export async function getShopOrdersForUser(userUid: string): Promise<ShopOrder[]> {
	const database = await getDatabase();
	const documents = await database
		.collection<OrderDocument>('orders')
		.find({ userUid })
		.sort({ createdAt: -1 })
		.limit(200)
		.toArray();

	return documents.map(({ _id, ...order }) => ({
		...order,
		status: order.status ?? 'pending',
		id: _id.toHexString()
	}));
}

export async function getShopOrdersForProduct(productPath: string): Promise<ShopOrder[]> {
	const database = await getDatabase();
	const documents = await database
		.collection<OrderDocument>('orders')
		.find({ productPath })
		.sort({ createdAt: -1 })
		.limit(500)
		.toArray();

	return documents.map(({ _id, ...order }) => ({
		...order,
		status: order.status ?? 'pending',
		id: _id.toHexString()
	}));
}

export async function getShopOrderById(id: string): Promise<ShopOrder | null> {
	const database = await getDatabase();
	const document = await database
		.collection<OrderDocument>('orders')
		.findOne({ _id: new ObjectId(id) });
	if (!document) return null;

	const { _id, ...order } = document;
	return { ...order, status: order.status ?? 'pending', id: _id.toHexString() };
}

function escapeRegex(value: string) {
	return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export async function deliverShopOrder(
	id: string
): Promise<'delivered' | 'already-delivered' | 'stock-unavailable' | 'not-found' | 'busy'> {
	const database = await getDatabase();
	const orders = database.collection<OrderDocument>('orders');
	const orderId = new ObjectId(id);
	const order = await orders.findOneAndUpdate(
		{ _id: orderId, $or: [{ status: 'pending' }, { status: { $exists: false } }] },
		{ $set: { status: 'processing' } },
		{ returnDocument: 'after' }
	);
	if (!order) {
		const order = await orders.findOne({ _id: orderId }, { projection: { status: 1 } });
		if (!order) return 'not-found';
		return order.status === 'delivered' ? 'already-delivered' : 'busy';
	}

	let stockUpdated = false;
	try {
		stockUpdated = await fulfillShopStock(
			order.productPath,
			order.variant,
			order.quantity,
			order.type
		);
		if (!stockUpdated) {
			await orders.updateOne(
				{ _id: orderId, status: 'processing' },
				{ $set: { status: 'pending' } }
			);
			return 'stock-unavailable';
		}

		const finalized = await orders.updateOne(
			{ _id: orderId, status: 'processing' },
			{ $set: { status: 'delivered', deliveredAt: new Date() } }
		);
		if (finalized.matchedCount !== 1) {
			throw new Error(`Could not finalize delivery for order ${id}.`);
		}
		return 'delivered';
	} catch (cause) {
		if (!stockUpdated) {
			await orders.updateOne(
				{ _id: orderId, status: 'processing' },
				{ $set: { status: 'pending' } }
			);
		}
		throw cause;
	}
}

export async function deleteShopOrder(id: string): Promise<'deleted' | 'not-found' | 'busy'> {
	const database = await getDatabase();
	const orders = database.collection<OrderDocument>('orders');
	const orderId = new ObjectId(id);
	const order = await orders.findOneAndUpdate(
		{ _id: orderId, $or: [{ status: 'pending' }, { status: { $exists: false } }] },
		{ $set: { status: 'deleting' } },
		{ returnDocument: 'after' }
	);
	if (!order) {
		const existing = await orders.findOne({ _id: orderId }, { projection: { status: 1 } });
		if (!existing) return 'not-found';
		if (existing.status === 'delivered') {
			await orders.deleteOne({ _id: orderId, status: 'delivered' });
			return 'deleted';
		}
		return 'busy';
	}

	try {
		await releaseShopStock(order.productPath, order.variant, order.quantity, order.type);
		await orders.deleteOne({ _id: orderId, status: 'deleting' });
		return 'deleted';
	} catch (cause) {
		await orders.updateOne({ _id: orderId, status: 'deleting' }, { $set: { status: 'pending' } });
		throw cause;
	}
}

export async function hasShopOrdersForProduct(productPath: string): Promise<boolean> {
	const database = await getDatabase();
	return (
		(await database
			.collection<OrderDocument>('orders')
			.findOne({ productPath }, { projection: { _id: 1 } })) !== null
	);
}

export async function getShopOrderVariants(productPath: string): Promise<string[]> {
	const database = await getDatabase();
	const variants = await database
		.collection<OrderDocument>('orders')
		.distinct('variant', { productPath });
	return variants.filter((variant): variant is string => typeof variant === 'string');
}
