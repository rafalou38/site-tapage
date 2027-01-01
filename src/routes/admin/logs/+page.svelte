<script lang="ts">
	import Icon from '@iconify/svelte';
	import type { PageProps } from './$types';
	import { getGroupStyle } from '#lib/group-style.ts';

	let { data }: PageProps = $props();

	function eventLabel(event: string) {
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
				return 'Commande livrée';
			case 'order.deleted':
				return 'Commande supprimée';
			default:
				return event;
		}
	}

	function formatValue(value: unknown, field?: string) {
		if (value === null || value === undefined) return '—';
		if (field === 'priceCents' && typeof value === 'number') {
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
			order: 'Commande'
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
					: 'Modifications récentes des utilisateurs, produits et stocks.'}
			</p>
		</div>
		{#if data.productPath}
			<a
				href="/admin/logs"
				class="inline-flex items-center gap-2 border border-neutral-700 px-3 py-2 text-sm text-neutral-300 transition-colors hover:bg-neutral-800"
			>
				<Icon icon="mdi:arrow-left" class="size-4" />
				Tous les logs
			</a>
		{/if}
	</header>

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
										{eventLabel(event.event)}
									</span>
								</td>
								<td class="px-4 py-3">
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
									{:else if event.productPath}
										<a
											href={`/admin/logs?product=${encodeURIComponent(event.productPath)}`}
											class="font-medium text-neutral-100 hover:text-indigo-300 hover:underline"
										>
											{event.productName}
										</a>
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
										<code class="mt-1 block text-xs break-all text-neutral-600">
											{event.productPath}
										</code>
									{/if}
								</td>
								<td class="px-4 py-3 text-sm text-neutral-300">
									{event.actorName || event.actorUid}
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
				Les changements d’utilisateurs, de produits et de stocks apparaîtront ici.
			</p>
		</div>
	{/if}
</section>
