import React from "react";
import Image from "next/image";
import { notFound } from "next/navigation";
import connectDB from "@/lib/mongodb";
import WebProduct from "@/lib/models/webProduct";
import { Types } from "mongoose";
import Header from "@/app/components/layout/Header";
import Link from "next/link";
import BuyNow from "@/app/components/ui/design-web/BuyNow";
import WebCategory from "@/lib/models/webCategory";
import RelatedGrid from "@/app/components/ui/design-web/RelatedGrid";

interface ProductDetailProps {
    params: Promise<{ id: string }>;
}

interface ProductDTO {
    _id: string;
    name: string;
    image?: string;
    description?: string;
    originalPrice?: number;
    originalPriceFormatted?: string;
    sellingPrice?: number;
    sellingPriceFormatted?: string;
    isDiscount?: boolean;
    category?: { _id?: string; name?: string } | string;
    type?: { _id?: string; name?: string } | string;
    link?: string;
    createdAt?: string;
}

// Helper: chuyển tên thành slug (hỗ trợ tiếng Việt)
function slugify(text: string): string {
    let slug = text.toLowerCase().trim();

    // Map Vietnamese characters to Latin
    const vietnameseMap: Record<string, string> = {
        // à, á, ả, ã, ạ, ă, ằ, ắ, ẳ, ẵ, ặ, â, ầ, ấ, ẩ, ẫ, ậ
        'à': 'a', 'á': 'a', 'ả': 'a', 'ã': 'a', 'ạ': 'a',
        'ă': 'a', 'ằ': 'a', 'ắ': 'a', 'ẳ': 'a', 'ẵ': 'a', 'ặ': 'a',
        'â': 'a', 'ầ': 'a', 'ấ': 'a', 'ẩ': 'a', 'ẫ': 'a', 'ậ': 'a',
        // è, é, ẻ, ẽ, ẹ, ê, ề, ế, ể, ễ, ệ
        'è': 'e', 'é': 'e', 'ẻ': 'e', 'ẽ': 'e', 'ẹ': 'e',
        'ê': 'e', 'ề': 'e', 'ế': 'e', 'ể': 'e', 'ễ': 'e', 'ệ': 'e',
        // ì, í, ỉ, ĩ, ị
        'ì': 'i', 'í': 'i', 'ỉ': 'i', 'ĩ': 'i', 'ị': 'i',
        // ò, ó, ỏ, õ, ọ, ô, ồ, ố, ổ, ỗ, ộ, ơ, ờ, ớ, ở, ỡ, ợ
        'ò': 'o', 'ó': 'o', 'ỏ': 'o', 'õ': 'o', 'ọ': 'o',
        'ô': 'o', 'ồ': 'o', 'ố': 'o', 'ổ': 'o', 'ỗ': 'o', 'ộ': 'o',
        'ơ': 'o', 'ờ': 'o', 'ớ': 'o', 'ở': 'o', 'ỡ': 'o', 'ợ': 'o',
        // ù, ú, ủ, ũ, ụ, ư, ừ, ứ, ử, ữ, ự
        'ù': 'u', 'ú': 'u', 'ủ': 'u', 'ũ': 'u', 'ụ': 'u',
        'ư': 'u', 'ừ': 'u', 'ứ': 'u', 'ử': 'u', 'ữ': 'u', 'ự': 'u',
        // ỳ, ý, ỷ, ỹ, ỵ
        'ỳ': 'y', 'ý': 'y', 'ỷ': 'y', 'ỹ': 'y', 'ỵ': 'y',
        // đ
        'đ': 'd'
    };

    for (const [vietnamese, latin] of Object.entries(vietnameseMap)) {
        slug = slug.replaceAll(vietnamese, latin);
    }

    slug = slug
        .replace(/\s+/g, '-')      // Replace spaces with dash
        .replace(/[^a-z0-9-]/g, '') // Remove special characters
        .replace(/-+/g, '-')        // Remove consecutive dashes
        .replace(/^-+|-+$/g, '');   // Remove leading/trailing dashes

    return slug;
}

// Helper: normalize reference objects
function normalizeRef(ref: unknown): { _id: string; name: string } | string | undefined {
    if (!ref) return undefined;
    if (typeof ref === 'string') return ref;
    if (typeof ref === 'object' && ref !== null) {
        const r = ref as { _id?: unknown; name?: unknown };
        if (r._id !== undefined && r._id !== null) {
            const maybeId = r._id as unknown;
            let idStr: string;
            if (typeof maybeId === 'string') idStr = maybeId;
            else if (maybeId && typeof (maybeId as { toString?: unknown }).toString === 'function') idStr = (maybeId as { toString: () => string }).toString();
            else idStr = String(maybeId);
            return { _id: idStr, name: typeof r.name === 'string' ? r.name : '' };
        }
        if (r && typeof (r as { toString?: unknown }).toString === 'function') return (r as { toString: () => string }).toString();
    }
    return undefined;
}

// Helper: normalize a product document
function normalizeProduct(product: Record<string, unknown>): ProductDTO {
    const _id = product._id ? (typeof product._id === 'string' ? product._id : (product._id as { toString: () => string }).toString()) : '';
    const createdAt = product.createdAt ? new Date(product.createdAt as string | number).toISOString() : "";
    const sellingPrice = typeof product.sellingPrice === 'number' ? product.sellingPrice : undefined;
    const originalPrice = typeof product.originalPrice === 'number' ? product.originalPrice : undefined;
    const name = typeof product.name === 'string' ? product.name : '';

    return {
        _id,
        name,
        image: typeof product.image === 'string' ? product.image : undefined,
        description: typeof product.description === 'string' ? product.description : undefined,
        originalPrice,
        sellingPrice,
        isDiscount: typeof product.isDiscount === 'boolean' ? product.isDiscount : undefined,
        category: normalizeRef(product.category),
        type: normalizeRef(product.type),
        link: typeof product.link === 'string' ? product.link : undefined,
        createdAt,
        sellingPriceFormatted: sellingPrice ? new Intl.NumberFormat('vi-VN').format(sellingPrice) + '₫' : undefined,
        originalPriceFormatted: originalPrice ? new Intl.NumberFormat('vi-VN').format(originalPrice) + '₫' : undefined,
    };
}

async function getProductBySlug(slug: string): Promise<ProductDTO | null> {
    await connectDB();
    console.log("Tìm sản phẩm bằng slug:", slug);

    // Lấy tất cả sản phẩm và tìm khớp bằng slug
    const products = (await WebProduct.find().lean()) as Record<string, unknown>[];
    const product = products.find(p => {
        const name = typeof p.name === 'string' ? p.name : '';
        return slugify(name) === slug;
    });

    if (!product) return null;

    return normalizeProduct(product);
}

async function getProductById(id: string): Promise<ProductDTO | null> {
    await connectDB();
    console.log("params.id:", id, "isValid:", Types.ObjectId.isValid(id));
    if (!Types.ObjectId.isValid(id)) return null;
    console.log("Tìm sản phẩm với id:", id);
    const product = (await WebProduct.findById(id).lean()) as Record<string, unknown> | null;
    console.log("Kết quả truy vấn:", product);
    if (!product) return null;

    return normalizeProduct(product);
}

async function getRelatedProducts(currentId: string, categoryId?: string, typeId?: string, limit = 8): Promise<ProductDTO[]> {
    await connectDB();
    const query: Record<string, unknown> = { _id: { $ne: Types.ObjectId.isValid(currentId) ? new Types.ObjectId(currentId) : currentId } };
    const orConditions: Record<string, unknown>[] = [];
    if (categoryId) {
        orConditions.push({ category: Types.ObjectId.isValid(categoryId) ? new Types.ObjectId(categoryId) : categoryId });
    }
    if (typeId) {
        orConditions.push({ type: Types.ObjectId.isValid(typeId) ? new Types.ObjectId(typeId) : typeId });
    }
    if (orConditions.length > 0) (query as Record<string, unknown>)['$or'] = orConditions;

    const products = (await WebProduct.find(query as Record<string, unknown>).sort({ createdAt: -1 }).limit(limit).lean()) as Record<string, unknown>[];

    return products.map((p) => normalizeProduct(p));
}

// ... (Các phần import và logic giữ nguyên đến phần return)

export default async function Page({ params }: ProductDetailProps) {
    const { id } = await params;

    // Cố gắng tìm sản phẩm bằng slug trước (id được chuyển từ tên website)
    let product = await getProductBySlug(id);

    // Nếu không tìm thấy, cố gắng tìm bằng ObjectId (backward compatible với ID cũ)
    if (!product) {
        product = await getProductById(id);
    }

    if (!product) return notFound();

    // Logic lấy category/related... (giữ nguyên của bạn)
    const categoryId = typeof product.category === 'object' && product.category ? product.category._id : product.category;
    const typeId = typeof product.type === 'object' && product.type ? product.type._id : product.type;
    const related = await getRelatedProducts(product._id, categoryId as string, typeId as string, 8);
    const rawCategories = (await WebCategory.find().sort({ createdAt: -1 }).lean()) as { _id: unknown; name?: string }[];
    const categories = rawCategories.map((c) => ({
        _id: c._id && typeof (c._id as { toString?: unknown }).toString === 'function' ? (c._id as { toString: () => string }).toString() : String(c._id),
        name: c.name || ''
    }));

    const discountPercentage = product.originalPrice && product.sellingPrice
        ? Math.round(((product.originalPrice - product.sellingPrice) / product.originalPrice) * 100)
        : null;

    return (
        <div className="bg-[#f8fafc] min-h-screen pb-20">
            <Header />

            {/* Breadcrumbs & Title Section */}
            <div className="bg-white border-b border-gray-100">
                <div className="max-w-7xl mx-auto px-4 py-8">
                    <nav className="flex mb-4 text-sm text-gray-500 gap-2 items-center">
                        <Link href="/" className="hover:text-orange-600 transition-colors">Trang chủ</Link>
                        <span>/</span>
                        <Link href="/services/design-web" className="hover:text-orange-600 transition-colors">Thiết kế website</Link>
                        <span>/</span>
                        <span className="text-orange-500 font-medium">{product.name}</span>
                    </nav>
                    <div className="flex flex-col gap-4 w-full">
                        <h1 className="text-2xl sm:text-3xl md:text-4xl lg:text-5xl font-black text-orange-500 tracking-tight break-words leading-tight">
                            {product.name}
                        </h1>
                        <div className="flex flex-wrap items-center gap-3">
                            <span className="px-3 py-1 bg-blue-50 text-blue-600 text-xs font-bold rounded-full uppercase tracking-wider">
                                {typeof product.category === 'object' ? product.category.name : 'Mẫu Web'}
                            </span>
                            {product.type && (
                                <span className="px-3 py-1 bg-purple-50 text-purple-600 text-xs font-bold rounded-full uppercase tracking-wider">
                                    {typeof product.type === 'object' ? product.type.name : 'Premium'}
                                </span>
                            )}
                        </div>
                    </div>
                </div>
            </div>

            <main className="max-w-7xl mx-auto px-4 mt-10">
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">

                    {/* Cột Trái: Ảnh và Mô tả */}
                    <div className="lg:col-span-8 space-y-8">
                        {/* Browser Mockup Frame */}
                        <div className="group relative bg-white rounded-xl md:rounded-2xl shadow-[0_20px_50px_rgba(0,0,0,0.05)] overflow-hidden border border-gray-100">
                            {/* Browser Header Decor */}
                            <div className="bg-gray-50 px-3 md:px-4 py-2 md:py-3 border-b border-gray-100 flex items-center gap-2">
                                <div className="flex gap-1.5">
                                    <div className="w-2.5 md:w-3 h-2.5 md:h-3 rounded-full bg-red-400" />
                                    <div className="w-2.5 md:w-3 h-2.5 md:h-3 rounded-full bg-yellow-400" />
                                    <div className="w-2.5 md:w-3 h-2.5 md:h-3 rounded-full bg-green-400" />
                                </div>
                            </div>
                            <div className="relative w-full overflow-hidden bg-gray-50">
                                <Image
                                    src={product.image || '/placeholder-templates.png'}
                                    alt={product.name}
                                    width={1200}
                                    height={900}
                                    priority
                                    className="w-full h-auto object-contain"
                                    sizes="(max-width: 768px) 100vw, (max-width: 1024px) 80vw, 60vw"
                                />
                                {product.isDiscount && (
                                    <div className="absolute top-2 right-2 md:top-4 md:right-4 bg-red-500 text-white px-2 md:px-4 py-0.5 md:py-1 rounded-full font-bold shadow-lg text-xs md:text-sm">
                                        Tiết kiệm {discountPercentage}%
                                    </div>
                                )}
                            </div>
                        </div>

                        {/* Description Card */}
                        <div className="bg-white rounded-2xl md:rounded-3xl p-5 md:p-8 shadow-sm border border-gray-100 overflow-hidden">
                            <h2 className="text-lg md:text-xl font-bold text-slate-900 mb-4 md:mb-6 flex items-center gap-1 md:gap-2">
                                <span className="w-1 h-5 md:h-6 bg-orange-500 rounded-full" />
                                Chi tiết về giao diện
                            </h2>
                            <article className="prose prose-sm md:prose prose-slate max-w-none overflow-x-hidden
                                prose-headings:font-bold prose-p:text-gray-600 prose-p:leading-relaxed prose-p:text-sm md:prose-p:text-base
                                prose-li:text-gray-600 prose-li:text-sm md:prose-li:text-base prose-img:rounded-xl
                                prose-img:max-w-full prose-img:h-auto prose-img:object-contain
                                [&_*]:max-w-full [&_table]:w-full [&_table]:overflow-x-auto [&_table]:block [&_iframe]:w-full"
                                dangerouslySetInnerHTML={{ __html: product.description || '' }}
                            />
                        </div>
                    </div>

                    {/* Cột Phải: Giá và Mua hàng (Sticky) */}
                    <div className="lg:col-span-4">
                        <div className="sticky top-24 space-y-6">
                            <div className="bg-white rounded-3xl p-8 shadow-[0_10px_40px_rgba(0,0,0,0.04)] border border-gray-100">
                                <div className="space-y-1 mb-6">
                                    <span className="text-sm text-orange-400 font-medium">Giá trọn gói:</span>
                                    <div className="flex items-center gap-3">
                                        <div className="text-4xl font-black text-orange-600 tracking-tight">
                                            {product.sellingPriceFormatted || 'Liên hệ'}
                                        </div>
                                        {product.originalPriceFormatted && (
                                            <div className="text-lg text-gray-300 line-through decoration-red-400/30">
                                                {product.originalPriceFormatted}
                                            </div>
                                        )}
                                    </div>
                                </div>

                                <div className="space-y-4">
                                    <BuyNow
                                        productName={product.name}
                                        productPrice={product.sellingPrice}
                                        productOriginalPrice={product.originalPrice}
                                    />

                                    {product.link && (
                                        <a
                                            href={product.link}
                                            target="_blank"
                                            className="block w-full text-center py-4 border-2 border-orange-300 text-slate-600 font-bold rounded-2xl hover:bg-slate-50 hover:border-slate-200 transition-all"
                                        >
                                            Xem bản Demo thực tế
                                        </a>
                                    )}
                                </div>

                                {/* Trust Badges */}
                                <div className="mt-8 pt-8 border-t border-gray-50 space-y-4">
                                    <div className="flex items-center gap-3 text-sm text-gray-600">
                                        <div className="w-8 h-8 rounded-full bg-green-50 flex items-center justify-center text-green-600">
                                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 13l4 4L19 7"></path></svg>
                                        </div>
                                        <span>Giao diện chuẩn SEO & Mobile Ready</span>
                                    </div>
                                    <div className="flex items-center gap-3 text-sm text-gray-600">
                                        <div className="w-8 h-8 rounded-full bg-blue-50 flex items-center justify-center text-blue-600">
                                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13 10V3L4 14h7v7l9-11h-7z"></path></svg>
                                        </div>
                                        <span>Tốc độ tải trang siêu nhanh</span>
                                    </div>
                                    <div className="flex items-center gap-3 text-sm text-gray-600">
                                        <div className="w-8 h-8 rounded-full bg-blue-50 flex items-center justify-center text-blue-600">
                                            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z"></path>
                                            </svg>
                                        </div>
                                        <span>Nhận ngay website chỉ sau 5 ngày bắt đầu dự án</span>
                                    </div>
                                    <div className="flex items-center gap-3 text-sm text-gray-600">
                                        <div className="w-8 h-8 rounded-full bg-green-50 flex items-center justify-center text-green-600">
                                            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2"
                                                    d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5M18.5 2.5a2.121 2.121 0 113 3L12 15l-4 1 1-4 9.5-9.5z" />
                                            </svg>
                                        </div>
                                        <span>Chỉnh sửa theo yêu cầu nhanh chóng</span>
                                    </div>

                                </div>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Related Section */}
                <div className="mt-24">
                    <div className="text-center mb-12">
                        <h2 className="text-4xl font-black text-slate-900 tracking-tight">
                            Mẫu website liên quan khác
                        </h2>
                        <div className="h-1 w-20 bg-orange-500 mx-auto mt-4 rounded-full" /> {/* Thanh nhấn màu cam nhỏ bên dưới */}
                    </div>

                    <RelatedGrid initialProducts={related} categories={categories} />
                </div>
            </main>
        </div>
    );
}