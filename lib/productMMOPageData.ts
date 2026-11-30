import { cache } from 'react';
import mongoose from 'mongoose';
import connectDB from '@/lib/mongodb';
import ProductMMO from '@/lib/models/productMMO';
import slugify from '@/lib/slugify';

export interface ProductMMOVariant {
    _id?: string;
    title?: string;
    name: string;
    images: string[];
    sellingPrice: number;
    originalPrice: number;
    inventory: number;
    isOutOfStock?: boolean;
}

export interface ProductMMODetail {
    _id: string;
    name: string;
    sellingPrice: number;
    originalPrice: number;
    images: string[];
    inventory: number;
    description?: string;
    category?: string;
    sold?: number;
    isOutstanding?: boolean;
    isBestSelling?: boolean;
    isDiscounted?: boolean;
    variants?: ProductMMOVariant[];
    uses?: string;
    notes?: string;
}

export interface ProductMMORelated {
    _id: string;
    name: string;
    sellingPrice: number;
    originalPrice: number;
    images: string[];
}

const resolveProductIdBySlug = cache(async (slug: string): Promise<string | null> => {
    await connectDB();

    if (mongoose.Types.ObjectId.isValid(slug)) {
        const product = await ProductMMO.findById(slug).select('_id').lean();
        if (product) return String(product._id);
    }

    const products = await ProductMMO.find({})
        .select('_id name')
        .sort({ createdAt: -1 })
        .lean();
    const product = products.find((candidate) => slugify(candidate.name) === slug);

    return product ? String(product._id) : null;
});

export const getProductMMOBySlug = cache(async (slug: string): Promise<ProductMMODetail | null> => {
    const productId = await resolveProductIdBySlug(slug);
    if (!productId) return null;

    await connectDB();
    const product = await ProductMMO.findById(productId)
        .select('name sellingPrice originalPrice images inventory description category sold isOutstanding isBestSelling isDiscounted variants uses notes')
        .lean();

    if (!product) return null;

    return {
        _id: String(product._id),
        name: product.name,
        sellingPrice: product.sellingPrice,
        originalPrice: product.originalPrice,
        images: product.images ?? [],
        inventory: product.inventory,
        description: product.description,
        category: product.category,
        sold: product.sold,
        isOutstanding: product.isOutstanding,
        isBestSelling: product.isBestSelling,
        isDiscounted: product.isDiscounted,
        variants: product.variants?.map((variant: ProductMMOVariant) => ({
            _id: variant._id ? String(variant._id) : undefined,
            title: variant.title,
            name: variant.name,
            images: variant.images ?? [],
            sellingPrice: variant.sellingPrice,
            originalPrice: variant.originalPrice,
            inventory: variant.inventory,
            isOutOfStock: variant.isOutOfStock,
        })),
        uses: product.uses,
        notes: product.notes,
    };
});

export const getRelatedProductMMOs = cache(async (
    productId: string,
    category: string,
    slug: string,
): Promise<ProductMMORelated[]> => {
    await connectDB();

    const products = await ProductMMO.find({
        category,
        _id: { $ne: productId },
    })
        .select({ name: 1, sellingPrice: 1, originalPrice: 1, images: { $slice: 1 } })
        .sort({ createdAt: -1 })
        .lean();

    return products
        .filter((product) => String(product._id) !== slug && slugify(product.name) !== slug)
        .map((product) => ({
            _id: String(product._id),
            name: product.name,
            sellingPrice: product.sellingPrice,
            originalPrice: product.originalPrice,
            images: product.images ?? [],
        }));
});
