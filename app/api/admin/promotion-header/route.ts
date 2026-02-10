import dbConnect from '@/lib/mongodb';
import { NextRequest, NextResponse } from 'next/server';
import { MongoClient } from 'mongodb';

// GET - Fetch header configuration
export async function GET() {
    try {
        await dbConnect();
        
        const client = new MongoClient(process.env.MONGODB_URI || '');
        await client.connect();
        const db = client.db();
        
        const config = await db.collection('promotion_header').findOne({ type: 'main' });
        
        if (!config) {
            const newConfig = {
                type: 'main',
                badge: 'Ưu đãi hot',
                title: 'Sản phẩm khuyến mãi',
                updatedAt: new Date()
            };
            await db.collection('promotion_header').insertOne(newConfig);
            await client.close();
            
            return NextResponse.json({
                data: {
                    badge: newConfig.badge,
                    title: newConfig.title
                }
            });
        }

        await client.close();

        return NextResponse.json({
            data: {
                badge: config.badge as string || 'Ưu đãi hot',
                title: config.title as string || 'Sản phẩm khuyến mãi'
            }
        });
    } catch (error) {
        console.error('Error fetching header config:', error);
        return NextResponse.json(
            { error: 'Failed to fetch header configuration' },
            { status: 500 }
        );
    }
}

// PUT - Update header configuration
export async function PUT(request: NextRequest) {
    try {
        // Check admin authentication via cookie (set by middleware)
        const adminCookie = request.cookies.get('admin_logged_in')?.value;
        if (adminCookie !== 'true') {
            return NextResponse.json(
                { error: 'Unauthorized - Admin access required' },
                { status: 401 }
            );
        }

        const body = await request.json();
        const { badge, title } = body;

        if (!badge?.trim() || !title?.trim()) {
            return NextResponse.json(
                { error: 'Badge and title are required' },
                { status: 400 }
            );
        }

        await dbConnect();
        
        const client = new MongoClient(process.env.MONGODB_URI || '');
        await client.connect();
        const db = client.db();

        await db.collection('promotion_header').updateOne(
            { type: 'main' },
            {
                $set: {
                    badge: badge.trim(),
                    title: title.trim(),
                    updatedAt: new Date()
                }
            },
            { upsert: true }
        );

        await client.close();

        return NextResponse.json({
            message: 'Header updated successfully',
            data: {
                badge: badge.trim(),
                title: title.trim()
            }
        });
    } catch (error) {
        console.error('Error updating header config:', error);
        return NextResponse.json(
            { error: 'Failed to update header configuration', details: error instanceof Error ? error.message : 'Unknown error' },
            { status: 500 }
        );
    }
}
