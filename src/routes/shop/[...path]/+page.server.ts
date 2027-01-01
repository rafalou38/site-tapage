import { error, fail } from '@sveltejs/kit';
import type { Actions, PageServerLoad } from './$types';
import {
	createShopOrder,
	getGroupProfiles,
	getProductStocks,
	getVisibleProductByPath,
	recordAuditEvent
} from '#lib/server/database.ts';

async function loadVisibleProduct(path: string) {
	const product = await getVisibleProductByPath(path);
	if (!product) error(404, 'Cet article n’est pas disponible.');

	return product;
}

export const load: PageServerLoad = async ({ params, locals }) => {
	const product = await loadVisibleProduct(params.path);
	const [[stock], [group]] = await Promise.all([
		getProductStocks([product.path]),
		getGroupProfiles([product.group])
	]);
	const variants = product.variants.length > 0 ? product.variants : ['Unique'];
	const savedVariants = new Map((stock?.variants ?? []).map((variant) => [variant.name, variant]));

	return {
		product,
		group,
		user: locals.user,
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
};

export const actions: Actions = {
	default: async ({ locals, params, request }) => {
		const user = locals.user;
		if (!user) return fail(401, { message: 'Connectez-vous pour commander.' });

		const product = await loadVisibleProduct(params.path);
		const formData = await request.formData();
		const variant = formData.get('variant');
		const rawQuantity = formData.get('quantity');
		const productVariants = product.variants.length > 0 ? product.variants : ['Unique'];

		if (
			typeof variant !== 'string' ||
			!productVariants.includes(variant) ||
			typeof rawQuantity !== 'string' ||
			!/^\d+$/.test(rawQuantity)
		) {
			return fail(400, { message: 'Choisissez une variante et une quantité valides.' });
		}

		const quantity = Number(rawQuantity);
		if (!Number.isSafeInteger(quantity) || quantity < 1 || quantity > 100) {
			return fail(400, { message: 'La quantité doit être comprise entre 1 et 100.' });
		}
		const unitPriceCents = product.variantPricesCents?.[variant] ?? product.priceCents;
		if (unitPriceCents === null || !Number.isSafeInteger(unitPriceCents) || unitPriceCents < 0) {
			return fail(409, { message: 'Le prix de cet article n’est pas encore renseigné.' });
		}

		const order = await createShopOrder({
			productPath: product.path,
			productName: product.name,
			group: product.group,
			variant,
			quantity,
			unitPriceCents,
			allowPreorder: product.allowPreorder,
			userUid: user.uid,
			userName: `${user.firstName} ${user.lastName}`.trim(),
			userEmail: user.email
		});
		if (!order) {
			return fail(409, {
				message: product.allowPreorder
					? 'La disponibilité a changé. Réessayez pour placer une précommande.'
					: 'Cette variante n’est plus disponible.'
			});
		}

		await recordAuditEvent({
			event: order.type === 'preorder' ? 'preorder.created' : 'order.created',
			orderId: order.id,
			orderType: order.type,
			productPath: order.productPath,
			productName: order.productName,
			group: order.group,
			userUid: user.uid,
			userName: `${user.firstName} ${user.lastName}`.trim(),
			userEmail: user.email,
			actorUid: user.uid,
			actorName: `${user.firstName} ${user.lastName}`.trim(),
			changes: {
				status: { before: null, after: 'pending' },
				variant: { before: null, after: order.variant },
				quantity: { before: null, after: order.quantity },
				unitPriceCents: { before: null, after: order.unitPriceCents },
				totalPriceCents: { before: null, after: order.totalPriceCents }
			}
		});

		return { success: true, order };
	}
};
