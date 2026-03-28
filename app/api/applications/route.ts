import connectDB from '@/lib/mongodb';
import Job from '@/lib/models/job';
import Application from '@/lib/models/application';
import { NextRequest, NextResponse } from 'next/server';
import { getAdmin } from '@/lib/firebaseAdmin';
import { getFirestore } from 'firebase-admin/firestore';
import { getAuth } from 'firebase-admin/auth';
import { sendJobApplicationEmail } from '@/lib/emailService';

export async function POST(request: NextRequest) {
    try {
        await connectDB();

        const formData = await request.formData();
        const jobId = formData.get('jobId') as string;
        const userId = formData.get('userId') as string;
        const fullName = formData.get('fullName') as string;
        const email = formData.get('email') as string;
        const phoneNumber = formData.get('phoneNumber') as string;
        const coverLetter = formData.get('coverLetter') as string;
        const cvFile = formData.get('cv') as File | null;

        // Validate required fields
        if (!jobId || !userId || !fullName || !email || !phoneNumber || !coverLetter) {
            return NextResponse.json({
                success: false,
                error: 'Thiếu thông tin bắt buộc',
            }, { status: 400 });
        }

        // Validate email
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (!emailRegex.test(email)) {
            return NextResponse.json({
                success: false,
                error: 'Email không hợp lệ',
            }, { status: 400 });
        }

        // Validate phone number (basic)
        if (!/^\d{10,}$/.test(phoneNumber.replace(/\D/g, ''))) {
            return NextResponse.json({
                success: false,
                error: 'Số điện thoại không hợp lệ',
            }, { status: 400 });
        }

        // Check if job exists
        const job = await Job.findById(jobId);
        if (!job) {
            return NextResponse.json({
                success: false,
                error: 'Công việc không tồn tại',
            }, { status: 404 });
        }

        // Check if user is not the job owner
        if (job.userId === userId) {
            return NextResponse.json({
                success: false,
                error: 'Bạn không thể ứng tuyển vào công việc của chính mình',
            }, { status: 403 });
        }

        // Check if user already applied
        const existingApplication = await Application.findOne({
            jobId,
            userId,
        });

        if (existingApplication) {
            return NextResponse.json({
                success: false,
                error: 'Bạn đã ứng tuyển công việc này rồi',
            }, { status: 400 });
        }

        // Convert CV to base64
        let cvBase64 = null;
        let cvFileName = null;
        if (cvFile) {
            const buffer = await cvFile.arrayBuffer();
            cvBase64 = Buffer.from(buffer).toString('base64');
            cvFileName = cvFile.name;
        }

        // Create application
        const application = new Application({
            jobId,
            userId,
            fullName,
            email,
            phoneNumber,
            coverLetter,
            cvFile: cvBase64,
            cvFileName,
            status: 'pending',
            createdAt: new Date(),
            updatedAt: new Date(),
        });

        await application.save();

        // Increment job applications count and get updated job
        let updatedJob = await Job.findByIdAndUpdate(
            jobId,
            { $inc: { applications: 1 } },
            { new: true }
        );

        // Verify the increment worked
        if (!updatedJob) {
            console.error(`Failed to update job ${jobId} - job not found`);
            updatedJob = await Job.findById(jobId);
        }

        console.log(`Job ${jobId} updated. Applications count: ${updatedJob?.applications || 'unknown'}`);

        // Create notification for job poster and send email
        try {
            const admin = getAdmin();
            const db = getFirestore(admin);
            const auth = getAuth(admin);
            
            // Get user info from Firebase
            let userAvatar = null;
            let displayName = fullName;
            try {
                const userRecord = await auth.getUser(userId);
                userAvatar = userRecord.photoURL || null;
                displayName = userRecord.displayName || fullName;
            } catch (userError) {
                console.error('Error fetching user info:', userError);
            }

            // Get job poster's email from Firebase
            let jobPosterEmail = null;
            try {
                const jobPosterRecord = await auth.getUser(job.userId);
                jobPosterEmail = jobPosterRecord.email || null;
            } catch (jobPosterError) {
                console.error('Error fetching job poster email:', jobPosterError);
            }
            
            await db.collection('forumNotifications').add({
                recipientUid: job.userId,
                type: 'job_application',
                actorUid: userId,
                actorName: displayName,
                actorAvatar: userAvatar,
                jobId: jobId,
                jobTitle: job.jobTitle || 'Công việc',
                message: `${displayName} đã ứng tuyển vị trí: ${job.jobTitle || 'Công việc'} (CV và thông tin ứng viên đã gửi về gmail của bạn)`,
                isRead: false,
                createdAt: new Date(),
            });

            // Send email to job poster if email is available
            if (jobPosterEmail) {
                try {
                    await sendJobApplicationEmail({
                        jobPosterEmail,
                        jobTitle: job.jobTitle || 'Công việc',
                        companyName: job.companyName || 'Công ty',
                        applicantName: displayName,
                        applicantEmail: email,
                        applicantPhone: phoneNumber,
                        coverLetter: coverLetter,
                        cvFileName: cvFileName || undefined,
                        cvFileBase64: cvBase64 || undefined,
                    });
                } catch (emailError) {
                    console.error('Error sending job application email:', emailError);
                    // Don't fail the application if email fails
                }
            }
        } catch (notificationError) {
            console.error('Error creating notification:', notificationError);
            // Don't fail the application creation if notification fails
        }

        return NextResponse.json({
            success: true,
            message: 'Ứng tuyển thành công!',
            data: application,
        }, { status: 201 });
    } catch (error) {
        console.error('Error creating application:', error);
        return NextResponse.json({
            success: false,
            error: error instanceof Error ? error.message : 'Có lỗi xảy ra',
        }, { status: 500 });
    }
}

export async function GET(request: NextRequest) {
    try {
        await connectDB();

        const searchParams = request.nextUrl.searchParams;
        const jobId = searchParams.get('jobId');
        const userId = searchParams.get('userId');
        const isAdmin = searchParams.get('isAdmin') === 'true';

        // Admin: allow fetching all applications for a job by jobId only
        if (jobId && isAdmin) {
            // No userId check, allow admin to view all applications for any job
            const applications = await Application.find({ jobId })
                .sort({ createdAt: -1 })
                .lean();
            return NextResponse.json({
                success: true,
                data: applications,
                count: applications.length,
            }, { status: 200 });
        }

        // Regular job poster: must provide jobId and userId, and be the owner
        if (jobId && userId) {
            // Verify that the requester is the job owner
            const job = await Job.findById(jobId);
            if (!job) {
                return NextResponse.json({
                    success: false,
                    error: 'Công việc không tồn tại',
                }, { status: 404 });
            }

            if (job.userId !== userId) {
                return NextResponse.json({
                    success: false,
                    error: 'Bạn không có quyền xem ứng tuyển cho công việc này',
                }, { status: 403 });
            }

            // Fetch all applications for this job, sorted by newest first
            const applications = await Application.find({ jobId })
                .sort({ createdAt: -1 })
                .lean();

            return NextResponse.json({
                success: true,
                data: applications,
                count: applications.length,
            }, { status: 200 });
        }

        return NextResponse.json({
            success: false,
            error: 'jobId là bắt buộc',
        }, { status: 400 });
    } catch (error) {
        console.error('Error fetching applications:', error);
        return NextResponse.json({
            success: false,
            error: error instanceof Error ? error.message : 'Có lỗi xảy ra',
        }, { status: 500 });
    }
}
