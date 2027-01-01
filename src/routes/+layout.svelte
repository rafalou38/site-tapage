<script lang="ts">
	import './layout.css';
	import favicon from '#lib/assets/favicon.ico';
	import type { LayoutProps } from './$types';
	import { page } from '$app/state';
	import { resolve } from '$app/paths';
	import Icon from '@iconify/svelte';

	const user = $derived(page.data.user);

	let { children }: LayoutProps = $props();
</script>

<svelte:head>
	<link rel="icon" href={favicon} />
</svelte:head>

<!-- <div
	class="m-1 flex items-center justify-between
		rounded-lg bg-slate-600 p-2 text-white shadow-sm shadow-slate-900/5"
>
	<h1 class="mx-3 font-bold uppercase">Tapage</h1> -->
<div class="flex min-h-screen flex-col">
	<div
		class="flex items-center justify-between
			 bg-[#2cb385] p-4 text-white shadow-sm shadow-slate-900/5"
	>
		<h1 class="font-bold text-transparent uppercase">
			<a href={resolve('/')} class="cursor-pointer">
				<img src={favicon} alt="Tapage" class="inline-block h-16 w-16" />
			</a>
		</h1>

		{#if user}
			{#if user.roles.some((role) => ['admin', 'manager', 'seller'].includes(role))}
				<a
					href={resolve(user.roles.includes('admin') ? '/admin' : '/admin/sell')}
					class="flex cursor-pointer items-center rounded bg-green-700 px-4 py-2 font-bold text-white transition-all hover:bg-green-800 active:bg-green-800"
				>
					<Icon icon="mdi:shield-account" class="mr-2 inline-block h-4 w-4" />
					{user.roles.includes('admin') ? 'Admin' : 'Vente'}
				</a>
			{/if}
			<a
				href={resolve('/account')}
				class="flex cursor-pointer items-center rounded bg-green-700 px-4 py-2 font-bold text-white transition-all hover:bg-green-800 active:bg-green-800"
			>
				<Icon icon="mdi:account" class="mr-2 inline-block h-4 w-4" />
				{user.firstName}
			</a>
		{:else}
			<a
				href={resolve('/login')}
				class="flex cursor-pointer items-center rounded bg-green-700 px-4 py-2 font-bold text-white transition-all hover:bg-green-800 active:bg-green-800"
			>
				<Icon icon="mdi:login" class="mr-2 inline-block h-4 w-4" />
				Login
			</a>
		{/if}
	</div>

	{@render children()}
</div>
