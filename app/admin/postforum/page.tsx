"use client";
import React, { useEffect, useState } from "react";
import { auth } from "@/app/lib/firebase";

import ForumPostList from "@/app/components/ui/forum/ForumPostList";

interface Post {
    id: string;
    title: string;
    content: string;
    category?: string;
    prefix?: string;
    imageUrls?: string[];
    author: {
        uid?: string;
        name: string;
        avatar?: string;
        badge?: string;
    };
    createdAt: Date;
    likes: number;
    comments: number;
    liked?: boolean;
}

export default function AdminPostForumPage() {
    const [posts, setPosts] = useState<Post[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [search, setSearch] = useState("");

    useEffect(() => {
        const fetchPosts = async () => {
            setLoading(true);
            setError(null);
            try {
                const res = await fetch("/api/forum/posts?limit=50");
                const data = await res.json();
                if (data && Array.isArray(data.data)) {
                    setPosts(data.data.map((p: Record<string, unknown>) => ({
                        ...p,
                        id: (p.id as string) || (p._id as string) || (p.docId as string),
                        createdAt: new Date(p.createdAt as string),
                    })));
                } else {
                    setPosts([]);
                }
            } catch {
                setError("Không thể tải danh sách bài viết");
            } finally {
                setLoading(false);
            }
        };
        fetchPosts();
    }, []);

    const filteredPosts = search.trim()
        ? posts.filter((post) => post.title.toLowerCase().includes(search.trim().toLowerCase()))
        : posts;

    // Hiện thông báo đơn giản bằng alert, có thể thay bằng toast UI nếu có
    const showToast = (msg: string) => {
        if (typeof window !== 'undefined') alert(msg);
    };

    const handleDelete = async (postId: string) => {
        const reason = window.prompt('Nhập lý do xóa bài viết (bắt buộc):');
        if (!reason || !reason.trim()) {
            showToast('Bạn phải nhập lý do xóa!');
            return;
        }
        if (!window.confirm('Bạn có chắc muốn xóa bài viết này?')) return;
        try {
            setLoading(true);
            setError(null);
            // Lấy token Firebase của admin hiện tại
            const user = auth.currentUser;
            if (!user) throw new Error('Bạn chưa đăng nhập.');
            const token = await user.getIdToken();
            const res = await fetch(`/api/forum/posts?id=${postId}`, {
                method: 'DELETE',
                headers: {
                    Authorization: `Bearer ${token}`,
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({ reason }),
            });
            const data = await res.json();
            if (!res.ok) throw new Error(data.error || 'Xóa thất bại');
            setPosts((prev) => prev.filter((p) => p.id !== postId));
            showToast('Đã xóa bài viết thành công!');
        } catch (err) {
            if (err instanceof Error) {
                setError(err.message || 'Xóa thất bại');
            } else {
                setError('Xóa thất bại');
            }
            showToast('Xóa bài viết thất bại!');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="min-h-screen bg-slate-50">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
                <div className="mb-8">
                    <h1 className="text-3xl font-bold text-slate-900">Quản lý Bài viết Forum</h1>
                    <p className="text-slate-600 mt-2">Xem, quản lý và xóa tất cả bài viết forum trên hệ thống</p>
                </div>
                <div className="mb-6 flex items-center gap-2">
                    <input
                        type="text"
                        className="w-full max-w-md rounded-lg border border-slate-300 px-4 py-2 text-base focus:border-blue-500 focus:outline-none"
                        placeholder="Tìm kiếm theo tiêu đề..."
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                    />
                </div>
                {loading ? (
                    <div>Đang tải...</div>
                ) : error ? (
                    <div className="text-red-600">{error}</div>
                ) : (
                    <ForumPostList posts={filteredPosts} onDelete={handleDelete} adminMode />
                )}
            </div>
        </div>
    );
}