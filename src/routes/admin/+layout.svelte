<script lang="ts">
	import type { LayoutProps } from './$types';
	import { page } from '$app/state';
	import { resolve } from '$app/paths';
	import Icon from '@iconify/svelte';
	import { fly } from 'svelte/transition';

	let { children, data }: LayoutProps = $props();

	let collapsed = $state(false);
	const isAdmin = $derived(data.roles.includes('admin'));
	const isSeller = $derived(
		data.roles.includes('seller') && !isAdmin && !data.roles.includes('manager')
	);

	type NavigationPath =
		| '/admin/products'
		| '/admin/stocks'
		| '/admin/orders'
		| '/admin/users'
		| '/admin/groups'
		| '/admin/sell'
		| '/admin/logs';

	function canAccess(path: NavigationPath) {
		if (isAdmin) return true;
		if (isSeller) return path === '/admin/sell' || path === '/admin/stocks';
		return path !== '/admin/groups';
	}

	function isActive(path: NavigationPath) {
		return page.url.pathname === resolve(path);
	}

	function navClass(path: NavigationPath) {
		const enabled = canAccess(path);
		return [
			'flex items-center justify-center rounded-md border py-2.5 text-sm font-medium transition-all',
			collapsed ? 'px-0 gap-0' : 'gap-3 px-3',
			enabled
				? isActive(path)
					? 'border-indigo-400/20 bg-indigo-500/10 text-indigo-200'
					: 'border-transparent text-neutral-400 hover:bg-neutral-800/70 hover:text-neutral-100'
				: 'cursor-not-allowed border-transparent text-neutral-600 opacity-50'
		];
	}
</script>

<!-- style={`width: ${collapsed ? 'auto' : '240px'};`} -->

<div class="flex min-h-0 grow gap-4 bg-neutral-950/30 p-4 text-white">
	<aside class="flex shrink-0 flex-col overflow-hidden transition-[width] ease-in-out">
		<div
			class={[
				'flex h-full flex-col rounded-md border border-neutral-800 bg-neutral-900 p-2 transition-all'
			]}
		>
			<!-- Top Header -->
			<div
				class={[
					'mb-5 flex h-16 items-center justify-center border-b border-neutral-800 px-2 pb-2 transition-all',
					collapsed ? 'gap-0' : 'gap-3'
				]}
			>
				<div
					class={[
						'flex size-9 shrink-0 items-center justify-center rounded-md bg-indigo-500/15 text-indigo-300 ring-1 ring-indigo-400/20 transition-all ring-inset',
						collapsed ? 'w-12' : ''
					]}
				>
					<Icon icon="mdi:shield-crown-outline" class="size-5" />
				</div>
				<div
					class={[
						'min-w-0 flex-1 transition-all',
						collapsed ? 'w-0 opacity-0' : 'w-36 opacity-100'
					]}
				>
					<p
						transition:fly={{ x: -8, duration: 160 }}
						class="text-xs font-semibold tracking-[0.16em] text-neutral-500 uppercase"
					>
						Espace
					</p>
					<p
						transition:fly={{ x: -8, duration: 160 }}
						class="truncate font-semibold text-neutral-100"
					>
						Administration
					</p>
				</div>
			</div>

			<p
				class={[
					'mb-2 px-2 text-xs font-semibold tracking-wider text-neutral-500 uppercase transition-all',
					collapsed ? 'gestion-col' : 'h-4 w-full opacity-100'
				]}
			>
				Vente
			</p>
			<nav aria-label="Navigation de Vente" class="flex flex-col gap-1">
				<a
					class={navClass('/admin/sell')}
					href={canAccess('/admin/sell') ? resolve('/admin/sell') : undefined}
					aria-disabled={!canAccess('/admin/sell')}
					tabindex={canAccess('/admin/sell') ? 0 : -1}
					aria-current={isActive('/admin/sell') ? 'page' : undefined}
					aria-label="Perm vente"
					title={collapsed ? 'Perm vente' : undefined}
				>
					<Icon icon="mdi:cash-register" class={`size-5 shrink-0 transition-transform`} />
					<span
						class={[
							'grow overflow-hidden text-nowrap transition-all',
							collapsed ? 'max-w-0 opacity-0' : 'max-w-32 opacity-100'
						]}
						aria-hidden={collapsed}
					>
						Perm vente
					</span>
				</a>
			</nav>
			<p
				class={[
					'mt-2 mb-2 px-2 text-xs font-semibold tracking-wider text-neutral-500 uppercase transition-all',
					collapsed ? 'gestion-col' : 'h-4 w-full opacity-100'
				]}
			>
				Gestion
			</p>

			<nav aria-label="Navigation d’administration" class="flex flex-col gap-1">
				<a
					class={navClass('/admin/products')}
					href={canAccess('/admin/products') ? resolve('/admin/products') : undefined}
					aria-disabled={!canAccess('/admin/products')}
					tabindex={canAccess('/admin/products') ? 0 : -1}
					aria-current={isActive('/admin/products') ? 'page' : undefined}
					aria-label="Produits"
					title={collapsed ? 'Produits' : undefined}
				>
					<Icon icon="mdi:text-search-variant" class={`size-5 shrink-0 transition-transform`} />
					<span
						class={[
							'grow overflow-hidden text-nowrap transition-all',
							collapsed ? 'max-w-0 opacity-0' : 'max-w-32 opacity-100'
						]}
						aria-hidden={collapsed}
					>
						Produits
					</span>
				</a>
				<a
					class={navClass('/admin/stocks')}
					href={canAccess('/admin/stocks') ? resolve('/admin/stocks') : undefined}
					aria-disabled={!canAccess('/admin/stocks')}
					tabindex={canAccess('/admin/stocks') ? 0 : -1}
					aria-current={isActive('/admin/stocks') ? 'page' : undefined}
					aria-label="Stocks"
					title={collapsed ? 'Stocks' : undefined}
				>
					<Icon icon="mdi:warehouse" class={`size-5 shrink-0 transition-transform`} />
					<span
						class={[
							'grow overflow-hidden text-nowrap transition-all',
							collapsed ? 'max-w-0 opacity-0' : 'max-w-32 opacity-100'
						]}
						aria-hidden={collapsed}
					>
						Stocks
					</span>
				</a>
				<a
					class={navClass('/admin/orders')}
					href={canAccess('/admin/orders') ? resolve('/admin/orders') : undefined}
					aria-disabled={!canAccess('/admin/orders')}
					tabindex={canAccess('/admin/orders') ? 0 : -1}
					aria-current={isActive('/admin/orders') ? 'page' : undefined}
					aria-label="Commandes"
					title={collapsed ? 'Commandes' : undefined}
				>
					<Icon icon="mdi:cart" class={`size-5 shrink-0 transition-transform`} />
					<span
						class={[
							'grow overflow-hidden text-nowrap transition-all',
							collapsed ? 'max-w-0 opacity-0' : 'max-w-32 opacity-100'
						]}
						aria-hidden={collapsed}
					>
						Commandes
					</span>
				</a>
				<a
					class={navClass('/admin/users')}
					href={canAccess('/admin/users') ? resolve('/admin/users') : undefined}
					aria-disabled={!canAccess('/admin/users')}
					tabindex={canAccess('/admin/users') ? 0 : -1}
					aria-current={isActive('/admin/users') ? 'page' : undefined}
					aria-label="Utilisateurs"
					title={collapsed ? 'Utilisateurs' : undefined}
				>
					<Icon icon="mdi:account" class={`size-5 shrink-0 transition-transform`} />
					<span
						class={[
							'grow overflow-hidden text-nowrap transition-all',
							collapsed ? 'max-w-0 opacity-0' : 'max-w-32 opacity-100'
						]}
						aria-hidden={collapsed}
					>
						Utilisateurs
					</span>
				</a>
				<a
					class={navClass('/admin/groups')}
					href={canAccess('/admin/groups') ? resolve('/admin/groups') : undefined}
					aria-disabled={!canAccess('/admin/groups')}
					tabindex={canAccess('/admin/groups') ? 0 : -1}
					aria-current={isActive('/admin/groups') ? 'page' : undefined}
					aria-label="Groupes"
					title={collapsed ? 'Groupes' : undefined}
				>
					<Icon icon="mdi:account-group-outline" class={`size-5 shrink-0 transition-transform`} />
					<span
						class={[
							'grow overflow-hidden text-nowrap transition-all',
							collapsed ? 'max-w-0 opacity-0' : 'max-w-32 opacity-100'
						]}
						aria-hidden={collapsed}
					>
						Groupes
					</span>
				</a>
				<a
					class={navClass('/admin/logs')}
					href={canAccess('/admin/logs') ? resolve('/admin/logs') : undefined}
					aria-disabled={!canAccess('/admin/logs')}
					tabindex={canAccess('/admin/logs') ? 0 : -1}
					aria-current={isActive('/admin/logs') ? 'page' : undefined}
					aria-label="Logs"
					title={collapsed ? 'Logs' : undefined}
				>
					<Icon icon="mdi:file-document-outline" class={`size-5 shrink-0 transition-transform`} />
					<span
						class={[
							'grow overflow-hidden text-nowrap transition-all',
							collapsed ? 'max-w-0 opacity-0' : 'max-w-32 opacity-100'
						]}
						aria-hidden={collapsed}
					>
						Historique
					</span>
				</a>
			</nav>

			<div class="mt-auto border-t border-neutral-800 pt-3">
				<button
					type="button"
					class={[
						'flex h-9 w-full min-w-9 cursor-pointer items-center justify-center rounded-md text-sm text-neutral-400 transition-all hover:bg-neutral-800 hover:text-neutral-100 focus-visible:ring-2 focus-visible:ring-indigo-400 focus-visible:outline-none',
						collapsed ? 'gap-0 ' : 'gap-3 px-3'
					]}
					aria-label={collapsed ? 'Déplier la barre latérale' : 'Replier la barre latérale'}
					aria-expanded={!collapsed}
					onclick={() => (collapsed = !collapsed)}
				>
					<Icon
						icon="mdi:chevron-double-left"
						class={['size-5 transition-all', collapsed ? 'rotate-180' : 'rotate-0']}
					/>
					<span
						class={['text-nowrap transition-all', collapsed ? 'w-0 opacity-0' : 'w-28 opacity-100']}
					>
						Réduire le menu
					</span>
				</button>
			</div>
		</div>
	</aside>

	<main class="min-w-0 grow rounded-md border border-neutral-800 bg-neutral-900 p-4 text-white">
		{@render children()}
	</main>
</div>

<style lang="postcss">
	.gestion-col {
		/* @apply mb-2 px-2 text-xs font-semibold tracking-wider text-neutral-500 uppercase transition-all;
		m-0 px-0 w-0 h-0 opacity-0 */
		margin-bottom: 0;
		/* margin-top: 0; */
		padding-left: 0;
		padding-right: 0;
		width: 0;
		height: 0;
		opacity: 0;
	}
</style>
