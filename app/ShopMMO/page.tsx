'use client';
import React, { useEffect, useState } from "react";
import HeaderMMO from "../components/ui/forum/HeaderMMO";
import NotifiMMO from "../components/ui/forum/NotifiMMO";

const demoProducts = [
    {
        id: 1,
        name: "Tool Facebook Pro",
        price: 199000,
        oldPrice: 299000,
        image: "/images/tool-fb.jpg",
        badge: "Hot",
        type: "tool",
        desc: "Tăng tương tác, tự động hóa Facebook.",
    },
    {
        id: 2,
        name: "Phần mềm Auto SEO",
        price: 490000,
        oldPrice: 0,
        image: "/images/seo-soft.jpg",
        badge: "Best Seller",
        type: "software",
        desc: "Đẩy top Google, tối ưu traffic.",
    },
    {
        id: 3,
        name: "Tài khoản ChatGPT Plus",
        price: 350000,
        oldPrice: 0,
        image: "/images/chatgpt.jpg",
        badge: "Account",
        type: "account",
        desc: "Truy cập ChatGPT không giới hạn.",
    },
    {
        id: 4,
        name: "Tool TikTok Viral",
        price: 259000,
        oldPrice: 399000,
        image: "/images/tiktok-tool.jpg",
        badge: "New",
        type: "tool",
        desc: "Tăng view, follow TikTok tự động.",
    },
];

function formatPrice(v: number) {
    return v.toLocaleString("vi-VN") + "đ";
}


function ShopMMOPage() {
    const [products] = useState(demoProducts);
    const [search, setSearch] = useState("");
    const [type, setType] = useState("");
    const [minPrice, setMinPrice] = useState("");
    const [maxPrice, setMaxPrice] = useState("");

    const filtered = products.filter((prod) => {
        const matchName = prod.name.toLowerCase().includes(search.toLowerCase());
        const matchType = type ? prod.type === type : true;
        const matchMin = minPrice ? prod.price >= Number(minPrice) : true;
        const matchMax = maxPrice ? prod.price <= Number(maxPrice) : true;
        return matchName && matchType && matchMin && matchMax;
    });

    return (
        <div className="min-h-screen bg-gradient-to-br from-orange-50 to-white pb-10">
            <NotifiMMO />
            <HeaderMMO />
            <div className="max-w-6xl mx-auto px-4">
                <h1 className="text-3xl md:text-4xl font-extrabold text-orange-600 mb-2 mt-6 text-center drop-shadow">Shop MMO</h1>
                <p className="text-orange-500 text-center mb-8">Nơi bán các sản phẩm số, phần mềm, tool, tài khoản chất lượng!</p>

                {/* Bộ lọc tìm kiếm */}
                <div className="bg-white rounded-xl shadow p-4 mb-8 flex flex-col md:flex-row gap-4 items-center justify-between border border-orange-100">
                    <input
                        type="text"
                        placeholder="Tìm kiếm theo tên..."
                        className="border border-orange-200 rounded-lg px-4 py-2 focus:outline-none focus:ring-2 focus:ring-orange-400 w-full md:w-1/3"
                        value={search}
                        onChange={e => setSearch(e.target.value)}
                    />
                    <select
                        className="border border-orange-200 rounded-lg px-4 py-2 focus:outline-none focus:ring-2 focus:ring-orange-400 w-full md:w-1/5"
                        value={type}
                        onChange={e => setType(e.target.value)}
                    >
                        <option value="">Tất cả loại</option>
                        <option value="tool">Tool</option>
                        <option value="software">Phần mềm</option>
                        <option value="account">Tài khoản</option>
                        <option value="course">Khóa học</option>
                        <option value="other">Khác</option>
                    </select>
                    <input
                        type="number"
                        min={0}
                        placeholder="Giá từ"
                        className="border border-orange-200 rounded-lg px-4 py-2 focus:outline-none focus:ring-2 focus:ring-orange-400 w-full md:w-1/6"
                        value={minPrice}
                        onChange={e => setMinPrice(e.target.value)}
                    />
                    <input
                        type="number"
                        min={0}
                        placeholder="Đến"
                        className="border border-orange-200 rounded-lg px-4 py-2 focus:outline-none focus:ring-2 focus:ring-orange-400 w-full md:w-1/6"
                        value={maxPrice}
                        onChange={e => setMaxPrice(e.target.value)}
                    />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-7">
                    {filtered.length === 0 && (
                        <div className="col-span-full text-center text-orange-500 font-semibold py-10">Không tìm thấy sản phẩm phù hợp.</div>
                    )}
                    {filtered.map((prod) => (
                        <div
                            key={prod.id}
                            className="bg-white rounded-2xl shadow-lg hover:shadow-2xl transition-shadow duration-300 border border-orange-100 group relative overflow-hidden flex flex-col"
                        >
                            <div className="relative h-48 w-full overflow-hidden flex items-center justify-center bg-gradient-to-t from-orange-100 to-white">
                                <img
                                    src={prod.image}
                                    alt={prod.name}
                                    className="object-contain h-40 group-hover:scale-105 transition-transform duration-300"
                                    style={{ maxWidth: "90%" }}
                                />
                                <span className="absolute top-2 left-2 bg-orange-500 text-white text-xs font-bold px-3 py-1 rounded-full shadow">
                                    {prod.badge}
                                </span>
                            </div>
                            <div className="flex-1 flex flex-col p-4">
                                <h2 className="font-bold text-lg text-gray-900 mb-1 line-clamp-2 min-h-[48px]">{prod.name}</h2>
                                <p className="text-gray-500 text-sm mb-2 line-clamp-2 min-h-[36px]">{prod.desc}</p>
                                <div className="flex items-end gap-2 mb-3">
                                    <span className="text-xl font-extrabold text-orange-600">{formatPrice(prod.price)}</span>
                                    {prod.oldPrice > 0 && (
                                        <span className="text-sm text-gray-400 line-through">{formatPrice(prod.oldPrice)}</span>
                                    )}
                                </div>
                                <button
                                    className="mt-auto bg-gradient-to-r from-orange-400 to-orange-600 hover:from-orange-500 hover:to-orange-700 text-white font-bold py-2 rounded-xl shadow-lg transition-all duration-200 text-base w-full"
                                    onClick={() => alert(`Mua: ${prod.name}`)}
                                >
                                    Chi tiết
                                </button>
                            </div>
                        </div>
                    ))}
                </div>
            </div>
        </div>
    );
}

export default ShopMMOPage;