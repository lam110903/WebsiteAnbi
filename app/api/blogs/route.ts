import { NextRequest, NextResponse } from 'next/server';
import connectDB from '@/lib/mongodb';
import Blog from '@/lib/models/blog';

// GET - Lấy danh sách bài viết
export async function GET(request: NextRequest) {
    try {
        await connectDB();

        const { searchParams } = new URL(request.url);
        const requestedPage = Number.parseInt(searchParams.get('page') || '1', 10);
        const requestedLimit = Number.parseInt(searchParams.get('limit') || '20', 10);
        const page = Number.isFinite(requestedPage) && requestedPage > 0 ? requestedPage : 1;
        const limit = Number.isFinite(requestedLimit) && requestedLimit > 0
            ? Math.min(requestedLimit, 100)
            : 20;
        const category = searchParams.get('category');
        const search = searchParams.get('search');
        const isPublished = searchParams.get('isPublished');
        const displayInHardware = searchParams.get('displayInHardware');
        // Build query
        const query: Record<string, unknown> = {};

        if (category) {
            query.category = category;
        }

        if (isPublished !== null && isPublished !== undefined && isPublished !== '') {
            query.isPublished = isPublished === 'true';
        }

        if (displayInHardware !== null && displayInHardware !== undefined && displayInHardware !== '') {
            query.displayInHardware = displayInHardware === 'true';
        }

        if (search) {
            query.$or = [
                { title: { $regex: search, $options: 'i' } },
                { description: { $regex: search, $options: 'i' } },
            ];
        }

        const blogsQuery = Blog.find(query)
            .select({
                title: 1,
                slug: 1,
                thumbnail: 1,
                description: 1,
                category: 1,
                author: 1,
                tags: 1,
                views: 1,
                isPublished: 1,
                isFeatured: 1,
                displayInHardware: 1,
                publishedAt: 1,
                createdAt: 1,
            })
            .populate('category', 'name slug')
            .sort({ createdAt: -1 })
            .skip((page - 1) * limit)
            .limit(limit);

        const [total, blogs] = await Promise.all([
            Blog.countDocuments(query),
            blogsQuery.lean(),
        ]);

        const blogsWithDefaults = blogs.map(blog => ({
            ...blog,
            thumbnail: /^data:/i.test(blog.thumbnail || '') ? '' : blog.thumbnail,
            description: (blog.description || '').slice(0, 200),
            displayInHardware: blog.displayInHardware ?? false,
        }));

        const response = NextResponse.json({
            success: true,
            data: blogsWithDefaults,
            pagination: {
                page,
                limit,
                total,
                totalPages: Math.ceil(total / limit),
            },
        });
        if (isPublished === 'true') {
            response.headers.set('Cache-Control', 'public, s-maxage=300, stale-while-revalidate=600');
        }
        return response;
    } catch (error) {
        const errorMessage = error instanceof Error ? error.message : 'Unknown error';
        console.error('Error fetching blogs:', errorMessage, error);
        return NextResponse.json(
            { success: false, error: `Lỗi khi lấy danh sách bài viết: ${errorMessage}` },
            { status: 500 }
        );
    }
}

// POST - Tạo bài viết mới
export async function POST(request: NextRequest) {
    try {
        await connectDB();
        const body = await request.json();
        const { title, thumbnail, description, content, category, author, tags, isPublished, isFeatured, displayInHardware } = body;

        if (!title || !thumbnail || !description || !content || !category) {
            return NextResponse.json(
                { success: false, error: 'Vui lòng điền đầy đủ thông tin bắt buộc' },
                { status: 400 }
            );
        }

        const newBlog = await Blog.create({
            title: title.trim(),
            thumbnail,
            description: description.trim(),
            content,
            category,
            author: author || 'Admin',
            tags: tags || [],
            isPublished: isPublished || false,
            isFeatured: isFeatured || false,
            displayInHardware: displayInHardware || false,
            publishedAt: isPublished ? new Date() : undefined,
        });

        return NextResponse.json(
            { success: true, data: newBlog },
            { status: 201 }
        );
    } catch (error) {
        console.error('Error creating blog:', error);
        return NextResponse.json(
            { success: false, error: 'Lỗi khi tạo bài viết' },
            { status: 500 }
        );
    }
}
