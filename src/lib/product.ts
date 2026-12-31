// Product as returned by the database: MongoDB's _id is exposed as path.
export interface Product {
	path: string;
	group: string;
	name: string;
	description: string;
	variants: string[];
	images: string[];
	isVisible: boolean;
	visibleAt: Date | null;
	allowPreorder: boolean;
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
	isVisible: boolean;
	visibleAt: Date | null;
	allowPreorder: boolean;
}

export interface ProductStockVariant {
	name: string;
	quantity: number;
}

export interface ProductStock {
	path: string;
	group: string;
	variants: ProductStockVariant[];
	updatedAt: Date;
}

export interface AuditEvent {
	id: string;
	event:
		| 'product.created'
		| 'product.updated'
		| 'product.deleted'
		| 'stock.updated'
		| 'user.added'
		| 'user.access.updated';
	productPath?: string;
	productName?: string;
	group?: string;
	userUid?: string;
	userName?: string;
	userEmail?: string;
	actorUid: string;
	actorName: string;
	createdAt: Date;
	changes: Record<string, { before: unknown; after: unknown }>;
}
