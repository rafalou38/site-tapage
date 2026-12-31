import { error, fail, redirect } from '@sveltejs/kit';
import type { Actions, PageServerLoad } from './$types';
import {
	getAllGroups,
	getProductByPath,
	getProductsForGroups,
	getProductStocks,
	getUserAccess,
	recordAuditEvent,
	saveProductStock
} from '#lib/server/database.ts';

interface StockAccess {
	isAdmin: boolean;
	groups: string[];
}

async function requireStockAccess(uid: string | undefined): Promise<StockAccess> {
	if (!uid) error(403, 'Accès réservé à l’équipe de gestion.');
	const user = await getUserAccess(uid);
	const isAdmin = user?.roles.includes('admin') ?? false;
	if (!user || (!isAdmin && !user.roles.includes('manager'))) {
		error(403, 'Accès réservé aux admins et aux managers.');
	}

	return { isAdmin, groups: user.groups };
}

function canAccessGroup(access: StockAccess, group: string) {
	return access.isAdmin || access.groups.includes(group);
}

export const load: PageServerLoad = async ({ locals }) => {
	const access = await requireStockAccess(locals.user?.uid);
	const allGroups = await getAllGroups();
	const groups = access.isAdmin
		? allGroups
		: access.groups.filter((group) => allGroups.includes(group));
	const products = await getProductsForGroups(access.isAdmin ? null : groups);
	const stockDocuments = await getProductStocks(products.map((product) => product.path));
	const stockByPath = new Map(stockDocuments.map((stock) => [stock.path, stock]));

	return {
		groups,
		products: products.map((product) => {
			const savedStock = stockByPath.get(product.path);
			const variants = product.variants.length > 0 ? product.variants : ['Unique'];
			const savedQuantities = new Map(
				(savedStock?.variants ?? []).map(({ name, quantity }) => [name, quantity])
			);

			return {
				...product,
				variants,
				stock: variants.map((name) => ({
					name,
					quantity: savedQuantities.get(name) ?? 0
				}))
			};
		})
	};
};

export const actions: Actions = {
	saveStock: async ({ request, locals }) => {
		const access = await requireStockAccess(locals.user?.uid);
		const formData = await request.formData();
		const path = formData.get('path');
		const rawVariants = formData.getAll('variant');
		const rawQuantities = formData.getAll('quantity');

		if (
			typeof path !== 'string' ||
			!path ||
			rawVariants.length !== rawQuantities.length ||
			rawVariants.some((variant) => typeof variant !== 'string') ||
			rawQuantities.some((quantity) => typeof quantity !== 'string')
		) {
			return fail(400, { message: 'Les données de stock transmises sont invalides.' });
		}

		const product = await getProductByPath(path);
		if (!product) return fail(404, { message: 'Ce produit n’existe plus.' });
		if (!canAccessGroup(access, product.group)) {
			error(403, 'Vous ne pouvez pas modifier le stock de ce groupe.');
		}
		const productVariants = product.variants.length > 0 ? product.variants : ['Unique'];

		const variants: { name: string; quantity: number }[] = [];
		const seenVariants = new Set<string>();
		for (let index = 0; index < rawVariants.length; index += 1) {
			const name = rawVariants[index];
			const rawQuantity = rawQuantities[index];
			if (typeof name !== 'string' || typeof rawQuantity !== 'string') {
				return fail(400, { message: 'Les quantités de stock sont invalides.' });
			}

			const quantity = Number(rawQuantity);
			if (
				!productVariants.includes(name) ||
				seenVariants.has(name) ||
				!Number.isSafeInteger(quantity) ||
				quantity < 0 ||
				quantity > 1_000_000
			) {
				return fail(400, { message: 'Les quantités doivent être des entiers positifs valides.' });
			}

			seenVariants.add(name);
			variants.push({ name, quantity });
		}

		if (seenVariants.size !== productVariants.length) {
			return fail(400, { message: 'Une ou plusieurs variantes manquent dans les données.' });
		}

		const [currentStock] = await getProductStocks([path]);
		const beforeByVariant = new Map(
			(currentStock?.variants ?? []).map(({ name, quantity }) => [name, quantity])
		);
		const changes = Object.fromEntries(
			variants
				.filter((variant) => (beforeByVariant.get(variant.name) ?? 0) !== variant.quantity)
				.map((variant) => [
					variant.name,
					{ before: beforeByVariant.get(variant.name) ?? 0, after: variant.quantity }
				])
		);

		await saveProductStock(path, product.group, variants);
		if (Object.keys(changes).length > 0) {
			await recordAuditEvent({
				event: 'stock.updated',
				productPath: path,
				productName: product.name,
				group: product.group,
				actorUid: locals.user?.uid ?? '',
				actorName: `${locals.user?.firstName ?? ''} ${locals.user?.lastName ?? ''}`.trim(),
				changes
			});
		}
		redirect(303, '/admin/stocks');
	}
};
