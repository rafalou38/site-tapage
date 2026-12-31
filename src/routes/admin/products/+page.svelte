<script lang="ts">
	import Icon from '@iconify/svelte';
	import type { PageProps } from './$types';
	import { getGroupStyle } from '#lib/group-style.ts';
	import ProductCard from '#lib/components/ProductCard.svelte';
	import ProductEditor from '#lib/components/ProductEditor.svelte';

	let { data, form }: PageProps = $props();
	let selectedGroup = $state('');
	let showCreateForm = $state(false);

	const visibleProducts = $derived(
		selectedGroup
			? data.products.filter((product) => product.group === selectedGroup)
			: data.products
	);
</script>

<section class="mx-auto max-w-6xl">
	<header class="mb-5 flex flex-wrap items-end justify-between gap-4">
		<div>
			<p class="text-xs font-semibold tracking-[0.18em] text-neutral-500 uppercase">
				Administration
			</p>
			<h1 class="mt-1 text-2xl font-semibold text-neutral-50">Produits</h1>
			<p class="mt-1 text-sm text-neutral-400">
				Le stock est géré séparément et n’est pas affiché ici.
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

	{#if data.groups.length > 0}
		<section class="mb-5 overflow-hidden rounded-md border border-neutral-800 bg-neutral-900">
			<button
				type="button"
				class="flex w-full items-center justify-between gap-3 p-4 text-left transition-colors hover:bg-neutral-800/40"
				aria-expanded={showCreateForm}
				onclick={() => (showCreateForm = !showCreateForm)}
			>
				<span class="flex items-center gap-3">
					<span
						class="flex size-9 items-center justify-center rounded-md bg-indigo-500/15 text-indigo-300 ring-1 ring-indigo-400/20 ring-inset"
					>
						<Icon icon="mdi:plus" class="size-5" />
					</span>
					<span>
						<span class="block font-medium text-neutral-100">Ajouter un produit</span>
						<span class="mt-0.5 block text-sm text-neutral-500">
							Choisissez le groupe, le chemin, les variantes et les images.
						</span>
					</span>
				</span>
				<Icon
					icon={showCreateForm ? 'mdi:chevron-up' : 'mdi:chevron-down'}
					class="size-5 shrink-0 text-neutral-400"
				/>
			</button>

			{#if showCreateForm}
				<div class="border-t border-neutral-800 p-4">
					<ProductEditor groups={data.groups} groupColors={data.groupColors} />
				</div>
			{/if}
		</section>
	{:else}
		<div
			class="mb-5 rounded-md border border-amber-900/70 bg-amber-950/30 p-4 text-sm text-amber-100"
		>
			<Icon icon="mdi:alert-circle-outline" class="mr-2 inline size-5 align-text-bottom" />
			Aucun groupe n’est associé à votre compte. Demandez à un admin de vous attribuer un groupe dans
			la gestion des utilisateurs.
		</div>
	{/if}

	<div class="mb-4 flex flex-wrap items-center gap-2">
		<button
			type="button"
			class={[
				'rounded-md border px-3 py-1.5 text-sm transition-colors',
				selectedGroup === ''
					? 'border-indigo-400/30 bg-indigo-500/10 text-indigo-200'
					: 'border-neutral-800 bg-neutral-900 text-neutral-400 hover:bg-neutral-800'
			]}
			aria-pressed={selectedGroup === ''}
			onclick={() => (selectedGroup = '')}
		>
			Tous mes produits
		</button>
		{#each data.groups as group (group)}
			<button
				type="button"
				class={[
					'rounded-md border px-3 py-1.5 text-sm transition-opacity',
					selectedGroup === group ? 'opacity-100' : 'opacity-60 hover:opacity-80'
				]}
				style={getGroupStyle(group, data.groupColors[group])}
				aria-pressed={selectedGroup === group}
				onclick={() => (selectedGroup = selectedGroup === group ? '' : group)}
			>
				{group}
			</button>
		{/each}
	</div>

	{#if visibleProducts.length > 0}
		<div class="space-y-3">
			{#each visibleProducts as product (product.path)}
				<ProductCard {product} groups={data.groups} groupColors={data.groupColors} />
			{/each}
		</div>
	{:else}
		<div
			class="rounded-md border border-dashed border-neutral-700 bg-neutral-900/50 px-6 py-12 text-center"
		>
			<div
				class="mx-auto flex size-12 items-center justify-center rounded-md bg-neutral-800 text-neutral-400"
			>
				<Icon icon="mdi:tag-outline" class="size-6" />
			</div>
			<p class="mt-3 font-medium text-neutral-200">
				{selectedGroup ? `Aucun produit pour ${selectedGroup}` : 'Aucun produit pour le moment'}
			</p>
			<p class="mt-1 text-sm text-neutral-500">
				Les produits créés dans vos groupes apparaîtront ici.
			</p>
		</div>
	{/if}
</section>
