<script lang="ts">
	import Icon from '@iconify/svelte';
	import type { PageProps } from './$types';
	import { getGroupStyle } from '#lib/group-style.ts';

	let { data }: PageProps = $props();

	function formatPrice(cents: number | undefined) {
		if (cents === undefined) return '—';
		return new Intl.NumberFormat('fr-FR', { style: 'currency', currency: 'EUR' }).format(
			cents / 100
		);
	}
</script>

<section class="mx-auto max-w-6xl">
	<header class="mb-6">
		<p class="text-xs font-semibold tracking-[0.18em] text-neutral-500 uppercase">Administration</p>
		<h1 class="mt-1 text-2xl font-semibold text-neutral-50">Commandes</h1>
		<p class="mt-2 text-sm text-neutral-400">
			Réservations immédiates et précommandes. Paiement via HelloAsso à venir.
		</p>
	</header>

	{#if data.orders.length > 0}
		<div class="overflow-hidden rounded-md border border-neutral-800 bg-neutral-900">
			<div class="overflow-x-auto">
				<table class="w-full border-collapse text-left">
					<thead>
						<tr
							class="border-b border-neutral-800 bg-neutral-950/40 text-xs font-medium tracking-wider text-neutral-400 uppercase"
						>
							<th scope="col" class="px-4 py-3">Date</th>
							<th scope="col" class="px-4 py-3">Statut</th>
							<th scope="col" class="px-4 py-3">Article</th>
							<th scope="col" class="px-4 py-3">Quantité</th>
							<th scope="col" class="px-4 py-3">Prix total</th>
							<th scope="col" class="px-4 py-3">Utilisateur</th>
						</tr>
					</thead>
					<tbody class="divide-y divide-neutral-800">
						{#each data.orders as order (order.id)}
							<tr class="align-top hover:bg-neutral-800/30">
								<td class="px-4 py-3 text-sm whitespace-nowrap text-neutral-400">
									<time datetime={order.createdAt.toISOString()}>
										{order.createdAt.toLocaleString('fr-FR', { timeZone: 'Europe/Paris' })}
									</time>
								</td>
								<td class="px-4 py-3">
									<span
										class={[
											'inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium',
											order.type === 'order'
												? 'bg-emerald-500/10 text-emerald-300'
												: 'bg-amber-500/10 text-amber-300'
										]}
									>
										<Icon
											icon={order.type === 'order'
												? 'mdi:check-circle-outline'
												: 'mdi:clock-outline'}
											class="size-4"
										/>
										{order.type === 'order' ? 'Réservée' : 'Précommande'}
									</span>
								</td>
								<td class="px-4 py-3">
									<p class="font-medium text-neutral-100">{order.productName}</p>
									<p class="mt-1 flex flex-wrap items-center gap-1.5 text-xs text-neutral-400">
										<span
											class="inline-flex rounded-md border px-1.5 py-0.5 font-medium"
											style={getGroupStyle(order.group, data.groupColors[order.group])}
										>
											{order.group}
										</span>
										<span>· {order.variant}</span>
									</p>
									<code class="mt-1 block text-xs break-all text-neutral-600">
										{order.productPath}
									</code>
								</td>
								<td class="px-4 py-3 text-sm font-semibold text-neutral-200">{order.quantity}</td>
								<td class="px-4 py-3 text-sm text-neutral-300">
									<p class="font-semibold text-neutral-100">{formatPrice(order.totalPriceCents)}</p>
									<p class="mt-1 text-xs text-neutral-500">
										{formatPrice(order.unitPriceCents)} / unité
									</p>
								</td>
								<td class="px-4 py-3 text-sm text-neutral-300">
									<p>{order.userName || order.userUid}</p>
									<p class="mt-1 text-xs text-neutral-500">{order.userEmail}</p>
								</td>
							</tr>
						{/each}
					</tbody>
				</table>
			</div>
		</div>
		<p class="mt-2 text-right text-xs text-neutral-500">
			Les 500 réservations les plus récentes maximum.
		</p>
	{:else}
		<div
			class="rounded-md border border-dashed border-neutral-700 bg-neutral-900/50 px-6 py-12 text-center"
		>
			<div
				class="mx-auto flex size-12 items-center justify-center rounded-md bg-neutral-800 text-neutral-400"
			>
				<Icon icon="mdi:cart-outline" class="size-6" />
			</div>
			<p class="mt-3 font-medium text-neutral-200">Aucune commande pour le moment</p>
			<p class="mt-1 text-sm text-neutral-500">Les prochaines réservations apparaîtront ici.</p>
		</div>
	{/if}
</section>
