<script lang="ts">
	import Icon from '@iconify/svelte';
	import type { PageProps } from './$types';
	import { getGroupShopStyle, getGroupSurfaceStyle } from '#lib/group-style.ts';

	let { data }: PageProps = $props();
	let selectedGroup = $state('');
	const activeGroup = $derived(selectedGroup || data.groups[0]?.name || '');

	const productsByDateAndPath = $derived.by(() => {
		const products = data.products.filter((product) => product.group === activeGroup);
		const dates = new Map<string, Map<string, typeof products>>();

		for (const product of products) {
			const publishedAt = product.visibleAt ?? product.createdAt;
			const date = new Date(publishedAt);
			const dateKey = Number.isNaN(date.getTime()) ? 'unknown' : date.toISOString().slice(0, 10);
			const folders = product.path.split('/').slice(1, -1).join('/') || 'Général';
			const pathGroups = dates.get(dateKey) ?? new Map<string, typeof products>();
			const pathProducts = pathGroups.get(folders) ?? [];
			pathProducts.push(product);
			pathGroups.set(folders, pathProducts);
			dates.set(dateKey, pathGroups);
		}

		return [...dates.entries()]
			.sort(([left], [right]) => right.localeCompare(left))
			.map(([date, paths]) => ({
				date,
				paths: [...paths.entries()]
					.sort(([left], [right]) => left.localeCompare(right))
					.map(([path, items]) => ({ path, products: items }))
			}));
	});

	function formatDate(date: string) {
		if (date === 'unknown') return 'Nouveautés';
		return new Date(`${date}T12:00:00`).toLocaleDateString('fr-FR', {
			day: 'numeric',
			month: 'long',
			year: 'numeric'
		});
	}

	function productPriceLabel(product: (typeof data.products)[number]) {
		const prices = product.variants
			.map((variant) => variant.priceCents)
			.filter((price): price is number => typeof price === 'number' && Number.isSafeInteger(price))
			.sort((left, right) => left - right);
		if (prices.length === 0) return 'Prix à venir';
		const formatted = new Intl.NumberFormat('fr-FR', {
			style: 'currency',
			currency: 'EUR'
		}).format(prices[0] / 100);
		return prices.some((price) => price !== prices[0]) ? `À partir de ${formatted}` : formatted;
	}
</script>

<svelte:head>
	<title>Boutique ENSTA</title>
	<meta
		name="description"
		content="Découvrez les produits proposés par les associations de l'ENSTA."
	/>
</svelte:head>

<main
	class="min-h-[calc(100vh-6rem)] bg-stone-50 px-4 pt-6 pb-14 text-neutral-900 sm:px-6 sm:pt-10"
>
	<div class="mx-auto max-w-6xl">
		<header class="mb-6">
			<!-- <p class="text-sm font-medium text-emerald-700">Les assos de l'ENSTA</p> -->
			<h1 class="mt-1 text-3xl font-semibold tracking-tight text-neutral-950 sm:text-4xl">
				Boutique
			</h1>
			<p class="mt-2 max-w-xl text-sm leading-6 text-neutral-600 sm:text-base">
				Retrouvez ici les produits proposés par les associations de l'ENSTA.
			</p>
		</header>

		<nav
			aria-label="Filtrer par association"
			class="-mx-4 mb-8 overflow-x-auto px-4 py-2 pb-2 sm:mx-0 sm:px-2"
		>
			<div class="flex w-max min-w-full gap-3">
				{#each data.groups as group (group.name)}
					<button
						type="button"
						class={[
							'flex max-w-28 min-w-20 flex-col items-center gap-2 rounded-xl px-3 py-2 text-xs transition-colors',
							activeGroup === group.name
								? 'bg-emerald-50 text-emerald-950 ring-1 ring-emerald-200'
								: 'text-neutral-600 hover:bg-neutral-100 hover:text-neutral-950'
						]}
						aria-pressed={activeGroup === group.name}
						onclick={() => (selectedGroup = group.name)}
					>
						<span
							class="flex size-12 items-center justify-center overflow-hidden rounded-full bg-neutral-200 text-base font-semibold"
							style={getGroupSurfaceStyle(group.name, group.color)}
						>
							{#if group.logo}
								<img src={group.logo} alt="" class="size-full object-cover" />
							{:else}
								{group.name.slice(0, 1).toUpperCase()}
							{/if}
						</span>
						<span class="w-full truncate text-center">{group.name}</span>
					</button>
				{/each}
			</div>
		</nav>

		{#if productsByDateAndPath.length > 0}
			<div class="space-y-10">
				{#each productsByDateAndPath as dateSection (dateSection.date)}
					<section aria-labelledby={`date-${dateSection.date}`}>
						<h2
							id={`date-${dateSection.date}`}
							class="mb-4 flex items-center gap-3 text-xs font-semibold tracking-[0.14em] text-neutral-500 uppercase"
						>
							<span>{formatDate(dateSection.date)}</span>
							<span class="h-px grow bg-neutral-200"></span>
						</h2>
						<div class="space-y-7">
							{#each dateSection.paths as pathSection (pathSection.path)}
								<section>
									{#if pathSection.path !== 'Général'}
										<h3 class="mb-3 text-sm font-medium text-neutral-700">
											{pathSection.path.replaceAll('/', ' / ')}
										</h3>
									{/if}
									<div class="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-5 lg:grid-cols-4">
										{#each pathSection.products as product (product.path)}
											<a
												href={`/shop/${product.path}`}
												class="group overflow-hidden rounded-xl border border-neutral-200 bg-white transition hover:-translate-y-0.5 hover:border-neutral-300 hover:shadow-md"
											>
												<div class="relative aspect-4/5 overflow-hidden bg-neutral-100">
													{#if product.images[0]}
														<img
															src={product.images[0]}
															alt={product.name}
															loading="lazy"
															class="size-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
														/>
													{:else}
														<div
															class="flex size-full items-center justify-center text-neutral-300"
														>
															<Icon icon="mdi:image-outline" class="size-10" />
														</div>
													{/if}
												</div>
												<div class="p-3 sm:p-4">
													<p
														class="inline-flex max-w-full truncate rounded-full border px-2 py-0.5 text-[11px] font-medium"
														style={getGroupShopStyle(
															product.group,
															data.groups.find((group) => group.name === product.group)?.color
														)}
													>
														{product.group}
													</p>
													<h3
														class="mt-1 line-clamp-2 min-h-10 text-sm font-semibold text-neutral-950 sm:text-base"
													>
														{product.name}
													</h3>
													<p class="mt-1 text-sm font-semibold text-neutral-900">
														{productPriceLabel(product)}
													</p>
													{#if product.description}
														<p class="mt-1 line-clamp-2 text-xs leading-5 text-neutral-500">
															{product.description}
														</p>
													{/if}
													<div class="mt-3 flex flex-wrap gap-1">
														{#each product.variants as variant (variant.name)}
															<span
																class="rounded-full bg-neutral-100 px-2 py-1 text-[10px] text-neutral-600"
															>
																{variant.name}
															</span>
														{/each}
													</div>
												</div>
											</a>
										{/each}
									</div>
								</section>
							{/each}
						</div>
					</section>
				{/each}
			</div>
		{:else}
			<div class="rounded-2xl bg-white px-6 py-14 text-center">
				<div
					class="mx-auto flex size-14 items-center justify-center rounded-full bg-emerald-50 text-emerald-700"
				>
					<Icon icon="mdi:storefront-outline" class="size-7" />
				</div>
				<p class="mt-4 font-medium text-neutral-900">Rien à voir ici pour le moment</p>
				<p class="mt-1 text-sm text-neutral-500">Les nouveautés apparaîtront bientôt.</p>
			</div>
		{/if}
	</div>
</main>
