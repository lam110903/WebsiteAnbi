import { NextRequest, NextResponse } from 'next/server';
import connectDB from '@/lib/mongodb';
import Application from '@/lib/models/application';

export async function GET(request: NextRequest) {
    try {
        const { searchParams } = new URL(request.url);
        const jobId = searchParams.get('jobId');
        const userId = searchParams.get('userId');

        if (!jobId || !userId) {
            return NextResponse.json({
                success: false,
                error: 'Missing jobId or userId',
            }, { status: 400 });
        }

        await connectDB();

        const application = await Application.findOne({
            jobId,
            userId,
        });

        return NextResponse.json({
            success: true,
            hasApplied: !!application,
            application: application || null,
        });
    } catch (error) {
        console.error('Error checking application:', error);
        return NextResponse.json({
            success: false,
            error: error instanceof Error ? error.message : 'Có lỗi xảy ra',
        }, { status: 500 });
    }
}
