import { NextRequest, NextResponse } from 'next/server';
import connectDB from '@/lib/mongodb';
import Job from '@/lib/models/job';
import { Types } from 'mongoose';

export async function GET(
    request: NextRequest,
    { params }: { params: Promise<{ id: string }> }
) {
    try {
        await connectDB();

        const { id } = await params;

        // Validate MongoDB ObjectId
        if (!Types.ObjectId.isValid(id)) {
            return NextResponse.json(
                {
                    success: false,
                    error: 'Invalid job ID',
                },
                { status: 400 }
            );
        }

        // Fetch job by ID
        const job = await Job.findById(id).lean();

        if (!job) {
            return NextResponse.json(
                {
                    success: false,
                    error: 'Công việc không tồn tại',
                },
                { status: 404 }
            );
        }

        // Check if job is expired
        if (new Date(job.expiryDate) < new Date()) {
            return NextResponse.json(
                {
                    success: false,
                    error: 'Công việc đã hết hạn',
                },
                { status: 410 }
            );
        }

        return NextResponse.json(
            {
                success: true,
                data: job,
            },
            { status: 200 }
        );
    } catch (error) {
        console.error('Error fetching job detail:', error);
        const errorMessage = error instanceof Error ? error.message : 'Failed to fetch job';
        return NextResponse.json(
            {
                success: false,
                error: errorMessage,
            },
            { status: 500 }
        );
    }
}

export async function PUT(
    request: NextRequest,
    { params }: { params: Promise<{ id: string }> }
) {
    try {
        await connectDB();

        const { id } = await params;

        // Validate MongoDB ObjectId
        if (!Types.ObjectId.isValid(id)) {
            return NextResponse.json(
                {
                    success: false,
                    error: 'Invalid job ID',
                },
                { status: 400 }
            );
        }

        const formData = await request.formData();

        // Extract user ID for authorization
        const userId = formData.get('userId') as string;
        if (!userId) {
            return NextResponse.json(
                {
                    success: false,
                    error: 'User ID là bắt buộc',
                },
                { status: 400 }
            );
        }

        // Check if job exists and belongs to the user
        const existingJob = await Job.findById(id);
        if (!existingJob) {
            return NextResponse.json(
                {
                    success: false,
                    error: 'Công việc không tồn tại',
                },
                { status: 404 }
            );
        }

        if (existingJob.userId !== userId) {
            return NextResponse.json(
                {
                    success: false,
                    error: 'Bạn không có quyền chỉnh sửa công việc này',
                },
                { status: 403 }
            );
        }

        // Extract updatable fields
        const jobTitle = formData.get('jobTitle') as string;
        const companyName = formData.get('companyName') as string;
        const description = formData.get('description') as string;
        const jobType = formData.get('jobType') as string;
        const jobCategory = formData.get('jobCategory') as string;
        const location = formData.get('location') as string;
        const salaryFrom = formData.get('salaryFrom') as string;
        const salaryTo = formData.get('salaryTo') as string;
        const salaryType = formData.get('salaryType') as string;
        const hiringQuantity = formData.get('hiringQuantity') ? parseInt(formData.get('hiringQuantity') as string) : undefined;
        const qualification = formData.get('qualification') as string;
        const requirements = formData.get('requirements') ? JSON.parse(formData.get('requirements') as string).filter((r: string) => r.trim()) : undefined;
        const benefits = formData.get('benefits') as string;
        const workingTime = formData.get('workingTime') as string;
        const displayDuration = formData.get('displayDuration') ? parseInt(formData.get('displayDuration') as string) : undefined;

        // Handle logo upload (optional)
        let companyLogo: string | undefined;
        const logoFile = formData.get('companyLogo') as File | null;
        if (logoFile && logoFile.size > 0) {
            companyLogo = `data:${logoFile.type};base64,${await fileToBase64(logoFile)}`;
        }

        // Update job
        const updateData: Record<string, unknown> = {
            ...(jobTitle && { jobTitle }),
            ...(companyName && { companyName }),
            ...(companyLogo && { companyLogo }),
            ...(description && { description }),
            ...(jobType && { jobType }),
            ...(jobCategory && { jobCategory }),
            ...(location && { location }),
            ...(salaryFrom && { salaryFrom }),
            ...(salaryTo && { salaryTo }),
            ...(salaryType && { salaryType }),
            ...(hiringQuantity && { hiringQuantity }),
            ...(qualification && { qualification }),
            ...(requirements && { requirements }),
            ...(benefits !== undefined && { benefits }),
            ...(workingTime && { workingTime }),
            ...(displayDuration && { displayDuration }),
        };

        const updatedJob = await Job.findByIdAndUpdate(id, updateData, { new: true });

        return NextResponse.json(
            {
                success: true,
                message: 'Công việc được cập nhật thành công',
                data: updatedJob,
            },
            { status: 200 }
        );
    } catch (error) {
        console.error('Error updating job:', error);
        const errorMessage = error instanceof Error ? error.message : 'Failed to update job';
        return NextResponse.json(
            {
                success: false,
                error: errorMessage,
            },
            { status: 500 }
        );
    }
}

export async function DELETE(
    request: NextRequest,
    { params }: { params: Promise<{ id: string }> }
) {
    try {
        await connectDB();

        const { id } = await params;

        // Validate MongoDB ObjectId
        if (!Types.ObjectId.isValid(id)) {
            return NextResponse.json(
                {
                    success: false,
                    error: 'Invalid job ID',
                },
                { status: 400 }
            );
        }

        // Get userId from query parameter
        const requestURL = new URL(request.url);
        const userId = requestURL.searchParams.get('userId');

        if (!userId) {
            return NextResponse.json(
                {
                    success: false,
                    error: 'User ID là bắt buộc',
                },
                { status: 400 }
            );
        }

        // Check if job exists and belongs to the user
        const job = await Job.findById(id);
        if (!job) {
            return NextResponse.json(
                {
                    success: false,
                    error: 'Công việc không tồn tại',
                },
                { status: 404 }
            );
        }

        // Allow admin to delete any job
        if (userId !== 'admin' && job.userId !== userId) {
            return NextResponse.json(
                {
                    success: false,
                    error: 'Bạn không có quyền xóa công việc này',
                },
                { status: 403 }
            );
        }

        // Delete job
        await Job.findByIdAndDelete(id);

        // Notify job owner if deleted by admin
        if (userId === 'admin') {
            try {
                // Log thông tin debug
                console.log('[ADMIN DELETE JOB] userId (admin):', userId);
                console.log('[ADMIN DELETE JOB] job.userId (người đăng):', job.userId);
                console.log('[ADMIN DELETE JOB] job._id:', job._id);
                console.log('[ADMIN DELETE JOB] job.jobTitle:', job.jobTitle);

                // Send notification to job owner
                const { getAdmin } = await import('@/lib/firebaseAdmin');
                const adminApp = getAdmin();
                const db = (await import('firebase-admin/firestore')).getFirestore(adminApp);
                const auth = (await import('firebase-admin/auth')).getAuth(adminApp);

                // Get job poster info
                let jobPosterEmail = null;
                let jobPosterName = 'Người dùng';
                try {
                    const userRecord = await auth.getUser(job.userId);
                    jobPosterEmail = userRecord.email || null;
                    jobPosterName = userRecord.displayName || 'Người dùng';
                    console.log('[ADMIN DELETE JOB] job poster email:', jobPosterEmail);
                    console.log('[ADMIN DELETE JOB] job poster name:', jobPosterName);
                } catch (e) {
                    console.error('[ADMIN DELETE JOB] Không lấy được userRecord từ Firebase:', e);
                }

                try {
                    const notificationRef = await db.collection('forumNotifications').add({
                        recipientUid: job.userId,
                        type: 'job_deleted',
                        actorUid: 'admin',
                        actorName: 'Admin',
                        actorAvatar: null,
                        jobId: job._id?.toString?.() || String(job._id),
                        jobTitle: job.jobTitle || 'Công việc',
                        message: `Bài đăng tuyển dụng "${job.jobTitle}" của bạn đã bị xóa do vi phạm điều khoản sử dụng. Nếu bạn cần hỗ trợ, vui lòng liên hệ admin.`,
                        isRead: false,
                        createdAt: new Date(),
                    });
                    console.log('[ADMIN DELETE JOB] Notification created with ID:', notificationRef.id);
                } catch (notifyError) {
                    console.error('[ADMIN DELETE JOB] Failed to notify job owner about deletion:', notifyError);
                }
            } catch (err) {
                console.error('[ADMIN DELETE JOB] Unexpected error:', err);
            }
        }

        return NextResponse.json(
            {
                success: true,
                message: 'Công việc được xóa thành công',
            },
            { status: 200 }
        );
    } catch (error) {
        console.error('Error deleting job:', error);
        const errorMessage = error instanceof Error ? error.message : 'Failed to delete job';
        return NextResponse.json(
            {
                success: false,
                error: errorMessage,
            },
            { status: 500 }
        );
    }
}

// Track job views
export async function PATCH(
    request: NextRequest,
    { params }: { params: Promise<{ id: string }> }
) {
    try {
        await connectDB();

        const { id } = await params;

        // Validate MongoDB ObjectId
        if (!Types.ObjectId.isValid(id)) {
            return NextResponse.json(
                {
                    success: false,
                    error: 'Invalid job ID',
                },
                { status: 400 }
            );
        }

        // Increment views count
        const job = await Job.findByIdAndUpdate(
            id,
            { $inc: { views: 1 } },
            { new: true }
        ).lean();

        if (!job) {
            return NextResponse.json(
                {
                    success: false,
                    error: 'Công việc không tồn tại',
                },
                { status: 404 }
            );
        }

        return NextResponse.json(
            {
                success: true,
                data: job,
                message: 'Views updated successfully',
            },
            { status: 200 }
        );
    } catch (error) {
        console.error('Error tracking job view:', error);
        const errorMessage = error instanceof Error ? error.message : 'Failed to track view';
        return NextResponse.json(
            {
                success: false,
                error: errorMessage,
            },
            { status: 500 }
        );
    }
}

// Helper function to convert File to base64
async function fileToBase64(file: File): Promise<string> {
    const buffer = await file.arrayBuffer();
    return Buffer.from(buffer).toString('base64');
}
