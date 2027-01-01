import { error, fail, redirect } from '@sveltejs/kit';
import type { Actions, PageServerLoad } from './$types';
import {
	getAllGroups,
	getGroupProfiles,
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
	if (!user || (!isAdmin && !user.roles.includes('manager') && !user.roles.includes('seller'))) {
		error(403, 'Accès réservé aux admins, managers et vendeurs.');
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
	const [products, groupProfiles] = await Promise.all([
		getProductsForGroups(access.isAdmin ? null : groups),
		getGroupProfiles(groups)
	]);
	const stockDocuments = await getProductStocks(products.map((product) => product.path));
	const stockByPath = new Map(stockDocuments.map((stock) => [stock.path, stock]));
	const groupColors = Object.fromEntries(
		groupProfiles.map((profile) => [profile.name, profile.color])
	);

	return {
		groups,
		groupColors,
		products: products.map((product) => {
			const savedStock = stockByPath.get(product.path);
			const variants = product.variants.length > 0 ? product.variants : ['Unique'];
			const savedVariants = new Map(
				(savedStock?.variants ?? []).map((variant) => [variant.name, variant])
			);

			return {
				...product,
				variants,
				stock: variants.map((name) => ({
					name,
					quantity: savedVariants.get(name)?.quantity ?? 0,
					ordered: savedVariants.get(name)?.ordered ?? 0,
					preordered: savedVariants.get(name)?.preordered ?? 0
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

		const [currentStock] = await getProductStocks([path]);
		const currentByVariant = new Map(
			(currentStock?.variants ?? []).map((variant) => [variant.name, variant])
		);
		const variants: {
			name: string;
			quantity: number;
			ordered: number;
			preordered: number;
		}[] = [];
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
			const current = currentByVariant.get(name);
			variants.push({
				name,
				quantity,
				ordered: current?.ordered ?? 0,
				preordered: current?.preordered ?? 0
			});
		}

		if (seenVariants.size !== productVariants.length) {
			return fail(400, { message: 'Une ou plusieurs variantes manquent dans les données.' });
		}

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
