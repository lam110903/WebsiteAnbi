import type { Metadata } from 'next';
import {
    getProductMMOBySlug,
    getRelatedProductMMOs,
} from '@/lib/productMMOPageData';
import ProductDetailClient from './ProductDetailClient';

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || 'https://www.anbi.vn';

type ProductPageProps = {
    params: Promise<{ slug: string }>;
};

function getPublicImageUrl(image?: string): string {
    if (!image || image.startsWith('data:')) {
        return new URL('/logo.png', SITE_URL).toString();
    }

    return new URL(image, SITE_URL).toString();
}

export async function generateMetadata({ params }: ProductPageProps): Promise<Metadata> {
    const { slug } = await params;

    try {
        const product = await getProductMMOBySlug(slug);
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

export default async function ProductDetailPage({ params }: ProductPageProps) {
    const { slug } = await params;

    try {
        const product = await getProductMMOBySlug(slug);
        const relatedProducts = product
            ? await getRelatedProductMMOs(product._id, product.category ?? '', slug)
            : [];

        return (
            <ProductDetailClient
                key={slug}
                initialProduct={product}
                initialRelatedProducts={relatedProducts}
            />
        );
    } catch (error) {
        console.error('Error fetching product detail:', error);
        return (
            <ProductDetailClient
                key={slug}
                initialProduct={null}
                initialRelatedProducts={[]}
            />
        );
    }
}
