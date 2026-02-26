"use client";
import type { ReactElement } from 'react';
import Header from "@/app/components/layout/Header";
import Footer from '@/app/components/layout/Footer';
import Link from 'next/link';
import Image from 'next/image';
import Search from '@/app/components/ui/design-software/Search';
import Banner from '@/app/components/ui/design-software/Banner';
import { useState, useEffect, useCallback, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ArrowRight } from 'lucide-react';

type ApiField = { _id: string; name: string; description?: string };
type ApiSoftware = { _id: string; slug?: string; name?: string; description?: string; field?: { _id: string } | string | null; imageData?: string | null; price?: number };
type Software = { id: string; slug?: string; name?: string; description?: string; fieldId?: string | null; imageData?: string | null; price?: number };

const fadeInUp = {
    initial: { opacity: 0, y: 20 },
    animate: { opacity: 1, y: 0 },
    transition: { duration: 0.5, ease: "easeOut" }
};

const containerVariants = {
    animate: {
        transition: {
            staggerChildren: 0.1
        }
    }
};

interface Props {
    initialFields: ApiField[];
    initialSoftwares: Software[];
}

export default function ClientDesignSoftware({ initialFields, initialSoftwares }: Props): ReactElement {
    const [fields, setFields] = useState<ApiField[]>(initialFields || []);
    const [softwares, setSoftwares] = useState<Software[]>(initialSoftwares || []);
    const [activeField, setActiveField] = useState<string>('all');
    const [searchTerm, setSearchTerm] = useState<string>('');
    const containerRef = useRef<HTMLDivElement | null>(null);
    const containerRefCurrent = () => containerRef.current;

    // Keep ability to refresh client-side if needed
    const fetchSoftwares = useCallback(async () => {
        try {
            const res = await fetch('/api/admin/software');
            const data: ApiSoftware[] = await res.json();
            setSoftwares(data.map((s: ApiSoftware) => ({
                id: s.slug || s._id,
                slug: s.slug,
                name: s.name || '',
                description: s.description || '',
                fieldId: (s.field && typeof s.field === 'object') ? (s.field as { _id: string })._id : (s.field as string) || null,
                imageData: s.imageData || null,
                price: typeof s.price === 'number' ? s.price : 0
            })));
        } catch (err: unknown) { console.error(err); }
    }, []);

    useEffect(() => {
        // optional: fetch updated list after hydration
        // fetchSoftwares();
    }, [fetchSoftwares]);

    const filtered = softwares
        .filter(s => activeField === 'all' ? true : s.fieldId === activeField)
        .filter(s => (s.name || '').toLowerCase().includes(searchTerm.trim().toLowerCase()));

    return (
        <div className="min-h-screen bg-[#FDFDFD]">
            <Header />
            <Banner />
            <motion.div
                initial="initial"
                animate="animate"
                variants={containerVariants}
                className="max-w-7xl mx-auto px-4 py-10"
            >
                <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-6">
                    {[
                        { value: "735+", label: "Dự Án\nERP, CRM , HRM , DMS , LMS , PMS", gradient: "from-orange-400 to-pink-500" },
                        { value: "600+", label: "Doanh Nghiệp\n hợp tác , đồng hành ", gradient: "from-indigo-500 to-purple-600" },
                        { value: "500+", label: "Phần Mềm Lập Trình \ntheo yêu cầu", gradient: "from-pink-500 to-fuchsia-600" },
                        { value: "490+", label: "Phần mềm\nđang vận hành", gradient: "from-sky-400 to-blue-600" },
                        { value: "80+", label: "Dự án media\nthành công", gradient: "from-purple-600 to-indigo-800" },
                        { value: "250+", label: "Dự án Elearning\nấn tượng", gradient: "from-pink-600 to-rose-600" },
                    ].map((item, index) => (
                        <motion.div key={index} variants={fadeInUp} whileHover={{ y: -5 }} className="group relative p-[1px] rounded-3xl overflow-hidden transition-all duration-300">
                            <div className={`absolute inset-0 bg-gradient-to-br ${item.gradient} opacity-10 group-hover:opacity-100 transition-opacity`} />
                            <div className="relative bg-white rounded-[calc(1.5rem-1px)] p-6 h-full flex flex-col items-center text-center justify-center space-y-2">
                                <span className={`text-3xl font-black bg-gradient-to-br ${item.gradient} bg-clip-text text-transparent`}>{item.value}</span>
                                <div className={`w-6 h-1 rounded-full bg-gradient-to-r ${item.gradient} opacity-30`} />
                                <p className="text-[10px] text-gray-500 font-bold uppercase tracking-wider leading-tight">{item.label}</p>
                            </div>
                        </motion.div>
                    ))}
                </div>
            </motion.div>

            <div className="bg-gray-50/50 py-6 border-y border-gray-100">
                <Search fields={fields} onFieldChange={setActiveField} onSearch={setSearchTerm} />
            </div>

            <main className="max-w-7xl mx-auto px-4 py-12">
                <div className="mb-8 relative">
                    <div ref={containerRef} className="flex items-center gap-3 overflow-x-auto pb-2 scrollbar-hide scroll-smooth">
                        <button onClick={() => setActiveField('all')} className={`px-6 py-2.5 rounded-full text-sm font-bold transition-all ${activeField === 'all' ? 'bg-orange-500 text-white shadow-lg shadow-orange-200' : 'bg-white text-slate-600 border border-slate-200 hover:border-orange-300'}`}>
                            <span className="block truncate max-w-[120px] sm:max-w-none">Tất cả</span>
                        </button>
                        {fields.map(f => (
                            <button key={f._id} onClick={() => setActiveField(f._id)} className={`px-6 py-2.5 rounded-full text-sm font-bold transition-all ${activeField === f._id ? 'bg-orange-500 text-white shadow-lg shadow-orange-200' : 'bg-white text-slate-600 border border-slate-200 hover:border-orange-300'}`}>
                                <span className="block truncate max-w-[120px] sm:max-w-none">{f.name}</span>
                            </button>
                        ))}
                    </div>

                    <div className="absolute inset-y-0 left-0 flex items-center md:hidden pointer-events-none">
                        <button onClick={() => { const el = containerRefCurrent(); if (el) el.scrollBy({ left: -160, behavior: 'smooth' }); }} className="pointer-events-auto ml-2 w-8 h-8 rounded-full bg-white/80 backdrop-blur-sm border border-slate-200 flex items-center justify-center shadow" aria-label="scroll left">
                            <svg className="w-4 h-4 text-slate-600 rotate-180" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12h14"></path><path d="M12 5l7 7-7 7"></path></svg>
                        </button>
                    </div>

                    <div className="absolute inset-y-0 right-0 flex items-center md:hidden">
                        <button onClick={() => { const el = containerRefCurrent(); if (el) el.scrollBy({ left: 160, behavior: 'smooth' }); }} className="pointer-events-auto mr-2 w-8 h-8 rounded-full bg-white/80 backdrop-blur-sm border border-slate-200 flex items-center justify-center shadow" aria-label="scroll right">
                            <svg className="w-4 h-4 text-slate-600" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12h14"></path><path d="M12 5l7 7-7 7"></path></svg>
                        </button>
                    </div>
                </div>

                <motion.div layout className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-8">
                    <AnimatePresence mode='popLayout'>
                        {filtered.map((s) => (
                            <motion.article layout key={s.id} initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.9 }} transition={{ duration: 0.3 }} className="bg-white rounded-2xl overflow-hidden shadow-sm hover:shadow-2xl hover:shadow-orange-100 transition-all duration-300 flex flex-col h-full border border-gray-100">
                                <Link href={`/services/design-software/${s.id}`} className="block w-full h-48 bg-gray-100 overflow-hidden relative group">
                                    {s.imageData ? (
                                        <Image src={s.imageData} alt={s.name || 'image'} fill className="object-cover transition-transform duration-500 group-hover:scale-110" unoptimized sizes="(max-width: 1024px) 100vw, 33vw" />
                                    ) : (
                                        <div className="w-full h-full flex items-center justify-center bg-slate-50 text-slate-300 italic">No Image</div>
                                    )}
                                    <div className="absolute inset-0 bg-black/0 group-hover:bg-black/20 transition-colors duration-300" />
                                </Link>

                                <div className="p-6 flex flex-col flex-1">
                                    <div className="text-[10px] font-bold text-orange-500 uppercase tracking-widest mb-2">{fields.find(f => f._id === s.fieldId)?.name || 'Software'}</div>
                                    <Link href={`/services/design-software/${s.id}`} className="flex-1">
                                        <h3 className="text-xl font-bold text-slate-900 mb-2 group-hover:text-orange-600 transition-colors">{s.name}</h3>
                                        <div className="text-sm text-orange-600 font-extrabold mb-3">{s.price ? `Giá: từ ${s.price.toLocaleString('vi-VN')} ₫` : 'Liên hệ để nhận báo giá'}</div>
                                        <div className="text-sm text-slate-500 mb-6 line-clamp-3 leading-relaxed" dangerouslySetInnerHTML={{ __html: s.description || 'Chưa có mô tả' }} />
                                    </Link>

                                    <div className="pt-4 border-t border-gray-50 mt-auto">
                                        <Link href={`/services/design-software/${s.id}`} className="text-slate-900 font-bold text-sm inline-flex items-center gap-2 group/btn">
                                            XEM CHI TIẾT
                                            <motion.span animate={{ x: [0, 5, 0] }} transition={{ repeat: Infinity, duration: 1.5 }}>
                                                <ArrowRight size={16} className="text-orange-500" />
                                            </motion.span>
                                        </Link>
                                    </div>
                                </div>
                            </motion.article>
                        ))}
                    </AnimatePresence>

                    {filtered.length === 0 && (
                        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="col-span-full py-24 text-center bg-gray-50 rounded-3xl border-2 border-dashed border-gray-200">
                            <p className="text-slate-400 font-medium">Đang tải, vui lòng chờ trong giây lát...</p>
                        </motion.div>
                    )}
                </motion.div>
            </main>

            <Footer />

            <style jsx global>{`
                @import url('https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap');
                body { font-family: 'Plus Jakarta Sans', sans-serif; }
                .scrollbar-hide::-webkit-scrollbar { display: none; }
                .scrollbar-hide { -ms-overflow-style: none; scrollbar-width: none; }
            `}</style>
        </div>
    );
}
