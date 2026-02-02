import { NextRequest, NextResponse } from 'next/server';
import connectDB from '@/lib/mongodb';
import mongoose from 'mongoose';

interface ProductImage {
    url: string;
    link: string;
}

interface RequestBody {
    productId?: string;
    images: ProductImage[];
}

export async function POST(request: NextRequest) {
    try {
        const body: RequestBody = await request.json();
        const { productId, images } = body;

        if (!productId) {
            return NextResponse.json(
                { error: 'Product ID is required' },
                { status: 400 }
            );
        }

        if (!Array.isArray(images) || images.length === 0) {
            return NextResponse.json(
                { error: 'Images array is required and must not be empty' },
                { status: 400 }
            );
        }

        await connectDB();
        const db = mongoose.connection.db;

        if (!db) {
            return NextResponse.json(
                { error: 'Database connection failed' },
                { status: 500 }
            );
        }

        // Validate and convert productId to ObjectId
        let objectId;
        try {
            objectId = new mongoose.Types.ObjectId(productId);
        } catch (err) {
            return NextResponse.json(
                { error: 'Invalid product ID format' },
                { status: 400 }
            );
        }

        // Validate images
        const validImages = images.filter(img => img.url && img.url.trim() !== '');

        if (validImages.length === 0) {
            return NextResponse.json(
                { error: 'At least one valid image is required' },
                { status: 400 }
            );
        }

        // Update product with images
        const result = await db.collection('products').updateOne(
            { _id: objectId },
            {
                $set: {
                    images: validImages,
                    updatedAt: new Date(),
                },
            }
        );

        if (result.matchedCount === 0) {
            return NextResponse.json(
                { error: 'Product not found' },
                { status: 404 }
            );
        }

        return NextResponse.json(
            {
                success: true,
                message: 'Product images saved successfully',
                data: {
                    productId,
                    imagesCount: validImages.length,
                },
            },
            { status: 200 }
        );
    } catch (error) {
        console.error('Error saving product images:', error);
        return NextResponse.json(
            {
                error: 'Failed to save product images',
                details: error instanceof Error ? error.message : 'Unknown error',
            },
            { status: 500 }
        );
    }
}

// GET - Fetch product images
export async function GET(request: NextRequest) {
    try {
        const { searchParams } = new URL(request.url);
        const productId = searchParams.get('productId');

        if (!productId) {
            return NextResponse.json(
                { error: 'Product ID is required' },
                { status: 400 }
            );
        }

        await connectDB();
        const db = mongoose.connection.db;

        if (!db) {
            return NextResponse.json(
                { error: 'Database connection failed' },
                { status: 500 }
            );
        }

        // Validate and convert productId to ObjectId
        let objectId;
        try {
            objectId = new mongoose.Types.ObjectId(productId);
        } catch (err) {
            return NextResponse.json(
                { error: 'Invalid product ID format' },
                { status: 400 }
            );
        }

        const product = await db.collection('products').findOne(
            { _id: objectId },
            { projection: { images: 1 } }
        );

        if (!product) {
            return NextResponse.json(
                { error: 'Product not found' },
                { status: 404 }
            );
        }

        return NextResponse.json(
            {
                success: true,
                data: product.images || [],
            },
            { status: 200 }
        );
    } catch (error) {
        console.error('Error fetching product images:', error);
        return NextResponse.json(
            {
                error: 'Failed to fetch product images',
                details: error instanceof Error ? error.message : 'Unknown error',
            },
            { status: 500 }
        );
    }
}
