import { NextRequest, NextResponse } from 'next/server';
import dbConnect from '@/lib/mongodb';
import ProductMMO from '@/lib/models/productMMO';

export async function GET(request: NextRequest) {
    try {
        await dbConnect();

        const searchParams = request.nextUrl.searchParams;
        const requestedPage = Number.parseInt(searchParams.get('page') || '1', 10);
        const requestedLimit = Number.parseInt(searchParams.get('limit') || '20', 10);
        const page = Number.isFinite(requestedPage) && requestedPage > 0 ? requestedPage : 1;
        const limit = Number.isFinite(requestedLimit) && requestedLimit > 0
            ? Math.min(requestedLimit, 100)
            : 20;
        const query = searchParams.get('category')
            ? { category: searchParams.get('category') }
            : {};

        const [total, products] = await Promise.all([
            ProductMMO.countDocuments(query),
            ProductMMO.find(query)
                .select({
                    name: 1,
                    sellingPrice: 1,
                    originalPrice: 1,
                    category: 1,
                    images: { $slice: 1 },
                    inventory: 1,
                    sold: 1,
                    isOutstanding: 1,
                    isDiscounted: 1,
                    isBestSelling: 1,
                    createdAt: 1,
                })
                .sort({ createdAt: -1 })
                .skip((page - 1) * limit)
                .limit(limit)
                .lean(),
        ]);

        const list = products.map(product => ({
            ...product,
            images: (product.images || []).filter((image: string) => !/^data:/i.test(image)),
        }));

        return NextResponse.json({
            success: true,
            data: list,
            pagination: {
                page,
                limit,
                total,
                totalPages: Math.ceil(total / limit),
            },
        });
    } catch (error) {
        console.error('Error fetching MMO products:', error);
        return NextResponse.json({ success: false, error: 'Failed to fetch products' }, { status: 500 });
    }
}

export async function PATCH(request: NextRequest) {
    try {
        await dbConnect();
        const body = await request.json();
        if (body.action !== 'increase-sold') {
            return NextResponse.json({ success: false, error: 'Invalid action' }, { status: 400 });
        }

        const result = await ProductMMO.updateMany({}, { $inc: { sold: 2 } });
        return NextResponse.json({ success: true, modifiedCount: result.modifiedCount });
    } catch (error) {
        console.error('Error increasing sold count for MMO products:', error);
        return NextResponse.json({ success: false, error: 'Failed to increase sold count' }, { status: 500 });
    }
}

export async function POST(request: NextRequest) {
    try {
        await dbConnect();
        const body = await request.json();
        
        const product = new ProductMMO(body);
        await product.save();
        
        return NextResponse.json({ success: true, data: product }, { status: 201 });
    } catch (error) {
        console.error('Error creating MMO product:', error);
        const errorMessage = error instanceof Error ? error.message : 'Failed to create product';
        return NextResponse.json({ success: false, error: errorMessage }, { status: 500 });
    }
}
