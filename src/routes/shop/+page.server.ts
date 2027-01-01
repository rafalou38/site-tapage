import type { PageServerLoad } from './$types';
import { getGroupProfiles, getProductStocks, getVisibleProducts } from '#lib/server/database.ts';

export const load: PageServerLoad = async () => {
	const products = await getVisibleProducts();
	const [stockDocuments, groups] = await Promise.all([
		getProductStocks(products.map((product) => product.path)),
		getGroupProfiles([...new Set(products.map((product) => product.group))])
	]);
	const stocks = new Map(stockDocuments.map((stock) => [stock.path, stock]));

	return {
		groups,
		products: products.map((product) => {
			const variants = product.variants.length > 0 ? product.variants : ['Unique'];
			const savedVariants = new Map(
				(stocks.get(product.path)?.variants ?? []).map((variant) => [variant.name, variant])
			);

			return {
				...product,
				variants: variants.map((name) => {
					const saved = savedVariants.get(name);
					const quantity = saved?.quantity ?? 0;
					const ordered = saved?.ordered ?? 0;
					const preordered = saved?.preordered ?? 0;
					return {
						name,
						priceCents: product.variantPricesCents?.[name] ?? product.priceCents,
						available: Math.max(0, quantity - ordered - preordered),
						preordered
					};
				})
			};
		})
	};
};
