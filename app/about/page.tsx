"use client";
import Header from "../components/layout/Header";
import React from "react";
import Footer from "../components/layout/Footer";
// import OurTeam from "../components/ui/about/OurTeam";
import FAQs from "../components/ui/about/FAQs";
import Image from 'next/image';
import { motion } from "framer-motion";

// Dữ liệu các giải pháp công nghệ
const solutions = [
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

function About() {
    // Cấu hình Animation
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

    return (
        <div className="flex flex-col min-h-screen bg-white">
            <Header />

            <main className="flex-grow overflow-hidden">
                {/* --- Hero Section --- */}
                <section className="relative py-16 md:py-24 lg:py-32">
                    <motion.div
                        initial={{ opacity: 0, scale: 0.5 }}
                        animate={{ opacity: 0.15, scale: 1 }}
                        transition={{ duration: 1.5 }}
                        className="absolute top-0 right-0 -z-10"
                    >
                        <div className="w-96 h-96 bg-red-400 rounded-full blur-3xl transform translate-x-1/2 -translate-y-1/2"></div>
                    </motion.div>

                    <div className="container mx-auto px-4 sm:px-6 lg:px-8">
                        <div className="flex flex-col lg:flex-row items-center gap-12 lg:gap-20">

                            {/* Cột Trái: Nội dung */}
                            <motion.div
                                className="lg:w-1/2 space-y-6"
                                initial="initial"
                                whileInView="whileInView"
                                viewport={{ once: true }}
                                variants={staggerContainer}
                            >
                                <motion.div variants={fadeInUp} className="inline-block px-4 py-1 rounded-full bg-red-50 text-orange-500 font-bold text-sm uppercase tracking-widest">
                                    Về chúng tôi
                                </motion.div>

                                <motion.h2 variants={fadeInUp} className="text-5xl md:text-7xl font-black text-gray-900 leading-tight">
                                    Anbi <span className="text-orange-400">Technology</span>
                                </motion.h2>

                                <motion.div variants={fadeInUp} className="w-24 h-1.5 bg-[#eed388] rounded-full"></motion.div>

                                <motion.div variants={fadeInUp} className="space-y-4">
                                    <p className="text-lg md:text-xl text-gray-600 leading-relaxed font-light">
                                        Khởi đầu từ tháng <span className="font-semibold text-gray-900">03/2017</span> với một đội ngũ kỹ sư tâm huyết,
                                        <span className="text-orange-500 font-medium"> Anbi Technology</span> không chỉ dừng lại ở việc viết code thuần túy.
                                        Chúng tôi tập trung vào việc kiến tạo các hệ sinh thái công nghệ toàn diện — từ việc
                                        <span className="text-gray-800 font-medium"> thiết kế website chuyên nghiệp</span>,
                                        tối ưu trải nghiệm người dùng đến <span className="text-gray-800 font-medium"> cung cấp các giải pháp phần cứng</span> tiên tiến,
                                        giúp doanh nghiệp hiện thực hóa lộ trình chuyển đổi số một cách thực thụ và bền vững.
                                    </p>

                                    <p className="text-lg text-gray-500 leading-relaxed font-light">
                                        Trong kỷ nguyên 4.0, chúng tôi thấu hiểu rằng một giải pháp hoàn hảo cần sự kết hợp nhịp nhàng giữa
                                        <span className="italic"> phần mềm linh hoạt</span> và <span className="italic"> hạ tầng phần cứng mạnh mẽ</span>.
                                        Từ những hệ thống quản trị phức tạp như <span className="text-gray-800 font-medium">ERP, CRM</span> đến các nền tảng chuyên biệt như <span className="text-gray-800 font-medium">LMS, DMS</span>,
                                        Anbi luôn nỗ lực xóa bỏ rào cản giữa công nghệ và con người, biến những dữ liệu khô khan thành sức mạnh tăng trưởng vượt trội cho đối tác.
                                    </p>

                                    <div className="flex items-center gap-6 pt-2">
                                        <div className="flex flex-col">
                                            <span className="text-2xl font-bold text-gray-900">4.000+</span>
                                            <span className="text-xs text-gray-400 uppercase tracking-widest">Dự án hoàn thành</span>
                                        </div>
                                        <div className="w-px h-10 bg-gray-200"></div>
                                        <div className="flex flex-col">
                                            <span className="text-2xl font-bold text-gray-900">3.800+</span>
                                            <span className="text-xs text-gray-400 uppercase tracking-widest">Khách hàng tin dùng</span>
                                        </div>
                                    </div>
                                </motion.div>

                                <motion.div variants={fadeInUp} className="pt-4">
                                    <button onClick={() => window.location.href = '/servicess/design-software'} className="group flex items-center space-x-4 px-8 py-4 bg-gray-900 text-white rounded-full hover:bg-red-500 transition-all duration-300 shadow-xl hover:shadow-red-200">
                                        <span className="font-bold tracking-wider uppercase text-sm">Khám phá giải pháp</span>
                                        <div className="bg-white text-black p-1 rounded-full group-hover:rotate-90 transition-transform">
                                            <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
                                                <path fillRule="evenodd" d="M16.707 10.293a1 1 0 010 1.414l-6 6a1 1 0 01-1.414 0l-6-6a1 1 0 111.414-1.414L9 14.586V3a1 1 0 012 0v11.586l4.293-4.293a1 1 0 011.414 0z" clipRule="evenodd" />
                                            </svg>
                                        </div>
                                    </button>
                                </motion.div>
                            </motion.div>

                            {/* Cột Phải: Bento Grid Images */}
                            <motion.div
                                className="lg:w-1/2 w-full grid grid-cols-12 grid-rows-2 gap-4 h-[500px]"
                                initial="initial"
                                whileInView="whileInView"
                                viewport={{ once: true }}
                                variants={staggerContainer}
                            >
                                <motion.div variants={fadeInUp} className="col-span-8 row-span-2 relative rounded-3xl overflow-hidden shadow-2xl group border border-gray-100">
                                    <Image src="/images/team-large.jpg" layout="fill" objectFit="cover" className="group-hover:scale-105 transition duration-1000" alt="Anbi Team" />
                                    <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent"></div>
                                </motion.div>

                                <motion.div variants={fadeInUp} className="col-span-4 row-span-1 relative rounded-3xl overflow-hidden shadow-lg bg-red-500 flex flex-col items-center justify-center text-white p-4">
                                    <span className="text-4xl font-black">8+</span>
                                    <span className="text-[10px] font-bold uppercase tracking-widest text-center mt-1">Năm Phát Triển</span>
                                </motion.div>

                                <motion.div variants={fadeInUp} className="col-span-4 row-span-1 relative rounded-3xl overflow-hidden shadow-lg border-4 border-white">
                                    <Image src="/images/office.jpg" layout="fill" objectFit="cover" alt="Anbi Solution" />
                                </motion.div>
                            </motion.div>
                        </div>
                    </div>
                </section>

                {/* --- Section: Hệ Sinh Thái Giải Pháp --- */}
                <section className="py-24 bg-gray-50/50">
                    <div className="container mx-auto px-4">
                        <motion.div
                            initial={{ opacity: 0, y: 20 }}
                            whileInView={{ opacity: 1, y: 0 }}
                            viewport={{ once: true }}
                            className="text-center mb-16"
                        >
                            <h2 className="text-4xl md:text-5xl font-black text-gray-900 mb-4">
                                Giải Pháp <span className="text-orange-500 text-outline">Toàn Diện</span>
                            </h2>
                            <p className="text-gray-500 max-w-3xl mx-auto text-lg font-light leading-relaxed">
                                Chúng tôi đồng hành cùng doanh nghiệp trong mọi khía cạnh của cuộc cách mạng số, từ hạ tầng phần cứng đến các hệ thống quản trị chuyên sâu.
                            </p>
                        </motion.div>

                        <motion.div
                            variants={staggerContainer}
                            initial="initial"
                            whileInView="whileInView"
                            viewport={{ once: true }}
                            className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8"
                        >
                            {solutions.map((item, index) => (
                                <motion.div
                                    key={index}
                                    variants={fadeInUp}
                                    whileHover={{ y: -12, backgroundColor: "#fff" }}
                                    className="p-8 bg-white/50 backdrop-blur-sm rounded-[2rem] border border-gray-100 hover:shadow-2xl transition-all duration-300 group"
                                >
                                    <div className="w-16 h-16 bg-red-50 rounded-2xl flex items-center justify-center text-3xl mb-6 group-hover:bg-orange-500 group-hover:text-white transition-colors duration-300">
                                        {item.icon}
                                    </div>
                                    <h4 className="text-xl font-bold text-gray-900 mb-3 uppercase tracking-tight">
                                        {item.title}
                                    </h4>
                                    <p className="text-gray-500 text-sm leading-relaxed font-light">
                                        {item.desc}
                                    </p>
                                </motion.div>
                            ))}
                        </motion.div>
                    </div>
                </section>

                {/* --- Section Sứ Mệnh --- */}
                <section className="py-24">
                    <div className="container mx-auto px-4">
                        <motion.div
                            className="max-w-6xl mx-auto bg-gray-900 rounded-[3rem] shadow-2xl overflow-hidden flex flex-col md:flex-row"
                            initial={{ opacity: 0, y: 50 }}
                            whileInView={{ opacity: 1, y: 0 }}
                            viewport={{ once: true }}
                        >
                            <div className="md:w-1/2 p-12 md:p-20 flex flex-col justify-center">
                                <motion.h3
                                    className="text-3xl md:text-4xl font-bold text-white mb-6 leading-tight"
                                >
                                    SỨ MỆNH NÂNG TẦM <br />
                                    <span className="text-orange-500 uppercase">Doanh nghiệp Việt</span>
                                </motion.h3>
                                <motion.p
                                    className="text-gray-400 text-lg leading-relaxed font-light"
                                >
                                    Chúng tôi tin rằng công nghệ chỉ thực sự có giá trị khi nó giải quyết được nỗi đau thực tế. Tại Anbi, sứ mệnh của chúng tôi là mang những tiêu chuẩn công nghệ thế giới vào từng quy trình vận hành của bạn.
                                </motion.p>
                                <div className="mt-8 flex items-center gap-4 text-white/50 text-sm uppercase tracking-widest font-bold">
                                    <span className="w-12 h-px bg-red-500"></span>
                                    Công nghệ - Sáng tạo - Tử tế
                                </div>
                            </div>
                            <div className="md:w-1/2 relative min-h-[400px]">
                                <Image
                                    src="/images/mission-bottom.jpg"
                                    alt="Anbi Technology Mission"
                                    layout="fill"
                                    objectFit="cover"
                                    className="grayscale hover:grayscale-0 transition duration-700"
                                />
                            </div>
                        </motion.div>
                    </div>
                </section>
            </main>

            {/* Các section con */}
            <div className="bg-gray-50/30">
                {/* <OurTeam /> */}
                <div className="py-12"><FAQs /></div>
            </div>

            <Footer />
        </div>
    );
}

export default About;