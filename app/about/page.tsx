"use client";
import Header from "../components/layout/Header";
import React from "react";
import Footer from "../components/layout/Footer";
// import OurTeam from "../components/ui/about/OurTeam";
import FAQs from "../components/ui/about/FAQs";
import { motion } from "framer-motion";
import { Manrope, Space_Grotesk } from "next/font/google";

const bodyFont = Manrope({
    subsets: ["latin", "vietnamese"],
    variable: "--font-about-body",
});

const displayFont = Space_Grotesk({
    subsets: ["latin"],
    variable: "--font-about-display",
});

// Dữ liệu các giải pháp công nghệ
const solutions = [
    { title: "Tài khoản sản phẩm số", desc: "Cung cấp các gói tài khoản số phổ biến như YouTube, Netflix, Spotify và nhiều nền tảng giải trí, học tập khác.", icon: "💳" },
    { title: "Tư vấn SEO tổng thể", desc: "Nghiên cứu từ khóa, tối ưu kỹ thuật, nội dung và cấu trúc website để tăng trưởng traffic bền vững.", icon: "🔍" },
    { title: "SEO Local & Maps", desc: "Tối ưu hồ sơ doanh nghiệp địa phương, bản đồ và tín hiệu uy tín để tăng chuyển đổi khu vực mục tiêu.", icon: "📍" },
    { title: "Performance Marketing", desc: "Triển khai quảng cáo đa nền tảng theo KPI rõ ràng, tối ưu chi phí và tăng doanh thu theo từng giai đoạn.", icon: "🎯" },
    { title: "Social Media Strategy", desc: "Xây dựng chiến lược nội dung và lịch truyền thông nhất quán giúp thương hiệu nổi bật trên mạng xã hội.", icon: "📣" },
    { title: "Quản trị cộng đồng", desc: "Vận hành fanpage và cộng đồng chuyên nghiệp: phản hồi nhanh, chăm sóc khách hàng và tăng độ trung thành.", icon: "💬" },
    { title: "Gia hạn & hỗ trợ tài khoản", desc: "Hỗ trợ gia hạn, xử lý lỗi đăng nhập và tư vấn gói phù hợp theo nhu cầu sử dụng thực tế của khách hàng.", icon: "🛡️" },
    { title: "Thiết kế Website", desc: "Giao diện độc bản, tối ưu UI/UX và chuẩn SEO giúp tăng tỷ lệ chuyển đổi thương hiệu.", icon: "🌐" },
    { title: "Triển khai Chatbot AI", desc: "Tích hợp chatbot thông minh, tự động hóa chăm sóc khách hàng và tăng trải nghiệm tương tác.", icon: "🤖" },
    { title: "Dịch vụ Mạng Xã Hội", desc: "Xây dựng, quản lý và phát triển thương hiệu trên các nền tảng mạng xã hội phổ biến.", icon: "📱" },
    { title: "Marketing Đa Kênh", desc: "Giải pháp marketing tổng thể: quảng cáo, SEO, email, social media giúp tăng trưởng doanh số.", icon: "📣" },
    { title: "Hệ thống ERP", desc: "Giải pháp quản trị nguồn lực tổng thể, tích hợp mọi quy trình từ tài chính đến vận hành.", icon: "🚀" },
    { title: "Phần mềm CRM", desc: "Quản lý quan hệ khách hàng chuyên sâu, tối ưu hóa phễu bán hàng và chăm sóc tự động.", icon: "👥" },
    { title: "Giải pháp HRM", desc: "Số hóa quản trị nhân sự: Từ tuyển dụng, đào tạo đến tính lương và đánh giá KPI.", icon: "👔" },
    { title: "Hệ thống DMS", desc: "Quản lý hệ thống phân phối, giám sát lộ trình sales và kiểm soát tồn kho thực tế.", icon: "📦" },
    { title: "Nền tảng LMS", desc: "Hệ thống quản lý đào tạo trực tuyến, chuẩn hóa tri thức nội bộ cho doanh nghiệp.", icon: "🎓" },
    { title: "Quản lý PMS", desc: "Phần mềm quản lý dự án giúp theo dõi tiến độ, nguồn lực và hiệu suất làm việc nhóm.", icon: "📊" },
    { title: "Linh kiện & Thiết bị", desc: "Cung cấp linh kiện, thiết bị phần cứng chất lượng cao phục vụ sản xuất và vận hành.", icon: "🛠️" },
    { title: "Phần cứng & IoT", desc: "Cung cấp hạ tầng thiết bị thông minh, kết nối vạn vật giúp tối ưu hóa sản xuất.", icon: "🔌" },
];

const milestones = [
    { value: "8+", label: "Năm xây dựng hệ sinh thái" },
    { value: "4.000+", label: "Dự án hoàn thành" },
    { value: "3.800+", label: "Khách hàng đồng hành" },
    { value: "24/7", label: "Vận hành và hỗ trợ" },
];

const workflow = [
    {
        step: "01",
        title: "Lắng nghe mục tiêu",
        desc: "Đồng bộ KPI, chân dung khách hàng và hiện trạng vận hành để tạo nền tảng quyết định đúng.",
    },
    {
        step: "02",
        title: "Thiết kế chiến lược",
        desc: "Kết hợp phần mềm, dữ liệu và hạ tầng thành roadmap rõ giai đoạn, rõ ngân sách, rõ điểm đo.",
    },
    {
        step: "03",
        title: "Triển khai linh hoạt",
        desc: "Xây dựng nhanh theo sprint, liên tục nghiệm thu để tối ưu hiệu quả và giảm thiểu rủi ro triển khai.",
    },
    {
        step: "04",
        title: "Tăng trưởng bền vững",
        desc: "Theo dõi dữ liệu thời gian thực, tinh chỉnh liên tục và mở rộng giải pháp theo mục tiêu dài hạn.",
    },
];

function About() {
    const fadeInUp = {
        initial: { opacity: 0, y: 40 },
        whileInView: { opacity: 1, y: 0 },
        viewport: { once: true },
        transition: { duration: 0.6, ease: "easeOut" }
    };

    const staggerContainer = {
        initial: {},
        whileInView: { transition: { staggerChildren: 0.15 } }
    };

    const fadeIn = {
        initial: { opacity: 0 },
        whileInView: { opacity: 1 },
        viewport: { once: true },
        transition: { duration: 0.7, ease: "easeOut" }
    };

    return (
        <div className={`${bodyFont.variable} ${displayFont.variable} flex min-h-screen flex-col bg-[#fffaf4] text-slate-900`}>
            <Header />

            <main className="grow overflow-hidden [font-family:var(--font-about-body)]">
                <section className="relative isolate py-16 md:py-24 lg:py-28">
                    <div className="absolute inset-0 -z-20 bg-[radial-gradient(circle_at_12%_20%,rgba(253,186,116,0.3),transparent_45%),radial-gradient(circle_at_84%_12%,rgba(251,113,133,0.24),transparent_42%),linear-gradient(180deg,#fffaf4_0%,#fff7ef_40%,#fffaf4_100%)]" />
                    <div className="absolute inset-0 -z-10 opacity-50 bg-size-[22px_22px] bg-[linear-gradient(to_right,rgba(148,163,184,0.08)_1px,transparent_1px),linear-gradient(to_bottom,rgba(148,163,184,0.08)_1px,transparent_1px)]" />

                    <motion.div
                        initial={{ opacity: 0, scale: 0.85 }}
                        animate={{ opacity: 1, scale: 1 }}
                        transition={{ duration: 1.1 }}
                        className="absolute -right-32 -top-28 -z-10 h-64 w-64 rounded-full bg-rose-300/45 blur-3xl md:h-80 md:w-80"
                    />
                    <motion.div
                        initial={{ opacity: 0, scale: 0.9 }}
                        animate={{ opacity: 1, scale: 1 }}
                        transition={{ duration: 1.4 }}
                        className="absolute -bottom-32 -left-24 -z-10 h-72 w-72 rounded-full bg-amber-300/40 blur-3xl md:h-96 md:w-96"
                    />

                    <div className="container mx-auto px-4 sm:px-6 lg:px-8">
                        <div className="grid items-center gap-8 lg:grid-cols-12 lg:gap-10">
                            <motion.div
                                className="space-y-8 lg:col-span-7"
                                initial="initial"
                                whileInView="whileInView"
                                viewport={{ once: true }}
                                variants={staggerContainer}
                            >
                                <motion.span
                                    variants={fadeInUp}
                                    className="inline-flex rounded-full border border-rose-200/80 bg-white/75 px-4 py-2 text-xs font-bold uppercase tracking-[0.16em] text-rose-500 backdrop-blur"
                                >
                                    Đối tác chuyển đổi số thực chiến
                                </motion.span>

                                <motion.h1
                                    variants={fadeInUp}
                                    className="[font-family:var(--font-about-display)] text-4xl font-bold leading-[1.05] tracking-tight text-slate-900 sm:text-5xl lg:text-7xl"
                                >
                                    Tạo ra tăng trưởng
                                    <span className="block bg-linear-to-r from-rose-500 via-orange-500 to-amber-500 bg-clip-text text-transparent">
                                        bằng sản phẩm công nghệ
                                    </span>
                                </motion.h1>

                                <motion.p variants={fadeInUp} className="max-w-2xl text-base leading-relaxed text-slate-600 sm:text-lg">
                                    Từ 03/2017, Anbi Technology xây dựng giải pháp số toàn diện cho doanh nghiệp Việt:
                                    từ website, phần mềm quản trị, hạ tầng thông minh đến tài khoản số như YouTube,
                                    Netflix, Spotify... Chúng tôi đồng hành bằng SEO, marketing và mạng xã hội để giúp
                                    doanh nghiệp tăng trưởng rõ ràng bằng dữ liệu.
                                </motion.p>

                                <motion.div variants={fadeInUp} className="flex flex-wrap items-center gap-3">
                                    <button
                                        onClick={() => {
                                            window.location.href = "/services/design-software";
                                        }}
                                        className="group inline-flex items-center gap-3 rounded-full bg-slate-900 px-7 py-3 text-sm font-semibold uppercase tracking-wide text-white transition-all duration-300 hover:-translate-y-0.5 hover:bg-rose-500 hover:shadow-[0_16px_30px_rgba(244,63,94,0.28)]"
                                    >
                                        Khám phá giải pháp
                                        <span className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-white text-slate-900 transition-transform duration-300 group-hover:rotate-45">
                                            +
                                        </span>
                                    </button>

                                    <a
                                        href="/contact"
                                        className="inline-flex items-center gap-2 rounded-full border border-slate-300/90 bg-white/80 px-6 py-3 text-sm font-semibold uppercase tracking-wide text-slate-700 transition-colors hover:border-slate-900 hover:text-slate-900"
                                    >
                                        Tư vấn miễn phí
                                    </a>
                                </motion.div>
                            </motion.div>

                            <motion.div
                                variants={fadeIn}
                                initial="initial"
                                whileInView="whileInView"
                                viewport={{ once: true }}
                                className="lg:col-span-5"
                            >
                                <div className="rounded-4xl border border-white/80 bg-white/70 p-6 shadow-[0_28px_70px_rgba(15,23,42,0.12)] backdrop-blur">
                                    <p className="text-xs font-semibold uppercase tracking-[0.22em] text-slate-500">
                                        Năng lực cốt lõi
                                    </p>
                                    <div className="mt-6 space-y-4">
                                        {[
                                            "Phân tích quy trình và dữ liệu doanh nghiệp",
                                            "Tư vấn kiến trúc phần mềm và hạ tầng",
                                            "Thiết kế trải nghiệm người dùng có định hướng chuyển đổi",
                                            "Đồng hành tối ưu sau triển khai",
                                        ].map((item) => (
                                            <div
                                                key={item}
                                                className="flex items-start gap-3 rounded-2xl border border-slate-100 bg-white p-4"
                                            >
                                                <span className="mt-0.5 h-2.5 w-2.5 shrink-0 rounded-full bg-linear-to-r from-rose-500 to-orange-400" />
                                                <p className="text-sm leading-relaxed text-slate-600">{item}</p>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            </motion.div>
                        </div>
                    </div>
                </section>

                <section className="pb-8">
                    <div className="container mx-auto px-4 sm:px-6 lg:px-8">
                        <motion.div
                            variants={staggerContainer}
                            initial="initial"
                            whileInView="whileInView"
                            viewport={{ once: true }}
                            className="grid grid-cols-2 gap-4 md:grid-cols-4"
                        >
                            {milestones.map((item) => (
                                <motion.div
                                    key={item.label}
                                    variants={fadeInUp}
                                    className="rounded-3xl border border-white/80 bg-white/70 px-5 py-6 shadow-[0_14px_32px_rgba(15,23,42,0.08)]"
                                >
                                    <p className="[font-family:var(--font-about-display)] text-3xl font-bold text-slate-900 sm:text-4xl">
                                        {item.value}
                                    </p>
                                    <p className="mt-2 text-xs uppercase tracking-[0.14em] text-slate-500 sm:text-sm">
                                        {item.label}
                                    </p>
                                </motion.div>
                            ))}
                        </motion.div>
                    </div>
                </section>

                <section className="py-20">
                    <div className="container mx-auto px-4 sm:px-6 lg:px-8">
                        <motion.div
                            initial={{ opacity: 0, y: 16 }}
                            whileInView={{ opacity: 1, y: 0 }}
                            viewport={{ once: true }}
                            transition={{ duration: 0.6 }}
                            className="mx-auto mb-12 max-w-3xl text-center"
                        >
                            <h2 className="[font-family:var(--font-about-display)] text-3xl font-bold text-slate-900 md:text-5xl">
                                Hệ sinh thái giải pháp hiện đại
                            </h2>
                            <p className="mt-4 text-base leading-relaxed text-slate-600 md:text-lg">
                                Kết hợp vận hành, dữ liệu và trải nghiệm khách hàng trong một kiến trúc thống nhất, linh hoạt mở rộng.
                            </p>
                        </motion.div>

                        <motion.div
                            variants={staggerContainer}
                            initial="initial"
                            whileInView="whileInView"
                            viewport={{ once: true }}
                            className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-4"
                        >
                            {solutions.map((item) => (
                                <motion.article
                                    key={item.title}
                                    variants={fadeInUp}
                                    whileHover={{ y: -10 }}
                                    className="group relative overflow-hidden rounded-[1.6rem] border border-white/70 bg-linear-to-br from-white via-white to-rose-50/70 p-6 shadow-[0_12px_28px_rgba(15,23,42,0.1)] transition-all duration-300 hover:shadow-[0_20px_46px_rgba(244,63,94,0.2)]"
                                >
                                    <div className="pointer-events-none absolute -right-8 -top-8 h-24 w-24 rounded-full bg-linear-to-br from-rose-200/70 to-amber-100/40 blur-2xl transition-all duration-300 group-hover:scale-125" />

                                    <div className="relative z-10">
                                        <div className="mb-4 inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-900 text-2xl text-white shadow-lg transition-colors duration-300 group-hover:bg-rose-500">
                                            {item.icon}
                                        </div>
                                        <h3 className="[font-family:var(--font-about-display)] text-xl font-semibold text-slate-900">
                                            {item.title}
                                        </h3>
                                        <p className="mt-3 text-sm leading-relaxed text-slate-600">{item.desc}</p>
                                    </div>
                                </motion.article>
                            ))}
                        </motion.div>
                    </div>
                </section>

                <section className="pb-20">
                    <div className="container mx-auto px-4 sm:px-6 lg:px-8">
                        <div className="rounded-4xl bg-slate-900 p-6 text-white shadow-[0_30px_70px_rgba(15,23,42,0.38)] md:p-10">
                            <motion.div
                                variants={staggerContainer}
                                initial="initial"
                                whileInView="whileInView"
                                viewport={{ once: true }}
                                className="grid gap-6 md:grid-cols-2 xl:grid-cols-4"
                            >
                                {workflow.map((item) => (
                                    <motion.div
                                        key={item.step}
                                        variants={fadeInUp}
                                        className="rounded-2xl border border-white/10 bg-white/5 p-5"
                                    >
                                        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-amber-300">
                                            Bước {item.step}
                                        </p>
                                        <h4 className="mt-3 [font-family:var(--font-about-display)] text-xl font-semibold">
                                            {item.title}
                                        </h4>
                                        <p className="mt-3 text-sm leading-relaxed text-slate-300">{item.desc}</p>
                                    </motion.div>
                                ))}
                            </motion.div>

                            <motion.div
                                initial={{ opacity: 0, y: 18 }}
                                whileInView={{ opacity: 1, y: 0 }}
                                viewport={{ once: true }}
                                transition={{ duration: 0.7 }}
                                className="mt-8 flex flex-col items-start justify-between gap-4 border-t border-white/15 pt-8 md:flex-row md:items-center"
                            >
                                <p className="max-w-2xl text-sm leading-relaxed text-slate-300 md:text-base">
                                    Mục tiêu của Anbi là biến công nghệ thành lợi thế cạnh tranh thực sự cho doanh nghiệp, thay vì chỉ là một dự án ngắn hạn.
                                </p>
                                <a
                                    href="/contact"
                                    className="inline-flex items-center rounded-full bg-white px-6 py-3 text-sm font-semibold uppercase tracking-wide text-slate-900 transition-colors hover:bg-amber-300"
                                >
                                    Bắt đầu dự án
                                </a>
                            </motion.div>
                        </div>
                    </div>
                </section>

                <div className="bg-white/60">
                    <div className="py-12">
                        <FAQs />
                    </div>
                </div>
            </main>

            <Footer />
        </div>
    );
}
export default About;