// Product as returned by the database: MongoDB's _id is exposed as path.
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

// Fields provided when creating a product; timestamps and creator are set server-side.
export interface ProductCreateInput {
	group: string;
	name: string;
	description: string;
	variants: string[];
	images: string[];
	path: string;
}
