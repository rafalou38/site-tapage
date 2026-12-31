import type { Document } from 'mongodb';
import { getDatabase } from './client';
import type { ProductStock, ProductStockVariant } from '../../product';

interface StockDocument extends Document, Omit<ProductStock, 'path'> {
	_id: string;
}

export async function getProductStocks(paths: string[]): Promise<ProductStock[]> {
	if (paths.length === 0) return [];

	const database = await getDatabase();
	const documents = await database
		.collection<StockDocument>('stocks')
		.find({ _id: { $in: paths } })
		.toArray();

	return documents.map(({ _id, ...stock }) => ({ ...stock, path: _id }));
}

export async function saveProductStock(
	path: string,
	group: string,
	variants: ProductStockVariant[]
): Promise<void> {
	const database = await getDatabase();
	await database.collection<StockDocument>('stocks').updateOne(
		{ _id: path },
		{
			$set: {
				group,
				variants,
				updatedAt: new Date()
			}
		},
		{ upsert: true }
	);
}

export async function deleteProductStock(path: string): Promise<void> {
	const database = await getDatabase();
	await database.collection<StockDocument>('stocks').deleteOne({ _id: path });
}
