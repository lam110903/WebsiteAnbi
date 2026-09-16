import dynamic from "next/dynamic";
import Header from "../components/layout/Header";
import Banner from "../components/ui/Banner";
import Footer from "../components/layout/Footer";
import FeatureSection from "../components/ui/FeatureSection";
import CategorySection from "../components/ui/CategorySection";
import ViewTracker from "@/app/components/ui/ViewTracker";
import MMOnb from "@/app/components/ui/MMOnb";

const PriceQuote = dynamic(() => import("../components/ui/PriceQuote"));
const LogoTicker = dynamic(() => import("../components/ui/LogoTicker"));
const SideWebsite = dynamic(() => import("../components/ui/SideWebsite"));
const StatsCounter = dynamic(() => import("../components/ui/StatsCounter"));
const TestimonialCarousel = dynamic(() => import("../components/ui/Testimonials"));
const Webcontact = dynamic(() => import("../components/ui/Webcontact"));
const Blogs = dynamic(() => import("../components/ui/Blogs"));
const LuckyWheelButton = dynamic(() => import("../components/layout/Lucky"));
const ZaloPage = dynamic(() => import("../components/ui/zalo/page"));

export default function Home() {
    return (
        <>
            <Header />

            {/* Banner thường hiện ngay lập tức nên không cần hiệu ứng cuộn quá mạnh */}
            <Banner />

            <main className="overflow-hidden"> {/* Tránh bị scroll ngang do animation */}

                <div className="mt-4">
                    <FeatureSection />
                </div>
                <MMOnb />
                <PriceQuote />

                {/* <CategorySection /> */}

                {/* <LogoTicker /> */}

                <SideWebsite />

                <StatsCounter />

                <TestimonialCarousel />

                <Webcontact />

                <Blogs />
                <LuckyWheelButton />
                <ZaloPage />

            </main>

            <Footer />
            <ViewTracker />
        </>
    );
}
