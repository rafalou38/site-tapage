import { MongoServerError, type Document } from 'mongodb';
import { getDatabase } from './client';
import type { Product, ProductCreateInput } from '../../product';

// MongoDB storage shape: the product path is stored in _id, not as a path field.
interface ProductDocument extends Document, Omit<Product, 'path'> {
	_id: string;
}

// A null group list means unrestricted access; an empty list returns no products.
export async function getProductsForGroups(groups: string[] | null): Promise<Product[]> {
	const database = await getDatabase();
	const products = database.collection<ProductDocument>('products');
	const filter = groups === null ? {} : { group: { $in: groups } };
	const documents = await products.find(filter).sort({ updatedAt: -1 }).toArray();

	return documents.map(({ _id, ...product }) => ({ ...product, path: _id }));
}

// Product paths are stored as MongoDB document IDs.
export async function getProductByPath(path: string): Promise<Product | null> {
	const database = await getDatabase();
	const document = await database.collection<ProductDocument>('products').findOne({ _id: path });
	if (!document) return null;

	const { _id, ...product } = document;
	return { ...product, path: _id };
}

// Returns false only when the path already exists.
export async function insertProduct(
	product: ProductCreateInput,
	createdBy: string
): Promise<boolean> {
	const database = await getDatabase();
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

// Updates product details without changing its group or path.
export async function updateProduct(
	path: string,
	product: Pick<ProductCreateInput, 'name' | 'description' | 'variants' | 'images'>
): Promise<boolean> {
	const database = await getDatabase();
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
	const database = await getDatabase();
	const result = await database.collection<ProductDocument>('products').deleteOne({ _id: path });
	return result.deletedCount > 0;
}
