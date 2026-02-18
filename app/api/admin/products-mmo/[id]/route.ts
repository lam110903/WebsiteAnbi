import { NextRequest, NextResponse } from 'next/server';
import dbConnect from '@/lib/mongodb';
import ProductMMO from '@/lib/models/productMMO';

// PATCH: update or delete a variant in a product
export async function PATCH(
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
        // body: { action: 'update'|'delete', variantIndex: number, variantData? }
        const { action, variantIndex, variantData } = body;
        if (typeof variantIndex !== 'number') {
            return NextResponse.json({ success: false, error: 'variantIndex required' }, { status: 400 });
        }
        const product = await ProductMMO.findById(id);
        if (!product) {
            return NextResponse.json({ success: false, error: 'Product not found' }, { status: 404 });
        }
        if (!Array.isArray(product.variants)) product.variants = [];
        if (action === 'update') {
            if (!variantData) {
                return NextResponse.json({ success: false, error: 'variantData required for update' }, { status: 400 });
            }
            product.variants[variantIndex] = variantData;
        } else if (action === 'delete') {
            product.variants.splice(variantIndex, 1);
        } else {
            return NextResponse.json({ success: false, error: 'Invalid action' }, { status: 400 });
        }
        await product.save();
        return NextResponse.json({ success: true, data: product });
    } catch (error) {
        console.error('Error patching MMO product variant:', error);
        return NextResponse.json({ success: false, error: 'Failed to patch product variant' }, { status: 500 });
    }
}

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
