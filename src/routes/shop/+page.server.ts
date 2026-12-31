import type { PageServerLoad } from './$types';
import { getVisibleProducts } from '#lib/server/database.ts';

export const load: PageServerLoad = async () => ({
	products: await getVisibleProducts()
});
