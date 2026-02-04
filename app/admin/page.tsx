
"use client";
import { useEffect } from "react";
import { useRouter } from "next/navigation";
import Sidebar from "../admin/components/ui/Sidebar";

export default function AdminPage() {
    const router = useRouter();

    useEffect(() => {
        // Kiểm tra nếu chưa đăng nhập, chuyển hướng
        if (typeof window !== "undefined") {
            const isLoggedIn = document.cookie.includes("admin_logged_in=true");
            if (!isLoggedIn) {
                router.push("/admin/login");
            }
        }
    }, [router]);

    return (
        <div>
            <Sidebar />
        </div>
    );
}