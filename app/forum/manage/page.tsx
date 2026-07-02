'use client';
import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import dynamic from 'next/dynamic';
const ShopProductForm = dynamic(() => import('@/app/components/shop/ShopProductForm'), { ssr: false });
import { Store, Plus, Eye, RefreshCw } from 'lucide-react';
import NotifiMMO from '../../components/ui/forum/NotifiMMO';
import HeaderMMO from '../../components/ui/forum/HeaderMMO';
import ManageJobPostings from '@/app/components/manage/ManageJobPostings';
import EditJobModal from '@/app/components/manage/EditJobModal';
import JobPostingForm from '@/app/components/ui/forum/JobPostingForm';
import useFirebaseAuth from '@/app/hooks/useFirebaseAuth';

type JobType = 'full-time' | 'part-time' | 'internship' | 'other';
type JobCategory = 'seo' | 'ads' | 'development' | 'design' | 'marketing' | 'sales' | 'accounting' | 'hr' | 'support' | 'content' | 'video' | 'ecommerce' | 'business' | 'other';

interface JobDetail {
    _id: string;
    userId: string;
    companyName: string;
    companyLogo?: string;
    jobTitle: string;
    description: string;
    jobType: JobType;
    jobCategory: JobCategory;
    location: string;
    salaryFrom: string;
    salaryTo: string;
    salaryType: 'range' | 'agreement';
    hiringQuantity: number;
    qualification: string;
    requirements: string[];
    benefits: string;
    workingTime: string;
    displayDuration: number;
    expiryDate: string;
    agreeTerms: boolean;
    createdAt: string;
    updatedAt: string;
}

interface ShopProduct {
    id: string;
    name: string;
    price: string;
    image?: string;
    status: 'active' | 'inactive' | 'sold';
    createdAt: string;
    views: number;
    sales: number;
    videoUrl?: string;
}

function ManagePage() {
    const router = useRouter();
    const { user } = useFirebaseAuth();
    const [activeTab, setActiveTab] = useState<'jobs' | 'shop'>('shop');
    const [shopProducts, setShopProducts] = useState<ShopProduct[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [shopErrorMsg, setShopErrorMsg] = useState<string | null>(null);
    const [shopSuccessMsg, setShopSuccessMsg] = useState<string | null>(null);
    const [editingJob, setEditingJob] = useState<JobDetail | null>(null);
    const [showEditModal, setShowEditModal] = useState(false);
    const [showCreateJobModal, setShowCreateJobModal] = useState(false);
    const [showShopProductForm, setShowShopProductForm] = useState(false);
    const [creatingProduct, setCreatingProduct] = useState(false);

    useEffect(() => {
        if (!user?.uid) return;

        const fetchData = async () => {
            try {
                setLoading(true);
                setError(null);

                const shopRes = await fetch(`/api/shopmmo/products?userId=${user.uid}&limit=100`, { cache: 'no-store' });

                if (shopRes.ok) {
                    const shopData = await shopRes.json();
                    const raw = shopData.data as unknown;
                    if (Array.isArray(raw)) {
                        const toStr = (v: unknown) => (v == null ? '' : String(v));
                        const toNum = (v: unknown) => Number(v == null ? 0 : v);

                        const normalized: ShopProduct[] = raw.map((item) => {
                            const p = item as Record<string, unknown>;
                            const isActive = !!(p.isActive ?? p.active);
                            const status: 'active' | 'inactive' | 'sold' = isActive
                                ? 'active'
                                : (p.status === 'sold' ? 'sold' : 'inactive');

                            const images = p.images as unknown;
                            const firstImage = Array.isArray(images) && (images as unknown[]).length
                                ? String((images as unknown[])[0])
                                : (p.image ? toStr(p.image) : undefined);

                            return {
                                id: toStr(p._id ?? p.id ?? String(Math.random()).slice(2)),
                                name: toStr(p.name),
                                price: toStr(p.sellingPrice ?? p.price),
                                image: firstImage,
                                status,
                                createdAt: toStr(p.createdAt ?? new Date().toISOString()),
                                views: toNum(p.views),
                                sales: toNum(p.sold ?? p.sales),
                                videoUrl: p.videoUrl ? toStr(p.videoUrl) : undefined,
                            };
                        });

                        setShopProducts(normalized);
                    } else {
                        setShopProducts([]);
                    }
                }
            } catch (err) {
                setError(err instanceof Error ? err.message : 'Lỗi khi tải dữ liệu');
            } finally {
                setLoading(false);
            }
        };

        fetchData();
    }, [user?.uid]);

    const getStatusBadge = (status: string) => {
        const statusMap: Record<string, { bg: string; text: string; label: string }> = {
            active: { bg: 'bg-green-100', text: 'text-green-700', label: 'Đang hoạt động' }
        };
        const s = statusMap[status] || statusMap.active;
        return <span className={`inline-flex px-2 py-1 rounded-full text-xs font-medium ${s.bg} ${s.text}`}>{s.label}</span>;
    };

    return (
        <div className="min-h-screen bg-linear-to-b from-white to-orange-50/30">
            <NotifiMMO />
            <HeaderMMO />

            <main className="mx-auto max-w-6xl px-4 py-6 sm:px-6 lg:px-8">
                {/* Header */}
                <div className="mb-8">
                    <h1 className="text-3xl font-bold text-slate-900">Quản lý của bạn</h1>
                    <p className="mt-2 text-slate-600">Quản lý bài đăng tuyển dụng và cửa hàng của bạn</p>
                </div>

                {/* Tabs */}
                <div className="mb-6 flex gap-4 border-b border-slate-200">
                    {/* <button
                        onClick={() => setActiveTab('jobs')}
                        className={`flex items-center gap-2 px-4 py-3 font-semibold transition ${activeTab === 'jobs'
                            ? 'border-b-2 border-orange-500 text-orange-600'
                            : 'text-slate-600 hover:text-slate-900'
                            }`}
                    >
                        <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 13.255A23.931 23.931 0 0112 15a23.931 23.931 0 01-9-1.745M12 21h9m-9 0a9 9 0 01-9-9m9 0a9 9 0 019-9m0 0h-9" />
                        </svg>
                        Bài đăng tuyển dụng
                    </button> */}
                    <button
                        onClick={() => setActiveTab('shop')}
                        className={`flex items-center gap-2 px-4 py-3 font-semibold transition ${activeTab === 'shop'
                            ? 'border-b-2 border-orange-500 text-orange-600'
                            : 'text-slate-600 hover:text-slate-900'
                            }`}
                    >
                        <Store size={20} />
                        Quản lý cửa hàng của bạn
                    </button>
                </div>

                {error && (
                    <div className="mb-6 rounded-lg bg-red-50 p-4 text-red-700">
                        {error}
                    </div>
                )}

                {!user ? (
                    <div className="rounded-lg bg-blue-50 p-6 text-blue-700 text-center">
                        <p>Vui lòng đăng nhập để xem quản lý của bạn</p>
                    </div>
                ) : (
                    <>
                        {/* Jobs Tab */}
                        {/* {activeTab === 'jobs' && (
                            <>
                                <ManageJobPostings
                                    userId={user.uid}
                                    onCreateNew={() => {
                                        setShowCreateJobModal(true);
                                    }}
                                    onEdit={(job) => {
                                        setEditingJob(job);
                                        setShowEditModal(true);
                                    }}
                                />
                                {editingJob && (
                                    <EditJobModal
                                        isOpen={showEditModal}
                                        job={editingJob}
                                        onClose={() => {
                                            setShowEditModal(false);
                                            setEditingJob(null);
                                        }}
                                        onSubmit={async (formData) => {
                                            try {
                                                // Convert to FormData for API
                                                const fd = new FormData();
                                                fd.append('userId', user?.uid || '');
                                                fd.append('jobTitle', formData.jobTitle);
                                                fd.append('description', formData.description);
                                                fd.append('jobType', formData.jobType);
                                                fd.append('jobCategory', formData.jobCategory);
                                                fd.append('location', formData.location);
                                                fd.append('salaryFrom', formData.salaryFrom);
                                                fd.append('salaryTo', formData.salaryTo);
                                                fd.append('salaryType', formData.salaryType);
                                                fd.append('hiringQuantity', formData.hiringQuantity.toString());
                                                fd.append('qualification', formData.qualification);
                                                fd.append('requirements', JSON.stringify(formData.requirements));
                                                fd.append('benefits', formData.benefits);
                                                fd.append('workingTime', formData.workingTime);
                                                fd.append('displayDuration', formData.displayDuration.toString());
                                                fd.append('companyName', formData.companyName);

                                                // Append logo if provided
                                                if (formData.companyLogo) {
                                                    fd.append('companyLogo', formData.companyLogo);
                                                }

                                                const response = await fetch(
                                                    `/api/jobs/${editingJob._id}`,
                                                    {
                                                        method: 'PUT',
                                                        body: fd,
                                                    }
                                                );

                                                if (!response.ok) {
                                                    const errorData = await response.json();
                                                    throw new Error(
                                                        errorData.error || 'Không thể cập nhật bài đăng'
                                                    );
                                                }

                                                setShowEditModal(false);
                                                setEditingJob(null);
                                                window.location.reload();
                                            } catch (err) {
                                                throw err instanceof Error ? err : new Error('Có lỗi xảy ra');
                                            }
                                        }}
                                    />
                                )}
                                <JobPostingForm
                                    isOpen={showCreateJobModal}
                                    onClose={() => setShowCreateJobModal(false)}
                                    onSubmit={async (formData) => {
                                        try {
                                            // Create FormData for API
                                            const fd = new FormData();
                                            fd.append('userId', user?.uid || '');
                                            fd.append('companyName', formData.companyName);
                                            fd.append('jobTitle', formData.jobTitle);
                                            fd.append('description', formData.description);
                                            fd.append('jobType', formData.jobType);
                                            fd.append('jobCategory', formData.jobCategory);
                                            fd.append('location', formData.location);
                                            fd.append('salaryFrom', formData.salaryFrom);
                                            fd.append('salaryTo', formData.salaryTo);
                                            fd.append('salaryType', formData.salaryType);
                                            fd.append('hiringQuantity', formData.hiringQuantity.toString());
                                            fd.append('qualification', formData.qualification);
                                            fd.append('requirements', JSON.stringify(formData.requirements));
                                            fd.append('benefits', formData.benefits);
                                            fd.append('workingTime', formData.workingTime);
                                            fd.append('displayDuration', formData.displayDuration.toString());
                                            fd.append('expiryDate', formData.expiryDate);
                                            fd.append('agreeTerms', formData.agreeTerms.toString());

                                            // Append logo if provided
                                            if (formData.companyLogo) {
                                                fd.append('companyLogo', formData.companyLogo);
                                            }

                                            const response = await fetch('/api/jobs', {
                                                method: 'POST',
                                                body: fd,
                                            });

                                            if (!response.ok) {
                                                const errorData = await response.json();
                                                throw new Error(
                                                    errorData.error || 'Lỗi khi đăng tin tuyển dụng'
                                                );
                                            }

                                            setShowCreateJobModal(false);
                                            window.location.reload();
                                        } catch (err) {
                                            throw err instanceof Error ? err : new Error('Có lỗi xảy ra');
                                        }
                                    }}
                                />
                            </>
                        )} */}

                        {/* Shop Tab */}
                        {activeTab === 'shop' && (
                            <div className="space-y-4">
                                {/* Header với thống kê */}
                                <div className="flex items-center justify-between">
                                    <div>
                                        <h2 className="text-xl font-bold text-slate-900">
                                            Sản phẩm cửa hàng ({shopProducts.length})
                                        </h2>
                                        <div className="mt-2 flex gap-6 text-sm text-slate-600">
                                            <div className="flex items-center gap-2">
                                                <Eye size={16} className="text-slate-500" />
                                                <span>Tổng lượt xem: <span className="font-semibold text-slate-900">{shopProducts.reduce((sum, p) => sum + p.views, 0)}</span></span>
                                            </div>
                                        </div>
                                    </div>
                                    <div className="flex gap-2">
                                        <button
                                            onClick={async () => {
                                                if (!user?.uid) return;
                                                setLoading(true);
                                                try {
                                                    const shopRes = await fetch(`/api/shopmmo/products?userId=${user.uid}&limit=100`, { cache: 'no-store' });
                                                    if (shopRes.ok) {
                                                        const shopData = await shopRes.json();
                                                        const raw = shopData.data as unknown;
                                                        if (Array.isArray(raw)) {
                                                            const toStr = (v: unknown) => (v == null ? '' : String(v));
                                                            const toNum = (v: unknown) => Number(v == null ? 0 : v);
                                                            const normalized = raw.map((item) => {
                                                                const p = item as Record<string, unknown>;
                                                                const isActive = !!(p.isActive ?? p.active);
                                                                const status: 'active' | 'inactive' | 'sold' = isActive ? 'active' : (p.status === 'sold' ? 'sold' : 'inactive');
                                                                const images = p.images as unknown;
                                                                const firstImage = Array.isArray(images) && (images as unknown[]).length ? String((images as unknown[])[0]) : (p.image ? toStr(p.image) : undefined);
                                                                return {
                                                                    id: toStr(p._id ?? p.id ?? String(Math.random()).slice(2)),
                                                                    name: toStr(p.name),
                                                                    price: toStr(p.sellingPrice ?? p.price),
                                                                    image: firstImage,
                                                                    status,
                                                                    createdAt: toStr(p.createdAt ?? new Date().toISOString()),
                                                                    views: toNum(p.views),
                                                                    sales: toNum(p.sold ?? p.sales),
                                                                    videoUrl: p.videoUrl ? toStr(p.videoUrl) : undefined,
                                                                };
                                                            });
                                                            setShopProducts(normalized);
                                                        }
                                                    }
                                                } catch (err) {
                                                    console.error('Lỗi làm mới:', err);
                                                } finally {
                                                    setLoading(false);
                                                }
                                            }}
                                            className="flex items-center gap-2 rounded-lg bg-slate-200 px-4 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-300"
                                            title="Cập nhật dữ liệu mới nhất"
                                        >
                                            <RefreshCw size={16} />
                                            Làm mới
                                        </button>
                                        <button
                                            className="flex items-center gap-2 rounded-lg bg-orange-500 px-4 py-2 text-sm font-semibold text-white transition hover:bg-orange-600"
                                            onClick={() => { setShopErrorMsg(null); setShowShopProductForm(true); }}
                                        >
                                            <Plus size={18} />
                                            Thêm sản phẩm
                                        </button>
                                    </div>
                                </div>

                                {shopErrorMsg ? (
                                    <div className="mb-4 rounded-lg bg-red-50 p-3 text-red-700">{shopErrorMsg}</div>
                                ) : null}

                                {shopSuccessMsg ? (
                                    <div className="mb-4 rounded-lg bg-green-50 p-3 text-green-700 flex items-center gap-2">
                                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                                        </svg>
                                        {shopSuccessMsg}
                                    </div>
                                ) : null}

                                {loading ? (
                                    <div className="flex justify-center py-12">
                                        <div className="h-8 w-8 animate-spin rounded-full border-4 border-slate-300 border-t-orange-500"></div>
                                    </div>
                                ) : shopProducts.length === 0 ? (
                                    <div className="rounded-lg border-2 border-dashed border-slate-300 bg-slate-50 p-12 text-center">
                                        <Store size={48} className="mx-auto mb-4 text-slate-400" />
                                        <p className="text-slate-600">Bạn chưa có sản phẩm nào trong cửa hàng</p>
                                        <button
                                            className="mt-4 rounded-lg bg-orange-500 px-4 py-2 text-sm font-semibold text-white transition hover:bg-orange-600"
                                            onClick={() => setShowShopProductForm(true)}
                                        >
                                            Thêm sản phẩm mới
                                        </button>
                                    </div>
                                ) : (
                                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                                        {shopProducts.map((product) => (
                                            <div key={product.id} className="rounded-lg border border-slate-200 bg-white shadow-sm hover:shadow-md transition">
                                                {product.image && (
                                                    <div className="relative h-40 w-full overflow-hidden rounded-t-lg bg-slate-100">
                                                        {/* eslint-disable-next-line @next/next/no-img-element */}
                                                        <img
                                                            src={product.image}
                                                            alt={product.name}
                                                            className="h-full w-full object-cover"
                                                        />
                                                    </div>
                                                )}
                                                <div className="p-4">
                                                    <h3 className="font-semibold text-slate-900 line-clamp-2 mb-2">{product.name}</h3>
                                                    <p className="text-lg font-bold text-orange-600 mb-3">{product.price}</p>
                                                    <div className="mb-3 flex gap-2">
                                                        {getStatusBadge(product.status)}
                                                    </div>

                                                    {/* Thống kê lượt xem */}
                                                    <div className="mb-4 rounded-lg bg-slate-50 p-3">
                                                        <div className="flex items-center justify-between text-sm font-medium">
                                                            <div className="flex items-center gap-2 text-slate-700">
                                                                <Eye size={16} className="text-orange-500" />
                                                                <span>Lượt xem</span>
                                                            </div>
                                                            <span className="text-lg font-bold text-orange-600">{product.views}</span>
                                                        </div>
                                                    </div>

                                                    {product.videoUrl && (
                                                        <div className="mb-3">
                                                            <a href={product.videoUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-xs font-semibold text-orange-600 hover:text-orange-700 bg-orange-50 px-2 py-1 rounded">
                                                                🎥 Xem video
                                                            </a>
                                                        </div>
                                                    )}

                                                    <div className="flex gap-2">
                                                        <button
                                                            onClick={() => router.push(`/ShopMMO/product/${product.id}`)}
                                                            className="flex-1 flex items-center justify-center gap-1 rounded-lg border border-blue-300 py-2 text-xs font-medium text-blue-700 hover:bg-blue-50 transition"
                                                        >
                                                            Xem
                                                        </button>
                                                        <button
                                                            onClick={() => router.push(`/forum/manage/product/${product.id}/edit`)}
                                                            className="flex-1 flex items-center justify-center gap-1 rounded-lg border border-slate-300 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 transition"
                                                        >
                                                            Sửa
                                                        </button>
                                                        <button
                                                            onClick={async () => {
                                                                try {
                                                                    if (!confirm('Xóa sản phẩm này?')) return;
                                                                    const res = await fetch(`/api/shopmmo/products/${product.id}?userId=${user?.uid}`, {
                                                                        method: 'DELETE',
                                                                    });
                                                                    const body = await res.json().catch(() => ({}));
                                                                    if (res.ok) {
                                                                        setShopProducts((prev) => prev.filter((x) => x.id !== product.id));
                                                                    } else {
                                                                        alert(body?.error || 'Không thể xóa sản phẩm');
                                                                    }
                                                                } catch (err) {
                                                                    alert(err instanceof Error ? err.message : 'Lỗi mạng');
                                                                }
                                                            }}
                                                            className="flex-1 flex items-center justify-center gap-1 rounded-lg border border-red-300 py-2 text-xs font-medium text-red-700 hover:bg-red-50 transition"
                                                        >
                                                            Xóa
                                                        </button>
                                                    </div>
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                )}
                                {/* Form thêm sản phẩm mới */}
                                <ShopProductForm
                                    open={showShopProductForm}
                                    submitting={creatingProduct}
                                    onClose={() => { setShowShopProductForm(false); setCreatingProduct(false); }}
                                    onSubmit={async (data) => {
                                        if (creatingProduct) return; // ignore repeated submits
                                        setCreatingProduct(true);
                                        try {
                                            setShopErrorMsg(null);
                                            const fd = new FormData();
                                            fd.append('name', data.name || '');
                                            fd.append('description', data.description || '');
                                            fd.append('category', data.category || '');
                                            fd.append('price', data.price || '');
                                            if (data.videoUrl) fd.append('videoUrl', data.videoUrl);
                                            fd.append('userId', user?.uid || '');

                                            if (data.images && data.images.length) {
                                                data.images.forEach((f) => fd.append('images', f));
                                            }

                                            const res = await fetch('/api/shopmmo/products', {
                                                method: 'POST',
                                                body: fd,
                                            });
                                            const body = await res.json().catch(() => ({}));
                                            if (res.ok && (body.product || body.data)) {
                                                const p = body.product || body.data;
                                                const newProduct: ShopProduct = {
                                                    id: p._id || p.id || String(Math.random()).slice(2),
                                                    name: p.name || data.name,
                                                    price: p.sellingPrice || p.price || data.price,
                                                    image: Array.isArray(p.images) && p.images.length ? p.images[0] : undefined,
                                                    status: p.isActive ? 'active' : 'inactive',
                                                    createdAt: p.createdAt || new Date().toISOString(),
                                                    views: p.views || 0,
                                                    sales: p.sold || p.sales || 0,
                                                };
                                                setShopProducts((prev) => (prev.some((x) => x.id === newProduct.id) ? prev : [newProduct, ...prev]));
                                                setShowShopProductForm(false);
                                                setShopSuccessMsg('Sản phẩm của bạn đã được đăng thành công!');
                                                setShopErrorMsg(null);
                                                // Auto hide success message after 3 seconds
                                                setTimeout(() => {
                                                    setShopSuccessMsg(null);
                                                }, 3000);
                                            } else {
                                                const msg = body?.error || 'Không thể tạo sản phẩm';
                                                setShopErrorMsg(msg);
                                            }
                                        } catch (err) {
                                            setShopErrorMsg(err instanceof Error ? err.message : 'Lỗi mạng');
                                        } finally {
                                            setCreatingProduct(false);
                                        }
                                    }}
                                />
                            </div>
                        )}
                    </>
                )}
            </main>
        </div>
    );
}
export default ManagePage;