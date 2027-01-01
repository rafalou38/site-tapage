import { error } from '@sveltejs/kit';
import type { PageServerLoad } from './$types';
import {
	getAllGroups,
	getAuditEvents,
	getGroupProfiles,
	getUserAccess
} from '#lib/server/database.ts';
import type { AuditEvent } from '#lib/product.ts';

const auditEvents: AuditEvent['event'][] = [
	'product.created',
	'product.updated',
	'product.deleted',
	'stock.updated',
	'user.added',
	'user.access.updated',
	'order.created',
	'order.delivered',
	'order.deleted',
	'preorder.created',
	'preorder.promoted',
	'preorder.delivered',
	'preorder.deleted'
];

export const load: PageServerLoad = async ({ locals, url }) => {
	const uid = locals.user?.uid;
	if (!uid) error(403, 'Accès réservé à l’équipe de gestion.');

	const [user, allGroups] = await Promise.all([getUserAccess(uid), getAllGroups()]);
	if (!user || (!user.roles.includes('admin') && !user.roles.includes('manager'))) {
		error(403, 'Accès réservé aux admins et aux managers.');
	}

	const groups = user.roles.includes('admin')
		? null
		: user.groups.filter((group) => allGroups.includes(group));
	const visibleGroups = groups ?? allGroups;
	const rawEvent = url.searchParams.get('event')?.trim() || undefined;
	if (rawEvent && !auditEvents.includes(rawEvent as AuditEvent['event'])) {
		error(400, 'Filtre d’événement invalide.');
	}
	const selectedGroup = url.searchParams.get('group')?.trim() || undefined;
	if (selectedGroup && !visibleGroups.includes(selectedGroup)) {
		error(403, 'Vous ne pouvez pas consulter les événements de ce groupe.');
	}
	const productPath = url.searchParams.get('product')?.trim() || undefined;
	if (productPath && productPath.length > 500) error(400, 'Chemin de produit invalide.');
	const filters = {
		event: rawEvent as AuditEvent['event'] | undefined,
		group: selectedGroup,
		target: url.searchParams.get('target')?.trim().slice(0, 150) || undefined,
		actor: url.searchParams.get('actor')?.trim().slice(0, 150) || undefined,
		productPath
	};

	const [events, profiles] = await Promise.all([
		getAuditEvents(groups, filters),
		getGroupProfiles(visibleGroups)
	]);
	return {
		events,
		groups: visibleGroups,
		eventOptions: auditEvents,
		filters,
		groupColors: Object.fromEntries(profiles.map((profile) => [profile.name, profile.color])),
		productPath
	};
};
