<script lang="ts">
	import favicon from '#lib/assets/favicon.ico';
	import type { LayoutProps } from './$types';
	import { page } from '$app/state';
	import { resolve } from '$app/paths';
	import Icon from '@iconify/svelte';

	const user = $derived(page.data.user);

	let { children }: LayoutProps = $props();

	let panelWidth = $state(200);
	let dragging = $state(false);

	const handleMovement = (e: MouseEvent) => {
		if (dragging) {
			panelWidth = panelWidth + e.movementX;
			e.preventDefault();
			e.stopPropagation();
		}
	};
</script>

<svelte:body
	onmousemove={handleMovement}
	onmouseup={() => {
		dragging = false;
	}}
/>

<div class="flex grow">
	<!-- Sidebar -->
	<div
		style={`width: ${panelWidth}px;`}
		class={[
			'sidebar',
			'relative',
			'flex',
			'shrink-0',
			'flex-col',
			'border-r',
			'border-neutral-800',
			'bg-neutral-900',
			'text-white',
			{ resizing: dragging }
		]}
	>
		<div class="flex flex-col gap-1 overflow-y-auto">
			<a
				class={['item', { active: page.url.pathname === resolve('/admin/products') }]}
				href={resolve('/admin/products')}
			>
				<Icon icon="mdi:text-search-variant" class="mr-2" />
				<span>Produits</span>
			</a>
			<a
				class={['item', { active: page.url.pathname === resolve('/admin/stocks') }]}
				href={resolve('/admin/stocks')}
			>
				<Icon icon="mdi:warehouse" class="mr-2" />
				<span>Stocks</span>
			</a>
			<a
				class={['item', { active: page.url.pathname === resolve('/admin/orders') }]}
				href={resolve('/admin/orders')}
			>
				<Icon icon="mdi:cart" class="mr-2" />
				<span>Commandes</span>
			</a>
			<a
				class={['item', { active: page.url.pathname === resolve('/admin/users') }]}
				href={resolve('/admin/users')}
			>
				<Icon icon="mdi:account" class="mr-2" />
				<span>Utilisateurs</span>
			</a>
		</div>

		<button
			type="button"
			class="gutter absolute -right-2.5 z-10 h-full w-5 cursor-ew-resize"
			aria-label="Resize sidebar"
			onmousedown={() => (dragging = true)}
			onkeydown={(e) => {
				if (e.key === 'ArrowLeft') {
					panelWidth = Math.max(0, panelWidth - 10);
					e.preventDefault();
				} else if (e.key === 'ArrowRight') {
					panelWidth += 10;
					e.preventDefault();
				}
			}}
		></button>
	</div>

	<!-- Main Content -->
	<div class="grow bg-neutral-900 p-4 text-white">
		{@render children()}
	</div>
</div>

<style>
	@import 'tailwindcss';

	.sidebar {
		/* @apply  duration-300 ease-in-out; */
		transition: border-color 200ms ease-out;
	}
	.sidebar.resizing {
		@apply border-neutral-700;
	}

	.item {
		@apply flex items-center bg-neutral-800/40 px-4 py-2 text-sm text-neutral-300;
		&:hover {
			@apply bg-neutral-800/50 text-neutral-200;
		}
		&.active {
			@apply bg-neutral-800 text-neutral-50;
		}
	}

	/* .gutter {
		background: rgba(255, 255, 255, 0.1);
	}
	.gutter:hover {
		background: rgba(255, 255, 255, 0.2);
	} */
</style>
