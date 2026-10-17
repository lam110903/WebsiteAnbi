import Link from "next/link";
import Image from "next/image";
import type { Metadata } from "next";
import {
    BriefcaseBusiness,
    Check,
    Clock,
    GraduationCap,
    LayoutTemplate,
    MessagesSquare,
    PackageCheck,
    Pencil,
    PenTool,
    Plus,
    Megaphone,
} from "lucide-react";
import Header from "@/app/components/layout/Header";
import Footer from "@/app/components/layout/Footer";
import MessengerWidget from "@/app/components/ui/messenger/page";
import SlideSamples from "./SlideSamples";
import Webcontact from "@/app/components/ui/Webcontact";

/* ---------- SEO: sửa domain và đường dẫn trang ở đây ---------- */
const SITE_URL = "https://anbi.vn"; // TODO: đổi thành domain thật
const PAGE_PATH = "/thiet-ke-slide"; // TODO: đổi thành đường dẫn thật của trang này
const PAGE_URL = `${SITE_URL}${PAGE_PATH}`;
const OG_IMAGE = `${SITE_URL}/slide.png`;

const TITLE = "Dịch vụ thiết kế slide PowerPoint chuyên nghiệp, 5.000đ/slide | Anbi";
const DESCRIPTION =
    "Thiết kế slide thuyết trình cho doanh nghiệp, học tập, sự kiện và bán hàng. Giá 5.000đ/slide, nhận file trong ngày, chỉnh sửa miễn phí. Làm trên PowerPoint, Canva, Google Slides.";

export const metadata: Metadata = {
    title: TITLE,
    description: DESCRIPTION,
    keywords: [
        "thiết kế slide",
        "dịch vụ làm slide",
        "làm PowerPoint thuê",
        "thiết kế slide thuyết trình",
        "làm slide giá rẻ",
        "thiết kế slide 5000đ",
    ],
    alternates: { canonical: PAGE_URL },
    openGraph: {
        type: "website",
        locale: "vi_VN",
        url: PAGE_URL,
        siteName: "Anbi",
        title: TITLE,
        description: DESCRIPTION,
        images: [{ url: OG_IMAGE, width: 1200, height: 630, alt: "Dịch vụ thiết kế slide Anbi, 5.000đ mỗi slide" }],
    },
    twitter: { card: "summary_large_image", title: TITLE, description: DESCRIPTION, images: [OG_IMAGE] },
    robots: { index: true, follow: true },
};

/* ---------- Nội dung ---------- */
const PRICE_PER_SLIDE = 5000;
const formatVnd = (n: number) => `${n.toLocaleString("vi-VN")}đ`;
const quantities = [10, 20, 30, 50, 100];

const slideTypes = [
    {
        icon: BriefcaseBusiness,
        title: "Slide doanh nghiệp",
        description: "Hồ sơ năng lực, giới thiệu công ty, kế hoạch kinh doanh và báo cáo gửi đối tác.",
        image: "/slide 5.png",
        imageAlt: "Mẫu slide hồ sơ năng lực doanh nghiệp do Anbi thiết kế",
    },
    {
        icon: GraduationCap,
        title: "Slide học tập",
        description: "Bài thuyết trình, đồ án, luận văn và tài liệu đào tạo, bố cục rõ ràng, dễ theo dõi.",
        image: "/Slide 6.png",
        imageAlt: "Mẫu slide thuyết trình đồ án với nội dung trực quan",
    },
    {
        icon: Megaphone,
        title: "Slide sự kiện và bán hàng",
        description: "Giới thiệu sản phẩm, pitching gọi vốn, kịch bản sự kiện với hình ảnh thu hút.",
        image: "/slide 7.png",
        imageAlt: "Mẫu slide quảng bá sản phẩm và dịch vụ màu sắc nổi bật",
    },
];

const priceBenefits = [
    { icon: Clock, title: "Nhận file trong ngày", text: "Gửi đủ nội dung, nhận bản hoàn chỉnh ngay trong ngày." },
    { icon: Pencil, title: "Chỉnh sửa miễn phí", text: "Sửa theo góp ý của bạn đến khi hài lòng, không tính thêm." },
    { icon: Check, title: "Giá niêm yết là giá cuối", text: "Không phụ phí ẩn, không phát sinh sau khi chốt đơn." },
];

const processSteps = [
    { icon: MessagesSquare, title: "Trao đổi nhu cầu", text: "Bạn gửi nội dung, mục tiêu và đối tượng người xem." },
    { icon: LayoutTemplate, title: "Đề xuất phong cách", text: "Anbi chọn bố cục, màu sắc và phong cách phù hợp thương hiệu." },
    { icon: PenTool, title: "Thiết kế và chỉnh sửa", text: "Thiết kế slide, nhận góp ý và chỉnh sửa theo thống nhất." },
    { icon: PackageCheck, title: "Bàn giao file", text: "Nhận file PowerPoint kèm bản PDF, mở lên là dùng được." },
];

const tools = [
    {
        name: "PowerPoint",
        logo: "https://commons.wikimedia.org/wiki/Special:FilePath/Microsoft_Office_PowerPoint_(2019%E2%80%93present).svg",
    },
    { name: "Google Slides", logo: "https://cdn.simpleicons.org/googleslides" },
    { name: "Canva", logo: "https://freepnglogo.com/images/all_img/1691829322canva-app-logo-png.png" },
    { name: "Figma", logo: "https://cdn.simpleicons.org/figma" },
    { name: "Keynote", logo: "https://logowik.com/content/uploads/images/apple-keynote.jpg" },
    { name: "Prezi", logo: "https://cdn.simpleicons.org/prezi" },
];

const formats = [".PPTX", ".PPT", ".PDF", ".KEY", ".ODP", "Google Slides", "Ảnh PNG / JPG"];

const faqs = [
    {
        q: "Giá thiết kế slide tại Anbi là bao nhiêu?",
        a: `Giá cố định ${formatVnd(PRICE_PER_SLIDE)} cho mỗi slide, áp dụng cho mọi chủ đề và mọi số lượng. Ví dụ 10 slide là ${formatVnd(10 * PRICE_PER_SLIDE)}, 30 slide là ${formatVnd(30 * PRICE_PER_SLIDE)}.`,
    },
    {
        q: "Bao lâu tôi nhận được file slide?",
        a: "Anbi hoàn thành trong ngày sau khi nhận đủ nội dung. Với số lượng slide rất lớn, chúng tôi sẽ báo thời gian cụ thể khi trao đổi.",
    },
    {
        q: "Tôi có được chỉnh sửa slide sau khi nhận không?",
        a: "Có. Chỉnh sửa theo yêu cầu hoàn toàn miễn phí, không giới hạn trong phạm vi nội dung đã thống nhất.",
    },
    {
        q: "Anbi bàn giao slide ở định dạng nào?",
        a: "Mặc định là file PowerPoint (.PPTX) kèm bản PDF. Anbi cũng bàn giao dạng PPT, KEY, ODP, Google Slides hoặc ảnh PNG/JPG nếu bạn cần.",
    },
    {
        q: "Tôi chưa có sẵn nội dung, Anbi có hỗ trợ không?",
        a: "Bạn chỉ cần gửi ý chính hoặc tài liệu gốc, Anbi sẽ giúp sắp xếp thông tin thành bố cục slide mạch lạc. Hãy trao đổi nhu cầu để được tư vấn cụ thể.",
    },
    {
        q: "Anbi làm slide trên phần mềm nào?",
        a: "PowerPoint, Google Slides, Canva, Figma, Keynote và Prezi. Bạn quen công cụ nào, Anbi làm trên công cụ đó.",
    },
];

/* ---------- Dữ liệu có cấu trúc (JSON-LD) ---------- */
const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
        {
            "@type": "Service",
            "@id": `${PAGE_URL}#service`,
            name: "Dịch vụ thiết kế slide thuyết trình",
            serviceType: "Thiết kế slide PowerPoint",
            description: DESCRIPTION,
            url: PAGE_URL,
            image: OG_IMAGE,
            areaServed: { "@type": "Country", name: "Việt Nam" },
            provider: { "@type": "Organization", name: "Anbi", url: SITE_URL },
            offers: {
                "@type": "Offer",
                price: PRICE_PER_SLIDE,
                priceCurrency: "VND",
                availability: "https://schema.org/InStock",
                url: PAGE_URL,
                description: "Giá cho mỗi slide, nhận file trong ngày, chỉnh sửa miễn phí.",
            },
        },
        {
            "@type": "FAQPage",
            mainEntity: faqs.map(({ q, a }) => ({
                "@type": "Question",
                name: q,
                acceptedAnswer: { "@type": "Answer", text: a },
            })),
        },
        {
            "@type": "BreadcrumbList",
            itemListElement: [
                { "@type": "ListItem", position: 1, name: "Trang chủ", item: SITE_URL },
                { "@type": "ListItem", position: 2, name: "Thiết kế slide", item: PAGE_URL },
            ],
        },
    ],
};

const bannerImages = [
    { src: "/slide 4.png", alt: "Mẫu thiết kế slide sáng tạo, giá từ 5.000đ mỗi slide" },
    { src: "/slide.png", alt: "Banner dịch vụ thiết kế slide chuyên nghiệp của Anbi" },
    { src: "/slide 4.png", alt: "" },
    { src: "/slide 7.png", alt: "" },
];

export default function DesignSlidePage() {
    return (
        <>
            <script
                type="application/ld+json"
                dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
            />
            <Header />
            <main className="min-h-screen bg-white text-stone-900">
                {/* ---------- Hero ---------- */}
                <section className="border-b border-stone-200 bg-stone-50">
                    <div className="mx-auto grid max-w-7xl items-center gap-12 px-4 py-16 md:px-8 lg:grid-cols-[1.05fr_1fr] lg:py-24">
                        <div>
                            <nav aria-label="Breadcrumb" className="mb-6 text-sm text-stone-500">
                                <Link href="/" className="hover:text-orange-700">Trang chủ</Link>
                                <span className="mx-2" aria-hidden="true">/</span>
                                <span className="text-stone-700">Thiết kế slide</span>
                            </nav>
                            <h1 className="text-4xl font-extrabold leading-[1.1] tracking-tight md:text-6xl">
                                Thiết kế slide thuyết trình, nhận file trong ngày
                            </h1>
                            <p className="mt-6 max-w-xl text-lg leading-relaxed text-stone-600">
                                Gửi cho Anbi nội dung thô, bạn sẽ nhận lại bài thuyết trình bố cục gọn, đúng màu thương hiệu
                                và sẵn sàng đứng lên trình bày. Giá đồng nhất cho mọi chủ đề.
                            </p>

                            <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-4">
                                <div className="flex items-baseline gap-2 border-l-4 border-orange-600 pl-4">
                                    <span className="text-4xl font-black text-orange-600 md:text-5xl">
                                        {formatVnd(PRICE_PER_SLIDE)}
                                    </span>
                                    <span className="text-stone-600">mỗi slide</span>
                                </div>
                                <ul className="space-y-1 text-sm text-stone-700">
                                    <li className="flex items-center gap-2"><Check size={16} className="text-green-700" aria-hidden="true" />Chỉnh sửa miễn phí</li>
                                    <li className="flex items-center gap-2"><Check size={16} className="text-green-700" aria-hidden="true" />Không phụ phí ẩn</li>
                                </ul>
                            </div>

                            <div className="mt-9 flex flex-wrap gap-3">
                                <a
                                    href="#lien-he-bao-gia"
                                    className="inline-flex items-center rounded-lg bg-orange-600 px-6 py-3.5 font-semibold text-white transition-colors hover:bg-orange-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-orange-600"
                                >
                                    Nhận báo giá cho bài của bạn
                                </a>
                                <a
                                    href="#bang-gia"
                                    className="inline-flex items-center rounded-lg border border-stone-300 bg-white px-6 py-3.5 font-semibold text-stone-800 transition-colors hover:border-stone-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-orange-600"
                                >
                                    Xem bảng giá
                                </a>
                            </div>
                        </div>

                        <div className="design-slide-banner relative mx-auto aspect-video w-full max-w-xl overflow-hidden rounded-xl border border-stone-200 bg-white shadow-xl">
                            <div className="design-slide-banner-track flex h-full w-[400%]">
                                {bannerImages.map(({ src, alt }, index) => (
                                    <div
                                        key={`${src}-${index}`}
                                        className="relative h-full w-1/4 shrink-0"
                                        aria-hidden={index >= 2}
                                    >
                                        <Image
                                            src={src}
                                            alt={alt}
                                            fill
                                            priority={index === 0}
                                            sizes="(max-width: 1024px) 100vw, 50vw"
                                            className="object-cover"
                                        />
                                    </div>
                                ))}
                            </div>
                        </div>
                    </div>
                </section>

                {/* ---------- Loại slide ---------- */}
                <section className="mx-auto max-w-7xl px-4 py-20 md:px-8">
                    <div className="mb-12 max-w-2xl">
                        <h2 className="text-3xl font-bold tracking-tight md:text-4xl">
                            Mỗi bài thuyết trình có một mục tiêu riêng
                        </h2>
                        <p className="mt-4 leading-relaxed text-stone-600">
                            Anbi giúp sắp xếp thông tin và chọn cách thể hiện phù hợp với người sẽ xem slide của bạn.
                        </p>
                    </div>
                    <div className="grid gap-8 md:grid-cols-3">
                        {slideTypes.map(({ icon: Icon, title, description, image, imageAlt }) => (
                            <article key={title}>
                                <div className="relative aspect-video overflow-hidden rounded-lg border border-stone-200 bg-stone-100">
                                    <Image
                                        src={image}
                                        alt={imageAlt}
                                        fill
                                        sizes="(max-width: 768px) 100vw, 33vw"
                                        className="object-cover"
                                    />
                                </div>
                                <div className="mt-5 flex items-center gap-2.5">
                                    <Icon size={20} className="text-orange-600" aria-hidden="true" />
                                    <h3 className="text-xl font-bold">{title}</h3>
                                </div>
                                <p className="mt-2 leading-relaxed text-stone-600">{description}</p>
                            </article>
                        ))}
                    </div>
                </section>

                <SlideSamples />

                {/* ---------- Bảng giá ---------- */}
                <section id="bang-gia" className="scroll-mt-20 border-y border-stone-200 bg-stone-50">
                    <div className="mx-auto max-w-5xl px-4 py-20 md:px-8">
                        <div className="mb-10 max-w-2xl">
                            <h2 className="text-3xl font-bold tracking-tight md:text-4xl">
                                Bảng giá thiết kế slide: {formatVnd(PRICE_PER_SLIDE)} mỗi slide
                            </h2>
                            <p className="mt-4 leading-relaxed text-stone-600">
                                Một mức giá cho mọi chủ đề. Tổng tiền bằng số slide nhân {formatVnd(PRICE_PER_SLIDE)}.
                            </p>
                        </div>

                        <div className="overflow-hidden rounded-xl border border-stone-200 bg-white">
                            <div className="overflow-x-auto">
                                <table className="w-full text-left">
                                    <caption className="sr-only">
                                        Bảng giá thiết kế slide theo số lượng, kèm thời gian hoàn thành và chính sách chỉnh sửa
                                    </caption>
                                    <thead>
                                        <tr className="bg-stone-900 text-sm text-white">
                                            <th scope="col" className="px-5 py-4 font-semibold md:px-8">Số lượng</th>
                                            <th scope="col" className="px-5 py-4 font-semibold">Đơn giá</th>
                                            <th scope="col" className="hidden px-5 py-4 font-semibold md:table-cell">Hoàn thành</th>
                                            <th scope="col" className="hidden px-5 py-4 font-semibold md:table-cell">Chỉnh sửa</th>
                                            <th scope="col" className="px-5 py-4 text-right font-semibold md:px-8">Thành tiền</th>
                                        </tr>
                                    </thead>
                                    <tbody className="text-stone-700">
                                        {quantities.map((qty) => (
                                            <tr key={qty} className="border-b border-stone-100 last:border-0 hover:bg-orange-50/50">
                                                <th scope="row" className="whitespace-nowrap px-5 py-5 text-lg font-bold text-stone-900 md:px-8">
                                                    {qty} slide
                                                </th>
                                                <td className="whitespace-nowrap px-5 py-5">{formatVnd(PRICE_PER_SLIDE)}</td>
                                                <td className="hidden px-5 py-5 md:table-cell">
                                                    <span className="inline-flex items-center gap-2">
                                                        <Clock size={16} className="text-orange-600" aria-hidden="true" />
                                                        Trong ngày
                                                    </span>
                                                </td>
                                                <td className="hidden px-5 py-5 md:table-cell">
                                                    <span className="inline-flex items-center gap-2 font-medium text-green-700">
                                                        <Check size={16} aria-hidden="true" />
                                                        Miễn phí
                                                    </span>
                                                </td>
                                                <td className="whitespace-nowrap px-5 py-5 text-right text-xl font-extrabold text-orange-600 md:px-8">
                                                    {formatVnd(qty * PRICE_PER_SLIDE)}
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                            <p className="border-t border-stone-200 bg-orange-50 px-5 py-4 text-sm text-stone-700 md:px-8">
                                Số lượng khác cũng tính {formatVnd(PRICE_PER_SLIDE)} mỗi slide. Giá đã gồm bố cục, phối màu theo thương hiệu và bàn giao file PowerPoint kèm bản PDF.
                            </p>
                        </div>

                        <ul className="mt-10 grid gap-8 md:grid-cols-3">
                            {priceBenefits.map(({ icon: Icon, title, text }) => (
                                <li key={title} className="flex gap-4">
                                    <Icon size={22} className="mt-0.5 shrink-0 text-orange-600" aria-hidden="true" />
                                    <div>
                                        <h3 className="font-bold">{title}</h3>
                                        <p className="mt-1 text-sm leading-relaxed text-stone-600">{text}</p>
                                    </div>
                                </li>
                            ))}
                        </ul>
                    </div>
                </section>

                {/* ---------- Quy trình ---------- */}
                <section id="quy-trinh" className="scroll-mt-20">
                    <div className="mx-auto max-w-7xl px-4 py-20 md:px-8">
                        <div className="mb-12 max-w-2xl">
                            <h2 className="text-3xl font-bold tracking-tight md:text-4xl">
                                Quy trình làm slide gồm 4 bước
                            </h2>
                            <p className="mt-4 leading-relaxed text-stone-600">
                                Từng bước đều được trao đổi với bạn, để file cuối cùng đúng mục tiêu trình bày.
                            </p>
                        </div>

                        <ol className="grid gap-px overflow-hidden rounded-xl border border-stone-200 bg-stone-200 sm:grid-cols-2 xl:grid-cols-4">
                            {processSteps.map(({ icon: Icon, title, text }, index) => (
                                <li key={title} className="bg-white p-7">
                                    <div className="mb-6 flex items-center justify-between">
                                        <span className="flex h-12 w-12 items-center justify-center rounded-full bg-orange-600 text-xl font-black text-white">
                                            {index + 1}
                                        </span>
                                        <Icon size={24} className="text-stone-400" aria-hidden="true" />
                                    </div>
                                    <h3 className="mb-2 text-lg font-bold">{title}</h3>
                                    <p className="text-sm leading-relaxed text-stone-600">{text}</p>
                                </li>
                            ))}
                        </ol>
                    </div>
                </section>

                {/* ---------- Công cụ và định dạng ---------- */}
                <section id="cong-cu" className="scroll-mt-20 border-y border-stone-200 bg-stone-50">
                    <div className="mx-auto max-w-6xl px-4 py-20 md:px-8">
                        <div className="mb-10 max-w-2xl">
                            <h2 className="text-3xl font-bold tracking-tight md:text-4xl">
                                Làm trên công cụ bạn đang dùng
                            </h2>
                            <p className="mt-4 leading-relaxed text-stone-600">
                                Anbi thiết kế ngay trên phần mềm bạn quen và bàn giao đúng định dạng bạn cần.
                            </p>
                        </div>

                        <ul className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
                            {tools.map(({ name, logo }) => (
                                <li
                                    key={name}
                                    className="flex flex-col items-center gap-3 rounded-lg border border-stone-200 bg-white px-4 py-6 text-center"
                                >
                                    {/* eslint-disable-next-line @next/next/no-img-element */}
                                    <img
                                        src={logo}
                                        alt={`Logo ${name}`}
                                        width={48}
                                        height={48}
                                        loading="lazy"
                                        className="h-12 w-12 object-contain"
                                    />
                                    <span className="font-semibold text-stone-800">{name}</span>
                                </li>
                            ))}
                        </ul>

                        <div className="mt-8 rounded-lg border border-stone-200 bg-white p-6 md:p-8">
                            <h3 className="font-bold">Định dạng bàn giao</h3>
                            <ul className="mt-4 flex flex-wrap gap-2">
                                {formats.map((format, index) => (
                                    <li
                                        key={format}
                                        className={`rounded-md px-4 py-1.5 text-sm font-semibold ${index === 0
                                            ? "bg-orange-600 text-white"
                                            : "border border-stone-300 text-stone-700"
                                            }`}
                                    >
                                        {format}
                                    </li>
                                ))}
                            </ul>
                            <p className="mt-4 text-sm text-stone-500">
                                Không thấy công cụ hoặc định dạng của bạn? Liên hệ Anbi, chúng tôi sẽ làm theo yêu cầu.
                            </p>
                        </div>
                    </div>
                </section>

                {/* ---------- Câu hỏi thường gặp ---------- */}
                <section id="hoi-dap" className="scroll-mt-20">
                    <div className="mx-auto max-w-3xl px-4 py-20 md:px-8">
                        <h2 className="mb-8 text-3xl font-bold tracking-tight md:text-4xl">
                            Câu hỏi thường gặp về dịch vụ thiết kế slide
                        </h2>
                        <div className="divide-y divide-stone-200 border-y border-stone-200">
                            {faqs.map(({ q, a }) => (
                                <details key={q} className="group py-5">
                                    <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-lg font-semibold marker:hidden [&::-webkit-details-marker]:hidden">
                                        {q}
                                        <Plus
                                            size={20}
                                            className="shrink-0 text-orange-600 transition-transform group-open:rotate-45"
                                            aria-hidden="true"
                                        />
                                    </summary>
                                    <p className="mt-3 leading-relaxed text-stone-600">{a}</p>
                                </details>
                            ))}
                        </div>
                    </div>
                </section>

                <section id="lien-he-bao-gia" className="scroll-mt-20 px-4 pb-20 md:px-8">
                    <Webcontact />
                </section>
            </main>
            <MessengerWidget />
            <Footer />
        </>
    );
}