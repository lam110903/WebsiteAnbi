import { NextRequest, NextResponse } from 'next/server';
import dbConnect from '@/lib/mongodb';
import ProductMMO from '@/lib/models/productMMO';

export async function GET(request: NextRequest) {
    try {
        await dbConnect();
        const products = await ProductMMO.find({}).sort({ createdAt: -1 });
        return NextResponse.json({ success: true, data: products });
    } catch (error) {
        console.error('Error fetching MMO products:', error);
        return NextResponse.json({ success: false, error: 'Failed to fetch products' }, { status: 500 });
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
