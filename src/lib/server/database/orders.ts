import { ObjectId, type Document } from 'mongodb';
import type { ShopOrder } from '../../product';
import { getDatabase } from './client';
import { releaseShopStock, reserveShopStock } from './stocks';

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

export async function getShopOrders(groups: string[] | null): Promise<ShopOrder[]> {
	const database = await getDatabase();
	const filter: Document = groups === null ? {} : { group: { $in: groups } };
	const documents = await database
		.collection<OrderDocument>('orders')
		.find(filter)
		.sort({ createdAt: -1 })
		.limit(500)
		.toArray();

	return documents.map(({ _id, ...order }) => ({ ...order, id: _id.toHexString() }));
}

export async function getShopOrdersForUser(userUid: string): Promise<ShopOrder[]> {
	const database = await getDatabase();
	const documents = await database
		.collection<OrderDocument>('orders')
		.find({ userUid })
		.sort({ createdAt: -1 })
		.limit(200)
		.toArray();

	return documents.map(({ _id, ...order }) => ({ ...order, id: _id.toHexString() }));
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
