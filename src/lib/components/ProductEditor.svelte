<script lang="ts">
	import { untrack } from 'svelte';
	import { getGroupStyle, toPathSegment } from '#lib/group-style.ts';
	import type { Product } from '#lib/product.ts';

	interface Props {
		groups: string[];
		product?: Product;
	}

	let { groups, product }: Props = $props();
	let selectedGroup = $state(untrack(() => product?.group ?? groups[0] ?? ''));
	let folders = $state(
		untrack(() => (product ? product.path.split('/').slice(1, -1).join('/') : ''))
	);
	let productId = $state(untrack(() => product?.path.split('/').at(-1) ?? ''));
	let imageUrls = $state(untrack(() => product?.images.join('\n') ?? ''));

	const folderSegments = $derived(
		folders
			.split('/')
			.map((segment) => toPathSegment(segment))
			.filter(Boolean)
	);
	const previewPath = $derived(
		[toPathSegment(selectedGroup), ...folderSegments, toPathSegment(productId)]
			.filter(Boolean)
			.join('/')
	);
	const imagePreviews = $derived(
		imageUrls
			.split('\n')
			.map((url) => url.trim())
			.filter(
				(url) => url.startsWith('/') || url.startsWith('https://') || url.startsWith('http://')
			)
			.slice(0, 4)
	);
</script>

<form method="POST" action="?/saveProduct" class="space-y-5">
	{#if product}
		<input type="hidden" name="path" value={product.path} />
		<div class="border border-neutral-800 bg-neutral-950/50 px-3 py-2">
			<p class="text-xs font-semibold tracking-wider text-neutral-500 uppercase">
				Chemin du produit
			</p>
			<code class="mt-1 block text-sm break-all text-indigo-200">{product.path}</code>
		</div>
	{:else}
		<fieldset>
			<legend class="mb-2 text-sm font-medium text-neutral-200">Groupe propriétaire</legend>
			<div class="flex flex-wrap gap-2">
				{#each groups as group (group)}
					<label
						class="inline-flex cursor-pointer items-center gap-2 rounded-md border px-3 py-2 text-sm transition-colors"
						style={getGroupStyle(group)}
					>
						<input
							type="radio"
							name="group"
							value={group}
							bind:group={selectedGroup}
							required
							class="size-4 border-neutral-600 bg-neutral-950 text-indigo-500 focus:ring-indigo-500"
						/>
						{group}
					</label>
				{:else}
					<p class="text-sm text-neutral-500">Aucun groupe ne vous est attribué.</p>
				{/each}
			</div>
		</fieldset>

		<div class="grid gap-4 sm:grid-cols-2">
			<label class="block text-sm text-neutral-300">
				Sous-dossiers <span class="text-neutral-500">(facultatif)</span>
				<input
					type="text"
					name="folders"
					bind:value={folders}
					placeholder="textile/tee-shirts"
					class="mt-1 block w-full border border-neutral-700 bg-neutral-950 px-3 py-2 text-sm text-neutral-100 placeholder:text-neutral-600 focus:border-indigo-400 focus:outline-none"
				/>
				<span class="mt-1 block text-xs text-neutral-500">
					Séparez les niveaux par / ; les espaces seront convertis en tirets.
				</span>
			</label>
			<label class="block text-sm text-neutral-300">
				ID du produit
				<input
					type="text"
					name="productId"
					bind:value={productId}
					required
					pattern="[a-zA-Z0-9][a-zA-Z0-9_-]*"
					placeholder="sweat-campus"
					class="mt-1 block w-full border border-neutral-700 bg-neutral-950 px-3 py-2 text-sm text-neutral-100 placeholder:text-neutral-600 focus:border-indigo-400 focus:outline-none"
				/>
			</label>
		</div>
		<p class="border border-neutral-800 bg-neutral-950/50 px-3 py-2 text-sm text-neutral-400">
			Chemin aperçu :
			<code class="ml-1 break-all text-indigo-200">{previewPath || 'groupe/id-produit'}</code>
		</p>
	{/if}

	<div class="grid gap-4 sm:grid-cols-2">
		<label class="block text-sm text-neutral-300">
			Nom du produit
			<input
				type="text"
				name="name"
				value={product?.name ?? ''}
				required
				maxlength="120"
				class="mt-1 block w-full border border-neutral-700 bg-neutral-950 px-3 py-2 text-sm text-neutral-100 focus:border-indigo-400 focus:outline-none"
			/>
		</label>
		<label class="block text-sm text-neutral-300">
			Tailles / variantes disponibles
			<textarea
				name="variants"
				rows="3"
				maxlength="2000"
				placeholder="S&#10;M&#10;L&#10;XL"
				class="mt-1 block w-full resize-y border border-neutral-700 bg-neutral-950 px-3 py-2 text-sm text-neutral-100 placeholder:text-neutral-600 focus:border-indigo-400 focus:outline-none"
				>{product?.variants.join('\n') ?? ''}</textarea
			>
			<span class="mt-1 block text-xs text-neutral-500">Une taille ou variante par ligne.</span>
		</label>
	</div>

	<label class="block text-sm text-neutral-300">
		Description <span class="text-neutral-500">(facultatif)</span>
		<textarea
			name="description"
			rows="3"
			maxlength="2000"
			value={product?.description ?? ''}
			class="mt-1 block w-full resize-y border border-neutral-700 bg-neutral-950 px-3 py-2 text-sm text-neutral-100 focus:border-indigo-400 focus:outline-none"
		></textarea>
	</label>

	<div>
		<label for={`images-${product?.path ?? 'new'}`} class="block text-sm text-neutral-300">
			Images du produit <span class="text-neutral-500">(URLs d’image)</span>
		</label>
		<textarea
			id={`images-${product?.path ?? 'new'}`}
			name="images"
			bind:value={imageUrls}
			rows="2"
			maxlength="4000"
			placeholder="https://... ou /images/produit.webp"
			class="mt-1 block w-full resize-y border border-neutral-700 bg-neutral-950 px-3 py-2 text-sm text-neutral-100 placeholder:text-neutral-600 focus:border-indigo-400 focus:outline-none"
		></textarea>
		<p class="mt-1 text-xs text-neutral-500">
			L’upload de fichiers n’est pas encore disponible ; les images doivent être hébergées et
			renseignées via leur URL.
		</p>
		{#if imagePreviews.length > 0}
			<div class="mt-3 flex flex-wrap gap-2">
				{#each imagePreviews as image (image)}
					<img
						src={image}
						alt="Aperçu du produit"
						class="size-16 rounded-md border border-neutral-700 object-cover"
					/>
				{/each}
			</div>
		{/if}
	</div>

	<div class="flex justify-end">
		<button
			type="submit"
			class="rounded-md bg-indigo-500 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-indigo-400"
		>
			{product ? 'Enregistrer les modifications' : 'Créer le produit'}
		</button>
	</div>
</form>
