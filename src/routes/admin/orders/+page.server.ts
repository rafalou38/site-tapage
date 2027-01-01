import { error, fail, redirect } from '@sveltejs/kit';
import type { Actions, PageServerLoad } from './$types';
import {
	deleteShopOrder,
	deliverShopOrder,
	getAllGroups,
	getGroupProfiles,
	getShopOrderById,
	getShopOrders,
	isUserAdmin,
	recordAuditEvent,
	getUserAccess,
	type ShopOrderFilters
} from '#lib/server/database.ts';

interface OrderAccess {
	uid: string;
	isAdmin: boolean;
	groups: string[];
}

async function requireOrderAccess(user: App.Locals['user']): Promise<OrderAccess> {
	if (!user) error(403, 'Accès réservé à l’équipe de gestion.');
	const currentAccess = await getUserAccess(user.uid);
	const isAdmin = currentAccess?.roles.includes('admin') ?? false;
	const isManager = currentAccess?.roles.includes('manager') ?? false;
	if (!currentAccess || (!isAdmin && !isManager)) {
		error(403, 'Accès réservé aux admins et aux managers.');
	}
	return { uid: user.uid, isAdmin, groups: currentAccess.groups };
}

async function requireAdmin(user: App.Locals['user']) {
	if (!user || !(await isUserAdmin(user.uid))) {
		error(403, 'Accès réservé aux administrateurs.');
	}
	return user;
}

function isOrderType(value: string | null): value is 'order' | 'preorder' {
	return value === 'order' || value === 'preorder';
}

function isOrderStatus(value: string | null): value is 'pending' | 'delivered' {
	return value === 'pending' || value === 'delivered';
}

function getReturnTo(formData: FormData) {
	const value = formData.get('returnTo');
	if (typeof value !== 'string' || !value.startsWith('/admin/orders') || value.startsWith('//')) {
		return '/admin/orders';
	}
	return value;
}

export const load: PageServerLoad = async ({ locals, url }) => {
	const access = await requireOrderAccess(locals.user);
	const allGroups = await getAllGroups();
	const groups = access.isAdmin
		? allGroups
		: access.groups.filter((group) => allGroups.includes(group));
	const selectedGroup = url.searchParams.get('group') || undefined;
	if (selectedGroup && !groups.includes(selectedGroup)) {
		error(403, 'Vous ne pouvez pas consulter les commandes de ce groupe.');
	}

	const rawStatus = url.searchParams.get('status');
	const rawType = url.searchParams.get('type');
	if (rawStatus && !isOrderStatus(rawStatus)) error(400, 'Filtre de statut invalide.');
	if (rawType && !isOrderType(rawType)) error(400, 'Filtre de type invalide.');

	const filters: ShopOrderFilters = {
		group: selectedGroup,
		product: url.searchParams.get('product')?.trim().slice(0, 100) || undefined,
		path: url.searchParams.get('path')?.trim().slice(0, 300) || undefined,
		user: url.searchParams.get('user')?.trim().slice(0, 100) || undefined,
		status: rawStatus && isOrderStatus(rawStatus) ? rawStatus : undefined,
		type: rawType && isOrderType(rawType) ? rawType : undefined
	};
	const [orders, profiles] = await Promise.all([
		getShopOrders(access.isAdmin ? null : groups, filters),
		getGroupProfiles(groups)
	]);

	return {
		orders,
		groups,
		isAdmin: access.isAdmin,
		canDeleteOrders: true,
		filters,
		groupColors: Object.fromEntries(profiles.map((profile) => [profile.name, profile.color]))
	};
};

export const actions: Actions = {
	deliverOrder: async ({ request, locals }) => {
		const admin = await requireAdmin(locals.user);
		const formData = await request.formData();
		const returnTo = getReturnTo(formData);
		const id = formData.get('id');
		if (typeof id !== 'string' || !/^[0-9a-f]{24}$/i.test(id)) {
			return fail(400, { message: 'Identifiant de commande invalide.' });
		}

		const order = await getShopOrderById(id);
		if (!order) return fail(404, { message: 'Cette commande n’existe plus.' });
		const result = await deliverShopOrder(id);
		if (result === 'not-found') return fail(404, { message: 'Cette commande n’existe plus.' });
		if (result === 'not-promoted') {
			return fail(409, {
				message:
					'Promouvez d’abord cette précommande dans Perm vente, en respectant l’ordre d’arrivée.'
			});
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
			actorUid: admin.uid,
			actorName: `${admin.firstName} ${admin.lastName}`.trim(),
			changes: {
				status: { before: order.status ?? 'pending', after: 'delivered' },
				deliveredQuantity: { before: null, after: order.quantity }
			}
		});

		redirect(303, returnTo);
	},

	deleteOrder: async ({ request, locals }) => {
		const access = await requireOrderAccess(locals.user);
		const formData = await request.formData();
		const returnTo = getReturnTo(formData);
		const id = formData.get('id');
		if (typeof id !== 'string' || !/^[0-9a-f]{24}$/i.test(id)) {
			return fail(400, { message: 'Identifiant de commande invalide.' });
		}

		const order = await getShopOrderById(id);
		if (!order) return fail(404, { message: 'Cette commande n’existe plus.' });
		if (!access.isAdmin && !access.groups.includes(order.group)) {
			error(403, 'Vous ne pouvez pas supprimer les commandes de ce groupe.');
		}
		const result = await deleteShopOrder(id);
		if (result === 'not-found') return fail(404, { message: 'Cette commande n’existe plus.' });
		if (result === 'busy') {
			return fail(409, { message: 'Cette commande est déjà en cours de traitement.' });
		}
		await recordAuditEvent({
			event: order.type === 'preorder' ? 'preorder.deleted' : 'order.deleted',
			orderId: order.id,
			orderType: order.type,
			productPath: order.productPath,
			productName: order.productName,
			group: order.group,
			actorUid: access.uid,
			actorName: `${locals.user?.firstName ?? ''} ${locals.user?.lastName ?? ''}`.trim(),
			changes: {
				order: {
					before: {
						type: order.type,
						status: order.status ?? 'pending',
						variant: order.variant,
						quantity: order.quantity
					},
					after: null
				}
			}
		});

		redirect(303, returnTo);
	}
};
