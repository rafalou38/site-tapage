<script>
	import Icon from '@iconify/svelte';
</script>

<main
	class="flex min-h-[calc(100vh-6rem)] grow flex-col items-center justify-center gap-4 bg-stone-50 px-4 py-10 text-neutral-900"
>
	<div class="mx-auto flex w-full max-w-4xl flex-row items-center justify-center gap-[-4px] px-4">
		<div class="card z-0 translate-y-4 -rotate-12"></div>
		<div class="card z-10"></div>
		<div class="card z-20 translate-y-4 rotate-12"></div>
	</div>

	<h1 class="mt-16 text-center text-xl font-bold text-neutral-950">
		Bienvenue sur le site de Tapage
	</h1>

	<div class="flex items-center justify-center">
		<a
			href="/shop"
			class="mt-6 flex w-max cursor-pointer items-center rounded-full bg-emerald-700 px-5 py-3 font-bold text-white transition-all hover:scale-105 hover:bg-emerald-800 active:scale-100"
		>
			<Icon icon="mdi:shopping-outline" class="mr-2 inline-block h-4 w-4" />
			Découvrir la boutique
		</a>
	</div>
</main>

<style lang="postcss">
	@reference "tailwindcss";

	.card {
		@apply aspect-4/5 grow rounded-2xl border border-neutral-200 bg-white shadow-lg shadow-neutral-900/5;
	}
</style>
