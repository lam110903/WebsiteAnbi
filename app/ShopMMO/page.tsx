'use client';
import React, { useEffect, useState } from "react";
import { useRouter } from 'next/navigation';
import HeaderMMO from "../components/ui/forum/HeaderMMO";
import NotifiMMO from "../components/ui/forum/NotifiMMO";

type RawProduct = Record<string, unknown>;

const asString = (v: unknown) => (v == null ? '' : String(v));
const asNumber = (v: unknown) => {
    const n = Number(v);
    return Number.isNaN(n) ? 0 : n;
};
const firstImage = (p: RawProduct) => {
    const imgs = p.images as unknown;
    if (Array.isArray(imgs) && imgs.length) return String((imgs as unknown[])[0]);
    if (p.image) return String(p.image);
    return undefined;
};

// Product shape used by the UI
type UIProduct = {
    id: string;
    name: string;
    price: number;
    oldPrice?: number;
    image?: string;
    badge?: string;
    type?: string;
    desc?: string;
};

function formatPrice(v: number) {
    return v.toLocaleString("vi-VN") + "đ";
}


function ShopMMOPage() {
    const [products, setProducts] = useState<UIProduct[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [search, setSearch] = useState("");
    const [type, setType] = useState("");

    const filtered = products.filter((prod) => {
        const matchName = prod.name.toLowerCase().includes(search.toLowerCase());
        const matchType = type ? prod.type === type : true;
        return matchName && matchType;
    });

    // toggle to hide/show products on this page (public view)
    const showProducts = true;

    const router = useRouter();

    useEffect(() => {
        // fetch public/active products
        let mounted = true;
        setLoading(true);
        setError(null);
        fetch('/api/shopmmo/products?limit=100', { cache: 'no-store' })
            .then((r) => r.json())
            .then((b) => {
                if (!mounted) return;
                const raw = b.data || [];
                console.log('📦 Total fetched from API:', raw.length);

                const mapped: UIProduct[] = (Array.isArray(raw) ? raw : [])
                    .filter((p: RawProduct) => {
                        // only include products that have a userId (created via the store)
                        const uid = asString(p['userId']);
                        return uid.trim() !== '';
                    })
                    .map((p: RawProduct) => ({
                        id: asString(p._id ?? p.id ?? Math.random()),
                        name: asString(p.name ?? ''),
                        price: asNumber(p.sellingPrice ?? p.price ?? 0),
                        oldPrice: asNumber(p.originalPrice ?? 0),
                        image: firstImage(p),
                        badge: (p.isBestSelling === true || p.isBestSelling === 'true') ? 'Best Seller' : undefined,
                        type: asString(p.category ?? ''),
                        desc: asString(p.description ?? ''),
                    }));
                console.log('✅ Filtered products (with userId):', mapped.length);
                setProducts(mapped);
            })
            .catch((e) => {
                if (!mounted) return;
                const errorMsg = e instanceof Error ? e.message : String(e);
                console.error('❌ API Error:', errorMsg);
                setError(errorMsg);
            })
            .finally(() => { if (mounted) setLoading(false); });

        return () => { mounted = false; };
    }, []);

    return (
        <div className="min-h-screen bg-linear-to-br from-orange-50 to-white pb-10">
            <NotifiMMO />
            <HeaderMMO />
            <div className="max-w-6xl mx-auto px-4">
                <h1 className="text-3xl md:text-4xl font-extrabold text-orange-600 mb-6 mt-6 text-center drop-shadow">Shop MMO</h1>
                <div className="bg-white rounded-xl shadow p-4 mb-8 flex flex-col md:flex-row gap-4 items-center justify-between border border-orange-100">
                    <input
                        type="text"
                        placeholder="Tìm kiếm theo tên..."
                        className="border border-orange-200 rounded-lg px-4 py-2 w-full md:w-1/2"
                        value={search}
                        onChange={e => setSearch(e.target.value)}
                    />
                    <select
                        className="border border-orange-200 rounded-lg px-4 py-2 w-full md:w-1/2"
                        value={type}
                        onChange={e => setType(e.target.value)}
                    >
                        <option value="">Tất cả loại</option>
                        <option value="tool">Tool</option>
                        <option value="service">Dịch vụ</option>
                        <option value="software">Phần mềm</option>
                        <option value="account">Tài khoản</option>
                        <option value="course">Khóa học</option>
                        <option value="other">Khác</option>
                    </select>
                </div>

                {showProducts ? (
                    <div className="grid grid-cols-2 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-7">
                        {loading ? (
                            <div className="col-span-full text-center py-12">Đang tải sản phẩm...</div>
                        ) : error ? (
                            <div className="col-span-full text-center text-red-600 py-12">Lỗi tải sản phẩm: {error}</div>
                        ) : filtered.length === 0 ? (
                            <div className="col-span-full text-center text-orange-500 font-semibold py-10">Không tìm thấy sản phẩm phù hợp.</div>
                        ) : (
                            filtered.map((prod) => (
                                <div
                                    key={prod.id}
                                    className="group relative flex flex-col overflow-hidden rounded-3xl border border-orange-100/80 bg-white shadow-[0_18px_50px_rgba(249,115,22,0.08)] cursor-pointer"
                                    onClick={() => router.push(`/ShopMMO/product/${prod.id}`)}
                                >
                                    <div className="relative h-52 w-full overflow-hidden bg-linear-to-br from-orange-100 via-orange-50 to-white flex items-center justify-center">
                                        <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_right,rgba(251,146,60,0.18),transparent_40%)]" />
                                        {prod.image ? (
                                            <>
                                                {/* eslint-disable-next-line @next/next/no-img-element */}
                                                <img
                                                    src={prod.image}
                                                    alt={prod.name}
                                                    className="relative z-10 h-40 w-auto object-contain px-4"
                                                    style={{ maxWidth: '90%' }}
                                                />
                                            </>
                                        ) : (
                                            <div className="relative z-10 flex flex-col items-center justify-center h-40 text-center">
                                                <svg className="w-16 h-16 text-orange-300 mb-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                                                </svg>
                                                <span className="text-orange-400 text-sm font-medium">Anbi.vn</span>
                                            </div>
                                        )}
                                        {prod.badge && (
                                            <span className="absolute left-3 top-3 z-10 rounded-full bg-orange-500 px-3 py-1 text-xs font-bold text-white shadow-lg">
                                                {prod.badge}
                                            </span>
                                        )}
                                    </div>
                                    <div className="flex flex-1 flex-col p-4 sm:p-5">
                                        <div className="flex items-start justify-between gap-2 mb-2">
                                            <h2 className="flex-1 wrap-break-word text-sm font-semibold leading-5 text-slate-900">{prod.name}</h2>
                                            {prod.type && (
                                                <span className="shrink-0 whitespace-nowrap rounded-full border border-orange-100 bg-orange-50 px-2 py-1 text-[11px] font-medium text-orange-700">#{prod.type}</span>
                                            )}
                                        </div>
                                        <p className="mb-4 line-clamp-2 text-xs leading-5 text-slate-500">{prod.desc}</p>
                                        <div className="mt-auto flex items-center justify-between gap-3 border-t border-slate-100 pt-3">
                                            <span className="text-lg font-extrabold tracking-tight text-orange-600">{formatPrice(prod.price)}</span>
                                            <button
                                                className="inline-flex items-center justify-center rounded-full bg-orange-500 px-4 py-2 text-sm font-semibold text-white shadow-[0_10px_24px_rgba(249,115,22,0.22)]"
                                                onClick={() => router.push(`/ShopMMO/product/${prod.id}`)}
                                            >
                                                Chi tiết
                                            </button>
                                        </div>
                                    </div>
                                </div>
                            ))
                        )}
                    </div>
                ) : null}

            </div>
        </div>
    );
}

export default ShopMMOPage;