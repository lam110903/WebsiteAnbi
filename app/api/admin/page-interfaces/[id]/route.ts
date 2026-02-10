import connectDB from '@/lib/mongodb';
import { NextResponse } from 'next/server';
import { ObjectId } from 'mongodb';

export async function DELETE(
    request: Request,
    { params }: { params: Promise<{ id: string }> | { id: string } }
) {
    try {
        // Handle both old and new Next.js versions
        let id: string;
        try {
            if (params instanceof Promise) {
                const resolvedParams = await params;
                id = resolvedParams.id;
            } else {
                id = (params as { id: string }).id;
            }
        } catch (paramError) {
            console.error('Error resolving params:', paramError);
            return NextResponse.json(
                { error: 'Lỗi khi xác định ID giao diện' },
                { status: 400 }
            );
        }

        const conn = await connectDB();
        const db = conn.connection.db;

        if (!db) {
            return NextResponse.json(
                { error: 'Lỗi kết nối cơ sở dữ liệu' },
                { status: 500 }
            );
        }

        if (!ObjectId.isValid(id)) {
            return NextResponse.json(
                { error: 'ID không hợp lệ' },
                { status: 400 }
            );
        }

        const result = await db
            .collection('page_interfaces')
            .deleteOne({ _id: new ObjectId(id) });

        if (result.deletedCount === 0) {
            return NextResponse.json(
                { error: 'Giao diện không tìm thấy' },
                { status: 404 }
            );
        }

        return NextResponse.json(
            { message: 'Xóa giao diện thành công' },
            { status: 200 }
        );
    } catch (error) {
        console.error('Error deleting interface:', error);
        return NextResponse.json(
            { error: 'Lỗi khi xóa giao diện' },
            { status: 500 }
        );
    }
}

export async function PUT(
    request: Request,
    { params }: { params: Promise<{ id: string }> | { id: string } }
) {
    try {
        // Handle both old and new Next.js versions
        let id: string;
        try {
            if (params instanceof Promise) {
                const resolvedParams = await params;
                id = resolvedParams.id;
            } else {
                id = (params as { id: string }).id;
            }
        } catch (paramError) {
            console.error('Error resolving params:', paramError);
            return NextResponse.json(
                { error: 'Lỗi khi xác định ID giao diện' },
                { status: 400 }
            );
        }

        console.log('PUT request ID:', id);

        if (!ObjectId.isValid(id)) {
            return NextResponse.json(
                { error: 'ID không hợp lệ' },
                { status: 400 }
            );
        }

        const conn = await connectDB();
        const db = conn.connection.db;

        if (!db) {
            return NextResponse.json(
                { error: 'Lỗi kết nối cơ sở dữ liệu' },
                { status: 500 }
            );
        }

        let body;
        try {
            body = await request.json();
        } catch (jsonError) {
            console.error('Error parsing JSON:', jsonError);
            return NextResponse.json(
                { error: 'Lỗi khi đọc dữ liệu yêu cầu' },
                { status: 400 }
            );
        }

        const { title, image, imageHorizontal, imageVertical, products } = body;

        console.log('PUT request body:', JSON.stringify(body));

        if (!title) {
            return NextResponse.json(
                { error: 'Tiêu đề giao diện là bắt buộc' },
                { status: 400 }
            );
        }

        interface UpdateData {
            title: string;
            updatedAt: Date;
            image?: string;
            imageHorizontal?: string;
            imageVertical?: string;
            products?: string[];
        }

        const updateData: UpdateData = {
            title,
            updatedAt: new Date(),
        };

        if (image) {
            updateData.image = image;
        }

        if (imageHorizontal) {
            updateData.imageHorizontal = imageHorizontal;
        }

        if (imageVertical) {
            updateData.imageVertical = imageVertical;
        }

        if (products && Array.isArray(products)) {
            updateData.products = products;
        }

        console.log('Update data:', updateData);

        const result = await db
            .collection('page_interfaces')
            .findOneAndUpdate(
                { _id: new ObjectId(id) },
                { $set: updateData },
                { returnDocument: 'after' }
            );

        console.log('Update result:', result);

        if (!result) {
            return NextResponse.json(
                { error: 'Giao diện không tìm thấy' },
                { status: 404 }
            );
        }

        return NextResponse.json(result, { status: 200 });
    } catch (error) {
        console.error('Error updating interface:', error);
        return NextResponse.json(
            { error: 'Lỗi khi cập nhật giao diện' },
            { status: 500 }
        );
    }
}
