<script>
	import Icon from '@iconify/svelte';
</script>

<div class="flex grow flex-col items-center justify-center gap-4 px-4">
	<div class="mx-auto flex w-full max-w-4xl flex-row items-center justify-center gap-[-4px] px-4">
		<div class="card z-0 translate-y-4 -rotate-12"></div>
		<div class="card z-10"></div>
		<div class="card z-20 translate-y-4 rotate-12"></div>
	</div>

	<h1 class="mt-16 text-center text-xl font-bold">Bienvenue sur le site de Tapage</h1>

	<div class="flex items-center justify-center">
		<a
			href="/shop"
			class="mt-6 flex w-max cursor-pointer items-center rounded border-2 border-neutral-700 bg-neutral-800 px-5 py-3 font-bold text-white opacity-90 transition-all hover:scale-105 hover:opacity-100 active:scale-100 active:opacity-100"
		>
			<Icon icon="mdi:shopping-outline" class="mr-2 inline-block h-4 w-4" />
			Découvrir la boutique
		</a>
	</div>
</div>

<style lang="postcss">
	@reference "tailwindcss";

	.card {
		@apply aspect-4/5 grow rounded-lg border-2 border-neutral-700 bg-neutral-800 shadow-md;
	}
</style>
