import { error, fail, redirect } from '@sveltejs/kit';
import type { Actions, PageServerLoad } from './$types';
import {
	deliverShopOrder,
	getAllGroups,
	getProductByPath,
	getProductsForGroups,
	getProductStocks,
	getShopOrderById,
	getShopOrdersForProduct,
	getPromotableShopPreorderCount,
	getUserAccess,
	promoteAvailableShopPreorders,
	recordAuditEvent
} from '#lib/server/database.ts';

interface SalesAccess {
	uid: string;
	isAdmin: boolean;
	groups: string[];
	firstName: string;
	lastName: string;
}

async function requireSalesAccess(user: App.Locals['user']): Promise<SalesAccess> {
	if (!user) error(403, 'Accès réservé à l’équipe de gestion.');
	const currentAccess = await getUserAccess(user.uid);
	const isAdmin = currentAccess?.roles.includes('admin') ?? false;
	const isManager = currentAccess?.roles.includes('manager') ?? false;
	const isSeller = currentAccess?.roles.includes('seller') ?? false;
	if (!currentAccess || (!isAdmin && !isManager && !isSeller)) {
		error(403, 'Accès réservé aux admins, managers et vendeurs.');
	}

	return {
		uid: user.uid,
		isAdmin,
		groups: currentAccess.groups,
		firstName: user.firstName,
		lastName: user.lastName
	};
}

function getProductPath(formData: FormData) {
	const productPath = formData.get('productPath');
	if (typeof productPath !== 'string' || productPath.length > 500) return null;
	return productPath;
}

export const load: PageServerLoad = async ({ locals, url }) => {
	const access = await requireSalesAccess(locals.user);
	const allGroups = await getAllGroups();
	const groups = access.isAdmin
		? allGroups
		: access.groups.filter((group) => allGroups.includes(group));
	const products = await getProductsForGroups(access.isAdmin ? null : groups);
	const selectedPath = url.searchParams.get('product') ?? '';
	const selectedProduct = products.find((product) => product.path === selectedPath) ?? null;
	const [selectedStock] = selectedProduct ? await getProductStocks([selectedProduct.path]) : [];

	return {
		products,
		selectedPath: selectedProduct?.path ?? '',
		selectedProduct,
		stock: selectedProduct
			? (selectedProduct.variants.length > 0 ? selectedProduct.variants : ['Unique']).map(
					(name) => {
						const variant = selectedStock?.variants.find((item) => item.name === name);
						return {
							name,
							quantity: variant?.quantity ?? 0,
							ordered: variant?.ordered ?? 0,
							preordered: variant?.preordered ?? 0
						};
					}
				)
			: [],
		orders: selectedProduct ? await getShopOrdersForProduct(selectedProduct.path) : [],
		promotablePreorderCount: selectedProduct
			? await getPromotableShopPreorderCount(selectedProduct.path)
			: 0,
		showSuccess: url.searchParams.get('validated') === '1',
		promotionSummary: {
			promoted: parseCount(url.searchParams.get('converted')) ?? undefined,
			remaining: parseCount(url.searchParams.get('pending')) ?? undefined
		}
	};
};

function parseCount(value: string | null) {
	const count = Number(value);
	return Number.isSafeInteger(count) && count >= 0 ? count : null;
}

export const actions: Actions = {
	promoteAvailablePreorders: async ({ request, locals }) => {
		const access = await requireSalesAccess(locals.user);
		const productPath = getProductPath(await request.formData());
		if (!productPath) return fail(400, { message: 'Produit invalide.' });
		const product = await getProductByPath(productPath);
		if (!product) return fail(404, { message: 'Ce produit n’existe plus.' });
		if (!access.isAdmin && !access.groups.includes(product.group)) {
			error(403, 'Vous ne pouvez pas gérer les commandes de ce groupe.');
		}

		const result = await promoteAvailableShopPreorders(productPath);
		for (const order of result.promoted) {
			await recordAuditEvent({
				event: 'preorder.promoted',
				orderId: order.id,
				orderType: 'preorder',
				productPath: order.productPath,
				productName: order.productName,
				group: order.group,
				userUid: order.userUid,
				userName: order.userName,
				userEmail: order.userEmail,
				actorUid: access.uid,
				actorName: `${access.firstName} ${access.lastName}`.trim(),
				changes: {
					type: { before: 'preorder', after: 'order' },
					quantity: { before: null, after: order.quantity },
					variant: { before: null, after: order.variant }
				}
			});
		}

		redirect(
			303,
			`/admin/sell?product=${encodeURIComponent(productPath)}&converted=${result.promoted.length}&pending=${result.remaining}`
		);
	},

	deliverOrder: async ({ request, locals }) => {
		const access = await requireSalesAccess(locals.user);
		const formData = await request.formData();
		const id = formData.get('id');
		const productPath = getProductPath(formData);
		if (
			typeof id !== 'string' ||
			!/^[0-9a-f]{24}$/i.test(id) ||
			typeof productPath !== 'string' ||
			!productPath
		) {
			return fail(400, { message: 'Identifiants de commande invalides.' });
		}

		const [order, product] = await Promise.all([
			getShopOrderById(id),
			getProductByPath(productPath)
		]);
		if (!order || !product)
			return fail(404, { message: 'La commande ou le produit n’existe plus.' });
		if (order.productPath !== product.path || order.group !== product.group) {
			return fail(400, { message: 'La commande ne correspond pas au produit sélectionné.' });
		}
		if (!access.isAdmin && !access.groups.includes(order.group)) {
			error(403, 'Vous ne pouvez pas gérer les commandes de ce groupe.');
		}

		const result = await deliverShopOrder(id);
		if (result === 'not-found') return fail(404, { message: 'Cette commande n’existe plus.' });
		if (result === 'not-promoted') {
			return fail(409, { message: 'Promouvez d’abord cette précommande.' });
		}
		if (result === 'busy') {
			return fail(409, { message: 'Cette commande est déjà en cours de traitement.' });
		}
		if (result === 'already-delivered') {
			return fail(409, { message: 'Cette commande a déjà été livrée.' });
		}
		if (result === 'stock-unavailable') {
			return fail(409, {
				message: 'Stock réel insuffisant pour valider la livraison de cette commande.'
			});
		}

		await recordAuditEvent({
			event: order.type === 'preorder' ? 'preorder.delivered' : 'order.delivered',
			orderId: order.id,
			orderType: order.type,
			productPath: order.productPath,
			productName: order.productName,
			group: order.group,
			actorUid: access.uid,
			actorName: `${access.firstName} ${access.lastName}`.trim(),
			changes: {
				status: { before: order.status ?? 'pending', after: 'delivered' },
				deliveredQuantity: { before: null, after: order.quantity }
			}
		});

		redirect(303, `/admin/sell?product=${encodeURIComponent(productPath)}&validated=1`);
	}
};
