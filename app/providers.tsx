"use client";
// @ts-expect-error - SessionProvider types not loading correctly in Turbopack, verified package is installed
import { SessionProvider } from "next-auth/react";

export default function Providers({ 
    children
}: { 
    children: React.ReactNode;
}) {
    return <SessionProvider>{children}</SessionProvider>;
}
