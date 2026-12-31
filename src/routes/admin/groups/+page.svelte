<script lang="ts">
	import Icon from '@iconify/svelte';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();
</script>

<section class="mx-auto max-w-4xl">
	<header class="mb-6">
		<p class="text-xs font-semibold tracking-[0.18em] text-neutral-500 uppercase">Administration</p>
		<h1 class="mt-1 text-2xl font-semibold text-neutral-50">Groupes</h1>
		<p class="mt-2 text-sm text-neutral-400">
			Les groupes ne peuvent pas être supprimés. Leur couleur et leur logo sont utilisés dans la
			boutique.
		</p>
	</header>

	{#if form?.message}
		<p class="mb-4 border border-red-900 bg-red-950/50 px-4 py-3 text-sm text-red-200" role="alert">
			{form.message}
		</p>
	{/if}

	<form
		method="POST"
		action="?/createGroup"
		class="mb-5 flex flex-col gap-3 rounded-md border border-neutral-800 bg-neutral-900 p-4 sm:flex-row sm:items-end"
	>
		<label class="grow text-sm text-neutral-300">
			Nouveau groupe
			<input
				type="text"
				name="name"
				required
				maxlength="60"
				placeholder="Nom de l’association"
				class="mt-1 w-full rounded-md border border-neutral-700 bg-neutral-950 px-3 py-2 text-sm text-neutral-100 placeholder:text-neutral-600 focus:border-indigo-400 focus:outline-none"
			/>
		</label>
		<button
			type="submit"
			class="inline-flex items-center justify-center gap-2 rounded-md bg-indigo-500 px-3 py-2 text-sm font-medium text-white transition-colors hover:bg-indigo-400"
		>
			<Icon icon="mdi:plus" class="size-4" />
			Ajouter le groupe
		</button>
	</form>

	{#if data.groups.length > 0}
		<div class="space-y-3">
			{#each data.groups as group (group.name)}
				<form
					method="POST"
					action="?/saveProfile"
					class="flex flex-col gap-3 rounded-md border border-l-4 border-neutral-800 bg-neutral-900 p-4 sm:flex-row sm:items-center"
					style={`border-left-color: ${group.color ?? '#34d399'};`}
				>
					<input type="hidden" name="name" value={group.name} />
					<div
						class="flex size-14 shrink-0 items-center justify-center overflow-hidden rounded-full border border-neutral-700 bg-neutral-950 text-lg font-semibold text-neutral-200"
					>
						{#if group.logo}
							<img src={group.logo} alt="" class="size-full object-cover" />
						{:else}
							{group.name.slice(0, 1).toUpperCase()}
						{/if}
					</div>
					<label class="min-w-0 grow text-sm text-neutral-300">
						<span class="mb-1 block font-medium">{group.name}</span>
						<input
							type="text"
							name="logo"
							value={group.logo ?? ''}
							placeholder="https://… ou /images/groupes/…"
							maxlength="2048"
							class="w-full rounded-md border border-neutral-700 bg-neutral-950 px-3 py-2 text-sm text-neutral-100 placeholder:text-neutral-600 focus:border-indigo-400 focus:outline-none"
						/>
					</label>
					<label class="flex shrink-0 items-center gap-2 text-sm text-neutral-300">
						<span>Couleur</span>
						<input
							type="color"
							name="color"
							value={group.color ?? '#34d399'}
							aria-label={`Couleur du groupe ${group.name}`}
							class="size-10 cursor-pointer rounded-md border border-neutral-700 bg-neutral-950 p-1"
						/>
					</label>
					<button
						type="submit"
						class="inline-flex items-center justify-center gap-2 rounded-md bg-indigo-500 px-3 py-2 text-sm font-medium text-white transition-colors hover:bg-indigo-400"
					>
						<Icon icon="mdi:content-save-outline" class="size-4" />
						Enregistrer
					</button>
				</form>
			{/each}
		</div>
	{:else}
		<p
			class="rounded-md border border-dashed border-neutral-700 p-8 text-center text-sm text-neutral-500"
		>
			Aucun groupe pour le moment. Ajoutez-en un ci-dessus.
		</p>
	{/if}
</section>
