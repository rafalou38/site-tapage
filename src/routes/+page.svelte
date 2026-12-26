<script>
	import { resolve } from '$app/paths';
    import Icon from '@iconify/svelte';
</script>

<div class="grow flex flex-col items-center justify-center gap-4 px-4">
    
    <div class="w-full flex flex-row items-center justify-center gap-[-4px] max-w-4xl mx-auto px-4">
        <div class="card z-0 translate-y-4 -rotate-12"></div>
        <div class="card z-10"></div>
        <div class="card z-20 translate-y-4 rotate-12"></div>
    </div>
    
    <h1 class="mt-16 text-center text-xl font-bold">Bienvenue sur le site de Tapage</h1>
    
    <div class="flex items-center justify-center">
        <a
            href={resolve('/auth/logout')}
            class="mt-6 flex w-max cursor-pointer items-center rounded border-2 border-neutral-700 bg-neutral-800 px-5 py-3 font-bold text-white transition-all opacity-90 hover:opacity-100 hover:scale-105 active:opacity-100 active:scale-100"
        >
            <Icon icon="mdi:logout" class="mr-2 inline-block h-4 w-4" />
            Accéder au merch
        </a>
    </div>
</div>

<style lang="postcss">
	@reference "tailwindcss";

	.card {
		@apply grow aspect-4/5 rounded-lg border-2 border-neutral-700 bg-neutral-800 shadow-md;
	}
</style>
