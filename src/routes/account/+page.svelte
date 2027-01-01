<script lang="ts">
	import { resolve } from '$app/paths';
	import Icon from '@iconify/svelte';
	import type { PageProps } from './$types';
	import { getGroupShopStyle } from '#lib/group-style.ts';

	let { data }: PageProps = $props();

	function formatPrice(cents: number | undefined) {
		if (cents === undefined) return '—';
		return new Intl.NumberFormat('fr-FR', { style: 'currency', currency: 'EUR' }).format(
			cents / 100
		);
	}
</script>

<svelte:head>
	<title>Mon compte — Tapage</title>
</svelte:head>

<main class="min-h-[calc(100vh-6rem)] bg-stone-50 px-4 py-8 text-neutral-900 sm:px-6">
	<div class="mx-auto max-w-5xl">
		<header class="flex flex-wrap items-end justify-between gap-4">
			<div>
				<p class="text-sm font-medium text-emerald-700">Mon espace</p>
				<h1 class="mt-1 text-3xl font-semibold tracking-tight">
					{data.user.firstName}
					{data.user.lastName}
				</h1>
				<p class="mt-1 text-sm text-neutral-600">{data.user.email}</p>
			</div>
			<a
				href={resolve('/auth/logout')}
				class="inline-flex items-center gap-2 rounded-full border border-neutral-200 bg-white px-4 py-2 text-sm font-medium text-neutral-700 transition hover:border-neutral-300 hover:bg-neutral-100"
			>
				<Icon icon="mdi:logout" class="size-4" />
				Se déconnecter
			</a>
		</header>

		<section class="mt-10">
			<div class="mb-4 flex items-center justify-between gap-3">
				<div>
					<h2 class="text-xl font-semibold">Mes commandes</h2>
					<p class="mt-1 text-sm text-neutral-500">
						Retrouve ici tes réservations et précommandes.
					</p>
				</div>
				<a
					href="/shop"
					class="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-emerald-700 px-4 py-2 text-sm font-medium text-white transition hover:bg-emerald-800"
				>
					<Icon icon="mdi:storefront-outline" class="size-4" />
					Boutique
				</a>
			</div>

			{#if data.orders.length > 0}
				<div class="grid gap-3 sm:grid-cols-2">
					{#each data.orders as order (order.id)}
						<article class="rounded-xl border border-neutral-200 bg-white p-4">
							<div class="flex items-start justify-between gap-3">
								<div class="min-w-0">
									<h3 class="truncate font-semibold text-neutral-950">{order.productName}</h3>
									<p class="mt-1 flex flex-wrap items-center gap-1.5 text-sm text-neutral-500">
										<span
											class="inline-flex rounded-md border px-1.5 py-0.5 text-xs font-medium"
											style={getGroupShopStyle(order.group, data.groupColors[order.group])}
										>
											{order.group}
										</span>
										<span>· {order.variant}</span>
									</p>
								</div>
								<span
									class={[
										'shrink-0 rounded-full px-2.5 py-1 text-xs font-medium',
										order.status === 'delivered'
											? 'bg-sky-50 text-sky-800'
											: order.type === 'order'
												? 'bg-emerald-50 text-emerald-800'
												: 'bg-amber-50 text-amber-800'
									]}
								>
									{order.status === 'delivered'
										? 'Livrée'
										: order.type === 'order'
											? 'À livrer'
											: 'Précommande'}
								</span>
							</div>
							<div class="mt-4 grid grid-cols-2 gap-3 border-t border-neutral-100 pt-3 text-sm">
								<div>
									<p class="text-xs text-neutral-500">Quantité</p>
									<p class="mt-0.5 font-medium text-neutral-800">{order.quantity}</p>
								</div>
								<div class="text-right">
									<p class="text-xs text-neutral-500">Total</p>
									<p class="mt-0.5 font-semibold text-neutral-900">
										{formatPrice(order.totalPriceCents)}
									</p>
								</div>
							</div>
							<p class="mt-3 flex items-center gap-1.5 text-xs text-neutral-400">
								<Icon icon="mdi:clock-outline" class="size-3.5" />
								<time datetime={order.createdAt.toISOString()}>
									{order.createdAt.toLocaleString('fr-FR', { timeZone: 'Europe/Paris' })}
								</time>
							</p>
						</article>
					{/each}
				</div>
			{:else}
				<div
					class="rounded-xl border border-dashed border-neutral-300 bg-white px-6 py-12 text-center"
				>
					<div
						class="mx-auto flex size-12 items-center justify-center rounded-full bg-emerald-50 text-emerald-700"
					>
						<Icon icon="mdi:package-variant-closed" class="size-6" />
					</div>
					<p class="mt-3 font-medium text-neutral-900">Pas encore de commande</p>
					<p class="mt-1 text-sm text-neutral-500">
						Les réservations que tu feras apparaîtront ici.
					</p>
					<a
						href="/shop"
						class="mt-4 inline-flex items-center gap-2 rounded-full bg-emerald-700 px-4 py-2 text-sm font-medium text-white transition hover:bg-emerald-800"
					>
						Découvrir la boutique
					</a>
				</div>
			{/if}
		</section>
	</div>
</main>
