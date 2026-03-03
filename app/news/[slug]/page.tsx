import { Metadata } from 'next';
import connectDB from '@/lib/mongodb';
import BlogModel from '@/lib/models/blog';
import mongoose from 'mongoose';
import BlogDetailClient from './BlogDetailClient';

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || 'https://www.anbi.vn';

interface Props {
    params: Promise<{ slug: string }>;
}

async function getBlogBySlug(slug: string) {
    try {
        await connectDB();
        const isObjectId = mongoose.Types.ObjectId.isValid(slug);
        const blog = isObjectId
            ? await BlogModel.findById(slug).populate('category', 'name slug').lean()
            : await BlogModel.findOne({ slug }).populate('category', 'name slug').lean();
        return blog as {
            title: string;
            description: string;
            thumbnail: string;
            slug: string;
        } | null;
    } catch {
        return null;
    }
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
    const { slug } = await params;
    const blog = await getBlogBySlug(slug);

    if (!blog) {
        return {
            title: 'Không tìm thấy bài viết | Anbi',
            description: 'Bài viết không tồn tại hoặc đã bị xóa.',
        };
    }

    const pageUrl = `${SITE_URL}/news/${blog.slug}`;
    const rawThumb = blog.thumbnail;
    // base64 data: URLs cannot be used as OG images by social crawlers
    const isValidUrl = rawThumb && !rawThumb.startsWith('data:');
    const imageUrl = isValidUrl
        ? rawThumb.startsWith('http')
            ? rawThumb
            : `${SITE_URL}${rawThumb.startsWith('/') ? '' : '/'}${rawThumb}`
        : `${SITE_URL}/logo.png`;

    return {
        title: `${blog.title} | Anbi`,
        description: blog.description,
        openGraph: {
            title: blog.title,
            description: blog.description,
            url: pageUrl,
            siteName: 'Anbi',
            images: [
                {
                    url: imageUrl,
                    width: 1200,
                    height: 630,
                    alt: blog.title,
                },
            ],
            type: 'article',
            locale: 'vi_VN',
        },
        twitter: {
            card: 'summary_large_image',
            title: blog.title,
            description: blog.description,
            images: [imageUrl],
        },
        alternates: {
            canonical: pageUrl,
        },
    };
}

export default function BlogDetailPage() {
    return <BlogDetailClient />;
}
