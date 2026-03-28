import { NextRequest, NextResponse } from 'next/server';
import connectDB from '@/lib/mongodb';
import Job from '@/lib/models/job';
import Application from '@/lib/models/application';

/**
 * This endpoint syncs the applications count in each job document
 * by counting actual applications in the database
 */
export async function POST(request: NextRequest) {
    try {
        await connectDB();

        const searchParams = request.nextUrl.searchParams;
        const jobId = searchParams.get('jobId');

        if (jobId) {
            // Sync a specific job
            const count = await Application.countDocuments({ jobId });
            
            const updatedJob = await Job.findByIdAndUpdate(
                jobId,
                { applications: count },
                { new: true }
            );

            return NextResponse.json({
                success: true,
                message: `Job ${jobId} synced. Applications count: ${count}`,
                data: updatedJob,
            }, { status: 200 });
        } else {
            // Sync all jobs
            const jobs = await Job.find({});
            let syncCount = 0;

            for (const job of jobs) {
                const count = await Application.countDocuments({ jobId: job._id });
                await Job.findByIdAndUpdate(
                    job._id,
                    { applications: count }
                );
                syncCount++;
            }

            return NextResponse.json({
                success: true,
                message: `Synced ${syncCount} jobs`,
            }, { status: 200 });
        }
    } catch (error) {
        console.error('Error syncing applications:', error);
        return NextResponse.json({
            success: false,
            error: error instanceof Error ? error.message : 'Failed to sync applications',
        }, { status: 500 });
    }
}
