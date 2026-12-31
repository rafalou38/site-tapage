export interface Product {
	path: string;
	group: string;
	name: string;
	description: string;
	variants: string[];
	images: string[];
	createdAt: Date;
	updatedAt: Date;
	createdBy: string;
}

export interface ProductInput {
	group: string;
	name: string;
	description: string;
	variants: string[];
	images: string[];
	path: string;
}
