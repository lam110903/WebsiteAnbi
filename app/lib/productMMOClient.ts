export interface ProductMMOClientRecord {
    _id?: string;
    name: string;
    sellingPrice: number;
    originalPrice: number;
    category: string;
    images: string[];
    inventory: number;
    sold: number;
    isOutstanding: boolean;
    isDiscounted: boolean;
    isBestSelling: boolean;
}

let productsRequest: Promise<ProductMMOClientRecord[]> | null = null;

export function getProductMMORecords(): Promise<ProductMMOClientRecord[]> {
    if (!productsRequest) {
        productsRequest = fetch('/api/products-mmo/listing')
            .then(async (response) => {
                if (!response.ok) {
                    throw new Error('Failed to fetch products');
                }

                const result = await response.json() as { data?: ProductMMOClientRecord[] };
                return Array.isArray(result.data) ? result.data : [];
            })
            .finally(() => {
                productsRequest = null;
            });
    }

    return productsRequest;
}
