"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { ChevronDown, HelpCircle } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";

interface FAQ {
    _id: string;
    question: string;
    answer: string;
}

export default function FAQs() {
    const [faqs, setFaqs] = useState<FAQ[]>([]);
    const [openId, setOpenId] = useState<string | null>(null);
    const [loading, setLoading] = useState(false);

    useEffect(() => {
        const fetchFaqs = async () => {
            setLoading(true);
            try {
                const res = await fetch("/api/admin/faq");
                const data = await res.json();
                setFaqs(data.faqs || []);
            } catch (error) {
                console.error("Lỗi khi tải FAQ:", error);
            }
            setLoading(false);
        };
        fetchFaqs();
    }, []);

    const toggle = (id: string) => {
        setOpenId((prev) => (prev === id ? null : id));
    };

    return (
        <section className="bg-[#fcfdff] min-h-screen py-20 px-4">
            <div className="max-w-7xl mx-auto">
                {/* Header trung tâm */}
                <header className="text-center mb-20">
                    <h2 className="text-4xl md:text-5xl font-black text-slate-900 mb-6">
                        Giải đáp thắc mắc
                    </h2>
                    <p className="text-slate-500 max-w-2xl mx-auto text-lg">
                        Tìm kiếm câu trả lời nhanh chóng cho các vấn đề phổ biến nhất.
                    </p>
                </header>

                {loading ? (
                    <div className="flex flex-col items-center py-20">
                        <div className="w-12 h-12 border-4 border-blue-100 border-t-blue-600 rounded-full animate-spin"></div>
                    </div>
                ) : (
                    /* GRID LAYOUT: 2 câu 1 hàng trên màn hình lớn */
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6 lg:gap-8">
                        {faqs.map((faq, index) => (
                            <motion.div
                                key={faq._id}
                                initial={{ opacity: 0, y: 20 }}
                                animate={{ opacity: 1, y: 0 }}
                                transition={{ delay: index * 0.1 }}
                                className={`h-fit rounded-3xl transition-all duration-300 border ${openId === faq._id
                                    ? "bg-white border-blue-200 shadow-xl ring-4 ring-blue-50/50"
                                    : "bg-white border-slate-100 hover:border-blue-200 hover:shadow-md"
                                    }`}
                            >
                                <button
                                    className="w-full flex items-start justify-between p-6 text-left outline-none group"
                                    onClick={() => toggle(faq._id)}
                                >
                                    <div className="flex gap-4">
                                        <div className={`mt-1 shrink-0 w-6 h-6 rounded-lg flex items-center justify-center font-black text-[10px] ${openId === faq._id ? "bg-blue-600 text-white" : "bg-slate-100 text-slate-400"
                                            }`}>
                                            Q
                                        </div>
                                        <span className={`text-lg font-bold leading-tight ${openId === faq._id ? "text-blue-900" : "text-slate-700"
                                            }`}>
                                            {faq.question}
                                        </span>
                                    </div>
                                    <div className={`shrink-0 transition-transform duration-300 ${openId === faq._id ? "rotate-180" : ""}`}>
                                        <ChevronDown size={20} className={openId === faq._id ? "text-blue-600" : "text-slate-300"} />
                                    </div>
                                </button>

                                <AnimatePresence>
                                    {openId === faq._id && (
                                        <motion.div
                                            initial={{ height: 0, opacity: 0 }}
                                            animate={{ height: "auto", opacity: 1 }}
                                            exit={{ height: 0, opacity: 0 }}
                                            transition={{ duration: 0.3 }}
                                            className="overflow-hidden"
                                        >
                                            <div className="px-6 pb-6 pt-2">
                                                <div className="pl-10">
                                                    <div className="w-full h-px bg-slate-50 mb-4" />
                                                    <p className="text-slate-600 leading-relaxed font-medium">
                                                        {faq.answer}
                                                    </p>
                                                </div>
                                            </div>
                                        </motion.div>
                                    )}
                                </AnimatePresence>
                            </motion.div>
                        ))}
                    </div>
                )}

                {/* Footer Section */}
                <div className="mt-20 p-8 rounded-[2.5rem] bg-slate-900 text-center relative overflow-hidden">
                    <div className="relative z-10">
                        <h3 className="text-2xl font-bold text-white mb-2">Không tìm thấy thứ bạn cần?</h3>
                        <p className="text-slate-400 mb-6">Chúng tôi luôn sẵn sàng hỗ trợ bạn bất cứ lúc nào.</p>
                        <Link href="/contact">
                            <button className="bg-orange-600 hover:bg-orange-500 text-white px-8 py-3 rounded-xl font-bold transition-all transform hover:scale-105 active:scale-95">
                                Liên hệ hỗ trợ ngay
                            </button>
                        </Link>
                    </div>
                    {/* Decor circles */}
                    <div className="absolute top-0 right-0 w-32 h-32 bg-blue-500/10 rounded-full -mr-16 -mt-16 blur-2xl"></div>
                    <div className="absolute bottom-0 left-0 w-32 h-32 bg-indigo-500/10 rounded-full -ml-16 -mb-16 blur-2xl"></div>
                </div>
            </div>
        </section>
    );
}