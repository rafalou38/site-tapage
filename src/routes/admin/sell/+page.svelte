<script lang="ts">
	import Icon from '@iconify/svelte';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();
	let search = $state('');
	let orderTypeFilter = $state<'all' | 'order' | 'preorder'>('all');
	let deliveryFilter = $state<'pending' | 'delivered'>('pending');

	let filteredOrders = $derived.by(() => {
		const query = search.trim().toLocaleLowerCase('fr-FR');
		return data.orders.filter(
			(order) =>
				(deliveryFilter === 'delivered'
					? order.status === 'delivered'
					: order.status !== 'delivered') &&
				(orderTypeFilter === 'all' || order.type === orderTypeFilter) &&
				(!query ||
					[order.userName, order.userEmail, order.userUid]
						.filter(Boolean)
						.some((value) => value.toLocaleLowerCase('fr-FR').includes(query)))
		);
	});

	function formatPrice(cents: number | undefined) {
		if (cents === undefined) return '—';
		return new Intl.NumberFormat('fr-FR', { style: 'currency', currency: 'EUR' }).format(
			cents / 100
		);
	}

	function countOrders(type: 'order' | 'preorder') {
		return data.orders.filter(
			(order) =>
				order.type === type &&
				(deliveryFilter === 'delivered'
					? order.status === 'delivered'
					: order.status !== 'delivered')
		).length;
	}

	function countByDelivery(status: 'pending' | 'delivered') {
		return data.orders.filter((order) =>
			status === 'delivered' ? order.status === 'delivered' : order.status !== 'delivered'
		).length;
	}

	function countPendingPreorders() {
		return data.orders.filter((order) => order.type === 'preorder' && order.status !== 'delivered')
			.length;
	}
</script>

<section class="mx-auto max-w-5xl">
	<header class="mb-6">
		<p class="text-xs font-semibold tracking-[0.18em] text-neutral-500 uppercase">Administration</p>
		<h1 class="mt-1 text-2xl font-semibold text-neutral-50">Perm vente</h1>
		<p class="mt-2 text-sm text-neutral-400">
			Choisissez un article pour retrouver ses commandes, rechercher un utilisateur et confirmer les
			livraisons.
		</p>
	</header>

	{#if data.showSuccess}
		<p
			class="mb-4 rounded-md border border-emerald-800 bg-emerald-950/40 px-4 py-3 text-sm text-emerald-200"
			role="status"
		>
			La commande a été validée et le stock mis à jour.
		</p>
	{/if}

	{#if data.promotionSummary.promoted !== undefined && data.promotionSummary.promoted > 0}
		<p
			class="mb-4 rounded-md border border-sky-800 bg-sky-950/40 px-4 py-3 text-sm text-sky-200"
			role="status"
		>
			{data.promotionSummary.promoted} précommande{data.promotionSummary.promoted === 1 ? '' : 's'} convertie{data
				.promotionSummary.promoted === 1
				? ''
				: 's'} en commande.
			{#if data.promotionSummary.remaining}
				{data.promotionSummary.remaining} reste{data.promotionSummary.remaining === 1 ? '' : 'nt'}
				en attente de stock.
			{:else}
				Toutes les précommandes en attente ont été traitées.
			{/if}
		</p>
	{/if}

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
		class="mb-5 flex flex-col gap-3 rounded-md border border-neutral-800 bg-neutral-900 p-4 sm:flex-row sm:items-end"
	>
		<label class="min-w-0 flex-1 text-xs text-neutral-400">
			Produit
			<select
				name="product"
				value={data.selectedPath}
				onchange={(event) => event.currentTarget.form?.requestSubmit()}
				class="mt-1 w-full rounded-md border border-neutral-700 bg-neutral-950 px-3 py-2.5 text-sm text-neutral-100"
			>
				<option value="">Choisir un produit…</option>
				{#each data.products as product (product.path)}
					<option value={product.path}>
						{product.name} — {product.group}
					</option>
				{/each}
			</select>
		</label>
	</form>

	{#if data.selectedProduct}
		<div class="mb-4 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
			<div>
				<p class="text-xs text-neutral-500">{data.selectedProduct.group}</p>
				<h2 class="text-lg font-semibold text-neutral-100">{data.selectedProduct.name}</h2>
			</div>
			<label class="text-xs text-neutral-400 sm:w-80">
				Rechercher un utilisateur
				<div class="relative mt-1">
					<Icon
						icon="mdi:magnify"
						class="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-neutral-500"
					/>
					<input
						type="search"
						bind:value={search}
						placeholder="Nom, e-mail ou identifiant"
						class="w-full rounded-md border border-neutral-700 bg-neutral-900 py-2.5 pr-3 pl-9 text-sm text-neutral-100 placeholder:text-neutral-600"
					/>
				</div>
			</label>
		</div>

		{#if countPendingPreorders() > 0}
			<aside class="mb-4 rounded-md border border-amber-800/70 bg-amber-950/30 p-4">
				<div class="flex items-start gap-3">
					<Icon icon="mdi:clock-alert-outline" class="mt-0.5 size-5 shrink-0 text-amber-300" />
					<div>
						<p class="font-medium text-amber-100">
							{countPendingPreorders()} précommande{countPendingPreorders() === 1 ? '' : 's'} en attente
						</p>
						<p class="mt-1 text-sm text-amber-100/70">
							Quand un réassort arrive, mettez à jour la quantité dans
							<a href="/admin/stocks" class="font-medium text-amber-200 underline">Stocks</a>. Les
							précommandes de chaque variante seront converties dans l’ordre d’arrivée si le stock
							le permet. La promotion réserve le stock sans marquer la commande comme livrée.
						</p>
					</div>
				</div>
				<div class="mt-3 flex flex-wrap gap-2 text-xs text-amber-100/80">
					{#each data.stock as variant (variant.name)}
						<span class="rounded-md border border-amber-800/70 bg-neutral-950/30 px-2 py-1">
							{variant.name}: {Math.max(0, variant.quantity - variant.ordered)} disponible(s) pour conversion
							·
							{variant.preordered} précommandé(s)
						</span>
					{/each}
				</div>
				{#if data.promotablePreorderCount > 0}
					<form method="POST" action="?/promoteAvailablePreorders" class="mt-4">
						<input type="hidden" name="productPath" value={data.selectedPath} />
						<button
							type="submit"
							class="inline-flex items-center justify-center gap-2 rounded-md bg-amber-600 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-amber-500"
						>
							<Icon icon="mdi:playlist-check" class="size-4" />
							Convertir automatiquement les précommandes disponibles ({data.promotablePreorderCount})
						</button>
						<p class="mt-2 text-xs text-amber-100/60">
							Le traitement s’arrête à la première précommande trop volumineuse pour chaque
							variante.
						</p>
					</form>
				{/if}
			</aside>
		{/if}

		<div class="mb-3 flex flex-wrap items-center justify-between gap-3">
			<div class="flex flex-wrap gap-2" aria-label="Filtrer les commandes">
				{#each [{ value: 'pending', label: `Non livrées (${countByDelivery('pending')})` }, { value: 'delivered', label: `Livrées (${countByDelivery('delivered')})` }] as filter (filter.value)}
					<button
						type="button"
						aria-pressed={deliveryFilter === filter.value}
						class={[
							'rounded-md border px-3 py-1.5 text-xs font-medium transition-colors',
							deliveryFilter === filter.value
								? 'border-indigo-400/40 bg-indigo-500/15 text-indigo-200'
								: 'border-neutral-700 text-neutral-400 hover:bg-neutral-800'
						]}
						onclick={() => (deliveryFilter = filter.value as typeof deliveryFilter)}
					>
						{filter.label}
					</button>
				{/each}
			</div>
			<div class="flex flex-wrap gap-2" aria-label="Filtrer par type">
				{#each [{ value: 'all', label: `Toutes (${countByDelivery(deliveryFilter)})` }, { value: 'order', label: `Commandes (${countOrders('order')})` }, { value: 'preorder', label: `Précommandes (${countOrders('preorder')})` }] as filter (filter.value)}
					<button
						type="button"
						aria-pressed={orderTypeFilter === filter.value}
						class={[
							'rounded-md border px-3 py-1.5 text-xs font-medium transition-colors',
							orderTypeFilter === filter.value
								? 'border-indigo-400/40 bg-indigo-500/15 text-indigo-200'
								: 'border-neutral-700 text-neutral-400 hover:bg-neutral-800'
						]}
						onclick={() => (orderTypeFilter = filter.value as typeof orderTypeFilter)}
					>
						{filter.label}
					</button>
				{/each}
			</div>
			<p class="text-xs text-neutral-500">
				{filteredOrders.length} résultat{filteredOrders.length === 1 ? '' : 's'}
				{search.trim() ? ' pour cette recherche' : ''}
			</p>
		</div>

		{#if filteredOrders.length}
			<ul class="space-y-3">
				{#each filteredOrders as order (order.id)}
					<li class="rounded-md border border-neutral-800 bg-neutral-900 p-4 sm:p-5">
						<div class="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
							<div class="min-w-0 space-y-3">
								<div class="flex flex-wrap items-center gap-2">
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
									<span class="text-xs text-neutral-500">
										{order.createdAt.toLocaleString('fr-FR', { timeZone: 'Europe/Paris' })}
									</span>
								</div>

								<div>
									<p class="font-medium text-neutral-100">{order.userName || 'Utilisateur'}</p>
									<p class="text-sm break-all text-neutral-400">
										{order.userEmail || order.userUid}
									</p>
								</div>

								<div class="flex flex-wrap gap-x-5 gap-y-1 text-sm text-neutral-300">
									<span>{order.quantity} × {order.variant}</span>
									<span>{formatPrice(order.totalPriceCents)}</span>
								</div>
							</div>

							{#if order.status !== 'delivered' && order.status !== 'processing' && order.status !== 'deleting'}
								{#if order.type === 'preorder'}
									<div class="shrink-0">
										<p class="max-w-52 text-right text-xs text-amber-200/70">
											En attente de conversion automatique
										</p>
									</div>
								{:else}
									<form method="POST" action="?/deliverOrder" class="shrink-0">
										<input type="hidden" name="id" value={order.id} />
										<input type="hidden" name="productPath" value={data.selectedPath} />
										<button
											type="submit"
											class="inline-flex w-full items-center justify-center gap-2 rounded-md bg-emerald-600 px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-emerald-500 sm:w-auto"
										>
											<Icon icon="mdi:check" class="size-4" />
											Valider la livraison
										</button>
									</form>
								{/if}
							{/if}
						</div>
					</li>
				{/each}
			</ul>
		{:else}
			<div class="rounded-md border border-neutral-800 bg-neutral-900 px-4 py-10 text-center">
				<Icon icon="mdi:package-variant-closed" class="mx-auto size-8 text-neutral-600" />
				<p class="mt-3 text-sm text-neutral-400">
					{search.trim()
						? 'Aucune commande ne correspond à cette recherche.'
						: 'Aucune commande pour ce produit.'}
				</p>
			</div>
		{/if}
	{:else}
		<div class="rounded-md border border-neutral-800 bg-neutral-900 px-4 py-10 text-center">
			<Icon icon="mdi:cursor-default-click-outline" class="mx-auto size-8 text-neutral-600" />
			<p class="mt-3 text-sm text-neutral-400">
				Sélectionnez un produit pour afficher ses commandes.
			</p>
		</div>
	{/if}
</section>
