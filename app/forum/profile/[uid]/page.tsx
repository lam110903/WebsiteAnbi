'use client';

import { useEffect, useMemo, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import Image from 'next/image';
import { ArrowLeft, User as UserIcon, X, MessageCircle, Eye, Heart } from 'lucide-react';
import NotifiMMO from '../../../components/ui/forum/NotifiMMO';
import HeaderMMO from '../../../components/ui/forum/HeaderMMO';
import useFirebaseAuth from '../../../hooks/useFirebaseAuth';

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

interface ProductItem {
    _id: string;
    name: string;
    description?: string;
    images?: string[];
    sellingPrice?: number;
    price?: number;
    category?: string;
    isActive?: boolean;
    views?: number;
    createdAt?: string;
}

const stripHtml = (html: string) => html.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();

const formatRelativeTime = (value?: string) => {
    if (!value) return 'Không xác định';
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return 'Không xác định';

    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffMinutes = Math.floor(diffMs / (1000 * 60));
    const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
    // Dưới 60 phút - hiển thị phút
    if (diffMinutes < 60) {
        if (diffMinutes < 1) return 'Vừa xong';
        return `${diffMinutes} phút trước`;
    }

    // Từ 60 phút đến 24 giờ - hiển thị giờ
    if (diffHours < 24) {
        return `${diffHours} giờ trước`;
    }

    // Sau 24 giờ - hiển thị ngày tháng năm đầy đủ
    return date.toLocaleString('vi-VN', {
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
    });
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

const getCategoryName = (value?: string): string => {
    const categoryMap: Record<string, string> = {
        general: 'Mạng Xã hội',
        marketing: 'Digital Marketing',
        adsense: 'Google AdSense',
        software: 'Software & Tool',
        database: 'Database',
        game: 'Game',
        webdev: 'Website',
        mobile: 'App Mobile',
        ai: 'AI & Chatbot',
        ecommerce: 'Thương mại điện tử',
        content: 'Tài khoản số',
        seo: 'SEO',
        design: 'UI/UX',
        hosting: 'Hosting & Server',
        security: 'Bảo mật',
        MMO: 'MMO',
        other: 'Khác',
    };
    return categoryMap[value || ''] || value || '';
};

const getPrefixName = (value?: string): string => {
    const prefixMap: Record<string, string> = {
        guide: '[Hướng dẫn]',
        news: '[Tin tức]',
        knowledge: '[Kiến thức]',
        trade: '[Mua bán]',
        share: '[Chia sẻ]',
        warning: '[Cảnh báo]',
        question: '[Hỏi đáp]',
    };
    return prefixMap[value || ''] || value || '';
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
    const [products, setProducts] = useState<ProductItem[]>([]);
    const [resolvedUid, setResolvedUid] = useState<string | null>(null);
    const [accountName, setAccountName] = useState<string>('');
    const [selectedImage, setSelectedImage] = useState<{ postId: string; index: number } | null>(null);
    const [activeTab, setActiveTab] = useState<'posts' | 'products'>('posts');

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

                // First try a direct profile fetch using the decodedKey as uid.
                // This avoids fetching the full admin users list when the link already contains a uid.
                try {
                    const profileRes = await fetch(`/api/user/${decodedKey}/profile`, { cache: 'no-store' });
                    if (profileRes.ok) {
                        const profileData = await profileRes.json();
                        if (active && profileData?.profile) {
                            setResolvedUid(String(decodedKey));
                            const nameFallback = profileData.profile.displayName || profileData.profile.nickname || '';
                            setAccountName(String(nameFallback || '(Chưa đặt tên)'));
                            return;
                        }
                    }
                } catch (_e) {
                    // ignore and fallback to admin list lookup
                }

                // Fallback: fetch admin users list and try to match by id or name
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
                setAccountName(String(matchedUser.name || '(Chưa đặt tên)'));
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
                const [profileRes, postsRes, productsRes] = await Promise.all([
                    fetch(`/api/user/${resolvedUid}/profile`, { cache: 'no-store' }),
                    // Try optimized user-specific endpoint first, fallback to general
                    fetch(`/api/forum/posts?userId=${resolvedUid}&limit=100`, { cache: 'no-store' })
                        .then(res => res.ok ? res : fetch('/api/forum/posts?limit=100&category=all', { cache: 'no-store' })),
                    // Fetch products for this user
                    fetch(`/api/shopmmo/products?userId=${resolvedUid}`, { cache: 'no-store' })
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

                // Filter by user if endpoint doesn't support userId parameter
                const userPosts = allPosts.filter((post: ForumPostItem) => post.author?.uid === resolvedUid);

                // Get products data
                let userProducts: ProductItem[] = [];
                if (productsRes.ok) {
                    const productsData = await productsRes.json();
                    userProducts = Array.isArray(productsData.data) ? productsData.data : [];
                }

                if (!active) return;
                setProfile(profileData?.profile || null);
                setPosts(userPosts);
                setProducts(userProducts);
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

    // Chuẩn hoá URL avatar để tránh trường hợp URL không có protocol (e.g. //res.cloudinary.com/...)
    const normalizeAvatarUrl = (url?: string | null) => {
        if (!url) return '';
        try {
            const trimmed = String(url).trim();
            if (trimmed.startsWith('http://') || trimmed.startsWith('https://')) return encodeURI(trimmed);
            if (trimmed.startsWith('//')) return 'https:' + encodeURI(trimmed);
            // If it's a relative path, return as-is (Next will resolve from /public)
            return encodeURI(trimmed);
        } catch (_err) {
            return String(url);
        }
    };

    const avatarSrc = normalizeAvatarUrl(profile?.photoURL);

    const handleMessageClick = () => {
        if (resolvedUid) {
            router.push(`/forum/messages?to=${resolvedUid}`);
        }
    };

    const handleImageClick = (postId: string, index: number) => {
        setSelectedImage({ postId, index });
    };

    const getSelectedImageUrl = () => {
        if (!selectedImage) return null;
        const post = posts.find(p => p.id === selectedImage.postId);
        return post?.imageUrls?.[selectedImage.index] || null;
    };

    useEffect(() => {
        const onKeyDown = (event: KeyboardEvent) => {
            if (event.key === 'Escape' && selectedImage) {
                setSelectedImage(null);
            }
        };

        if (selectedImage) {
            window.addEventListener('keydown', onKeyDown);
        }
        return () => window.removeEventListener('keydown', onKeyDown);
    }, [selectedImage]);

    return (
        <div className="min-h-screen bg-linear-to-b from-white to-orange-50/30">
            <NotifiMMO />
            <HeaderMMO
                searchKeyword={searchKeyword}
                onSearchChange={setSearchKeyword}
                disableSearchNavigation
            />

            <main className="mx-auto max-w-5xl px-3 py-4 sm:px-4 sm:py-6">
                <button
                    type="button"
                    onClick={() => router.back()}
                    className="mb-3 inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs sm:text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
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
                    <div className="space-y-4 sm:space-y-6">
                        <section className="rounded-lg sm:rounded-xl border border-slate-200 bg-white p-3 sm:p-5 shadow-sm">
                            <h1 className="mb-3 text-lg sm:text-xl font-bold text-slate-900">Chi tiết trang cá nhân</h1>

                            {!isOwnProfile && resolvedUid && (
                                <div className="mb-3 flex justify-end">
                                    <button
                                        type="button"
                                        onClick={handleMessageClick}
                                        className="flex items-center gap-2 rounded-lg bg-orange-500 px-3 sm:px-4 py-1.5 sm:py-2 text-xs sm:text-sm font-semibold text-white transition hover:bg-orange-600"
                                    >
                                        <MessageCircle size={14} />
                                        <span className="inline xs:hidden">Nhắn tin</span>
                                    </button>
                                </div>
                            )}

                            <div className="flex flex-col gap-3 sm:gap-4">
                                <div className="flex gap-3 sm:gap-4">
                                    <div>
                                        {avatarSrc ? (
                                            <Image
                                                src={avatarSrc}
                                                alt={profile?.displayName || 'User'}
                                                width={80}
                                                height={80}
                                                quality={80}
                                                loading="lazy"
                                                className="h-16 w-16 sm:h-20 sm:w-20 rounded-full object-cover shrink-0"
                                            />
                                        ) : (
                                            <div className="flex h-16 w-16 sm:h-20 sm:w-20 items-center justify-center rounded-full bg-orange-100 text-orange-700 shrink-0">
                                                <UserIcon size={20} />
                                            </div>
                                        )}
                                        {/* debug output removed */}
                                    </div>

                                    <div className="grid flex-1 grid-cols-2 gap-2 sm:gap-3">
                                        <div>
                                            <p className="text-xs text-slate-500 line-clamp-1">Tên đăng nhập</p>
                                            <p className="text-xs sm:text-sm font-semibold text-slate-800 line-clamp-1">{accountName || profile?.displayName || profile?.nickname || '(Chưa đặt tên)'}</p>
                                        </div>
                                        <div>
                                            <p className="text-xs text-slate-500 line-clamp-1">Hạng</p>
                                            <p className="text-xs sm:text-sm font-semibold text-slate-800 line-clamp-1">{profile?.group || 'Member'}</p>
                                        </div>
                                        <div>
                                            <p className="text-xs text-slate-500 line-clamp-1">Biệt danh</p>
                                            <p className="text-xs sm:text-sm font-semibold text-slate-800 line-clamp-1">{profile?.nickname || '-'}</p>
                                        </div>
                                        <div>
                                            <p className="text-xs text-slate-500 line-clamp-1">Giới tính</p>
                                            <p className="text-xs sm:text-sm font-semibold text-slate-800 line-clamp-1">
                                                {profile?.gender ? (profile.gender === 'male' ? 'Nam' : profile.gender === 'female' ? 'Nữ' : 'Khác') : '-'}
                                            </p>
                                        </div>
                                    </div>
                                </div>
                            </div>

                            <div className={`mt-3 rounded-lg sm:rounded-xl border p-2.5 sm:p-3 ${trustPalette.wrapper}`}>
                                <div className="mb-1 flex items-center justify-between text-xs">
                                    <span className={`font-semibold text-xs ${trustPalette.text}`}>Mức độ uy tín</span>
                                    <span className={`font-bold text-xs ${trustPalette.text}`}>{trustLevel}%</span>
                                </div>
                                <div className={`h-1.5 w-full overflow-hidden rounded-full ${trustPalette.rail}`}>
                                    <div className={`h-full ${trustPalette.fill}`} style={{ width: `${trustLevel}%` }} />
                                </div>
                            </div>

                            <div className="mt-3 sm:mt-4">
                                <p className="text-xs text-slate-500 font-medium">Mô tả giới thiệu</p>
                                <p className="mt-1 text-xs sm:text-sm text-slate-700 line-clamp-2">{profile?.introduction || 'Chưa có mô tả giới thiệu.'}</p>
                            </div>

                            <div className="mt-3 sm:mt-4">
                                <p className="text-xs text-slate-500 font-medium">Kỹ năng</p>
                                {Array.isArray(profile?.skills) && profile.skills.length > 0 ? (
                                    <p className="mt-1 text-xs sm:text-sm text-slate-700">{profile.skills.join(' • ')}</p>
                                ) : (
                                    <p className="mt-1 text-xs sm:text-sm text-slate-700">Chưa có kỹ năng.</p>
                                )}
                            </div>
                        </section>

                        <section className="rounded-lg sm:rounded-xl border border-slate-200 bg-white p-3 sm:p-5 shadow-sm">
                            {/* Tab Navigation */}
                            <div className="mb-4 flex gap-2 border-b border-slate-200">
                                <button
                                    onClick={() => setActiveTab('posts')}
                                    className={`px-3 sm:px-4 py-2 text-sm sm:text-base font-semibold border-b-2 transition ${activeTab === 'posts'
                                        ? 'border-orange-500 text-orange-600'
                                        : 'border-transparent text-slate-600 hover:text-slate-900'
                                        }`}
                                >
                                    Bài viết ({posts.length})
                                </button>
                                <button
                                    onClick={() => setActiveTab('products')}
                                    className={`px-3 sm:px-4 py-2 text-sm sm:text-base font-semibold border-b-2 transition ${activeTab === 'products'
                                        ? 'border-orange-500 text-orange-600'
                                        : 'border-transparent text-slate-600 hover:text-slate-900'
                                        }`}
                                >
                                    Sản phẩm ({products.length})
                                </button>
                            </div>

                            {/* Posts Tab */}
                            {activeTab === 'posts' && (
                                <>
                                    {posts.length === 0 ? (
                                        <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50 p-4 text-base text-slate-600">
                                            Tài khoản này chưa có bài đăng nào.
                                        </div>
                                    ) : (
                                        <div className="space-y-3 sm:space-y-4">
                                            {posts.map((post) => (
                                                <article key={post.id} className="rounded-lg sm:rounded-xl border border-orange-100 bg-white p-3 sm:p-4 shadow-xs transition hover:-translate-y-0.5 hover:border-orange-200 hover:shadow-sm">
                                                    <div className="flex flex-col gap-2">
                                                        <div className="flex items-center justify-between gap-2">
                                                            <div className="flex flex-1 items-center gap-2 flex-wrap">
                                                                <h3 className="text-sm sm:text-base font-semibold text-slate-800 line-clamp-2">{post.title}</h3>
                                                                {post.prefix && (
                                                                    <span className="inline-flex items-center rounded-full bg-orange-50 px-2 py-0.5 text-xs font-medium text-orange-700 shrink-0">
                                                                        #{getPrefixName(post.prefix)}
                                                                    </span>
                                                                )}
                                                                {post.category && (
                                                                    <span className="inline-flex items-center rounded-full bg-amber-50 px-2 py-0.5 text-xs font-medium text-amber-700 shrink-0">
                                                                        #{getCategoryName(post.category)}
                                                                    </span>
                                                                )}
                                                            </div>
                                                            <span className="text-xs sm:text-sm text-slate-500 whitespace-nowrap shrink-0">{formatRelativeTime(post.createdAt)}</span>
                                                        </div>
                                                        <p className="line-clamp-3 text-sm sm:text-base text-slate-700 leading-relaxed">
                                                            {stripHtml(post.content) || 'Không có nội dung hiển thị.'}
                                                        </p>
                                                        <div className="flex items-center gap-3 sm:gap-4 text-sm text-slate-600">
                                                            <span className="flex items-center gap-1"><Heart size={14} /> {post.likes || 0}</span>
                                                            <span className="flex items-center gap-1"><MessageCircle size={14} /> {post.commentCount || 0}</span>
                                                        </div>
                                                    </div>
                                                    {post.imageUrls && post.imageUrls.length > 0 && (
                                                        <div className="mt-3 grid grid-cols-3 gap-1.5 sm:gap-2">
                                                            {post.imageUrls.slice(0, 3).map((url, index) => (
                                                                <div
                                                                    key={`${post.id}-thumb-${index}`}
                                                                    className="relative h-20 sm:h-24 w-full rounded-lg overflow-hidden cursor-pointer group"
                                                                    onClick={() => handleImageClick(post.id, index)}
                                                                >
                                                                    <Image
                                                                        src={url}
                                                                        alt={`${post.title}-${index + 1}`}
                                                                        fill
                                                                        sizes="(max-width: 768px) 60px, 80px"
                                                                        quality={70}
                                                                        loading="lazy"
                                                                        className="object-cover transition group-hover:opacity-80"
                                                                    />
                                                                </div>
                                                            ))}
                                                        </div>
                                                    )}
                                                    <div className="mt-3">
                                                        <Link
                                                            href={`/forum?postId=${post.id}`}
                                                            className="text-sm font-semibold text-orange-600 underline-offset-2 transition hover:text-orange-700 hover:underline"
                                                        >
                                                            Xem chi tiết →
                                                        </Link>
                                                    </div>
                                                </article>
                                            ))}
                                        </div>
                                    )}
                                </>
                            )}

                            {/* Products Tab */}
                            {activeTab === 'products' && (
                                <>
                                    {products.length === 0 ? (
                                        <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50 p-4 text-base text-slate-600">
                                            Tài khoản này chưa có sản phẩm nào.
                                        </div>
                                    ) : (
                                        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2 sm:gap-3">
                                            {products.map((product) => (
                                                <Link
                                                    key={product._id}
                                                    href={`/ShopMMO/product/${product._id}`}
                                                    className="rounded-lg overflow-hidden border border-orange-100 hover:border-orange-300 bg-white hover:shadow-md transition group"
                                                >
                                                    <div className="relative aspect-square overflow-hidden bg-slate-100">
                                                        {product.images && product.images.length > 0 ? (
                                                            <Image
                                                                src={product.images[0]}
                                                                alt={product.name}
                                                                fill
                                                                sizes="(max-width: 768px) 100vw, 50vw"
                                                                quality={70}
                                                                loading="lazy"
                                                                className="object-cover group-hover:scale-105 transition"
                                                            />
                                                        ) : (
                                                            <div className="h-full flex items-center justify-center text-slate-300">
                                                                <span>Không có ảnh</span>
                                                            </div>
                                                        )}
                                                        <div className="absolute top-1 right-1 bg-orange-500 text-white px-1 py-0.5 rounded text-xs font-medium flex items-center gap-0.5">
                                                            <Eye size={12} /> {product.views || 0}
                                                        </div>
                                                    </div>
                                                    <div className="p-2 space-y-1">
                                                        <h3 className="font-semibold text-xs text-slate-800 line-clamp-1 group-hover:text-orange-600">
                                                            {product.name}
                                                        </h3>
                                                        {product.category && (
                                                            <p className="text-xs text-slate-500">{product.category}</p>
                                                        )}
                                                        <p className="font-bold text-orange-600 text-xs">
                                                            {new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(
                                                                product.sellingPrice ?? product.price ?? 0
                                                            )}
                                                        </p>
                                                    </div>
                                                </Link>
                                            ))}
                                        </div>
                                    )}
                                </>
                            )}
                        </section>
                    </div>
                )}
            </main>

            {selectedImage && getSelectedImageUrl() && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4" onClick={() => setSelectedImage(null)}>
                    <div className="relative max-h-[90vh] max-w-4xl" onClick={(e) => e.stopPropagation()}>
                        <Image
                            src={getSelectedImageUrl()!}
                            alt="Enlarged preview"
                            fill
                            quality={85}
                            sizes="(max-width: 768px) 100vw, 1024px"
                            className="max-h-[90vh] w-auto rounded-lg object-contain"
                        />
                        <button
                            type="button"
                            onClick={() => setSelectedImage(null)}
                            className="absolute right-2 top-2 rounded-full bg-black/50 p-2 text-white transition hover:bg-black/70"
                            aria-label="Đóng xem ảnh"
                        >
                            <X size={20} />
                        </button>
                    </div>
                </div>
            )}
        </div>
    );
}
