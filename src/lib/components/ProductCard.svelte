<script lang="ts">
	import Icon from '@iconify/svelte';
	import { getGroupStyle } from '#lib/group-style.ts';
	import type { Product } from '#lib/product.ts';
	import ProductEditor from './ProductEditor.svelte';

	interface Props {
		product: Product;
		groups: string[];
		groupColors?: Record<string, string | null>;
	}

	let { product, groups, groupColors = {} }: Props = $props();
	let editing = $state(false);
	const scheduled = $derived(
		product.isVisible && product.visibleAt !== null && product.visibleAt.getTime() > Date.now()
	);
	const basePrice = $derived(
		product.priceCents === null
			? 'Prix à renseigner'
			: new Intl.NumberFormat('fr-FR', { style: 'currency', currency: 'EUR' }).format(
					product.priceCents / 100
				)
	);
</script>

<article class="overflow-hidden rounded-md border border-neutral-800 bg-neutral-900">
	<div class="flex flex-col gap-4 p-4 sm:flex-row">
		<div
			class="flex size-24 shrink-0 items-center justify-center overflow-hidden rounded-md border border-neutral-800 bg-neutral-950"
		>
			{#if product.images[0]}
				<img src={product.images[0]} alt={product.name} class="size-full object-cover" />
			{:else}
				<Icon icon="mdi:image-outline" class="size-8 text-neutral-600" />
			{/if}
		</div>
		<div class="min-w-0 flex-1">
			<div class="flex flex-wrap items-start justify-between gap-3">
				<div class="min-w-0">
					<div class="mb-1 flex flex-wrap items-center gap-2">
						<span
							class="inline-flex rounded-md border px-2 py-0.5 text-xs font-medium"
							style={getGroupStyle(product.group, groupColors[product.group])}
						>
							{product.group}
						</span>
						<span
							class={[
								'inline-flex rounded-md border px-2 py-0.5 text-xs',
								product.isVisible
									? scheduled
										? 'border-amber-500/30 bg-amber-500/10 text-amber-200'
										: 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300'
									: 'border-neutral-700 bg-neutral-800 text-neutral-400'
							]}
						>
							{scheduled ? 'Publication programmée' : product.isVisible ? 'Visible' : 'Masqué'}
						</span>
						{#if product.allowPreorder}
							<span
								class="inline-flex rounded-md border border-amber-500/30 bg-amber-500/10 px-2 py-0.5 text-xs text-amber-200"
							>
								Précommandes autorisées
							</span>
						{/if}
						<code class="text-xs break-all text-neutral-500">{product.path}</code>
					</div>
					<h2 class="text-lg font-semibold text-neutral-100">{product.name}</h2>
					<p class="mt-1 text-sm font-medium text-neutral-300">{basePrice}</p>
				</div>
				<button
					type="button"
					class="inline-flex shrink-0 items-center gap-2 rounded-md border border-neutral-700 px-3 py-2 text-sm text-neutral-300 transition-colors hover:border-neutral-500 hover:bg-neutral-800 hover:text-white"
					aria-expanded={editing}
					onclick={() => (editing = !editing)}
				>
					<Icon icon={editing ? 'mdi:close' : 'mdi:pencil-outline'} class="size-4" />
					{editing ? 'Fermer' : 'Modifier'}
				</button>
			</div>

			{#if product.description}
				<p class="mt-2 line-clamp-2 text-sm text-neutral-400">{product.description}</p>
			{/if}

			<div class="mt-3 flex flex-wrap gap-1.5">
				{#each product.variants as variant (variant)}
					<span
						class="rounded-md border border-neutral-700 bg-neutral-800 px-2 py-1 text-xs text-neutral-300"
					>
						{variant}{#if product.variantPricesCents[variant] !== undefined}
							· {new Intl.NumberFormat('fr-FR', { style: 'currency', currency: 'EUR' }).format(
								product.variantPricesCents[variant] / 100
							)}
						{/if}
					</span>
				{:else}
					<span class="text-xs text-neutral-500">Aucune taille ou variante renseignée</span>
				{/each}
				{#if product.images.length > 1}
					<span class="ml-auto inline-flex items-center gap-1 text-xs text-neutral-500">
						<Icon icon="mdi:image-multiple-outline" class="size-4" />
						{product.images.length} images
					</span>
				{/if}
			</div>
		</div>
	</div>

	{#if editing}
		<div class="border-t border-neutral-800 bg-neutral-950/40 p-4">
			<ProductEditor {groups} {groupColors} {product} />
			<form method="POST" action="?/deleteProduct" class="mt-4 flex justify-end">
				<input type="hidden" name="path" value={product.path} />
				<button
					type="submit"
					class="rounded-md border border-red-900 px-3 py-2 text-sm text-red-300 transition-colors hover:bg-red-950/60"
					onclick={(event) => {
						if (!confirm(`Supprimer « ${product.name} » ?`)) event.preventDefault();
					}}
				>
					Supprimer ce produit
				</button>
			</form>
		</div>
	{/if}
</article>
