<script lang="ts">
	import Icon from '@iconify/svelte';
	import type { PageProps } from './$types';
	import { getGroupStyle } from '#lib/group-style.ts';

	let { data }: PageProps = $props();

	function eventLabel(event: string, orderType?: 'order' | 'preorder') {
		const subject =
			event.startsWith('preorder.') || orderType === 'preorder' ? 'Précommande' : 'Commande';
		switch (event) {
			case 'product.created':
				return 'Produit créé';
			case 'product.updated':
				return 'Produit modifié';
			case 'product.deleted':
				return 'Produit supprimé';
			case 'stock.updated':
				return 'Stock modifié';
			case 'user.added':
				return 'Utilisateur ajouté';
			case 'user.access.updated':
				return 'Accès utilisateur modifié';
			case 'order.delivered':
				return `${subject} livrée`;
			case 'order.deleted':
				return `${subject} supprimée`;
			case 'order.created':
				return `${subject} créée`;
			case 'preorder.created':
				return 'Précommande créée';
			case 'preorder.promoted':
				return 'Précommande convertie en commande';
			case 'preorder.delivered':
				return 'Précommande livrée';
			case 'preorder.deleted':
				return 'Précommande supprimée';
			default:
				return event;
		}
	}

	function formatValue(value: unknown, field?: string) {
		if (value === null || value === undefined) return '—';
		if (
			['priceCents', 'unitPriceCents', 'totalPriceCents'].includes(field ?? '') &&
			typeof value === 'number'
		) {
			return new Intl.NumberFormat('fr-FR', { style: 'currency', currency: 'EUR' }).format(
				value / 100
			);
		}
		if (field === 'variantPricesCents' && typeof value === 'object' && !Array.isArray(value)) {
			return Object.entries(value)
				.map(
					([variant, cents]) =>
						`${variant}: ${typeof cents === 'number' ? new Intl.NumberFormat('fr-FR', { style: 'currency', currency: 'EUR' }).format(cents / 100) : '—'}`
				)
				.join(', ');
		}
		if (typeof value === 'string') return value;
		if (typeof value === 'number' || typeof value === 'boolean') return String(value);
		if (Array.isArray(value)) return value.join(', ') || '—';
		return JSON.stringify(value);
	}

	function fieldLabel(field: string) {
		const labels: Record<string, string> = {
			name: 'Nom',
			description: 'Description',
			variants: 'Tailles / variantes',
			images: 'Images',
			isVisible: 'Visibilité boutique',
			visibleAt: 'Date de publication',
			allowPreorder: 'Précommandes autorisées',
			priceCents: 'Prix de base (€)',
			variantPricesCents: 'Prix par variante (€)',
			product: 'Fiche produit',
			stock: 'Stock',
			roles: 'Rôles',
			groups: 'Groupes',
			status: 'État',
			deliveredQuantity: 'Quantité livrée',
			order: 'Commande',
			orderType: 'Type',
			type: 'Type de réservation',
			variant: 'Variante',
			quantity: 'Quantité',
			unitPriceCents: 'Prix unitaire (€)',
			totalPriceCents: 'Total (€)'
		};
		return labels[field] ?? field;
	}
</script>

<section class="mx-auto max-w-6xl">
	<header class="mb-5 flex flex-wrap items-end justify-between gap-4">
		<div>
			<p class="text-xs font-semibold tracking-[0.18em] text-neutral-500 uppercase">
				Administration
			</p>
			<h1 class="mt-1 text-2xl font-semibold text-neutral-50">Historique</h1>
			<p class="mt-1 text-sm text-neutral-400">
				{data.productPath
					? `Modifications du produit ${data.productPath}`
					: 'Historique des utilisateurs, produits, stocks, commandes et précommandes.'}
			</p>
		</div>
		{#if data.productPath || data.filters.event || data.filters.group || data.filters.target || data.filters.actor}
			<a
				href="/admin/logs"
				class="inline-flex items-center gap-2 border border-neutral-700 px-3 py-2 text-sm text-neutral-300 transition-colors hover:bg-neutral-800"
			>
				<Icon icon="mdi:arrow-left" class="size-4" />
				Tous les logs
			</a>
		{/if}
	</header>

	<form
		method="GET"
		class="mb-5 grid gap-3 rounded-md border border-neutral-800 bg-neutral-900 p-4 sm:grid-cols-2 lg:grid-cols-4"
	>
		<label class="text-xs text-neutral-400">
			Événement
			<select
				name="event"
				class="mt-1 w-full rounded-md border border-neutral-700 bg-neutral-950 px-3 py-2 text-sm text-neutral-100"
			>
				<option value="">Tous les événements</option>
				{#each data.eventOptions as eventName (eventName)}
					<option value={eventName} selected={data.filters.event === eventName}>
						{eventLabel(eventName)}
					</option>
				{/each}
			</select>
		</label>
		<label class="text-xs text-neutral-400">
			Groupe
			<select
				name="group"
				class="mt-1 w-full rounded-md border border-neutral-700 bg-neutral-950 px-3 py-2 text-sm text-neutral-100"
			>
				<option value="">Tous les groupes</option>
				{#each data.groups as group (group)}
					<option value={group} selected={data.filters.group === group}>{group}</option>
				{/each}
			</select>
		</label>
		<label class="text-xs text-neutral-400">
			Cible
			<input
				type="search"
				name="target"
				value={data.filters.target ?? ''}
				maxlength="150"
				placeholder="Produit, utilisateur ou ID commande"
				class="mt-1 w-full rounded-md border border-neutral-700 bg-neutral-950 px-3 py-2 text-sm text-neutral-100 placeholder:text-neutral-600"
			/>
		</label>
		<label class="text-xs text-neutral-400">
			Auteur
			<input
				type="search"
				name="actor"
				value={data.filters.actor ?? ''}
				maxlength="150"
				placeholder="Nom ou identifiant"
				class="mt-1 w-full rounded-md border border-neutral-700 bg-neutral-950 px-3 py-2 text-sm text-neutral-100 placeholder:text-neutral-600"
			/>
		</label>
		{#if data.productPath}<input type="hidden" name="product" value={data.productPath} />{/if}
		<div class="flex items-center gap-2 sm:col-span-2 lg:col-span-4">
			<button
				type="submit"
				class="rounded-md bg-indigo-500 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-indigo-400"
			>
				Filtrer
			</button>
			<a
				href="/admin/logs"
				class="rounded-md border border-neutral-700 px-4 py-2 text-sm text-neutral-300 transition-colors hover:bg-neutral-800"
			>
				Effacer
			</a>
			<span class="ml-auto text-xs text-neutral-500">
				{data.events.length} résultat{data.events.length === 1 ? '' : 's'}
			</span>
		</div>
	</form>

	{#if data.events.length > 0}
		<div class="overflow-hidden rounded-md border border-neutral-800 bg-neutral-900">
			<div class="overflow-x-auto">
				<table class="w-full border-collapse text-left">
					<thead>
						<tr
							class="border-b border-neutral-800 bg-neutral-950/40 text-xs font-medium tracking-wider text-neutral-400 uppercase"
						>
							<th scope="col" class="px-4 py-3">Date</th>
							<th scope="col" class="px-4 py-3">Événement</th>
							<th scope="col" class="px-4 py-3">Cible</th>
							<th scope="col" class="px-4 py-3">Auteur</th>
							<th scope="col" class="px-4 py-3">Modifications</th>
						</tr>
					</thead>
					<tbody class="divide-y divide-neutral-800">
						{#each data.events as event (event.id)}
							<tr class="align-top hover:bg-neutral-800/30">
								<td class="px-4 py-3 text-sm whitespace-nowrap text-neutral-400">
									<time datetime={event.createdAt.toISOString()}>
										{event.createdAt.toLocaleString('fr-FR', { timeZone: 'Europe/Paris' })}
									</time>
								</td>
								<td class="px-4 py-3">
									<span
										class="inline-flex rounded-md border border-neutral-700 bg-neutral-800 px-2 py-1 text-xs text-neutral-200"
									>
										{eventLabel(event.event, event.orderType)}
									</span>
								</td>
								<td class="px-4 py-3">
									{#if event.productPath}
										<a
											href={`/admin/logs?product=${encodeURIComponent(event.productPath)}`}
											class="font-medium text-neutral-100 hover:text-indigo-300 hover:underline"
										>
											{event.productName || event.productPath}
										</a>
										<code class="mt-1 block text-xs break-all text-neutral-600">
											{event.productPath}
										</code>
									{/if}
									{#if event.orderId}
										<code class="mt-1 block text-xs break-all text-neutral-500">
											Commande {event.orderId}
										</code>
									{/if}
									{#if event.userUid}
										<p class="font-medium text-neutral-100">
											{event.userName || event.userEmail || event.userUid}
										</p>
										{#if event.userEmail}
											<p class="mt-1 text-xs text-neutral-500">{event.userEmail}</p>
										{/if}
										<code class="mt-1 block text-xs break-all text-neutral-600">
											{event.userUid}
										</code>
									{/if}
									{#if event.group}
										<p class="mt-1">
											<span
												class="inline-flex rounded-md border px-1.5 py-0.5 text-xs"
												style={getGroupStyle(event.group, data.groupColors[event.group])}
											>
												{event.group}
											</span>
										</p>
									{/if}
								</td>
								<td class="px-4 py-3 text-sm text-neutral-300">
									{event.actorName || event.actorUid}
									{#if event.actorUid && event.actorName}
										<code class="mt-1 block text-xs break-all text-neutral-600">
											{event.actorUid}
										</code>
									{/if}
								</td>
								<td class="min-w-64 px-4 py-3">
									{#if Object.keys(event.changes).length > 0}
										<ul class="space-y-1.5 text-xs text-neutral-400">
											{#each Object.entries(event.changes) as [field, change] (field)}
												<li>
													<span class="font-medium text-neutral-200">{fieldLabel(field)}</span>:
													<span class="text-red-300">{formatValue(change.before, field)}</span>
													<span class="px-1 text-neutral-600">→</span>
													<span class="text-emerald-300">{formatValue(change.after, field)}</span>
												</li>
											{/each}
										</ul>
									{:else}
										<span class="text-xs text-neutral-500">Aucun détail</span>
									{/if}
								</td>
							</tr>
						{/each}
					</tbody>
				</table>
			</div>
		</div>
		<p class="mt-2 text-right text-xs text-neutral-500">
			Les 200 événements les plus récents maximum.
		</p>
	{:else}
		<div
			class="rounded-md border border-dashed border-neutral-700 bg-neutral-900/50 px-6 py-12 text-center"
		>
			<div
				class="mx-auto flex size-12 items-center justify-center rounded-md bg-neutral-800 text-neutral-400"
			>
				<Icon icon="mdi:history" class="size-6" />
			</div>
			<p class="mt-3 font-medium text-neutral-200">Aucun événement pour le moment</p>
			<p class="mt-1 text-sm text-neutral-500">
				Les commandes, précommandes et changements de gestion apparaîtront ici.
			</p>
		</div>
	{/if}
</section>
