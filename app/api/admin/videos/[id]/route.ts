import { NextRequest, NextResponse } from 'next/server';
import connectDB from '@/lib/mongodb';
import { Video } from '@/lib/models/video';

// GET - Lấy video theo ID
export async function GET(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
    try {
        const { id } = await params;
        await connectDB();
        const video = await Video.findById(id);

        if (!video) {
            return NextResponse.json(
                { success: false, error: 'Video không tồn tại' },
                { status: 404 }
            );
        }

        return NextResponse.json({
            success: true,
            data: video,
        });
    } catch (error) {
        const errorMessage = error instanceof Error ? error.message : 'Unknown error';
        return NextResponse.json(
            { success: false, error: `Lỗi: ${errorMessage}` },
            { status: 500 }
        );
    }
}

// PUT - Cập nhật video
export async function PUT(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
    try {
        const { id } = await params;
        console.log('PUT request params:', id);
        await connectDB();
        const body = await request.json();
        console.log('PUT request body:', body);
        
        const { title, youtubeLink, channelName, channelUrl, productIds } = body;

        if (!youtubeLink) {
            return NextResponse.json(
                { success: false, error: 'Vui lòng nhập link YouTube' },
                { status: 400 }
            );
        }

        const updateData = {
            title: title?.trim() || 'Video từ YouTube',
            youtubeLink: youtubeLink.trim(),
            channelName: channelName?.trim() || '',
            channelUrl: channelUrl?.trim() || '',
            productIds: productIds || [],
            updatedAt: new Date(),
        };
        console.log('Updating video with ID:', id);
        console.log('Update data:', updateData);

        const updatedVideo = await Video.findByIdAndUpdate(
            id,
            updateData,
            { new: true }
        );

        console.log('Updated video:', updatedVideo);

        if (!updatedVideo) {
            return NextResponse.json(
                { success: false, error: 'Video không tồn tại' },
                { status: 404 }
            );
        }

        return NextResponse.json({
            success: true,
            data: updatedVideo,
        });
    } catch (error) {
        const errorMessage = error instanceof Error ? error.message : 'Unknown error';
        console.error('Error updating video:', error);
        return NextResponse.json(
            { success: false, error: `Lỗi khi cập nhật video: ${errorMessage}` },
            { status: 500 }
        );
    }
}

// DELETE - Xóa video
export async function DELETE(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
    try {
        const { id } = await params;
        await connectDB();
        const deletedVideo = await Video.findByIdAndDelete(id);

        if (!deletedVideo) {
            return NextResponse.json(
                { success: false, error: 'Video không tồn tại' },
                { status: 404 }
            );
        }

        return NextResponse.json({
            success: true,
            message: 'Video đã được xóa',
        });
    } catch (error) {
        const errorMessage = error instanceof Error ? error.message : 'Unknown error';
        console.error('Error deleting video:', errorMessage);
        return NextResponse.json(
            { success: false, error: `Lỗi khi xóa video: ${errorMessage}` },
            { status: 500 }
        );
    }
}
