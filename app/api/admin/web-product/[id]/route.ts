import { NextResponse, NextRequest } from 'next/server';
import connectDB from '@/app/lib/mongodb';
import WebProduct from '@/lib/models/webProduct';

export async function GET(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
    await connectDB();
    const { id } = await params;
    const idStr = String(id ?? '').trim();
    try {
        const product = await WebProduct.findById(idStr)
            .populate('category', 'name')
            .populate('type', 'name')
            .lean();
        if (!product) {
            return NextResponse.json({ error: 'Product not found' }, { status: 404 });
        }
        return NextResponse.json({ product });
    } catch (err) {
        return NextResponse.json({ error: 'Invalid ID or server error' }, { status: 400 });
    }
}
