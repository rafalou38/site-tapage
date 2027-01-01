// Product as returned by the database: MongoDB's _id is exposed as path.
export interface Product {
	path: string;
	group: string;
	name: string;
	description: string;
	variants: string[];
	priceCents: number | null;
	variantPricesCents: Record<string, number>;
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
	priceCents: number;
	variantPricesCents: Record<string, number>;
	images: string[];
	path: string;
	isVisible: boolean;
	visibleAt: Date | null;
	allowPreorder: boolean;
}

export interface ProductStockVariant {
	name: string;
	quantity: number;
	ordered?: number;
	preordered?: number;
}

export interface ProductStock {
	path: string;
	group: string;
	variants: ProductStockVariant[];
	updatedAt: Date;
}

export interface GroupProfile {
	name: string;
	logo: string | null;
	color: string | null;
}

export interface ShopOrder {
	id: string;
	productPath: string;
	productName: string;
	group: string;
	variant: string;
	quantity: number;
	unitPriceCents?: number;
	totalPriceCents?: number;
	type: 'order' | 'preorder';
	status?: 'pending' | 'processing' | 'deleting' | 'delivered';
	deliveredAt?: Date;
	userUid: string;
	userName: string;
	userEmail: string;
	createdAt: Date;
}

export interface AuditEvent {
	id: string;
	event:
		| 'product.created'
		| 'product.updated'
		| 'product.deleted'
		| 'stock.updated'
		| 'user.added'
		| 'user.access.updated'
		| 'order.created'
		| 'order.delivered'
		| 'order.deleted'
		| 'preorder.created'
		| 'preorder.promoted'
		| 'preorder.delivered'
		| 'preorder.deleted';
	productPath?: string;
	productName?: string;
	group?: string;
	orderId?: string;
	orderType?: ShopOrder['type'];
	userUid?: string;
	userName?: string;
	userEmail?: string;
	actorUid: string;
	actorName: string;
	createdAt: Date;
	changes: Record<string, { before: unknown; after: unknown }>;
}
