import { NextResponse } from 'next/server';
import dbConnect from '@/lib/mongodb';
import ProductMMO from '@/lib/models/productMMO';

export async function GET() {
    try {
        await dbConnect();
        const products = await ProductMMO.find({})
            .select({
                name: 1,
                sellingPrice: 1,
                category: 1,
                discountCode: 1,
                discountStartDate: 1,
                discountEndDate: 1,
                inventory: 1,
                sold: 1,
                uses: 1,
                isOutstanding: 1,
                isDiscounted: 1,
                isBestSelling: 1,
                createdAt: 1,
            })
            .sort({ createdAt: -1 })
            .lean();

        return NextResponse.json({ success: true, data: products });
    } catch (error) {
        console.error('Error fetching MMO admin product listings:', error);
        return NextResponse.json(
            { success: false, error: 'Failed to fetch products' },
            { status: 500 }
        );
    }
}
