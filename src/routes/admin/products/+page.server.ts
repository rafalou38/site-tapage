import { error, fail, redirect } from '@sveltejs/kit';
import type { Actions, PageServerLoad } from './$types';
import { toPathSegment } from '#lib/group-style.ts';
import {
	deleteProduct,
	deleteProductStock,
	getAllGroups,
	getGroupProfiles,
	getProductByPath,
	getProductsForGroups,
	getShopOrderVariants,
	getProductStocks,
	getUserAccess,
	hasShopOrdersForProduct,
	insertProduct,
	recordAuditEvent,
	updateProduct
} from '#lib/server/database.ts';

interface ProductAccess {
	uid: string;
	isAdmin: boolean;
	groups: string[];
}

async function requireProductAccess(uid: string | undefined): Promise<ProductAccess> {
	if (!uid) error(403, 'Accès réservé à l’équipe de gestion.');
	const user = await getUserAccess(uid);
	const isAdmin = user?.roles.includes('admin') ?? false;
	if (!user || (!isAdmin && !user.roles.includes('manager'))) {
		error(403, 'Accès réservé aux admins et aux managers.');
	}

	return { uid, isAdmin, groups: user.groups };
}

function getAllowedGroups(access: ProductAccess, allGroups: string[]) {
	return access.isAdmin ? allGroups : access.groups.filter((group) => allGroups.includes(group));
}

function canAccessGroup(access: ProductAccess, group: string) {
	return access.isAdmin || access.groups.includes(group);
}

function parsePriceCents(value: string) {
	const normalized = value.trim().replace(',', '.');
	if (!/^\d+(?:\.\d{1,2})?$/.test(normalized)) return null;
	const cents = Math.round(Number(normalized) * 100);
	return Number.isSafeInteger(cents) && cents <= 100_000_000 ? cents : null;
}

function readProductFields(formData: FormData) {
	const name = formData.get('name');
	const description = formData.get('description');
	const rawVariants = formData.get('variants');
	const rawBasePrice = formData.get('basePrice');
	const rawImages = formData.get('images');
	const rawVisibleAt = formData.get('visibleAt');
	const priceVariantNames = formData.getAll('priceVariantName');
	const rawVariantPrices = formData.getAll('variantPrice');
	const isVisible = formData.get('isVisible') === 'on';
	const allowPreorder = formData.get('allowPreorder') === 'on';

	if (
		typeof name !== 'string' ||
		typeof description !== 'string' ||
		typeof rawVariants !== 'string' ||
		typeof rawBasePrice !== 'string' ||
		typeof rawImages !== 'string' ||
		typeof rawVisibleAt !== 'string' ||
		priceVariantNames.length !== rawVariantPrices.length ||
		priceVariantNames.some((variant) => typeof variant !== 'string') ||
		rawVariantPrices.some((price) => typeof price !== 'string') ||
		rawVariants.length > 4000 ||
		rawImages.length > 40000 ||
		rawBasePrice.length > 20
	) {
		return null;
	}
	const priceCents = parsePriceCents(rawBasePrice);
	if (priceCents === null) return null;

	let variants = [
		...new Set(
			rawVariants
				.split('\n')
				.map((item) => item.trim())
				.filter(Boolean)
		)
	];
	if (variants.length === 0) variants = ['Unique'];
	const variantPricesCents: Record<string, number> = {};
	const seenPriceVariants = new Set<string>();
	for (let index = 0; index < priceVariantNames.length; index += 1) {
		const variant = priceVariantNames[index];
		const rawPrice = rawVariantPrices[index];
		if (typeof variant !== 'string' || typeof rawPrice !== 'string') return null;
		if (seenPriceVariants.has(variant) || !variants.includes(variant)) return null;
		seenPriceVariants.add(variant);
		if (rawPrice.trim() === '') continue;
		const override = parsePriceCents(rawPrice);
		if (override === null) return null;
		variantPricesCents[variant] = override;
	}
	if (seenPriceVariants.size !== variants.length) return null;
	const images = [
		...new Set(
			rawImages
				.split('\n')
				.map((item) => item.trim())
				.filter(Boolean)
		)
	];
	const visibleAt = rawVisibleAt ? new Date(rawVisibleAt) : null;
	if (
		!name.trim() ||
		name.trim().length > 120 ||
		description.length > 2000 ||
		variants.length > 50 ||
		variants.some((variant) => variant.length > 80) ||
		images.length > 20 ||
		(visibleAt !== null && Number.isNaN(visibleAt.getTime())) ||
		images.some((image) => {
			if (image.length > 2048) return true;
			if (image.startsWith('/') && !image.startsWith('//')) return false;
			try {
				const url = new URL(image);
				return url.protocol !== 'https:' && url.protocol !== 'http:';
			} catch {
				return true;
			}
		})
	) {
		return null;
	}

	return {
		name: name.trim(),
		description: description.trim(),
		variants,
		priceCents,
		variantPricesCents,
		images,
		isVisible,
		visibleAt,
		allowPreorder
	};
}

export const load: PageServerLoad = async ({ locals }) => {
	const access = await requireProductAccess(locals.user?.uid);
	const allGroups = await getAllGroups();
	const groups = getAllowedGroups(access, allGroups);
	const [products, groupProfiles] = await Promise.all([
		getProductsForGroups(access.isAdmin ? null : groups),
		getGroupProfiles(groups)
	]);
	const groupColors = Object.fromEntries(
		groupProfiles.map((profile) => [profile.name, profile.color])
	);

	return { groups, groupColors, products };
};

export const actions: Actions = {
	saveProduct: async ({ request, locals }) => {
		const access = await requireProductAccess(locals.user?.uid);
		const formData = await request.formData();
		const fields = readProductFields(formData);
		if (!fields) {
			return fail(400, {
				message:
					'Vérifiez le nom, les prix en euros, les variantes et les URLs des images (HTTP ou HTTPS).'
			});
		}

		const path = formData.get('path');
		if (typeof path === 'string' && path) {
			const existing = await getProductByPath(path);
			if (!existing) return fail(404, { message: 'Ce produit n’existe plus.' });
			if (!canAccessGroup(access, existing.group)) {
				error(403, 'Vous ne pouvez pas modifier ce produit.');
			}
			const orderedVariants = await getShopOrderVariants(path);
			if (orderedVariants.some((variant) => !fields.variants.includes(variant))) {
				return fail(409, {
					message: 'Une taille possède déjà une réservation et ne peut pas être retirée.'
				});
			}

			const changes: Record<string, { before: unknown; after: unknown }> = {};
			for (const field of [
				'name',
				'description',
				'variants',
				'priceCents',
				'variantPricesCents',
				'images',
				'isVisible',
				'visibleAt',
				'allowPreorder'
			] as const) {
				const before =
					existing[field] ?? (field === 'isVisible' || field === 'allowPreorder' ? false : null);
				const after = fields[field];
				if (JSON.stringify(before) !== JSON.stringify(after)) changes[field] = { before, after };
			}

			const saved = await updateProduct(path, fields);
			if (!saved) return fail(404, { message: 'Ce produit n’existe plus.' });
			if (Object.keys(changes).length > 0) {
				await recordAuditEvent({
					event: 'product.updated',
					productPath: path,
					productName: fields.name,
					group: existing.group,
					actorUid: access.uid,
					actorName: `${locals.user?.firstName ?? ''} ${locals.user?.lastName ?? ''}`.trim(),
					changes
				});
			}
			redirect(303, '/admin/products');
		}

		const group = formData.get('group');
		const folders = formData.get('folders');
		const productId = formData.get('productId');
		if (typeof group !== 'string' || typeof folders !== 'string' || typeof productId !== 'string') {
			return fail(400, { message: 'Choisissez un groupe et renseignez un ID de produit valide.' });
		}

		const allGroups = await getAllGroups();
		if (!getAllowedGroups(access, allGroups).includes(group)) {
			error(403, 'Vous ne pouvez pas créer de produit dans ce groupe.');
		}

		const folderNames = folders
			.split('/')
			.map((folder) => folder.trim())
			.filter(Boolean);
		const folderSegments = folderNames.map(toPathSegment);
		const idSegment = toPathSegment(productId);
		const groupSegment = toPathSegment(group);
		if (
			folders.length > 320 ||
			productId.length > 64 ||
			!/^[a-zA-Z0-9][a-zA-Z0-9_-]*$/.test(productId) ||
			!groupSegment ||
			!idSegment ||
			idSegment.length > 64 ||
			folderSegments.length > 5 ||
			folderSegments.some((folder) => !folder || folder.length > 64)
		) {
			return fail(400, { message: 'Le chemin du produit contient un segment invalide.' });
		}

		const productPath = [groupSegment, ...folderSegments, idSegment].join('/');
		const inserted = await insertProduct({ ...fields, group, path: productPath }, access.uid);
		if (!inserted) {
			return fail(409, { message: 'Un produit utilise déjà ce chemin.' });
		}

		await recordAuditEvent({
			event: 'product.created',
			productPath,
			productName: fields.name,
			group,
			actorUid: access.uid,
			actorName: `${locals.user?.firstName ?? ''} ${locals.user?.lastName ?? ''}`.trim(),
			changes: {
				product: {
					before: null,
					after: {
						name: fields.name,
						variants: fields.variants,
						priceCents: fields.priceCents,
						variantPricesCents: fields.variantPricesCents,
						isVisible: fields.isVisible,
						visibleAt: fields.visibleAt,
						allowPreorder: fields.allowPreorder
					}
				}
			}
		});
		redirect(303, '/admin/products');
	},

	deleteProduct: async ({ request, locals }) => {
		const access = await requireProductAccess(locals.user?.uid);
		const formData = await request.formData();
		const path = formData.get('path');
		if (typeof path !== 'string' || !path) {
			return fail(400, { message: 'Chemin de produit invalide.' });
		}

		const product = await getProductByPath(path);
		if (!product) return fail(404, { message: 'Ce produit n’existe plus.' });
		if (!canAccessGroup(access, product.group)) {
			error(403, 'Vous ne pouvez pas supprimer ce produit.');
		}
		if (await hasShopOrdersForProduct(path)) {
			return fail(409, {
				message: 'Cet article a des réservations ; masquez-le plutôt que de le supprimer.'
			});
		}

		const [stock] = await getProductStocks([path]);
		if (!(await deleteProduct(path))) return fail(404, { message: 'Ce produit n’existe plus.' });
		await deleteProductStock(path);
		await recordAuditEvent({
			event: 'product.deleted',
			productPath: product.path,
			productName: product.name,
			group: product.group,
			actorUid: access.uid,
			actorName: `${locals.user?.firstName ?? ''} ${locals.user?.lastName ?? ''}`.trim(),
			changes: {
				product: { before: product, after: null },
				stock: { before: stock?.variants ?? [], after: null }
			}
		});
		redirect(303, '/admin/products');
	}
};
