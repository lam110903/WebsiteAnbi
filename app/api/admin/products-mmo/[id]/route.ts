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
        if (!Number.isInteger(variantIndex) || variantIndex < 0) {
            return NextResponse.json({ success: false, error: 'Invalid variantIndex' }, { status: 400 });
        }

        let update;
        if (action === 'update') {
            if (!variantData) {
                return NextResponse.json({ success: false, error: 'variantData required for update' }, { status: 400 });
            }
            update = { $set: { [`variants.${variantIndex}`]: variantData } };
        } else if (action === 'delete') {
            const variants = { $ifNull: ['$variants', []] };
            const remainingCount = { $subtract: [{ $size: variants }, variantIndex + 1] };
            update = [{
                $set: {
                    variants: {
                        $concatArrays: [
                            {
                                $cond: [
                                    { $gt: [variantIndex, 0] },
                                    { $slice: [variants, 0, variantIndex] },
                                    [],
                                ],
                            },
                            {
                                $cond: [
                                    { $gt: [remainingCount, 0] },
                                    { $slice: [variants, variantIndex + 1, remainingCount] },
                                    [],
                                ],
                            },
                        ],
                    },
                },
            }];
        } else {
            return NextResponse.json({ success: false, error: 'Invalid action' }, { status: 400 });
        }

        const product = await ProductMMO.findByIdAndUpdate(id, update, {
            returnDocument: 'after',
            updatePipeline: Array.isArray(update),
            runValidators: true,
        });
        if (!product) {
            return NextResponse.json({ success: false, error: 'Product not found' }, { status: 404 });
        }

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
        const updateData = { ...body };
        delete updateData._id;
        delete updateData.__v;
        delete updateData.createdAt;
        delete updateData.updatedAt;

        if (updateData.discountCode && (!updateData.discountStartDate || !updateData.discountEndDate)) {
            return NextResponse.json({
                success: false,
                error: 'Mã giảm giá bắt buộc phải có ngày bắt đầu và ngày kết thúc',
            }, { status: 400 });
        }

        const product = await ProductMMO.findByIdAndUpdate(id, { $set: updateData }, {
            returnDocument: 'after',
            runValidators: true,
        });

        if (!product) {
            return NextResponse.json({ success: false, error: 'Product not found' }, { status: 404 });
        }
        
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
