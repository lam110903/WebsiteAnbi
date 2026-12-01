export interface AdminProductSummary {
    _id: string;
    name: string;
}

interface ProductPageResponse {
    success: boolean;
    data: AdminProductSummary[];
    pagination: {
        page: number;
        totalPages: number;
    };
}

export async function fetchAllAdminProductSummaries(): Promise<AdminProductSummary[]> {
    const products: AdminProductSummary[] = [];
    let page = 1;
    let totalPages = 1;

    while (page <= totalPages) {
        const response = await fetch(`/api/admin/products-mmo?page=${page}&limit=20`);
        if (!response.ok) {
            throw new Error(`Failed to load products (HTTP ${response.status})`);
        }

        const result = await response.json() as ProductPageResponse;
        if (!result.success || !Array.isArray(result.data) || !result.pagination) {
            throw new Error('Invalid product list response');
        }

        products.push(...result.data.map(({ _id, name }) => ({ _id, name })));
        totalPages = result.pagination.totalPages;
        page += 1;
    }

    return products;
}
