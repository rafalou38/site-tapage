<script lang="ts">
	import Icon from '@iconify/svelte';
	import type { PageProps } from './$types';
	import { getGroupStyle } from '#lib/group-style.ts';

	let { data, form }: PageProps = $props();

	const productsByGroup = $derived(
		data.groups.map((group) => {
			const products = data.products.filter((product) => product.group === group);
			return { group, products };
		})
	);

	function getFormId(path: string) {
		return `stock-${encodeURIComponent(path)}`;
	}

	function getQuantity(product: (typeof data.products)[number], variant: string) {
		return product.stock.find((item) => item.name === variant)?.quantity ?? 0;
	}

	function getOrdered(product: (typeof data.products)[number], variant: string) {
		return product.stock.find((item) => item.name === variant)?.ordered ?? 0;
	}

	function getPreordered(product: (typeof data.products)[number], variant: string) {
		return product.stock.find((item) => item.name === variant)?.preordered ?? 0;
	}

	function getAvailable(product: (typeof data.products)[number], variant: string) {
		return Math.max(0, getQuantity(product, variant) - getOrdered(product, variant));
	}
</script>

<section class="mx-auto max-w-6xl">
	<header class="mb-5 flex flex-wrap items-end justify-between gap-4">
		<div>
			<p class="text-xs font-semibold tracking-[0.18em] text-neutral-500 uppercase">
				Administration
			</p>
			<h1 class="mt-1 text-2xl font-semibold text-neutral-50">Stocks</h1>
			<p class="mt-1 text-sm text-neutral-400">
				Stock réel et disponibilité par produit et variante. Les commandes et précommandes
				apparaîtront ici lorsque leur gestion sera disponible.
			</p>
			<p class="mt-2 text-xs text-neutral-500">
				Format : <span class="text-emerald-300">disponible</span>
				(<span class="text-sky-300">réel</span> −
				<span class="text-amber-300">commandé</span>).
			</p>
		</div>
		<span class="border border-neutral-700 bg-neutral-800 px-3 py-1 text-sm text-neutral-300">
			{data.products.length} produit{data.products.length === 1 ? '' : 's'}
		</span>
	</header>

	{#if form?.message}
		<p class="mb-4 border border-red-900 bg-red-950/50 px-4 py-3 text-sm text-red-200" role="alert">
			{form.message}
		</p>
	{/if}

	{#if productsByGroup.length > 0}
		<div class="space-y-5">
			{#each productsByGroup as section (section.group)}
				<section class="overflow-hidden rounded-md border border-neutral-800 bg-neutral-900">
					<header
						class="flex flex-wrap items-center justify-between gap-3 border-b border-neutral-800 bg-neutral-950/40 px-4 py-3"
					>
						<div class="flex items-center gap-3">
							<span
								class="inline-flex rounded-md border px-2.5 py-1 text-sm font-medium"
								style={getGroupStyle(section.group, data.groupColors[section.group])}
							>
								{section.group}
							</span>
							<span class="text-sm text-neutral-500">
								{section.products.length} produit{section.products.length === 1 ? '' : 's'}
							</span>
						</div>
						<Icon icon="mdi:warehouse" class="size-5 text-neutral-500" />
					</header>

					{#if section.products.length > 0}
						<div class="overflow-x-auto">
							<table class="w-full border-collapse text-left">
								<thead>
									<tr
										class="border-b border-neutral-800 text-xs font-medium tracking-wider text-neutral-400 uppercase"
									>
										<th scope="col" class="min-w-60 px-4 py-3">Produit</th>
										<th scope="col" class="px-4 py-3">Stock par variante</th>
									</tr>
								</thead>
								<tbody class="divide-y divide-neutral-800">
									{#each section.products as product (product.path)}
										<tr class="transition-colors hover:bg-neutral-800/30">
											<td class="px-4 py-3">
												<div class="flex items-center gap-3">
													<div
														class="flex size-10 shrink-0 items-center justify-center overflow-hidden rounded-md border border-neutral-800 bg-neutral-950"
													>
														{#if product.images[0]}
															<img src={product.images[0]} alt="" class="size-full object-cover" />
														{:else}
															<Icon icon="mdi:image-outline" class="size-5 text-neutral-600" />
														{/if}
													</div>
													<div class="min-w-0">
														<a
															href={`/admin/logs?product=${encodeURIComponent(product.path)}`}
															class="truncate font-medium text-neutral-100 hover:text-indigo-300 hover:underline"
															title="Voir l’historique de ce produit"
														>
															{product.name}
														</a>
														<p class="truncate text-xs text-neutral-500">{product.path}</p>
													</div>
												</div>
											</td>
											<td class="px-4 py-3">
												<details class="group">
													<summary
														class="flex cursor-pointer list-none flex-wrap items-center gap-x-4 gap-y-2 rounded-md outline-none marker:hidden focus-visible:ring-2 focus-visible:ring-indigo-400 [&::-webkit-details-marker]:hidden"
														aria-label={`Modifier le stock de ${product.name}`}
													>
														{#each product.variants as variant (variant)}
															<span
																class="inline-flex items-center gap-1.5 text-sm whitespace-nowrap"
															>
																<span class="text-xs font-medium text-neutral-400">{variant}</span>
																<span class="font-semibold text-emerald-300">
																	{getAvailable(product, variant)}
																</span>
																<span
																	class={[
																		'text-neutral-500',
																		getQuantity(product, variant) === 0 ? 'opacity-40' : ''
																	]}
																>
																	(<span class="text-sky-300">{getQuantity(product, variant)}</span>
																	<span aria-label="moins">−</span>
																	<span class="text-amber-300">
																		{getOrdered(product, variant)}
																	</span>)
																</span>
															</span>
															{#if getPreordered(product, variant) > 0}
																<span class="text-xs text-amber-300/80">
																	+{getPreordered(product, variant)} préco.
																</span>
															{/if}
														{/each}
														<span
															class="text-xs text-neutral-500 transition-colors group-open:text-indigo-300"
														>
															<Icon
																icon="mdi:chevron-down"
																class="inline size-4 transition-transform group-open:rotate-180"
															/>
															Modifier
														</span>
													</summary>
													<div
														class="mt-3 rounded-md border border-neutral-800 bg-neutral-950/70 p-3"
													>
														<form id={getFormId(product.path)} method="POST" action="?/saveStock">
															<input type="hidden" name="path" value={product.path} />
															<div class="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
																{#each product.variants as variant (variant)}
																	<label class="text-xs text-neutral-400">
																		<span class="mb-1 block">{variant} — stock réel</span>
																		<input type="hidden" name="variant" value={variant} />
																		<input
																			type="number"
																			name="quantity"
																			min="0"
																			max="1000000"
																			step="1"
																			required
																			value={getQuantity(product, variant)}
																			aria-label={`Stock réel ${variant} — ${product.name}`}
																			class="w-full rounded-md border border-neutral-700 bg-neutral-900 px-3 py-2 text-sm text-neutral-100 focus:border-indigo-400 focus:outline-none"
																		/>
																		<span class="mt-1 block text-[11px] text-neutral-500">
																			{getOrdered(product, variant)} commandé ·
																			{getPreordered(product, variant)} précommandé
																		</span>
																	</label>
																{/each}
															</div>
															<div class="mt-3 flex flex-wrap items-center justify-between gap-3">
																<p class="text-xs text-neutral-500">
																	Les valeurs commandées et précommandées seront calculées quand ces
																	fonctions seront disponibles.
																</p>
																<button
																	type="submit"
																	class="inline-flex items-center gap-2 rounded-md bg-indigo-500 px-3 py-2 text-sm font-medium text-white transition-colors hover:bg-indigo-400"
																>
																	<Icon icon="mdi:content-save-outline" class="size-4" />
																	Enregistrer
																</button>
															</div>
														</form>
													</div>
												</details>
											</td>
										</tr>
									{/each}
								</tbody>
							</table>
						</div>
					{:else}
						<p class="px-4 py-6 text-center text-sm text-neutral-500">
							Aucun produit dans ce groupe.
						</p>
					{/if}
				</section>
			{/each}
		</div>
	{:else}
		<div
			class="rounded-md border border-dashed border-neutral-700 bg-neutral-900/50 px-6 py-12 text-center"
		>
			<div
				class="mx-auto flex size-12 items-center justify-center rounded-md bg-neutral-800 text-neutral-400"
			>
				<Icon icon="mdi:warehouse" class="size-6" />
			</div>
			<p class="mt-3 font-medium text-neutral-200">Aucun produit à gérer</p>
			<p class="mt-1 text-sm text-neutral-500">
				Les produits de vos groupes apparaîtront ici une fois créés.
			</p>
		</div>
	{/if}
</section>
