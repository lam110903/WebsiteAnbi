import { NextRequest, NextResponse } from 'next/server';
import mongoose from 'mongoose';
import { getRelatedProductMMOs } from '@/lib/productMMOPageData';

export async function GET(request: NextRequest) {
    const { searchParams } = new URL(request.url);
    const productId = searchParams.get('productId');
    const category = searchParams.get('category');
    const slug = searchParams.get('slug');

    if (!productId || category === null || slug === null || !mongoose.Types.ObjectId.isValid(productId)) {
        return NextResponse.json(
            { success: false, error: 'Invalid related product query' },
            { status: 400 }
        );
    }

    try {
        const products = await getRelatedProductMMOs(productId, category, slug);
        return NextResponse.json({ success: true, data: products });
    } catch (error) {
        console.error('Error fetching related MMO products:', error);
        return NextResponse.json(
            { success: false, error: 'Failed to fetch related products' },
            { status: 500 }
        );
    }
}
