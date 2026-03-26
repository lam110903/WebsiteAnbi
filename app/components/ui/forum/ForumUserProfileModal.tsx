'use client';

import { useEffect, useMemo, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { ArrowLeft, User as UserIcon } from 'lucide-react';
import NotifiMMO from '../../../components/ui/forum/NotifiMMO';
import HeaderMMO from '../../../components/ui/forum/HeaderMMO';
import useFirebaseAuth from '../../../hooks/useFirebaseAuth';
import { MessageCircle } from 'lucide-react';

interface ProfileData {
    displayName?: string;
    nickname?: string;
    introduction?: string;
    skills?: string[];
    gender?: string;
    group?: string;
    trustLevel?: number;
    photoURL?: string;
}

interface ForumPostItem {
    id: string;
    title: string;
    content: string;
    category?: string;
    prefix?: string;
    imageUrls?: string[];
    createdAt?: string;
    likes?: number;
    commentCount?: number;
    author?: {
        uid?: string;
        name?: string;
    };
}

const stripHtml = (html: string) => html.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();

const formatDateTime = (value?: string) => {
    if (!value) return 'Không xác định';
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return 'Không xác định';
    return date.toLocaleString('vi-VN');
};

const getTrustPalette = (trustLevel: number) => {
    if (trustLevel < 50) {
        return {
            wrapper: 'border-red-200 bg-red-50/70',
            text: 'text-red-700',
            rail: 'bg-red-100',
            fill: 'bg-red-500',
        };
    }

    if (trustLevel <= 60) {
        return {
            wrapper: 'border-amber-200 bg-amber-50/70',
            text: 'text-amber-700',
            rail: 'bg-amber-100',
            fill: 'bg-amber-500',
        };
    }

    return {
        wrapper: 'border-emerald-100 bg-emerald-50/70',
        text: 'text-emerald-700',
        rail: 'bg-emerald-100',
        fill: 'bg-emerald-500',
    };
};

export default function ForumUserProfilePage() {
    const params = useParams<{ uid: string }>();
    const router = useRouter();
    const { user } = useFirebaseAuth();
    const profileKey = params?.uid;

    const [searchKeyword, setSearchKeyword] = useState('');
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [profile, setProfile] = useState<ProfileData | null>(null);
    const [posts, setPosts] = useState<ForumPostItem[]>([]);
    const [resolvedUid, setResolvedUid] = useState<string | null>(null);
    const [accountName, setAccountName] = useState<string>('');

    const normalizeAccountName = (value: string) =>
        value
            .normalize('NFD')
            .replace(/[\u0300-\u036f]/g, '')
            .toLowerCase()
            .trim()
            .replace(/\s+/g, '-');

    useEffect(() => {
        if (!profileKey) return;

        let active = true;
        const resolveUid = async () => {
            try {
                const decodedKey = decodeURIComponent(profileKey);
                const usersRes = await fetch('/api/admin/users/list', { cache: 'no-store' });
                if (!usersRes.ok) {
                    throw new Error('Không thể tra cứu tài khoản');
                }

                const usersData = await usersRes.json();
                const users = Array.isArray(usersData.users) ? usersData.users : [];
                const normalizedKey = normalizeAccountName(decodedKey);

                const matchedUser = users.find((user: { id?: string; name?: string }) => {
                    const name = String(user.name || '');
                    return (
                        user.id === decodedKey ||
                        name === decodedKey ||
                        normalizeAccountName(name) === normalizedKey
                    );
                });

                if (!active) return;

                if (!matchedUser?.id) {
                    setError('Không tìm thấy tài khoản người dùng.');
                    setLoading(false);
                    return;
                }

                setResolvedUid(String(matchedUser.id));
                setAccountName(String(matchedUser.name || ''));
            } catch (resolveError) {
                if (!active) return;
                setError(resolveError instanceof Error ? resolveError.message : 'Không thể tra cứu tài khoản');
                setLoading(false);
            }
        };

        void resolveUid();

        return () => {
            active = false;
        };
    }, [profileKey]);

    useEffect(() => {
        if (!resolvedUid) return;

        let active = true;
        const loadData = async () => {
            setLoading(true);
            setError(null);

            try {
                const [profileRes, postsRes] = await Promise.all([
                    fetch(`/api/user/${resolvedUid}/profile`, { cache: 'no-store' }),
                    fetch('/api/forum/posts?limit=100&category=all', { cache: 'no-store' }),
                ]);

                if (!profileRes.ok) {
                    throw new Error('Không thể tải thông tin người dùng');
                }

                if (!postsRes.ok) {
                    throw new Error('Không thể tải danh sách bài viết');
                }

                const profileData = await profileRes.json();
                const postsData = await postsRes.json();
                const allPosts = Array.isArray(postsData.data) ? postsData.data : [];
                const userPosts = allPosts.filter((post: ForumPostItem) => post.author?.uid === resolvedUid);

                if (!active) return;
                setProfile(profileData?.profile || null);
                setPosts(userPosts);
            } catch (fetchError) {
                if (!active) return;
                setError(fetchError instanceof Error ? fetchError.message : 'Không thể tải dữ liệu hồ sơ');
            } finally {
                if (active) {
                    setLoading(false);
                }
            }
        };

        void loadData();

        return () => {
            active = false;
        };
    }, [resolvedUid]);

    const trustLevel = typeof profile?.trustLevel === 'number' ? profile.trustLevel : 100;
    const trustPalette = useMemo(() => getTrustPalette(trustLevel), [trustLevel]);
    const isOwnProfile = Boolean(user?.uid && resolvedUid && user.uid === resolvedUid);

    const handleMessageClick = () => {
        window.alert('Tính năng nhắn tin đang phát triển');
    };

    return (
        <div className="min-h-screen bg-linear-to-b from-white to-orange-50/30">
            <NotifiMMO />
            <HeaderMMO
                searchKeyword={searchKeyword}
                onSearchChange={setSearchKeyword}
                disableSearchNavigation
            />

            <main className="mx-auto max-w-5xl px-4 py-6">
                <button
                    type="button"
                    onClick={() => router.back()}
                    className="mb-4 inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
                >
                    <ArrowLeft size={16} />
                    Quay lại forum
                </button>

                {loading && (
                    <div className="rounded-xl border border-slate-200 bg-white p-6 text-center text-sm text-slate-600">
                        Đang tải thông tin hồ sơ...
                    </div>
                )}

                {!loading && error && (
                    <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
                        {error}
                    </div>
                )}

                {!loading && !error && (
                    <div className="space-y-6">
                        <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
                            <h1 className="mb-4 text-xl font-bold text-slate-900">Chi tiết trang cá nhân</h1>

                            {!isOwnProfile && resolvedUid && (
                                <div className="mb-4 flex justify-end">
                                    <button
                                        type="button"
                                        onClick={handleMessageClick}
                                        className="flex items-center gap-2 rounded-lg bg-orange-500 px-4 py-2 text-sm font-semibold text-white transition hover:bg-orange-600"
                                    >
                                        <MessageCircle size={16} />
                                        Nhắn tin
                                    </button>

                                </div>
                            )}

                            <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
                                <div>
                                    {profile?.photoURL ? (
                                        // eslint-disable-next-line @next/next/no-img-element
                                        <img
                                            src={profile.photoURL}
                                            alt={profile.displayName || 'User'}
                                            className="h-20 w-20 rounded-full object-cover"
                                        />
                                    ) : (
                                        <div className="flex h-20 w-20 items-center justify-center rounded-full bg-orange-100 text-orange-700">
                                            <UserIcon size={26} />
                                        </div>
                                    )}
                                </div>

                                <div className="grid flex-1 grid-cols-1 gap-3 sm:grid-cols-2">
                                    <div>
                                        <p className="text-xs text-slate-500">Tên đăng nhập</p>
                                        <p className="text-sm font-semibold text-slate-800">{accountName || profile?.displayName || '-'}</p>
                                    </div>
                                    <div>
                                        <p className="text-xs text-slate-500">Nhóm khách hàng</p>
                                        <p className="text-sm font-semibold text-slate-800">{profile?.group || 'Member'}</p>
                                    </div>
                                    <div>
                                        <p className="text-xs text-slate-500">Biệt danh</p>
                                        <p className="text-sm font-semibold text-slate-800">{profile?.nickname || '-'}</p>
                                    </div>
                                    <div>
                                        <p className="text-xs text-slate-500">Giới tính</p>
                                        <p className="text-sm font-semibold text-slate-800">
                                            {profile?.gender ? (profile.gender === 'male' ? 'Nam' : profile.gender === 'female' ? 'Nữ' : 'Khác') : '-'}
                                        </p>
                                    </div>
                                </div>
                            </div>

                            <div className={`mt-4 rounded-xl border p-3 ${trustPalette.wrapper}`}>
                                <div className="mb-1 flex items-center justify-between text-xs">
                                    <span className={`font-semibold ${trustPalette.text}`}>Mức độ uy tín</span>
                                    <span className={`font-bold ${trustPalette.text}`}>{trustLevel}%</span>
                                </div>
                                <div className={`h-2 w-full overflow-hidden rounded-full ${trustPalette.rail}`}>
                                    <div className={`h-full ${trustPalette.fill}`} style={{ width: `${trustLevel}%` }} />
                                </div>
                            </div>

                            <div className="mt-4">
                                <p className="text-xs text-slate-500">Mô tả giới thiệu</p>
                                <p className="mt-1 text-sm text-slate-700">{profile?.introduction || 'Chưa có mô tả giới thiệu.'}</p>
                            </div>

                            <div className="mt-4">
                                <p className="text-xs text-slate-500">Kỹ năng</p>
                                {Array.isArray(profile?.skills) && profile.skills.length > 0 ? (
                                    <p className="mt-1 text-sm text-slate-700">{profile.skills.join(' • ')}</p>
                                ) : (
                                    <p className="mt-1 text-sm text-slate-700">Chưa có kỹ năng.</p>
                                )}
                            </div>
                        </section>

                        <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
                            <h2 className="mb-3 text-base font-bold text-slate-900">Tất cả bài post ({posts.length})</h2>
                            {posts.length === 0 ? (
                                <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50 p-4 text-sm text-slate-600">
                                    Tài khoản này chưa có bài đăng nào.
                                </div>
                            ) : (
                                <div className="space-y-3">
                                    {posts.map((post) => (
                                        <article key={post.id} className="rounded-xl border border-slate-200 bg-white p-4">
                                            <div className="flex flex-wrap items-start justify-between gap-2">
                                                <h3 className="text-sm font-semibold text-slate-800">{post.title}</h3>
                                                <span className="text-xs text-slate-500">{formatDateTime(post.createdAt)}</span>
                                            </div>
                                            <p className="mt-2 line-clamp-3 text-sm text-slate-700">
                                                {stripHtml(post.content) || 'Không có nội dung hiển thị.'}
                                            </p>
                                            <div className="mt-2 flex items-center gap-3 text-xs text-slate-600">
                                                <span>{post.likes || 0} lượt thích</span>
                                                <span>{post.commentCount || 0} bình luận</span>
                                            </div>
                                            {post.imageUrls && post.imageUrls.length > 0 && (
                                                <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-3">
                                                    {post.imageUrls.slice(0, 3).map((url, index) => (
                                                        // eslint-disable-next-line @next/next/no-img-element
                                                        <img
                                                            key={`${post.id}-thumb-${index}`}
                                                            src={url}
                                                            alt={`${post.title}-${index + 1}`}
                                                            className="h-20 w-full rounded-lg object-cover"
                                                        />
                                                    ))}
                                                </div>
                                            )}
                                            <div className="mt-3">
                                                <Link
                                                    href={`/forum?postId=${post.id}`}
                                                    className="text-xs font-semibold text-orange-700 transition hover:text-orange-800"
                                                >
                                                    Xem bài viết
                                                </Link>
                                            </div>
                                        </article>
                                    ))}
                                </div>
                            )}
                        </section>
                    </div>
                )}
            </main>
        </div>
    );
}
