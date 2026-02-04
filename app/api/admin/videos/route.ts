import { NextRequest, NextResponse } from 'next/server';
import connectDB from '@/lib/mongodb';
import { Video } from '@/lib/models/video';

// GET - Lấy danh sách video
export async function GET() {
    try {
        await connectDB();
        const videos = await Video.find().sort({ createdAt: -1 });
        return NextResponse.json({
            success: true,
            data: videos,
        });
    } catch (error) {
        const errorMessage = error instanceof Error ? error.message : 'Unknown error';
        console.error('Error fetching videos:', errorMessage);
        return NextResponse.json(
            { success: false, error: `Lỗi khi lấy danh sách video: ${errorMessage}` },
            { status: 500 }
        );
    }
}

// POST - Tạo video mới
export async function POST(request: NextRequest) {
    try {
        await connectDB();
        const body = await request.json();
        console.log('POST request body:', body);
        
        const { title, youtubeLink, channelName, channelUrl, productIds } = body;

        if (!youtubeLink) {
            return NextResponse.json(
                { success: false, error: 'Vui lòng nhập link YouTube' },
                { status: 400 }
            );
        }

        const videoData = {
            title: title?.trim() || 'Video từ YouTube',
            youtubeLink: youtubeLink.trim(),
            channelName: channelName?.trim() || '',
            channelUrl: channelUrl?.trim() || '',
            productIds: productIds || [],
        };
        console.log('Creating video with data:', videoData);

        const newVideo = await Video.create(videoData);
        console.log('Video created successfully:', newVideo);

        return NextResponse.json({
            success: true,
            data: newVideo,
        });
    } catch (error) {
        const errorMessage = error instanceof Error ? error.message : 'Unknown error';
        console.error('Error creating video:', error);
        return NextResponse.json(
            { success: false, error: `Lỗi khi tạo video: ${errorMessage}` },
            { status: 500 }
        );
    }
}
