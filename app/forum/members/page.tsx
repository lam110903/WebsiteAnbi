'use client';

import { useEffect, useState, useMemo } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { Search, Users, ArrowRight, User, Crown, Award, Zap, BookOpen, Package } from 'lucide-react';
import NotifiMMO from '../../components/ui/forum/NotifiMMO';
import HeaderMMO from '../../components/ui/forum/HeaderMMO';
import useFirebaseAuth from '../../hooks/useFirebaseAuth';

interface Member {
    id: string;
    name: string;
    email?: string;
    avatar?: string;
    photoURL?: string;
    group?: string;
    trustLevel?: number;
    createdAt?: string;
    postCount?: number;
    productCount?: number;
}

export default function MembersPage() {
    const { user } = useFirebaseAuth();
    const [members, setMembers] = useState<Member[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [memberSearch, setMemberSearch] = useState('');
    const [groupFilter, setGroupFilter] = useState('all');
    const [trustFilter, setTrustFilter] = useState('all');
    const [displayLimit, setDisplayLimit] = useState(30);

    // Function để load members data
    const loadMembers = async () => {
        setLoading(true);
        setError(null);

        try {
            const response = await fetch(`/api/admin/users/list-with-counts?t=${Date.now()}`, { cache: 'no-store' });

            if (response.ok) {
                const data = await response.json();
                const userList: Member[] = Array.isArray(data.users) ? data.users : [];
                setMembers(userList);
            } else {
                const fallbackRes = await fetch(`/api/admin/users/list?t=${Date.now()}`, { cache: 'no-store' });
                if (!fallbackRes.ok) {
                    throw new Error('Không thể tải danh sách thành viên');
                }

                const data = await fallbackRes.json();
                const userList: Member[] = Array.isArray(data.users)
                    ? data.users.map((u: Member) => ({ ...u, postCount: 0, productCount: 0 }))
                    : [];
                setMembers(userList);
            }
        } catch (fetchError) {
            setError(fetchError instanceof Error ? fetchError.message : 'Có lỗi xảy ra');
        } finally {
            setLoading(false);
        }
    };

    // Initial load
    useEffect(() => {
        loadMembers();
    }, []);

    // Listen for displayNameUpdated event from account page
    useEffect(() => {
        const handleDisplayNameUpdated = (event: Event) => {
            const customEvent = event as CustomEvent;
            const { displayName, uid } = customEvent.detail;
            console.log('📢 displayNameUpdated event received in members page:', { displayName, uid });

            // Update state directly for instant feedback
            setMembers(prev => prev.map(m =>
                m.id === uid ? { ...m, name: displayName } : m
            ));

            console.log('✅ Member name updated to:', displayName);

            // Also reload from API after a short delay to ensure fresh data from server
            setTimeout(async () => {
                try {
                    const response = await fetch(`/api/admin/users/list-with-counts?t=${Date.now()}`, { cache: 'no-store' });
                    if (response.ok) {
                        const data = await response.json();
                        const userList: Member[] = Array.isArray(data.users) ? data.users : [];
                        setMembers(userList);
                        console.log('🔄 Members list reloaded from server');
                    }
                } catch (error) {
                    console.error('Error reloading members:', error);
                }
            }, 500);
        };

        window.addEventListener('displayNameUpdated', handleDisplayNameUpdated as EventListener);
        console.log('📝 Event listener added for displayNameUpdated in members page');

        return () => window.removeEventListener('displayNameUpdated', handleDisplayNameUpdated as EventListener);
    }, []);

    const groupOptions = useMemo(() => {
        const unique = new Set(
            members.map((m) => (m.group || 'Thành viên').trim()).filter(Boolean)
        );
        return Array.from(unique).sort((a, b) => a.localeCompare(b, 'vi'));
    }, [members]);

    const filteredMembers = useMemo(() => {
        const keyword = memberSearch.trim().toLowerCase();

        return members.filter((m) => {
            // Skip current user
            if (user?.uid && m.id === user.uid) return false;

            const trust = Math.max(0, Math.min(100, m.trustLevel ?? 0));
            const group = (m.group || 'Thành viên').trim();

            const matchesKeyword =
                !keyword ||
                m.name?.toLowerCase().includes(keyword) ||
                m.email?.toLowerCase().includes(keyword);

            const matchesGroup = groupFilter === 'all' || group === groupFilter;

            const matchesTrust =
                trustFilter === 'all' ||
                (trustFilter === 'green' && trust === 100) ||
                (trustFilter === 'yellow' && trust >= 60 && trust < 100) ||
                (trustFilter === 'red' && trust < 50);

            return matchesKeyword && matchesGroup && matchesTrust;
        });
    }, [members, memberSearch, groupFilter, trustFilter, user?.uid]);

    // Display only limited members with pagination
    const displayedMembers = useMemo(() => filteredMembers.slice(0, displayLimit), [filteredMembers, displayLimit]);

    const getTrustBarClass = (trust: number) => {
        if (trust >= 100) return 'bg-emerald-500';
        if (trust < 50) return 'bg-red-500';
        return 'bg-amber-400';
    };

    const getRankIcon = (group?: string) => {
        const normalizedGroup = (group || '').toLowerCase().trim();
        if (normalizedGroup.includes('vip')) return <Crown size={16} className="text-yellow-500" />;
        if (normalizedGroup.includes('plus')) return <Award size={16} className="text-blue-500" />;
        if (normalizedGroup.includes('admin') || normalizedGroup.includes('moderator')) return <Zap size={14} className="text-purple-500" />;
        if (normalizedGroup.includes('award') || normalizedGroup.includes('expert')) return <Award size={14} className="text-amber-500" />;
        return null;
    };

    return (
        <>
            <NotifiMMO />
            <HeaderMMO />
            <div className="mx-auto max-w-5xl px-3 sm:px-4 py-6">
                <div className="mb-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                    <div>
                        <h1 className="text-2xl sm:text-4xl font-bold text-slate-900">Thành viên</h1>
                        <p className="mt-2 text-slate-600">Tổng cộng: <strong>{members.length - (user?.uid ? 1 : 0)}</strong> thành viên</p>
                    </div>
                </div>

                {/* My Profile Section */}
                {user?.uid && (
                    <Link
                        href={`/forum/profile/${user.uid}`}
                        className="mb-6 inline-flex items-center gap-2 rounded-lg border border-orange-300 bg-orange-100 px-3 py-2 text-sm font-medium text-orange-700 transition hover:border-orange-500 hover:bg-orange-200"
                    >
                        <User size={14} />
                        <span>Trang cá nhân của bạn</span>
                        <ArrowRight size={14} />
                    </Link>
                )}

                {/* Search input */}
                <div className="mb-6 flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 shadow-sm sm:px-4">
                    <Search className="h-5 w-5 text-slate-400" />
                    <input
                        type="text"
                        placeholder="Tìm kiếm thành viên..."
                        value={memberSearch}
                        onChange={(e) => setMemberSearch(e.target.value)}
                        className="w-full bg-transparent outline-none text-sm sm:text-base"
                    />
                </div>

                <div className="mb-6 grid grid-cols-1 gap-2 sm:grid-cols-2">
                    <div className="rounded-lg border border-slate-200 bg-white px-3 py-2 shadow-sm sm:px-4">
                        <label className="mb-1 block text-xs font-medium text-slate-500">Lọc theo hạng</label>
                        <select
                            value={groupFilter}
                            onChange={(e) => setGroupFilter(e.target.value)}
                            className="w-full bg-transparent text-sm outline-none sm:text-base"
                        >
                            <option value="all">Tất cả hạng</option>
                            {groupOptions.map((group) => (
                                <option key={group} value={group}>
                                    {group}
                                </option>
                            ))}
                        </select>
                    </div>

                    <div className="rounded-lg border border-slate-200 bg-white px-3 py-2 shadow-sm sm:px-4">
                        <label className="mb-1 block text-xs font-medium text-slate-500">Lọc theo uy tín</label>
                        <select
                            value={trustFilter}
                            onChange={(e) => setTrustFilter(e.target.value)}
                            className="w-full bg-transparent text-sm outline-none sm:text-base"
                        >
                            <option value="all">Tất cả mức uy tín</option>
                            <option value="green">Uy tín (100%)</option>
                            <option value="yellow">Cảnh báo (60% - 99%)</option>
                            <option value="red">Nguy cơ (dưới 50%)</option>
                        </select>
                    </div>
                </div>

                {loading ? (
                    <div className="flex justify-center py-12">
                        <div className="h-8 w-8 animate-spin rounded-full border-4 border-slate-300 border-t-orange-500"></div>
                    </div>
                ) : error ? (
                    <div className="rounded-lg bg-red-50 p-4 text-red-700">{error}</div>
                ) : filteredMembers.length === 0 ? (
                    <div className="rounded-lg bg-slate-50 p-8 text-center text-slate-600">
                        <Users className="mx-auto h-12 w-12 text-slate-400 mb-2" />
                        <p>Không có thành viên nào được tìm thấy</p>
                    </div>
                ) : (
                    <>
                        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                            {displayedMembers.map((member) => (
                                <Link
                                    key={member.id}
                                    href={`/forum/profile/${member.id}`}
                                    className="rounded-lg border border-slate-200 bg-white p-3 sm:p-4 transition hover:border-orange-300 hover:shadow-md relative"
                                >
                                    {getRankIcon(member.group) && (
                                        <div className="absolute top-3 right-3 sm:top-4 sm:right-4">
                                            {getRankIcon(member.group)}
                                        </div>
                                    )}
                                    <div className="flex items-start gap-3">
                                        <div className="shrink-0">
                                            {member.avatar ? (
                                                <Image
                                                    src={member.avatar}
                                                    alt={member.name}
                                                    width={48}
                                                    height={48}
                                                    quality={75}
                                                    loading="lazy"
                                                    className="h-12 w-12 rounded-full object-cover"
                                                />
                                            ) : (
                                                <div className="h-12 w-12 rounded-full bg-linear-to-br from-orange-400 to-orange-600 flex items-center justify-center text-white font-bold text-sm">
                                                    {member.name?.charAt(0)?.toUpperCase()}
                                                </div>
                                            )}
                                        </div>
                                        <div className="flex-1 min-w-0">
                                            <h3 className="font-medium text-slate-900 truncate">{member.name}</h3>
                                            <div className="mt-2 flex flex-col gap-1.5">
                                                <span className="inline-flex items-center gap-1 rounded-full bg-orange-100 px-2 py-1 text-xs font-medium text-orange-700 w-fit">
                                                    {member.group || 'Thành viên'}
                                                </span>
                                                <span className="flex items-center gap-1 text-sm text-slate-600">
                                                    <BookOpen size={14} /> {member.postCount || 0} bài viết
                                                </span>
                                                <span className="flex items-center gap-1 text-sm text-slate-600">
                                                    <Package size={14} /> {member.productCount || 0} sản phẩm
                                                </span>
                                            </div>
                                            <div className="mt-2">
                                                <div className="mb-1 flex items-center justify-between text-xs font-medium text-slate-600">
                                                    <span>Mức độ uy tín</span>
                                                    <span>{Math.max(0, Math.min(100, member.trustLevel ?? 0))}%</span>
                                                </div>
                                                <div className="h-2 w-full overflow-hidden rounded-full bg-slate-200">
                                                    <div
                                                        className={`h-full rounded-full transition-all ${getTrustBarClass(Math.max(0, Math.min(100, member.trustLevel ?? 0)))}`}
                                                        style={{ width: `${Math.max(0, Math.min(100, member.trustLevel ?? 0))}%` }}
                                                    />
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                </Link>
                            ))}
                        </div>

                        {displayedMembers.length > 0 && displayedMembers.length < filteredMembers.length && (
                            <button
                                onClick={() => setDisplayLimit(prev => prev + 30)}
                                className="mt-6 w-full rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
                            >
                                Tải thêm ({filteredMembers.length - displayLimit} thành viên còn lại)
                            </button>
                        )}
                    </>
                )}
            </div>
        </>
    );
}
