import type { Metadata } from 'next';
import mongoose from 'mongoose';
import connectDB from '@/lib/mongodb';
import ProductMMO from '@/lib/models/productMMO';
import slugify from '@/lib/slugify';
import ProductDetailClient from './ProductDetailClient';

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || 'https://www.anbi.vn';

type ProductPreview = {
    name: string;
    description?: string;
    images?: string[];
    variants?: Array<{ images?: string[] }>;
};

type ProductPageProps = {
    params: Promise<{ slug: string }>;
};

async function getProductBySlug(slug: string): Promise<ProductPreview | null> {
    await connectDB();

    if (mongoose.Types.ObjectId.isValid(slug)) {
        const product = await ProductMMO.findById(slug)
            .select('name description images variants')
            .lean();
        if (product) return product;
    }

    const products = await ProductMMO.find({})
        .select('name description images variants')
        .lean();

    return products.find((product) => slugify(product.name) === slug) ?? null;
}

function getPublicImageUrl(image?: string): string {
    if (!image || image.startsWith('data:')) {
        return new URL('/logo.png', SITE_URL).toString();
    }

    return new URL(image, SITE_URL).toString();
}

export async function generateMetadata({ params }: ProductPageProps): Promise<Metadata> {
    const { slug } = await params;

    try {
        const product = await getProductBySlug(slug);
        if (!product) {
            return {
                title: 'Không tìm thấy sản phẩm | Anbi',
                description: 'Sản phẩm không tồn tại hoặc đã bị xóa.',
            };
        }

        const title = `${product.name} | Anbi`;
        const description = (product.description || `Thông tin sản phẩm ${product.name} tại Anbi.`)
            .replace(/<[^>]*>/g, ' ')
            .replace(/\s+/g, ' ')
            .trim()
            .slice(0, 200);
        const image = product.images?.[0] || product.variants?.[0]?.images?.[0];
        const imageUrl = getPublicImageUrl(image);
        const pageUrl = new URL(`/product/san-pham-so/${slug}`, SITE_URL).toString();

        return {
            title,
            description,
            openGraph: {
                title,
                description,
                url: pageUrl,
                siteName: 'Anbi',
                images: [{ url: imageUrl, alt: product.name }],
                type: 'website',
                locale: 'vi_VN',
            },
            twitter: {
                card: 'summary_large_image',
                title,
                description,
                images: [imageUrl],
            },
            alternates: {
                canonical: pageUrl,
            },
        };
    } catch (error) {
        console.error('Error generating product metadata:', error);
        return {
            title: 'Sản phẩm số | Anbi',
            description: 'Thông tin sản phẩm số tại Anbi.',
        };
    }
}

export default function ProductDetailPage() {
    return <ProductDetailClient />;
}
