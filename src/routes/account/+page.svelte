<script>
	import { page } from '$app/state';
	import { resolve } from '$app/paths';
	import Icon from '@iconify/svelte';
</script>

<div class="w-full p-4">
	<div class="text-xl font-black">{page.data.user.firstName} {page.data.user.lastName}</div>
	<div class="text-sm text-gray-300">{page.data.user.email}</div>
	<div class="">
		<a
			href={resolve('/auth/logout')}
			class="mt-6 flex w-max cursor-pointer items-center rounded border-2 border-neutral-700 bg-neutral-800 px-5 py-3 font-bold text-white transition-all hover:bg-red-800 active:bg-red-800"
		>
			<Icon icon="mdi:logout" class="mr-2 inline-block h-4 w-4" />
			Se déconnecter
		</a>
	</div>

	<div class="mt-8 mb-6 text-lg font-bold text-neutral-200">Mes Commandes</div>
	<div class=" rounded-lg p-4 gap-8 flex flex-wrap">
        <div class="flex max-w-sm grow">
            <div class="card h-32"></div>
                <div class="flex-1 ml-4 ">
                    <div class="font-bold mb-2">Pull Promo 2029</div>
                    <div class="flex justify-between"><span class="text-neutral-300">Quantité:</span> 1</div>
                    <div class="flex justify-between"><span class="text-neutral-300">Taille:</span> M</div>
                    <div class="flex justify-between"><span class="text-neutral-300">Prix:</span> 29,99€</div>
                    <div class="flex justify-between"><span class="text-neutral-300">Commandé le:</span> 01/01/2023</div>
                </div>
        </div>
        <div class="flex max-w-sm grow ">
            <div class="card h-32"></div>
                <div class="flex-1 ml-4 ">
                    <div class="font-bold mb-2">Pull Promo 2029</div>
                    <div class="flex justify-between"><span class="text-neutral-300">Quantité:</span> 1</div>
                    <div class="flex justify-between"><span class="text-neutral-300">Taille:</span> M</div>
                    <div class="flex justify-between"><span class="text-neutral-300">Prix:</span> 29,99€</div>
                    <div class="flex justify-between"><span class="text-neutral-300">Commandé le:</span> 01/01/2023</div>
                </div>
        </div>
    </div>
</div>

<style lang="postcss">
	@reference "tailwindcss";

	.card {
		@apply aspect-4/5 rounded-lg border-2 border-neutral-700 bg-neutral-800 shadow-md;
	}
</style>
