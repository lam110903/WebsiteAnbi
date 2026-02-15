import { NextRequest, NextResponse } from 'next/server';
import dbConnect from '@/lib/mongodb';
import ProductMMO from '@/lib/models/productMMO';

export async function PUT(
    request: NextRequest,
    props: { params: Promise<{ id: string }> }
) {
    try {
        await dbConnect();
        const params = await props.params;
        const { id } = params;
        
        if (!id) {
            return NextResponse.json({ success: false, error: 'Product ID required' }, { status: 400 });
        }

        const body = await request.json();
        const product = await ProductMMO.findById(id);
        
        if (!product) {
            return NextResponse.json({ success: false, error: 'Product not found' }, { status: 404 });
        }
        
        // Update product with new data
        Object.assign(product, body);
        await product.save();
        
        return NextResponse.json({ success: true, data: product });
    } catch (error) {
        console.error('Error updating MMO product:', error);
        const errorMessage = error instanceof Error ? error.message : 'Failed to update product';
        return NextResponse.json({ success: false, error: errorMessage }, { status: 500 });
    }
}

export async function DELETE(
    request: NextRequest,
    props: { params: Promise<{ id: string }> }
) {
    try {
        await dbConnect();
        const params = await props.params;
        const { id } = params;
        
        if (!id) {
            return NextResponse.json({ success: false, error: 'Product ID required' }, { status: 400 });
        }

        const product = await ProductMMO.findByIdAndDelete(id);
        
        if (!product) {
            return NextResponse.json({ success: false, error: 'Product not found' }, { status: 404 });
        }
        
        return NextResponse.json({ success: true, data: product });
    } catch (error) {
        console.error('Error deleting MMO product:', error);
        return NextResponse.json({ success: false, error: 'Failed to delete product' }, { status: 500 });
    }
}

export async function GET(
    request: NextRequest,
    props: { params: Promise<{ id: string }> }
) {
    try {
        await dbConnect();
        const params = await props.params;
        const { id } = params;
        
        if (!id) {
            return NextResponse.json({ success: false, error: 'Product ID required' }, { status: 400 });
        }

        const product = await ProductMMO.findById(id);
        
        if (!product) {
            return NextResponse.json({ success: false, error: 'Product not found' }, { status: 404 });
        }
        
        return NextResponse.json({ success: true, data: product });
    } catch (error) {
        console.error('Error fetching MMO product:', error);
        return NextResponse.json({ success: false, error: 'Failed to fetch product' }, { status: 500 });
    }
}
