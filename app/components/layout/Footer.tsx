"use client";
import React, { useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { FaFacebookF, FaInstagram, FaTiktok, FaYoutube } from "react-icons/fa";

type SavedItem = { id: string; text: string; url?: string };
type SavedSection = { id: string; title: string; items?: SavedItem[] };

function Footer() {
    const [sections, setSections] = useState<SavedSection[] | null>(null);
    const [socials, setSocials] = useState<Record<string, string> | null>(null);
    const [certs, setCerts] = useState<{ src?: string; href?: string }[] | null>(null);
    const [support, setSupport] = useState<{ label: string; value: string; href?: string }[] | null>(null);
    const [legal, setLegal] = useState<{ address: string; show: boolean; text?: string } | null>({ address: 'TP. Hồ Chí Minh, Việt Nam', show: true, text: 'Mã số thuế: 0312345678 |\nGiấy phép ĐKKD số: 0312345678\ndo Sở KH&ĐT TP. Hồ Chí Minh cấp ngày 01/01/2026' });

    useEffect(() => {
        let mounted = true;
        fetch('/api/admin/footer')
            .then(r => r.json())
            .then(res => {
                if (!mounted) return;
                const data = res?.data || {};
                if (data.sections && Array.isArray(data.sections) && data.sections.length) {
                    setSections(data.sections);
                } else {
                    setSections([]);
                }
                if (data.socials && typeof data.socials === 'object') {
                    setSocials(data.socials);
                } else {
                    setSocials({});
                }
                if (Array.isArray(data.certs)) {
                    setCerts(data.certs);
                } else if (data.cert) {
                    setCerts([data.cert]);
                } else {
                    setCerts([{ src: '/cert/bo-cong-thuong.png', href: '' }]);
                }
                if (Array.isArray(data.support)) {
                    setSupport(data.support.map((it: unknown) => {
                        const obj = it as Record<string, unknown>;
                        return {
                            label: typeof obj.label === 'string' ? obj.label : (typeof obj.hotline === 'string' ? 'Hotline' : 'Item'),
                            value: typeof obj.value === 'string' ? obj.value : (typeof obj.hotline === 'string' ? obj.hotline as string : ''),
                            href: typeof obj.href === 'string' ? obj.href : undefined
                        };
                    }));
                } else if (data.support && typeof data.support === 'object') {
                    const s = data.support as Record<string, unknown>;
                    setSupport([
                        { label: 'Hotline', value: typeof s.hotline === 'string' ? s.hotline : '19001903', href: typeof s.hotline === 'string' ? `tel:${s.hotline}` : undefined },
                        { label: 'Email', value: typeof s.email === 'string' ? s.email : 'support@anbishop.vn', href: typeof s.email === 'string' ? `mailto:${s.email}` : undefined }
                    ]);
                } else {
                    setSupport([{ label: 'Hotline', value: '19001903', href: 'tel:19001903' }, { label: 'Email', value: 'support@anbishop.vn', href: 'mailto:support@anbishop.vn' }]);
                }
                if (data.legal && typeof data.legal === 'object') {
                    const l = data.legal as Record<string, unknown>;
                    setLegal({ address: typeof l.address === 'string' ? l.address : 'TP. Hồ Chí Minh, Việt Nam', show: typeof l.show === 'boolean' ? l.show : true, text: typeof l.text === 'string' ? l.text : 'Mã số thuế: 0312345678 |\nGiấy phép ĐKKD số: 0312345678\ndo Sở KH&ĐT TP. Hồ Chí Minh cấp ngày 01/01/2026' });
                } else {
                    setLegal({ address: 'TP. Hồ Chí Minh, Việt Nam', show: true, text: 'Mã số thuế: 0312345678 |\nGiấy phép ĐKKD số: 0312345678\ndo Sở KH&ĐT TP. Hồ Chí Minh cấp ngày 01/01/2026' });
                }
            })
            .catch(() => {
                if (mounted) setSections([]);
            });
        return () => { mounted = false };
    }, []);

    const renderSections = () => {
        if (!sections || sections.length === 0) return null; // no saved sections — render static below

        return (
            <div className="grid grid-cols-2 gap-6 md:contents">
                {sections.map((sec: SavedSection) => (
                    <div key={sec.id}>
                        <h3 className="text-base font-semibold text-gray-900 mb-3">{sec.title}</h3>
                        <ul className="space-y-2 text-sm text-gray-600">
                            {Array.isArray(sec.items) && sec.items.map((it: SavedItem) => (
                                <li key={it.id}><Link href={it.url || '#'} className="hover:text-orange-500">{it.text}</Link></li>
                            ))}
                        </ul>
                    </div>
                ))}
            </div>
        );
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
                                <div className="text-base text-gray-900 font-semibold">Tổng đài hỗ trợ</div>
                                {support && support.map((it, idx) => (
                                    <div key={idx} className={idx === 0 ? 'mt-1' : ''}>{it.label}: <a href={it.href || (it.value && it.value.includes('@') ? `mailto:${it.value}` : `tel:${it.value}`)} className="text-sm text-black font-semibold">{it.value}</a></div>
                                ))}
                            </div>
                        </div>
                        <div className="mt-4">
                            <h4 className="text-base font-medium text-gray-900 mb-2 whitespace-nowrap">Phương thức thanh toán</h4>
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
                            <a href={socials?.facebook || '#'} aria-label="Facebook" className="w-9 h-9 flex items-center justify-center rounded-md bg-[#1877F2] text-white hover:opacity-90 transition" title="Facebook" target="_blank" rel="noopener noreferrer"><FaFacebookF /></a>
                            <a href={socials?.instagram || '#'} aria-label="Instagram" className="w-9 h-9 flex items-center justify-center rounded-md bg-gradient-to-tr from-yellow-400 via-pink-500 to-purple-600 text-white hover:opacity-90 transition" title="Instagram" target="_blank" rel="noopener noreferrer"><FaInstagram /></a>
                            <a href={socials?.tiktok || '#'} aria-label="TikTok" className="w-9 h-9 flex items-center justify-center rounded-md bg-black text-white hover:opacity-90 transition" title="TikTok" target="_blank" rel="noopener noreferrer"><FaTiktok /></a>
                            <a href={socials?.youtube || '#'} aria-label="YouTube" className="w-9 h-9 flex items-center justify-center rounded-md bg-[#FF0000] text-white hover:opacity-90 transition" title="YouTube" target="_blank" rel="noopener noreferrer"><FaYoutube /></a>
                        </div>
                        <div className="mt-4">
                            <h4 className="text-gray-900 font-medium mb-2">Chứng nhận</h4>
                            <div className="flex flex-wrap items-center gap-3">
                                {certs && certs.map((c, i) => (
                                    c?.href ? (
                                        <a key={i} href={c.href} target="_blank" rel="noopener noreferrer" className="inline-block">
                                            <Image src={c?.src || '/cert/bo-cong-thuong.png'} alt={`cert-${i}`} width={48} height={48} className="object-contain" unoptimized />
                                        </a>
                                    ) : (
                                        <Image key={i} src={c?.src || '/cert/bo-cong-thuong.png'} alt={`cert-${i}`} width={48} height={48} className="object-contain" unoptimized />
                                    )
                                ))}
                            </div>
                        </div>
                    </div>
                </div>

                {/* Legal Section */}
                {legal?.show && (
                    <div className="border-t border-gray-700 mt-12 pt-6 text-sm text-gray-600">

                        <div className="text-center space-y-2">
                            <p>
                                © {new Date().getFullYear()} Công ty TNHH Công Nghệ và Dịch Vụ Anbi
                            </p>
                            <p>
                                {legal?.text ? legal.text.split('\n').map((line, i) => (
                                    <React.Fragment key={i}>{line}{i < (legal.text?.split('\n').length ?? 0) - 1 ? <br /> : null}</React.Fragment>
                                )) : (
                                    <>Mã số thuế: 0312345678 | Giấy phép ĐKKD số: 0312345678 do Sở KH&ĐT TP. Hồ Chí Minh cấp ngày 01/01/2026</>
                                )}
                            </p>

                            <p>
                                Địa chỉ: {legal?.address || 'TP. Hồ Chí Minh, Việt Nam'}  |
                                {support ? (
                                    <>
                                        {support.find(s => /hotline/i.test(s.label)) ? (
                                            <>Hotline: {support.find(s => /hotline/i.test(s.label))!.value} | </>
                                        ) : null}
                                        {support.find(s => /email/i.test(s.label)) ? (
                                            <>Email: {support.find(s => /email/i.test(s.label))!.value}</>
                                        ) : null}
                                    </>
                                ) : (
                                    <>Hotline: 0123 456 789 | Email: support@anbishop.vn</>
                                )}
                            </p>
                        </div>

                    </div>
                )}

            </div>
        </footer>
    );
}

export default Footer;