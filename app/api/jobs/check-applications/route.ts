import { NextRequest, NextResponse } from 'next/server';
import connectDB from '@/lib/mongodb';
import Job from '@/lib/models/job';
import Application from '@/lib/models/application';

/**
 * Debug endpoint to check application counts
 */
export async function GET(request: NextRequest) {
    try {
        await connectDB();

        const searchParams = request.nextUrl.searchParams;
        const jobId = searchParams.get('jobId');

        if (jobId) {
            const job = await Job.findById(jobId);
            const actualCount = await Application.countDocuments({ jobId });

            return NextResponse.json({
                success: true,
                jobId,
                job: {
                    _id: job?._id,
                    jobTitle: job?.jobTitle,
                    applications: job?.applications,
                },
                actualApplicationsCount: actualCount,
                matches: job?.applications === actualCount,
            }, { status: 200 });
        } else {
            // Get all jobs with mismatched counts
            const jobs = await Job.find({});
            const mismatches: Array<{jobId: string; jobTitle: string; storedCount: number; actualCount: number}> = [];

            for (const job of jobs) {
                const actualCount = await Application.countDocuments({ jobId: job._id });
                if (job.applications !== actualCount) {
                    mismatches.push({
                        jobId: String(job._id),
                        jobTitle: job.jobTitle,
                        storedCount: job.applications,
                        actualCount,
                    });
                }
            }

            return NextResponse.json({
                success: true,
                totalJobs: jobs.length,
                mismatches,
                mismatchCount: mismatches.length,
            }, { status: 200 });
        }
    } catch (error) {
        console.error('Error checking applications:', error);
        return NextResponse.json({
            success: false,
            error: error instanceof Error ? error.message : 'Failed to check applications',
        }, { status: 500 });
    }
}
