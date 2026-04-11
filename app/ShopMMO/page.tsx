'use client';
import React, { useEffect, useState } from "react";
import { useRouter } from 'next/navigation';
import HeaderMMO from "../components/ui/forum/HeaderMMO";
import NotifiMMO from "../components/ui/forum/NotifiMMO";
import useFirebaseAuth from '@/app/hooks/useFirebaseAuth';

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
    const [rawProducts, setRawProducts] = useState<RawProduct[]>([]);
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

    // user-owned products
    const { user } = useFirebaseAuth();
    const router = useRouter();
    const [userProducts, setUserProducts] = useState<UIProduct[]>([]);
    const [userLoading, setUserLoading] = useState(false);
    const [userError, setUserError] = useState<string | null>(null);
    const [debugMode, setDebugMode] = useState(false);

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
                setRawProducts(raw);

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

    useEffect(() => {
        if (!user?.uid) {
            setUserProducts([]);
            return;
        }
        let mounted = true;
        setUserLoading(true);
        setUserError(null);
        fetch(`/api/shopmmo/products?userId=${user.uid}&limit=100`, { cache: 'no-store' })
            .then((r) => r.json())
            .then((b) => {
                if (!mounted) return;
                const raw = b.data || [];
                const mapped: UIProduct[] = (Array.isArray(raw) ? raw : []).map((p: RawProduct) => ({
                    id: asString(p._id ?? p.id ?? Math.random()),
                    name: asString(p.name ?? ''),
                    price: asNumber(p.sellingPrice ?? p.price ?? 0),
                    oldPrice: asNumber(p.originalPrice ?? 0),
                    image: firstImage(p),
                    badge: (p.isBestSelling === true || p.isBestSelling === 'true') ? 'Best Seller' : undefined,
                    type: asString(p.category ?? ''),
                    desc: asString(p.description ?? ''),
                }));
                setUserProducts(mapped);
            })
            .catch((e) => {
                if (!mounted) return;
                setUserError(e instanceof Error ? e.message : String(e));
            })
            .finally(() => { if (mounted) setUserLoading(false); });

        return () => { mounted = false; };
    }, [user?.uid]);

    return (
        <div className="min-h-screen bg-gradient-to-br from-orange-50 to-white pb-10">
            <NotifiMMO />
            <HeaderMMO />
            <div className="max-w-6xl mx-auto px-4">
                <h1 className="text-3xl md:text-4xl font-extrabold text-orange-600 mb-2 mt-6 text-center drop-shadow">Shop MMO</h1>
                <p className="text-orange-500 text-center mb-8">Nơi cung cấp các sản phẩm số, phần mềm, tool, tài khoản, dịch vụ chất lượng!</p>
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
                                    className="bg-white rounded-2xl shadow-lg border border-orange-100 group relative overflow-hidden flex flex-col cursor-pointer hover:shadow-xl transition-shadow"
                                    onClick={() => router.push(`/ShopMMO/product/${prod.id}`)}
                                >
                                    <div className="relative h-48 w-full overflow-hidden flex items-center justify-center bg-gradient-to-t from-orange-100 to-white">
                                        {prod.image ? (
                                            <>
                                                {/* eslint-disable-next-line @next/next/no-img-element */}
                                                <img
                                                    src={prod.image}
                                                    alt={prod.name}
                                                    className="object-contain h-40"
                                                    style={{ maxWidth: "90%" }}
                                                />
                                            </>
                                        ) : (
                                            <div className="flex flex-col items-center justify-center h-40">
                                                <svg className="w-16 h-16 text-orange-300 mb-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                                                </svg>
                                                <span className="text-orange-400 text-sm font-medium">Anbi.vn</span>
                                            </div>
                                        )}
                                        {prod.badge && (
                                            <span className="absolute top-2 left-2 bg-orange-500 text-white text-xs font-bold px-3 py-1 rounded-full shadow">
                                                {prod.badge}
                                            </span>
                                        )}

                                    </div>
                                    <div className="flex-1 flex flex-col p-4">
                                        <div className="flex items-start justify-between mb-2">
                                            <h2 className="font-semibold text-sm text-gray-900 flex-1 break-words">{prod.name}</h2>
                                            {prod.type && (
                                                <span className="ml-2 flex-shrink-0 text-xs text-orange-600 bg-orange-50 border border-orange-100 px-2 py-1 rounded-full whitespace-nowrap">#{prod.type}</span>
                                            )}
                                        </div>
                                        <p className="text-gray-500 text-xs mb-4 line-clamp-2">{prod.desc}</p>
                                        <div className="flex items-center justify-between mt-auto">
                                            <span className="text-lg font-extrabold text-orange-600">{formatPrice(prod.price)}</span>
                                            <button
                                                className="text-orange-600 hover:text-orange-700 text-sm font-medium underline hover:no-underline transition-colors"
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