import { NextRequest, NextResponse } from 'next/server';
import connectDB from '@/lib/mongodb';
import Job from '@/lib/models/job';

export async function GET(request: NextRequest) {
    try {
        await connectDB();

        const searchParams = request.nextUrl.searchParams;
        const userId = searchParams.get('userId');
        const isAdmin = searchParams.get('isAdmin') === 'true';
        const category = searchParams.get('category');
        const location = searchParams.get('location');
        const type = searchParams.get('type');
        const keyword = searchParams.get('keyword');
        const page = parseInt(searchParams.get('page') || '1');
        const limit = parseInt(searchParams.get('limit') || '20');

        // Build filter
        const filter: Record<string, unknown> = {};

        // Filter by userId (for manage dashboard - show all user's jobs including expired)
        if (userId && !isAdmin) {
            filter.userId = userId;
        }

        // Filter by category
        if (category && category !== 'all') {
            filter.jobCategory = category;
        }

        // Filter by location
        if (location && location !== 'all') {
            filter.location = location;
        }

        // Filter by type
        if (type && type !== 'all') {
            filter.jobType = type;
        }

        // Filter by keyword
        if (keyword) {
            const searchRegex = new RegExp(keyword, 'i');
            filter.$or = [
                { jobTitle: searchRegex },
                { description: searchRegex },
                { companyName: searchRegex },
                { requirements: searchRegex },
            ];
        }

        // Filter expired jobs only when not browsing user's own postings and not admin
        if (!userId && !isAdmin) {
            filter.expiryDate = { $gt: new Date() };
        }

        // Calculate pagination
        const skip = (page - 1) * limit;

        // Fetch jobs
        const jobs = await Job.find(filter)
            .sort({ createdAt: -1 })
            .skip(skip)
            .limit(limit)
            .lean();

        // Count total
        const total = await Job.countDocuments(filter);

        return NextResponse.json(
            {
                success: true,
                data: jobs,
                pagination: {
                    page,
                    limit,
                    total,
                    pages: Math.ceil(total / limit),
                },
            },
            { status: 200 }
        );
    } catch (error) {
        console.error('Error fetching jobs:', error);
        const errorMessage = error instanceof Error ? error.message : 'Failed to fetch jobs';
        return NextResponse.json(
            {
                success: false,
                error: errorMessage,
            },
            { status: 500 }
        );
    }
}

export async function POST(request: NextRequest) {
    try {
        await connectDB();

        const formData = await request.formData();

        // Extract user ID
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

        // Extract text fields
        const companyName = formData.get('companyName') as string;
        const jobTitle = formData.get('jobTitle') as string;
        const description = formData.get('description') as string;
        const jobType = formData.get('jobType') as string;
        const jobCategory = formData.get('jobCategory') as string;
        const location = formData.get('location') as string;
        const salaryFrom = formData.get('salaryFrom') as string;
        const salaryTo = formData.get('salaryTo') as string;
        const salaryType = formData.get('salaryType') as string;
        const benefits = formData.get('benefits') as string;

        // Validate salary fields based on salary type
        if (salaryType === 'range') {
            if (!salaryFrom || !salaryFrom.trim()) {
                return NextResponse.json(
                    {
                        success: false,
                        error: 'Mức lương từ là bắt buộc khi chọn khoảng lương',
                    },
                    { status: 400 }
                );
            }
            if (!salaryTo || !salaryTo.trim()) {
                return NextResponse.json(
                    {
                        success: false,
                        error: 'Mức lương đến là bắt buộc khi chọn khoảng lương',
                    },
                    { status: 400 }
                );
            }
        }

        const workingTime = formData.get('workingTime') as string;
        const hiringQuantity = parseInt(formData.get('hiringQuantity') as string);
        const qualification = formData.get('qualification') as string;
        const displayDuration = parseInt(formData.get('displayDuration') as string);
        const expiryDate = formData.get('expiryDate') as string;
        const agreeTerms = formData.get('agreeTerms') === 'true';
        const requirementsJson = formData.get('requirements') as string;
        const requirements = JSON.parse(requirementsJson).filter((r: string) => r.trim());

        // Handle file upload (optional)
        const logoFile = formData.get('companyLogo') as File | null;
        let companyLogo = '';

        if (logoFile && logoFile.size > 0) {
            // TODO: Upload to Cloudinary or your storage service
            // For now, we'll use a placeholder
            companyLogo = `data:${logoFile.type};base64,${await fileToBase64(logoFile)}`;
        }

        // Create job document
        const job = new Job({
            userId,
            companyName,
            companyLogo,
            jobTitle,
            description,
            jobType,
            jobCategory,
            location,
            salaryFrom,
            salaryTo,
            salaryType,
            hiringQuantity,
            qualification,
            requirements,
            benefits,
            workingTime,
            displayDuration,
            expiryDate: new Date(expiryDate),
            agreeTerms,
        });

        await job.save();

        return NextResponse.json(
            {
                success: true,
                message: 'Bài đăng tuyển dụng được tạo thành công',
                data: job,
            },
            { status: 201 }
        );
    } catch (error) {
        console.error('Error creating job:', error);
        const errorMessage = error instanceof Error ? error.message : 'Failed to create job';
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
