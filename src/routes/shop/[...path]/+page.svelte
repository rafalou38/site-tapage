<script lang="ts">
	import Icon from '@iconify/svelte';
	import type { PageProps } from './$types';
	import { getGroupSurfaceStyle } from '#lib/group-style.ts';

	let { data, form }: PageProps = $props();
	let selectedVariant = $state<string | null>(null);
	let quantity = $state(1);
	const activeVariant = $derived(selectedVariant ?? data.variants[0]?.name ?? 'Unique');
	const selectedStock = $derived(
		data.variants.find((variant) => variant.name === activeVariant) ?? data.variants[0]
	);
	const maxQuantity = $derived(
		selectedStock?.preordered
			? data.product.allowPreorder
				? 100
				: 0
			: selectedStock?.available
				? Math.min(100, selectedStock.available)
				: data.product.allowPreorder
					? 100
					: 0
	);
	const totalPriceCents = $derived((selectedStock?.priceCents ?? 0) * quantity);

	function formatPrice(cents: number | null) {
		if (cents === null) return 'Prix à venir';
		return new Intl.NumberFormat('fr-FR', { style: 'currency', currency: 'EUR' }).format(
			cents / 100
		);
	}

	function formatOptionalPrice(cents: number | undefined) {
		return cents === undefined ? '—' : formatPrice(cents);
	}
</script>

<svelte:head>
	<title>{data.product.name} — La boutique Tapage</title>
	<meta name="description" content={data.product.description || data.product.name} />
</svelte:head>

<main class="min-h-[calc(100vh-6rem)] bg-stone-50 px-4 pt-5 pb-14 text-neutral-900 sm:px-6 sm:pt-8">
	<div class="mx-auto max-w-5xl">
		<a
			href="/shop"
			class="inline-flex items-center gap-2 rounded-full px-3 py-2 text-sm text-neutral-600 transition hover:bg-white hover:text-neutral-950"
		>
			<Icon icon="mdi:arrow-left" class="size-4" />
			La boutique
		</a>

		<article class="mt-4 overflow-hidden rounded-2xl bg-white sm:grid sm:grid-cols-2">
			<div class="bg-neutral-100">
				{#if data.product.images.length > 0}
					<div class="aspect-square overflow-hidden sm:aspect-auto sm:min-h-[34rem]">
						<img
							src={data.product.images[0]}
							alt={data.product.name}
							class="size-full object-cover"
						/>
					</div>
					{#if data.product.images.length > 1}
						<div class="grid grid-cols-4 gap-2 p-2">
							{#each data.product.images.slice(1, 5) as image (image)}
								<div class="aspect-square overflow-hidden rounded-lg bg-white">
									<img src={image} alt="" class="size-full object-cover" loading="lazy" />
								</div>
							{/each}
						</div>
					{/if}
				{:else}
					<div
						class="flex aspect-square items-center justify-center text-neutral-300 sm:aspect-auto sm:min-h-[34rem]"
					>
						<Icon icon="mdi:image-outline" class="size-16" />
					</div>
				{/if}
			</div>

			<div class="flex flex-col p-5 sm:p-8">
				<div class="flex items-center gap-2 text-sm font-medium text-neutral-600">
					<span
						class="flex size-8 items-center justify-center overflow-hidden rounded-full bg-neutral-100 text-xs font-semibold"
						style={getGroupSurfaceStyle(data.group.name, data.group.color)}
					>
						{#if data.group.logo}
							<img src={data.group.logo} alt="" class="size-full object-cover" />
						{:else}
							{data.group.name.slice(0, 1).toUpperCase()}
						{/if}
					</span>
					{data.group.name}
				</div>

				<h1 class="mt-4 text-2xl font-semibold tracking-tight text-neutral-950 sm:text-3xl">
					{data.product.name}
				</h1>
				{#if data.product.description}
					<p class="mt-3 text-sm leading-6 whitespace-pre-line text-neutral-600">
						{data.product.description}
					</p>
				{/if}
				<p class="mt-4 text-2xl font-semibold text-neutral-950">
					{formatPrice(selectedStock?.priceCents ?? data.product.priceCents)}
				</p>

				<div class="mt-6 border-t border-neutral-100 pt-5">
					<h2 class="text-sm font-semibold text-neutral-900">Choisir une taille</h2>
					<div class="mt-3 flex flex-wrap gap-2">
						{#each data.variants as variant (variant.name)}
							<button
								type="button"
								class={[
									'min-w-14 rounded-full border px-4 py-2 text-sm transition',
									activeVariant === variant.name
										? 'border-neutral-950 bg-neutral-950 text-white'
										: 'border-neutral-200 bg-white text-neutral-700 hover:border-neutral-400'
								]}
								aria-pressed={selectedVariant === variant.name}
								onclick={() => (selectedVariant = variant.name)}
							>
								{variant.name}
							</button>
						{/each}
					</div>
					{#if selectedStock}
						<p class="mt-3 text-xs text-neutral-500">
							{#if selectedStock.preordered > 0}
								{selectedStock.preordered} précommande{selectedStock.preordered > 1 ? 's' : ''} déjà en
								attente · les nouvelles demandes rejoignent la file
							{:else if selectedStock.available > 0}
								{selectedStock.available} disponible{selectedStock.available > 1 ? 's' : ''}
							{:else if data.product.allowPreorder}
								{#if selectedStock.preordered > 0}
									{selectedStock.preordered} précommande{selectedStock.preordered > 1 ? 's' : ''} déjà
									en attente · précommande ouverte
								{:else}
									Plus de stock pour le moment · précommande ouverte
								{/if}
							{:else}
								Indisponible pour le moment
							{/if}
						</p>
					{/if}
					{#if selectedStock?.priceCents !== null && selectedStock?.priceCents !== undefined}
						<p class="mt-2 text-sm font-medium text-neutral-700">
							{formatPrice(selectedStock.priceCents)}{quantity > 1
								? ` · total ${formatPrice(totalPriceCents)}`
								: ''}
						</p>
					{/if}
				</div>

				{#if form?.success && form.order}
					<div
						class="mt-5 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-900"
						role="status"
					>
						<p class="font-semibold">
							{form.order.type === 'order' ? 'C’est réservé !' : 'Précommande enregistrée !'}
						</p>
						<p class="mt-1">
							{form.order.quantity} × {form.order.variant} · confirmation immédiate, sans paiement pour
							le moment.
						</p>
						<p class="mt-1 font-medium">
							{formatOptionalPrice(form.order.unitPriceCents)} / unité · total
							{formatOptionalPrice(form.order.totalPriceCents)}
						</p>
						{#if form.order.type === 'preorder'}
							<p class="mt-1 text-xs text-emerald-800">
								Tu es ajouté·e à la liste d’attente à
								{form.order.createdAt.toLocaleString('fr-FR', { timeZone: 'Europe/Paris' })}.
							</p>
						{/if}
					</div>
				{:else if form?.message}
					<p
						class="mt-5 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800"
						role="alert"
					>
						{form.message}
					</p>
				{/if}

				<div class="mt-auto pt-6">
					{#if data.user}
						<form method="POST" class="flex flex-col gap-3">
							<input type="hidden" name="variant" value={activeVariant} />
							<label class="text-xs font-medium text-neutral-600">
								Quantité
								<input
									type="number"
									name="quantity"
									min="1"
									max={maxQuantity || undefined}
									bind:value={quantity}
									required
									class="mt-1 w-full rounded-lg border border-neutral-200 bg-white px-3 py-2.5 text-base text-neutral-950 focus:border-emerald-600 focus:outline-none"
								/>
							</label>
							<button
								type="submit"
								disabled={maxQuantity === 0 || selectedStock?.priceCents === null}
								class="inline-flex min-h-12 items-center justify-center gap-2 rounded-full bg-emerald-700 px-5 py-3 text-sm font-semibold text-white transition hover:bg-emerald-800 disabled:cursor-not-allowed disabled:bg-neutral-300"
							>
								<Icon
									icon={selectedStock?.available && !selectedStock.preordered
										? 'mdi:check-circle-outline'
										: 'mdi:clock-outline'}
									class="size-5"
								/>
								{selectedStock?.preordered
									? data.product.allowPreorder
										? 'Rejoindre la file de précommande'
										: 'Précommandes en cours'
									: selectedStock?.available
										? 'Commander maintenant'
										: data.product.allowPreorder
											? 'Précommander'
											: 'Indisponible'}
							</button>
							<p class="text-center text-xs text-neutral-400">
								{selectedStock?.preordered
									? 'Les demandes sont traitées dans l’ordre d’arrivée.'
									: selectedStock?.available
										? 'Réservation immédiate · paiement bientôt disponible'
										: data.product.allowPreorder
											? 'La date de ta précommande fixe ton rang dans la liste d’attente.'
											: 'Cette variante est actuellement épuisée.'}
							</p>
						</form>
					{:else}
						<a
							href="/login"
							class="flex min-h-12 items-center justify-center gap-2 rounded-full bg-emerald-700 px-5 py-3 text-sm font-semibold text-white transition hover:bg-emerald-800"
						>
							<Icon icon="mdi:login" class="size-5" />
							Connecte-toi pour commander
						</a>
					{/if}
				</div>
			</div>
		</article>
	</div>
</main>
