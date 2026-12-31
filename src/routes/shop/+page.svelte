<script lang="ts">
	import Icon from '@iconify/svelte';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
</script>

<section class="mx-auto max-w-6xl px-4 py-8">
	<header class="mb-8">
		<p class="text-xs font-semibold tracking-[0.18em] text-neutral-500 uppercase">Tapage</p>
		<h1 class="mt-1 text-3xl font-semibold text-neutral-50">La boutique</h1>
		<p class="mt-2 text-sm text-neutral-400">
			Découvrez les produits actuellement proposés par les groupes.
		</p>
	</header>

	{#if data.products.length > 0}
		<div class="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
			{#each data.products as product (product.path)}
				<article class="overflow-hidden rounded-md border border-neutral-800 bg-neutral-900">
					<div class="aspect-4/3 overflow-hidden bg-neutral-950">
						{#if product.images[0]}
							<img src={product.images[0]} alt={product.name} class="size-full object-cover" />
						{:else}
							<div class="flex size-full items-center justify-center text-neutral-700">
								<Icon icon="mdi:image-outline" class="size-12" />
							</div>
						{/if}
					</div>
					<div class="p-4">
						<p class="text-xs font-medium tracking-wider text-neutral-500 uppercase">
							{product.group}
						</p>
						<h2 class="mt-1 text-lg font-semibold text-neutral-100">{product.name}</h2>
						{#if product.description}
							<p class="mt-2 text-sm whitespace-pre-line text-neutral-400">
								{product.description}
							</p>
						{/if}
						{#if product.variants.length > 0}
							<div class="mt-3 flex flex-wrap gap-1.5">
								{#each product.variants as variant (variant)}
									<span
										class="rounded-md border border-neutral-700 bg-neutral-800 px-2 py-1 text-xs text-neutral-300"
									>
										{variant}
									</span>
								{/each}
							</div>
						{/if}
						{#if product.allowPreorder}
							<p class="mt-3 inline-flex items-center gap-1.5 text-xs text-amber-300">
								<Icon icon="mdi:clock-outline" class="size-4" />
								Précommandes prévues ; commandes bientôt disponibles.
							</p>
						{:else}
							<p class="mt-3 text-xs text-neutral-500">Commandes bientôt disponibles.</p>
						{/if}
					</div>
				</article>
			{/each}
		</div>
	{:else}
		<div
			class="rounded-md border border-dashed border-neutral-700 bg-neutral-900/50 px-6 py-16 text-center"
		>
			<div
				class="mx-auto flex size-12 items-center justify-center rounded-md bg-neutral-800 text-neutral-400"
			>
				<Icon icon="mdi:store-outline" class="size-6" />
			</div>
			<p class="mt-3 font-medium text-neutral-200">Aucun produit publié pour le moment</p>
			<p class="mt-1 text-sm text-neutral-500">Revenez bientôt découvrir les nouveautés.</p>
		</div>
	{/if}
</section>
