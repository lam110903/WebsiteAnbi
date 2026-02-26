"use client";
// @ts-expect-error - SessionProvider types not loading correctly in Turbopack, verified package is installed
import { SessionProvider } from "next-auth/react";
import { WishlistProvider } from "./hooks/WishlistContext";
import CookieBanner from "./components/ui/CookieBanner";

export default function Providers({
    children
}: {
    children: React.ReactNode;
}) {
    return (
        <SessionProvider>
            <WishlistProvider>
                {children}
                <CookieBanner />
            </WishlistProvider>
        </SessionProvider>
    );
}
