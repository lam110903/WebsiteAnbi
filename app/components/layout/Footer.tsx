"use client";
import React, { useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { FaFacebookF, FaInstagram, FaTiktok, FaYoutube } from "react-icons/fa";

type SavedItem = { id: string; text: string; url?: string };
type SavedSection = { id: string; title: string; items?: SavedItem[] };

function Footer() {
    const [sections, setSections] = useState<SavedSection[] | null>(null);

    useEffect(() => {
        let mounted = true;
        fetch('/api/admin/footer')
            .then(r => r.json())
            .then(res => {
                if (!mounted) return;
                if (res?.data?.sections && Array.isArray(res.data.sections) && res.data.sections.length) {
                    setSections(res.data.sections);
                } else {
                    setSections([]);
                }
            })
            .catch(() => {
                if (mounted) setSections([]);
            });
        return () => { mounted = false };
    }, []);

    const renderSections = () => {
        if (!sections || sections.length === 0) return null; // no saved sections — render static below

        return sections.map((sec: SavedSection) => (
            <div key={sec.id}>
                <h3 className="text-base font-semibold text-gray-900 mb-3">{sec.title}</h3>
                <ul className="space-y-2 text-sm text-gray-600">
                    {Array.isArray(sec.items) && sec.items.map((it: SavedItem) => (
                        <li key={it.id}><Link href={it.url || '#'} className="hover:text-black">{it.text}</Link></li>
                    ))}
                </ul>
            </div>
        ));
    }

    return (
        <footer className="bg-white text-gray-800 pt-14 pb-6 mt-16 border-t border-orange-400">
            <div className="max-w-7xl mx-auto px-6">

                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-8">

                    {/* Thương hiệu */}
                    <div className="-mt-3 md:-mt-4 lg:-mt-6">
                        <Link href="/" className="flex items-center gap-3">
                            <div className="
                            w-14 h-14 md:w-16 md:h-16 
                            flex items-center justify-center 
                            rounded-full 
                            bg-white 
                            shadow-sm 
                            transition-transform duration-200 hover:scale-105
                        ">
                                <Image
                                    src="/logo2.png"
                                    alt="AnBi"
                                    width={70}
                                    height={70}
                                    className="rounded-full object-cover"
                                />
                            </div>

                        </Link>
                        <div className="mt-4">
                            <div className="text-sm text-gray-600 leading-relaxed">
                                <div className="text-gray-900 font-semibold">Tổng đài hỗ trợ</div>
                                <div className="mt-1">Mua hàng: <a href="tel:19001903" className="text-base text-black font-semibold">19001903</a></div>
                                <div>Khiếu nại: <a href="tel:19001903" className="text-base text-black font-semibold">19001903</a></div>
                            </div>
                        </div>
                        <div className="mt-4">
                            <h4 className="text-sm font-medium text-gray-900 mb-2 whitespace-nowrap">Phương thức thanh toán</h4>
                            <div className="mb-4 flex justify-center items-center rounded-md">
                                <Image
                                    src="/pttt.png"
                                    alt="Phương thức thanh toán"
                                    width={360}
                                    height={90}
                                    className="object-contain"
                                />
                            </div>
                        </div>
                    </div>

                    {renderSections()}
                    {/* Theo dõi */}
                    <div>
                        <h4 className="text-gray-900 font-medium mb-3">Kết nối với Anbi</h4>
                        <div className="flex gap-3 text-lg">
                            <a href="#" aria-label="Facebook" className="w-9 h-9 flex items-center justify-center rounded-md bg-[#1877F2] text-white hover:opacity-90 transition" title="Facebook"><FaFacebookF /></a>
                            <a href="#" aria-label="Instagram" className="w-9 h-9 flex items-center justify-center rounded-md bg-gradient-to-tr from-yellow-400 via-pink-500 to-purple-600 text-white hover:opacity-90 transition" title="Instagram"><FaInstagram /></a>
                            <a href="#" aria-label="TikTok" className="w-9 h-9 flex items-center justify-center rounded-md bg-black text-white hover:opacity-90 transition" title="TikTok"><FaTiktok /></a>
                            <a href="#" aria-label="YouTube" className="w-9 h-9 flex items-center justify-center rounded-md bg-[#FF0000] text-white hover:opacity-90 transition" title="YouTube"><FaYoutube /></a>
                        </div>
                        <h4 className="text-gray-900 font-medium mb-2">Chứng nhận</h4>
                        <Image src="/cert/bo-cong-thuong.png" alt="Bộ Công Thương" width={40} height={40} />
                    </div>
                </div>

                {/* Legal Section */}
                <div className="border-t border-gray-700 mt-12 pt-6 text-sm text-gray-400">

                    <div className="text-center space-y-2">
                        <p>
                            © {new Date().getFullYear()} Công ty TNHH Công Nghệ và Dịch Vụ Anbi
                        </p>
                        <p>
                            Mã số thuế: 0312345678 |
                            Giấy phép ĐKKD số: 0312345678
                            do Sở KH&ĐT TP. Hồ Chí Minh cấp ngày 01/01/2026
                        </p>

                        <p>
                            Địa chỉ: TP. Hồ Chí Minh, Việt Nam |
                            Hotline: 0123 456 789 |
                            Email: support@anbishop.vn
                        </p>
                    </div>

                </div>

            </div>
        </footer>
    );
}

export default Footer;