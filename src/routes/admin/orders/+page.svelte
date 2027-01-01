<script lang="ts">
	import Icon from '@iconify/svelte';
	import type { PageProps } from './$types';
	import { getGroupStyle } from '#lib/group-style.ts';
	import { page } from '$app/state';

	let { data, form }: PageProps = $props();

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
			Gérez les commandes et les livraisons. La validation et la suppression sont réservées aux
			administrateurs.
		</p>
	</header>

	{#if form?.message}
		<p
			class="mb-4 rounded-md border border-red-900 bg-red-950/50 px-4 py-3 text-sm text-red-200"
			role="alert"
		>
			{form.message}
		</p>
	{/if}

	<form
		method="GET"
		class="mb-5 grid gap-3 rounded-md border border-neutral-800 bg-neutral-900 p-4 sm:grid-cols-2 lg:grid-cols-6"
	>
		<label class="text-xs text-neutral-400">
			Groupe
			<select
				name="group"
				class="mt-1 w-full rounded-md border border-neutral-700 bg-neutral-950 px-3 py-2 text-sm text-neutral-100"
			>
				<option value="">Tous mes groupes</option>
				{#each data.groups as group (group)}
					<option value={group} selected={data.filters.group === group}>{group}</option>
				{/each}
			</select>
		</label>
		<label class="text-xs text-neutral-400">
			Produit
			<input
				type="search"
				name="product"
				value={data.filters.product ?? ''}
				placeholder="Nom du produit"
				maxlength="100"
				class="mt-1 w-full rounded-md border border-neutral-700 bg-neutral-950 px-3 py-2 text-sm text-neutral-100 placeholder:text-neutral-600"
			/>
		</label>
		<label class="text-xs text-neutral-400">
			Chemin
			<input
				type="search"
				name="path"
				value={data.filters.path ?? ''}
				placeholder="groupe/dossier/produit"
				maxlength="300"
				class="mt-1 w-full rounded-md border border-neutral-700 bg-neutral-950 px-3 py-2 text-sm text-neutral-100 placeholder:text-neutral-600"
			/>
		</label>
		<label class="text-xs text-neutral-400">
			Client
			<input
				type="search"
				name="user"
				value={data.filters.user ?? ''}
				placeholder="Nom, e-mail ou identifiant"
				maxlength="100"
				class="mt-1 w-full rounded-md border border-neutral-700 bg-neutral-950 px-3 py-2 text-sm text-neutral-100 placeholder:text-neutral-600"
			/>
		</label>
		<label class="text-xs text-neutral-400">
			Type
			<select
				name="type"
				class="mt-1 w-full rounded-md border border-neutral-700 bg-neutral-950 px-3 py-2 text-sm text-neutral-100"
			>
				<option value="">Commande et précommande</option>
				<option value="order" selected={data.filters.type === 'order'}>Commandes</option>
				<option value="preorder" selected={data.filters.type === 'preorder'}>Précommandes</option>
			</select>
		</label>
		<label class="text-xs text-neutral-400">
			État
			<select
				name="status"
				class="mt-1 w-full rounded-md border border-neutral-700 bg-neutral-950 px-3 py-2 text-sm text-neutral-100"
			>
				<option value="">Tous les états</option>
				<option value="pending" selected={data.filters.status === 'pending'}>À livrer</option>
				<option value="delivered" selected={data.filters.status === 'delivered'}>Livrées</option>
			</select>
		</label>
		<div class="flex items-end gap-2 sm:col-span-2 lg:col-span-6">
			<button
				type="submit"
				class="inline-flex items-center gap-2 rounded-md bg-indigo-500 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-indigo-400"
			>
				<Icon icon="mdi:filter-outline" class="size-4" />
				Filtrer
			</button>
			<a
				href="/admin/orders"
				class="rounded-md border border-neutral-700 px-4 py-2 text-sm text-neutral-300 transition-colors hover:bg-neutral-800"
			>
				Effacer
			</a>
			<span class="ml-auto text-xs text-neutral-500">
				{data.orders.length} résultat{data.orders.length === 1 ? '' : 's'}
			</span>
		</div>
	</form>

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
							{#if data.canDeleteOrders}
								<th scope="col" class="px-4 py-3">Actions</th>
							{/if}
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
											order.status === 'delivered'
												? 'bg-sky-500/10 text-sky-300'
												: order.type === 'order'
													? 'bg-emerald-500/10 text-emerald-300'
													: 'bg-amber-500/10 text-amber-300'
										]}
									>
										<Icon
											icon={order.status === 'delivered'
												? 'mdi:check-decagram-outline'
												: order.type === 'order'
													? 'mdi:check-circle-outline'
													: 'mdi:clock-outline'}
											class="size-4"
										/>
										{order.status === 'delivered'
											? 'Livrée'
											: order.status === 'processing' || order.status === 'deleting'
												? 'Traitement en cours'
												: order.type === 'order'
													? 'À livrer'
													: 'Précommande'}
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
								{#if data.canDeleteOrders}
									<td class="px-4 py-3">
										<div class="flex min-w-36 flex-col gap-2">
											{#if data.isAdmin && order.status !== 'delivered' && order.type === 'order'}
												<form method="POST" action="?/deliverOrder">
													<input type="hidden" name="id" value={order.id} />
													<input
														type="hidden"
														name="returnTo"
														value={`${page.url.pathname}${page.url.search}`}
													/>
													<button
														type="submit"
														disabled={order.status === 'processing' || order.status === 'deleting'}
														class="inline-flex w-full items-center justify-center gap-1.5 rounded-md bg-emerald-600 px-2.5 py-2 text-xs font-medium text-white transition-colors hover:bg-emerald-500 disabled:cursor-not-allowed disabled:opacity-50"
													>
														<Icon icon="mdi:check" class="size-4" />
														Valider livraison
													</button>
												</form>
											{:else if data.isAdmin && order.type === 'preorder' && order.status !== 'delivered'}
												<a
													href={`/admin/sell?product=${encodeURIComponent(order.productPath)}`}
													class="inline-flex w-full items-center justify-center gap-1.5 rounded-md border border-amber-800 px-2.5 py-2 text-xs font-medium text-amber-200 transition-colors hover:bg-amber-950/60"
												>
													<Icon icon="mdi:arrow-up-bold-circle-outline" class="size-4" />
													Promouvoir dans Perm vente
												</a>
											{/if}
											<form
												method="POST"
												action="?/deleteOrder"
												onsubmit={(event) => {
													const message =
														order.status === 'delivered'
															? `Supprimer l’historique de livraison de ${order.productName} ? Le stock livré ne sera pas remis.`
															: `Supprimer la réservation de ${order.productName} ? Le stock réservé sera libéré.`;
													if (!confirm(message)) {
														event.preventDefault();
													}
												}}
											>
												<input type="hidden" name="id" value={order.id} />
												<input
													type="hidden"
													name="returnTo"
													value={`${page.url.pathname}${page.url.search}`}
												/>
												<button
													type="submit"
													disabled={order.status === 'processing' || order.status === 'deleting'}
													class="inline-flex w-full items-center justify-center gap-1.5 rounded-md border border-red-900 px-2.5 py-2 text-xs font-medium text-red-300 transition-colors hover:bg-red-950/60 disabled:cursor-not-allowed disabled:opacity-50"
												>
													<Icon icon="mdi:delete-outline" class="size-4" />
													Supprimer
												</button>
											</form>
										</div>
									</td>
								{/if}
							</tr>
						{/each}
					</tbody>
				</table>
			</div>
		</div>
		<p class="mt-2 text-right text-xs text-neutral-500">
			Les 500 réservations les plus récentes maximum dans les groupes accessibles.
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
			<p class="mt-3 font-medium text-neutral-200">Aucune réservation trouvée</p>
			<p class="mt-1 text-sm text-neutral-500">
				Modifiez les filtres ou attendez les prochaines réservations.
			</p>
		</div>
	{/if}
</section>
