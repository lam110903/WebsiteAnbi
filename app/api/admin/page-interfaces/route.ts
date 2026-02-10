import connectDB from '@/lib/mongodb';
import { NextRequest, NextResponse } from 'next/server';

// Interface Model
interface PageInterface {
    title: string;
    image?: string;
    imageHorizontal?: string;
    imageVertical?: string;
    products: string[];
    createdAt: Date;
    updatedAt?: Date;
}

export async function POST(request: NextRequest) {
    try {
        const conn = await connectDB();
        const db = conn.connection.db;

        if (!db) {
            return NextResponse.json(
                { error: 'Lỗi kết nối cơ sở dữ liệu' },
                { status: 500 }
            );
        }

        const { title, image, imageHorizontal, imageVertical, products } = await request.json();

        if (!title) {
            return NextResponse.json(
                { error: 'Tiêu đề giao diện là bắt buộc' },
                { status: 400 }
            );
        }

        if (!products || products.length === 0) {
            return NextResponse.json(
                { error: 'Vui lòng chọn ít nhất một sản phẩm' },
                { status: 400 }
            );
        }

        // Create interface document
        const interfaceDoc: PageInterface = {
            title,
            image: image || undefined,
            imageHorizontal: imageHorizontal || undefined,
            imageVertical: imageVertical || undefined,
            products,
            createdAt: new Date(),
        };

        const result = await db
            .collection('page_interfaces')
            .insertOne(interfaceDoc);

        return NextResponse.json(
            { _id: result.insertedId, ...interfaceDoc },
            { status: 201 }
        );
    } catch (error) {
        console.error('Error creating interface:', error);
        return NextResponse.json(
            { error: 'Lỗi khi tạo giao diện' },
            { status: 500 }
        );
    }
}

export async function GET() {
    try {
        const conn = await connectDB();
        const db = conn.connection.db;

        if (!db) {
            return NextResponse.json(
                { error: 'Lỗi kết nối cơ sở dữ liệu' },
                { status: 500 }
            );
        }

        const interfaces = await db
            .collection('page_interfaces')
            .find({})
            .sort({ createdAt: -1 })
            .toArray();

        return NextResponse.json(interfaces, { status: 200 });
    } catch (error) {
        console.error('Error fetching interfaces:', error);
        return NextResponse.json(
            { error: 'Lỗi khi lấy danh sách giao diện' },
            { status: 500 }
        );
    }
}
