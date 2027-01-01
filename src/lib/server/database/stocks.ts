import type { Document, Filter } from 'mongodb';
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

	return documents.map(({ _id, ...stock }) => ({
		...stock,
		path: _id,
		variants: stock.variants.map((variant) => ({
			...variant,
			ordered: variant.ordered ?? 0,
			preordered: variant.preordered ?? 0
		}))
	}));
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

export async function reserveShopStock(
	path: string,
	group: string,
	variant: string,
	quantity: number,
	allowPreorder: boolean
): Promise<'order' | 'preorder' | null> {
	const database = await getDatabase();
	const stocks = database.collection<StockDocument>('stocks');
	const variantName = { $literal: variant };
	const availableStock = await stocks.updateOne(
		{
			_id: path,
			$expr: {
				$let: {
					vars: {
						item: {
							$arrayElemAt: [
								{
									$filter: {
										input: { $ifNull: ['$variants', []] },
										as: 'item',
										cond: { $eq: ['$$item.name', variantName] }
									}
								},
								0
							]
						}
					},
					in: {
						$and: [
							{ $eq: [{ $ifNull: ['$$item.preordered', 0] }, 0] },
							{
								$gte: [
									{
										$subtract: [
											{ $ifNull: ['$$item.quantity', 0] },
											{
												$add: [
													{ $ifNull: ['$$item.ordered', 0] },
													{ $ifNull: ['$$item.preordered', 0] }
												]
											}
										]
									},
									quantity
								]
							}
						]
					}
				}
			}
		},
		[
			{
				$set: {
					variants: {
						$map: {
							input: '$variants',
							as: 'item',
							in: {
								$cond: [
									{ $eq: ['$$item.name', variantName] },
									{
										$mergeObjects: [
											'$$item',
											{
												ordered: {
													$add: [{ $ifNull: ['$$item.ordered', 0] }, quantity]
												}
											}
										]
									},
									'$$item'
								]
							}
						}
					},
					updatedAt: new Date()
				}
			}
		]
	);
	if (availableStock.matchedCount > 0) return 'order';
	if (!allowPreorder) return null;

	const preorderFilter = {
		_id: path,
		$expr: {
			$let: {
				vars: {
					item: {
						$arrayElemAt: [
							{
								$filter: {
									input: { $ifNull: ['$variants', []] },
									as: 'item',
									cond: { $eq: ['$$item.name', variantName] }
								}
							},
							0
						]
					}
				},
				in: {
					$or: [
						{ $gt: [{ $ifNull: ['$$item.preordered', 0] }, 0] },
						{
							$lt: [
								{
									$subtract: [
										{ $ifNull: ['$$item.quantity', 0] },
										{ $ifNull: ['$$item.ordered', 0] }
									]
								},
								quantity
							]
						}
					]
				}
			}
		}
	};
	const preorderUpdate = [
		{
			$set: {
				group: { $literal: group },
				variants: {
					$let: {
						vars: {
							existing: {
								$filter: {
									input: { $ifNull: ['$variants', []] },
									as: 'item',
									cond: { $eq: ['$$item.name', variantName] }
								}
							}
						},
						in: {
							$cond: [
								{ $gt: [{ $size: '$$existing' }, 0] },
								{
									$map: {
										input: { $ifNull: ['$variants', []] },
										as: 'item',
										in: {
											$cond: [
												{ $eq: ['$$item.name', variantName] },
												{
													$mergeObjects: [
														'$$item',
														{
															preordered: {
																$add: [{ $ifNull: ['$$item.preordered', 0] }, quantity]
															}
														}
													]
												},
												'$$item'
											]
										}
									}
								},
								{
									$concatArrays: [
										{ $ifNull: ['$variants', []] },
										[
											{
												name: variantName,
												quantity: 0,
												ordered: 0,
												preordered: quantity
											}
										]
									]
								}
							]
						}
					}
				},
				updatedAt: new Date()
			}
		}
	] as const;

	await stocks.updateOne(
		{ _id: path },
		{
			$setOnInsert: {
				group,
				variants: [],
				updatedAt: new Date()
			}
		},
		{ upsert: true }
	);
	const result = await stocks.updateOne(preorderFilter, [...preorderUpdate]);
	return result.matchedCount > 0 ? 'preorder' : null;
}

export async function releaseShopStock(
	path: string,
	variant: string,
	quantity: number,
	type: 'order' | 'preorder'
): Promise<void> {
	const database = await getDatabase();
	const field = type === 'order' ? 'ordered' : 'preordered';
	const result = await database
		.collection<StockDocument>('stocks')
		.updateOne(
			{ _id: path, variants: { $elemMatch: { name: variant, [field]: { $gte: quantity } } } },
			{ $inc: { [`variants.$.${field}`]: -quantity }, $set: { updatedAt: new Date() } }
		);
	if (result.matchedCount !== 1) {
		throw new Error(`Could not release reserved ${type} stock for ${path} (${variant}).`);
	}
}

export async function promotePreorderStock(
	path: string,
	variant: string,
	quantity: number
): Promise<boolean> {
	const database = await getDatabase();
	const variantName = { $literal: variant };
	const result = await database.collection<StockDocument>('stocks').updateOne(
		{
			_id: path,
			$expr: {
				$let: {
					vars: {
						item: {
							$arrayElemAt: [
								{
									$filter: {
										input: { $ifNull: ['$variants', []] },
										as: 'item',
										cond: { $eq: ['$$item.name', variantName] }
									}
								},
								0
							]
						}
					},
					in: {
						$and: [
							{
								$gte: [{ $ifNull: ['$$item.preordered', 0] }, quantity]
							},
							{
								$gte: [
									{
										$subtract: [
											{ $ifNull: ['$$item.quantity', 0] },
											{ $ifNull: ['$$item.ordered', 0] }
										]
									},
									quantity
								]
							}
						]
					}
				}
			}
		},
		[
			{
				$set: {
					variants: {
						$map: {
							input: '$variants',
							as: 'item',
							in: {
								$cond: [
									{ $eq: ['$$item.name', variantName] },
									{
										$mergeObjects: [
											'$$item',
											{
												ordered: {
													$add: [{ $ifNull: ['$$item.ordered', 0] }, quantity]
												},
												preordered: {
													$subtract: [{ $ifNull: ['$$item.preordered', 0] }, quantity]
												}
											}
										]
									},
									'$$item'
								]
							}
						}
					},
					updatedAt: new Date()
				}
			}
		]
	);
	return result.matchedCount === 1;
}

export async function restorePromotedPreorderStock(
	path: string,
	variant: string,
	quantity: number
): Promise<void> {
	const database = await getDatabase();
	const result = await database.collection<StockDocument>('stocks').updateOne(
		{
			_id: path,
			variants: { $elemMatch: { name: variant, ordered: { $gte: quantity } } }
		},
		{
			$inc: {
				'variants.$.ordered': -quantity,
				'variants.$.preordered': quantity
			},
			$set: { updatedAt: new Date() }
		}
	);
	if (result.matchedCount !== 1) {
		throw new Error(`Could not restore promoted preorder stock for ${path} (${variant}).`);
	}
}

export async function fulfillShopStock(
	path: string,
	variant: string,
	quantity: number,
	type: 'order' | 'preorder'
): Promise<boolean> {
	const database = await getDatabase();
	const reservedField = type === 'order' ? 'ordered' : 'preordered';
	const filter: Filter<StockDocument> = {
		_id: path,
		variants: {
			$elemMatch: {
				name: variant,
				quantity: { $gte: quantity },
				[reservedField]: { $gte: quantity }
			}
		}
	};
	if (type === 'preorder') {
		filter.$expr = {
			$let: {
				vars: {
					item: {
						$arrayElemAt: [
							{
								$filter: {
									input: { $ifNull: ['$variants', []] },
									as: 'item',
									cond: { $eq: ['$$item.name', { $literal: variant }] }
								}
							},
							0
						]
					}
				},
				in: {
					$gte: [
						{
							$subtract: [{ $ifNull: ['$$item.quantity', 0] }, { $ifNull: ['$$item.ordered', 0] }]
						},
						quantity
					]
				}
			}
		};
	}
	const result = await database.collection<StockDocument>('stocks').updateOne(filter, {
		$inc: {
			'variants.$.quantity': -quantity,
			[`variants.$.${reservedField}`]: -quantity
		},
		$set: { updatedAt: new Date() }
	});
	return result.matchedCount === 1;
}

export async function deleteProductStock(path: string): Promise<void> {
	const database = await getDatabase();
	await database.collection<StockDocument>('stocks').deleteOne({ _id: path });
}
