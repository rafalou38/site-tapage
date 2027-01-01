<script lang="ts">
	import type { PageProps } from './$types';
	import { getGroupStyle } from '#lib/group-style.ts';

	interface SearchUser {
		uid: string;
		firstName: string;
		lastName: string;
		email: string;
	}

	function isSearchResponse(value: unknown): value is { users: SearchUser[] } {
		if (typeof value !== 'object' || value === null || !('users' in value)) return false;
		const users: unknown = value.users;
		return (
			Array.isArray(users) &&
			users.every(
				(user) =>
					typeof user === 'object' &&
					user !== null &&
					'uid' in user &&
					typeof user.uid === 'string' &&
					'firstName' in user &&
					typeof user.firstName === 'string' &&
					'lastName' in user &&
					typeof user.lastName === 'string' &&
					'email' in user &&
					typeof user.email === 'string'
			)
		);
	}

	let { data, form }: PageProps = $props();
	let expandedUserId = $state<string | null>(null);
	let searchQuery = $state('');
	let searchResults = $state<SearchUser[]>([]);
	let selectedUser = $state<SearchUser | null>(null);
	let isSearching = $state(false);
	let searchError = $state('');

	$effect(() => {
		const query = searchQuery.trim();
		if (query.length < 2 || selectedUser) {
			searchResults = [];
			isSearching = false;
			searchError = '';
			return;
		}

		const controller = new AbortController();
		const timeout = setTimeout(async () => {
			isSearching = true;
			searchError = '';
			try {
				const response = await fetch(`/admin/users/search?q=${encodeURIComponent(query)}`, {
					signal: controller.signal
				});
				if (!response.ok) throw new Error('Impossible de rechercher les utilisateurs.');
				const payload: unknown = await response.json();
				if (!isSearchResponse(payload)) {
					throw new Error('La réponse de recherche est invalide.');
				}
				searchResults = payload.users;
			} catch (error) {
				if (error instanceof Error && error.name === 'AbortError') return;
				searchError =
					error instanceof Error ? error.message : 'Une erreur est survenue pendant la recherche.';
				searchResults = [];
			} finally {
				if (!controller.signal.aborted) isSearching = false;
			}
		}, 250);

		return () => {
			clearTimeout(timeout);
			controller.abort();
		};
	});

	function getInitials(firstName: string, lastName: string) {
		return `${firstName?.[0] ?? ''}${lastName?.[0] ?? ''}`.toUpperCase();
	}

	function getFormId(uid: string) {
		return `access-form-${encodeURIComponent(uid)}`;
	}

	function getEditorId(uid: string) {
		return `access-editor-${encodeURIComponent(uid)}`;
	}

	function isUserExpanded(uid: string) {
		return expandedUserId === uid;
	}
</script>

<section class="mx-auto max-w-6xl">
	<div class="mb-5 flex items-end justify-between gap-4">
		<div>
			<p class="text-xs font-semibold tracking-[0.18em] text-neutral-500 uppercase">
				Administration
			</p>
			<h1 class="mt-1 text-2xl font-semibold text-neutral-50">Utilisateurs</h1>
		</div>
		<span class="border border-neutral-700 bg-neutral-800 px-3 py-1 text-sm text-neutral-300">
			{data.users.length} responsable{data.users.length > 1 ? 's' : ''}
		</span>
	</div>

	{#if form?.message}
		<p class="mb-4 border border-red-900 bg-red-950/50 px-4 py-3 text-sm text-red-200" role="alert">
			{form.message}
		</p>
	{/if}

	<div class="mb-5 rounded-md border border-neutral-800 bg-neutral-900 p-4">
		<h2 class="font-medium text-neutral-100">Ajouter un utilisateur existant</h2>
		<p class="mt-1 text-sm text-neutral-400">
			Recherchez un utilisateur, choisissez son rôle et son groupe. Les managers peuvent créer des
			vendeurs et d’autres managers pour leurs groupes.
		</p>
		<form
			method="POST"
			action="?/addUser"
			class="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 sm:items-start"
		>
			<div class="relative min-w-56 flex-1">
				<label for="user-search" class="block text-sm text-neutral-300">Utilisateur</label>
				<input
					id="user-search"
					type="search"
					autocomplete="off"
					value={searchQuery}
					oninput={(event) => {
						searchQuery = event.currentTarget.value;
						selectedUser = null;
					}}
					placeholder="Nom, e-mail ou identifiant (2 caractères minimum)"
					aria-describedby="user-search-help"
					class="mt-1 block w-full border border-neutral-700 bg-neutral-950 px-3 py-2 text-sm text-neutral-100 placeholder:text-neutral-600 focus:border-indigo-400 focus:outline-none"
				/>
				<p id="user-search-help" class="mt-1 text-xs text-neutral-500">
					Les résultats sont limités aux utilisateurs sans rôle de gestion.
				</p>
				{#if searchQuery.trim().length >= 2 && !selectedUser}
					<div
						class="absolute z-20 mt-1 max-h-64 w-full overflow-y-auto border border-neutral-700 bg-neutral-900 shadow-xl"
					>
						{#if isSearching}
							<p class="px-3 py-2 text-sm text-neutral-400">Recherche…</p>
						{:else if searchError}
							<p class="px-3 py-2 text-sm text-red-300" role="alert">{searchError}</p>
						{:else if searchResults.length > 0}
							{#each searchResults as user (user.uid)}
								<button
									type="button"
									class="block w-full border-b border-neutral-800 px-3 py-2 text-left last:border-0 hover:bg-neutral-800"
									onclick={() => {
										selectedUser = user;
										searchQuery = `${user.firstName} ${user.lastName}`;
										searchResults = [];
									}}
								>
									<span class="block text-sm font-medium text-neutral-100">
										{user.firstName}
										{user.lastName}
									</span>
									<span class="block text-xs text-neutral-400">{user.email} · {user.uid}</span>
								</button>
							{/each}
						{:else}
							<p class="px-3 py-2 text-sm text-neutral-400">
								Aucun utilisateur trouvé pour cette recherche.
							</p>
						{/if}
					</div>
				{/if}
			</div>
			<input type="hidden" name="uid" value={selectedUser?.uid ?? ''} />
			<div>
				<label for="user-role" class="block text-sm text-neutral-300">Rôle</label>
				<select
					id="user-role"
					name="role"
					required
					class="mt-1 block w-full border border-neutral-700 bg-neutral-950 px-3 py-2 text-sm text-neutral-100 focus:border-indigo-400 focus:outline-none"
				>
					{#if data.isAdmin}<option value="admin">Admin</option>{/if}
					<option value="manager">Manager</option>
					<option value="seller">Vendeur</option>
				</select>
			</div>
			<fieldset class="sm:col-span-2">
				<legend class="text-sm text-neutral-300">Groupes accessibles</legend>
				<div class="mt-2 flex flex-wrap gap-2">
					{#each data.groups as group (group)}
						<label
							class="inline-flex cursor-pointer items-center gap-2 rounded-md border px-2.5 py-1.5 text-sm"
							style={getGroupStyle(group, data.groupColors[group])}
						>
							<input
								type="checkbox"
								name="groups"
								value={group}
								class="size-4 border-neutral-600 bg-neutral-950 text-indigo-500 focus:ring-indigo-500"
							/>
							{group}
						</label>
					{:else}
						<p class="text-sm text-neutral-500">Aucun groupe accessible.</p>
					{/each}
				</div>
			</fieldset>
			<button
				type="submit"
				disabled={!selectedUser}
				class="w-fit bg-indigo-500 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-indigo-400 disabled:cursor-not-allowed disabled:opacity-50"
			>
				Ajouter
			</button>
		</form>
	</div>

	{#if data.users.length > 0}
		<div class="overflow-hidden rounded-md border border-neutral-800 bg-neutral-900">
			<div class="overflow-x-auto">
				<table class="w-full border-collapse text-left">
					<thead>
						<tr
							class="border-b border-neutral-800 bg-neutral-950/40 text-xs font-medium tracking-wider text-neutral-400 uppercase"
						>
							<th class="px-5 py-3.5">Utilisateur</th>
							<th class="px-5 py-3.5">Adresse e-mail</th>
							<th class="px-5 py-3.5">Rôles</th>
							<th class="min-w-64 px-5 py-3.5">Groupes</th>
						</tr>
					</thead>
					<tbody class="divide-y divide-neutral-800">
						{#each data.users as user (user.uid)}
							<tr class="group transition-colors hover:bg-neutral-800/40">
								<td class="px-5 py-4">
									<form id={getFormId(user.uid)} method="POST" action="?/saveAccess">
										<input type="hidden" name="uid" value={user.uid} />
									</form>
									<button
										type="button"
										class="flex w-full cursor-pointer items-center gap-3 text-left"
										aria-expanded={isUserExpanded(user.uid)}
										aria-controls={getEditorId(user.uid)}
										onclick={() => (expandedUserId = isUserExpanded(user.uid) ? null : user.uid)}
									>
										<span
											class="flex size-9 shrink-0 items-center justify-center rounded-md bg-indigo-500/15 text-sm font-semibold text-indigo-300 ring-1 ring-indigo-400/20 ring-inset"
										>
											{getInitials(user.firstName, user.lastName)}
										</span>
										<span class="min-w-0 flex-1">
											<span class="block truncate font-medium text-neutral-100">
												{user.firstName}
												{user.lastName}
											</span>
											<span class="mt-0.5 block truncate text-xs text-neutral-500">{user.uid}</span>
										</span>
										<span class="text-xs text-neutral-500" aria-hidden="true">
											{isUserExpanded(user.uid) ? '▲' : '▼'}
										</span>
									</button>
								</td>
								<td class="px-5 py-4 text-sm text-neutral-300">
									<a class="transition-colors hover:text-white" href={`mailto:${user.email}`}>
										{user.email}
									</a>
								</td>
								<td class="px-5 py-4">
									<div class="flex flex-wrap gap-1.5">
										{#each user.roles as role (role)}
											<span
												class={[
													'inline-flex rounded-md border px-2 py-1 text-xs font-medium',
													role === 'admin'
														? 'border-violet-400 bg-violet-500 text-white'
														: role === 'manager'
															? 'border-amber-400 bg-amber-500 text-neutral-950'
															: 'border-neutral-700 bg-neutral-800 text-neutral-300'
												]}
											>
												{role.charAt(0).toUpperCase() + role.slice(1)}
											</span>
										{:else}
											<span class="text-sm text-neutral-500">Aucun</span>
										{/each}
									</div>
								</td>
								<td class="px-5 py-4">
									{#if user.groups.length > 0}
										<div class="flex flex-wrap gap-1.5">
											{#each user.groups as group (group)}
												<span
													class="inline-flex rounded-md border px-2 py-1 text-xs font-medium"
													style={getGroupStyle(group, data.groupColors[group])}
												>
													{group}
												</span>
											{/each}
										</div>
									{:else}
										<span class="text-sm text-neutral-500">—</span>
									{/if}
								</td>
							</tr>
							{#if isUserExpanded(user.uid)}
								<tr
									id={getEditorId(user.uid)}
									class="border-b border-neutral-800 bg-neutral-950/40"
								>
									<td colspan="4" class="px-5 py-4">
										<div class="flex flex-wrap items-end gap-x-8 gap-y-4">
											<fieldset>
												<legend
													class="mb-2 text-xs font-semibold tracking-wider text-neutral-400 uppercase"
												>
													Rôles
												</legend>
												<div class="flex gap-5">
													{#each data.isAdmin ? ['admin', 'manager', 'seller'] : ['manager', 'seller'] as role (role)}
														<label
															class={[
																'flex items-center gap-2 text-sm text-neutral-300',
																user.uid === data.currentUserUid &&
																	(role === 'admin' || (role === 'manager' && !data.isAdmin)) &&
																	'opacity-50'
															]}
														>
															<input
																type="checkbox"
																name="roles"
																value={role}
																form={getFormId(user.uid)}
																checked={user.roles.includes(role)}
																disabled={user.uid === data.currentUserUid &&
																	(role === 'admin' || (role === 'manager' && !data.isAdmin))}
																class="size-4 border-neutral-600 bg-neutral-950 text-indigo-500 focus:ring-indigo-500"
															/>
															{role === 'admin'
																? 'Admin'
																: role === 'manager'
																	? 'Manager'
																	: 'Vendeur'}
														</label>
													{/each}
												</div>
												{#if user.uid === data.currentUserUid && data.isAdmin}
													<p class="mt-2 text-xs text-neutral-500">
														Votre rôle Admin ne peut pas être retiré depuis votre propre compte.
													</p>
												{/if}
												{#if user.uid === data.currentUserUid && !data.isAdmin}
													<p class="mt-2 text-xs text-neutral-500">
														Votre rôle Manager ne peut pas être retiré depuis votre propre compte.
													</p>
												{/if}
												{#if user.roles.some((role) => !['admin', 'manager', 'seller'].includes(role))}
													<p class="mt-2 text-xs text-neutral-500">
														Autres rôles conservés :
														{user.roles
															.filter((role) => !['admin', 'manager', 'seller'].includes(role))
															.join(', ')}
													</p>
												{/if}
											</fieldset>
											<fieldset class="min-w-64 flex-1">
												<legend
													class="mb-2 text-xs font-semibold tracking-wider text-neutral-400 uppercase"
												>
													Groupes
												</legend>
												<div class="flex flex-wrap gap-2">
													{#each data.groups as group (group)}
														<label
															class="inline-flex cursor-pointer items-center gap-2 rounded-md border px-2.5 py-1.5 text-sm"
															style={getGroupStyle(group, data.groupColors[group])}
														>
															<input
																type="checkbox"
																name="groups"
																value={group}
																form={getFormId(user.uid)}
																checked={user.groups.includes(group)}
																disabled={user.uid === data.currentUserUid && !data.isAdmin}
																class="size-4 border-neutral-600 bg-neutral-950 text-indigo-500 focus:ring-indigo-500"
															/>
															{group}
														</label>
													{/each}
													{#if data.groups.length === 0}
														<p class="text-sm text-neutral-500">Aucun groupe n’est configuré.</p>
													{/if}
												</div>
											</fieldset>
											<button
												type="submit"
												form={getFormId(user.uid)}
												class="bg-indigo-500 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-indigo-400"
											>
												Enregistrer
											</button>
										</div>
									</td>
								</tr>
							{/if}
						{/each}
					</tbody>
				</table>
			</div>
		</div>
	{:else}
		<div class="border border-dashed border-neutral-700 bg-neutral-900/50 px-6 py-12 text-center">
			<p class="font-medium text-neutral-300">Aucun utilisateur administrateur ou manager</p>
			<p class="mt-1 text-sm text-neutral-500">
				Vous pouvez en ajouter un parmi les utilisateurs existants ci-dessus.
			</p>
		</div>
	{/if}
</section>
