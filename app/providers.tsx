"use client";
// @ts-expect-error - SessionProvider types not loading correctly in Turbopack, verified package is installed
import { SessionProvider } from "next-auth/react";
import { WishlistProvider } from "./hooks/WishlistContext";
import CookieBanner from "./components/ui/CookieBanner";
import { SWRConfig } from "swr";
import ProductDetailNavigationLoader from "./components/ui/sanphamso/ProductDetailNavigationLoader";

export default function Providers({
    children
}: {
    children: React.ReactNode;
}) {
    return (
        <SessionProvider>
            <SWRConfig value={{ dedupingInterval: 60_000, refreshWhenHidden: false, revalidateOnFocus: true }}>
                <WishlistProvider>
                    {children}
                    <CookieBanner />
                    <ProductDetailNavigationLoader />
                </WishlistProvider>
            </SWRConfig>
        </SessionProvider>
    );
}
