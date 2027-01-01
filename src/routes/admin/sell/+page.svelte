<script lang="ts">
	import Icon from '@iconify/svelte';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();
	let search = $state('');

	let filteredOrders = $derived.by(() => {
		const query = search.trim().toLocaleLowerCase('fr-FR');
		if (!query) return data.orders;
		return data.orders.filter((order) =>
			[order.userName, order.userEmail, order.userUid]
				.filter(Boolean)
				.some((value) => value.toLocaleLowerCase('fr-FR').includes(query))
		);
	});

	function formatPrice(cents: number | undefined) {
		if (cents === undefined) return '—';
		return new Intl.NumberFormat('fr-FR', { style: 'currency', currency: 'EUR' }).format(
			cents / 100
		);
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

		<p class="mb-3 text-xs text-neutral-500">
			{filteredOrders.length} commande{filteredOrders.length === 1 ? '' : 's'}
			{search.trim() ? ' trouvée' + (filteredOrders.length === 1 ? '' : 's') : ''}
		</p>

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
