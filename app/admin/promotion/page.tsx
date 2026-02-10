'use client';
import React, { useState, useEffect } from 'react';
import { Flame, Loader } from 'lucide-react';
import Image from 'next/image';

interface Manufacturer {
    _id?: string;
    name: string;
    country?: string;
}

interface Product {
    _id: string;
    name: string;
    slug?: string;
    price?: number;
    sellingPrice?: number;
    originalPrice?: number;
    discount?: number;
    image?: string;
    isOnSale?: boolean;
    isSale?: boolean;
    isDiscount?: boolean;
    rating?: number;
    reviews?: number;
    stock?: number;
    sold?: number;
    manufacturer?: string | Manufacturer;
}

interface Promotion {
    _id: string;
    name: string;
    price: number;
    image: string;
    productIds: string[] | Product[];
    active: boolean;
    createdAt: string;
    updatedAt: string;
}

function PromotionPage() {
    const [products, setProducts] = useState<Product[]>([]);
    const [allProducts, setAllProducts] = useState<Product[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [selectedProducts, setSelectedProducts] = useState<Set<string>>(new Set());

    // Promotions list
    const [promotions, setPromotions] = useState<Promotion[]>([]);
    const [loadingPromotions, setLoadingPromotions] = useState(false);

    // Header configuration
    const [headerConfig, setHeaderConfig] = useState({ badge: 'Ưu đãi hot', title: 'Sản phẩm khuyến mãi' });
    const [editingHeader, setEditingHeader] = useState(false);
    const [headerFormData, setHeaderFormData] = useState({ badge: 'Ưu đãi hot', title: 'Sản phẩm khuyến mãi' });
    const [savingHeader, setSavingHeader] = useState(false);

    // Promotion creation/editing
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [editingPromoId, setEditingPromoId] = useState<string | null>(null);
    const [promoteForm, setPromoteForm] = useState({
        name: '',
        price: '',
        image: ''
    });
    const [uploadingImage, setUploadingImage] = useState(false);
    const [submittingPromo, setSubmittingPromo] = useState(false);
    const [promoToast, setPromoToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
    const [deletingPromoId, setDeletingPromoId] = useState<string | null>(null);

    // Fetch header config
    useEffect(() => {
        const fetchHeaderConfig = async () => {
            try {
                const response = await fetch('/api/admin/promotion-header');
                if (response.ok) {
                    const data = await response.json();
                    setHeaderConfig(data.data || headerConfig);
                    setHeaderFormData(data.data || headerConfig);
                }
            } catch (err) {
                console.error('Error fetching header config:', err);
            }
        };

        fetchHeaderConfig();
    }, []);

    useEffect(() => {
        const fetchPromotionalProducts = async () => {
            try {
                setLoading(true);
                const response = await fetch('/api/admin/products');
                if (!response.ok) throw new Error('Failed to fetch products');
                const data = await response.json();

                // Handle different response formats
                let allProductsData: Product[] = [];
                if (Array.isArray(data)) {
                    allProductsData = data;
                } else if (data.products && Array.isArray(data.products)) {
                    allProductsData = data.products;
                } else if (data.data && Array.isArray(data.data)) {
                    allProductsData = data.data;
                } else {
                    setProducts([]);
                    setAllProducts([]);
                    return;
                }

                // Filter products with isDiscount or isSale = true
                let promoProducts = allProductsData.filter(
                    (p: Product) => p.isDiscount || p.isSale
                );

                // Calculate discount percentage
                promoProducts = promoProducts.map(p => ({
                    ...p,
                    discount: p.originalPrice && p.sellingPrice
                        ? Math.round(((p.originalPrice - p.sellingPrice) / p.originalPrice) * 100)
                        : 0
                }));

                setAllProducts(promoProducts);
                setProducts(promoProducts);
            } catch (err) {
                setError(err instanceof Error ? err.message : 'Error loading products');
                console.error('Error fetching products:', err);
            } finally {
                setLoading(false);
            }
        };

        fetchPromotionalProducts();
    }, []);

    // Fetch promotions list
    useEffect(() => {
        const fetchPromotions = async () => {
            try {
                setLoadingPromotions(true);
                const response = await fetch('/api/admin/promotion');
                if (!response.ok) throw new Error('Failed to fetch promotions');
                const data = await response.json();
                setPromotions(Array.isArray(data.data) ? data.data : []);
            } catch (err) {
                console.error('Error fetching promotions:', err);
            } finally {
                setLoadingPromotions(false);
            }
        };

        fetchPromotions();
    }, []);

    // Handle product selection
    const handleSelectProduct = (productId: string) => {
        const newSelected = new Set(selectedProducts);
        if (newSelected.has(productId)) {
            newSelected.delete(productId);
        } else {
            newSelected.add(productId);
        }
        setSelectedProducts(newSelected);
    };

    // Select/Deselect all
    const handleSelectAll = () => {
        if (selectedProducts.size === products.length) {
            setSelectedProducts(new Set());
        } else {
            setSelectedProducts(new Set(products.map(p => p._id)));
        }
    };

    // Handle image upload for promotion
    const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;

        try {
            setUploadingImage(true);
            const formData = new FormData();
            formData.append('file', file);

            const response = await fetch('/api/upload', {
                method: 'POST',
                body: formData
            });

            if (response.ok) {
                const data = await response.json();
                setPromoteForm(prev => ({ ...prev, image: data.url }));
                setPromoToast({ message: 'Tải ảnh lên thành công!', type: 'success' });
                setTimeout(() => setPromoToast(null), 2000);
            } else {
                const error = await response.json();
                setPromoToast({ message: `Lỗi: ${error.error || 'Không thể upload ảnh'}`, type: 'error' });
                setTimeout(() => setPromoToast(null), 2000);
            }
        } catch (error) {
            console.error('Error uploading image:', error);
            setPromoToast({ message: 'Lỗi khi upload ảnh', type: 'error' });
            setTimeout(() => setPromoToast(null), 2000);
        } finally {
            setUploadingImage(false);
        }
    };

    // Handle create/update promotion
    const handleCreatePromotion = async () => {
        if (!promoteForm.name.trim() || !promoteForm.price.trim() || !promoteForm.image) {
            setPromoToast({ message: 'Vui lòng điền đầy đủ thông tin', type: 'error' });
            setTimeout(() => setPromoToast(null), 2000);
            return;
        }

        if (selectedProducts.size === 0) {
            setPromoToast({ message: 'Vui lòng chọn ít nhất một sản phẩm', type: 'error' });
            setTimeout(() => setPromoToast(null), 2000);
            return;
        }

        try {
            setSubmittingPromo(true);
            const selectedIds = Array.from(selectedProducts);

            const url = editingPromoId ? `/api/admin/promotion/${editingPromoId}` : '/api/admin/promotion';
            const method = editingPromoId ? 'PUT' : 'POST';

            const response = await fetch(url, {
                method,
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    name: promoteForm.name,
                    price: parseFloat(promoteForm.price),
                    image: promoteForm.image,
                    productIds: selectedIds
                })
            });

            if (response.ok) {
                const actionMsg = editingPromoId ? 'Cập nhật' : 'Tạo';
                setPromoToast({ message: `${actionMsg} khuyến mãi thành công!`, type: 'success' });
                setIsModalOpen(false);
                resetForm();
                setTimeout(() => setPromoToast(null), 2000);
                // Refresh promotions list
                setTimeout(() => window.location.reload(), 1500);
            } else {
                const error = await response.json();
                const errorMsg = error.message || error.error || 'Không thể tạo khuyến mãi';
                setPromoToast({ message: `Lỗi: ${errorMsg}`, type: 'error' });
                setTimeout(() => setPromoToast(null), 3000);
            }
        } catch (error) {
            console.error('Error creating/updating promotion:', error);
            setPromoToast({ message: 'Lỗi khi tạo/cập nhật khuyến mãi', type: 'error' });
            setTimeout(() => setPromoToast(null), 2000);
        } finally {
            setSubmittingPromo(false);
        }
    };

    // Handle edit promotion
    const handleEditPromotion = (promotion: Promotion) => {
        setEditingPromoId(promotion._id);
        setPromoteForm({
            name: promotion.name,
            price: promotion.price.toString(),
            image: promotion.image
        });

        // Set selected products
        const productIds = promotion.productIds.map(p => typeof p === 'string' ? p : p._id);
        setSelectedProducts(new Set(productIds));

        setIsModalOpen(true);
    };

    // Handle delete promotion
    const handleDeletePromotion = async (promoId: string) => {
        if (!window.confirm('Bạn chắc chắn muốn xóa khuyến mãi này?')) {
            return;
        }

        try {
            setDeletingPromoId(promoId);
            const response = await fetch(`/api/admin/promotion/${promoId}`, {
                method: 'DELETE'
            });

            if (response.ok) {
                setPromoToast({ message: 'Xóa khuyến mãi thành công!', type: 'success' });
                setPromotions(promotions.filter(p => p._id !== promoId));
                setTimeout(() => setPromoToast(null), 2000);
            } else {
                const error = await response.json();
                const errorMsg = error.message || 'Không thể xóa khuyến mãi';
                setPromoToast({ message: `Lỗi: ${errorMsg}`, type: 'error' });
                setTimeout(() => setPromoToast(null), 3000);
            }
        } catch (error) {
            console.error('Error deleting promotion:', error);
            setPromoToast({ message: 'Lỗi khi xóa khuyến mãi', type: 'error' });
            setTimeout(() => setPromoToast(null), 2000);
        } finally {
            setDeletingPromoId(null);
        }
    };

    // Reset form
    const resetForm = () => {
        setPromoteForm({ name: '', price: '', image: '' });
        setSelectedProducts(new Set());
        setEditingPromoId(null);
    };

    // Close modal
    const closeModal = () => {
        setIsModalOpen(false);
        resetForm();
    };

    // Handle save header config
    const handleSaveHeaderConfig = async () => {
        if (!headerFormData.badge.trim() || !headerFormData.title.trim()) {
            setPromoToast({ message: 'Vui lòng điền đầy đủ thông tin header', type: 'error' });
            setTimeout(() => setPromoToast(null), 2000);
            return;
        }

        try {
            setSavingHeader(true);
            const response = await fetch('/api/admin/promotion-header', {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(headerFormData)
            });

            if (response.ok) {
                setHeaderConfig(headerFormData);
                setEditingHeader(false);
                setPromoToast({ message: 'Cập nhật header thành công!', type: 'success' });
                setTimeout(() => setPromoToast(null), 2000);
            } else {
                const error = await response.json();
                setPromoToast({ message: `Lỗi: ${error.message || 'Không thể cập nhật header'}`, type: 'error' });
                setTimeout(() => setPromoToast(null), 2000);
            }
        } catch (error) {
            console.error('Error saving header:', error);
            setPromoToast({ message: 'Lỗi khi lưu header', type: 'error' });
            setTimeout(() => setPromoToast(null), 2000);
        } finally {
            setSavingHeader(false);
        }
    };

    return (
        <div className="bg-gradient-to-br from-gray-50 via-white to-gray-50 py-6 md:py-10 px-3 md:px-6">
            <div className="max-w-7xl mx-auto">
                {/* Modern Container Frame */}
                <div className="bg-white rounded-2xl md:rounded-3xl shadow-sm md:shadow-md border border-gray-100/80 overflow-hidden backdrop-blur-sm">
                    {/* Header Section */}
                    <div className="px-4 md:px-8 py-6 md:py-8 border-b border-gray-100/50">
                        <div className="flex items-center justify-between">
                            {/* Left */}
                            <div className="flex-1">
                                {editingHeader ? (
                                    <div className="space-y-4 mb-4">
                                        <div>
                                            <label className="block text-xs font-bold text-gray-700 mb-1">Badge Text</label>
                                            <input
                                                type="text"
                                                value={headerFormData.badge}
                                                onChange={(e) => setHeaderFormData(prev => ({ ...prev, badge: e.target.value }))}
                                                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-red-500 text-sm"
                                            />
                                        </div>
                                        <div>
                                            <label className="block text-xs font-bold text-gray-700 mb-1">Title</label>
                                            <input
                                                type="text"
                                                value={headerFormData.title}
                                                onChange={(e) => setHeaderFormData(prev => ({ ...prev, title: e.target.value }))}
                                                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-red-500 text-sm"
                                            />
                                        </div>
                                        <div className="flex gap-2">
                                            <button
                                                onClick={handleSaveHeaderConfig}
                                                disabled={savingHeader}
                                                className="px-4 py-2 bg-green-600 hover:bg-green-700 disabled:bg-gray-400 text-white text-sm font-semibold rounded-lg transition"
                                            >
                                                {savingHeader ? '⏳ Đang lưu...' : '✓ Lưu'}
                                            </button>
                                            <button
                                                onClick={() => {
                                                    setEditingHeader(false);
                                                    setHeaderFormData(headerConfig);
                                                }}
                                                className="px-4 py-2 bg-gray-300 hover:bg-gray-400 text-gray-800 text-sm font-semibold rounded-lg transition"
                                            >
                                                ✕ Hủy
                                            </button>
                                        </div>
                                    </div>
                                ) : (
                                    <>
                                        <div className="flex items-center gap-2 mb-2">
                                            <div className="p-2 bg-gradient-to-br from-red-500 to-orange-500 rounded-lg">
                                                <Flame className="w-5 h-5 text-white" />
                                            </div>
                                            <span className="text-xs md:text-sm font-bold text-red-500 uppercase tracking-wider">
                                                {headerConfig.badge}
                                            </span>
                                        </div>

                                        <h2 className="text-2xl md:text-3xl lg:text-4xl font-bold bg-gradient-to-r from-red-600 to-orange-500 bg-clip-text text-transparent mb-3">
                                            {headerConfig.title}
                                        </h2>

                                        <div className="flex gap-2">
                                            <div className="w-12 h-1.5 bg-gradient-to-r from-red-500 to-orange-500 rounded-full"></div>
                                            <div className="w-8 h-1.5 bg-gradient-to-r from-red-500/60 to-orange-500/60 rounded-full"></div>
                                        </div>
                                    </>
                                )}
                            </div>

                            {/* Right - Filter Toggle & Select All */}
                            {/* Right - Select All */}
                            <div className="flex items-center gap-3">
                                {!editingHeader && (
                                    <button
                                        onClick={() => setEditingHeader(true)}
                                        className="px-3 py-2 bg-gray-300 hover:bg-gray-400 text-gray-800 text-sm font-semibold rounded-lg transition whitespace-nowrap"
                                        title="Sửa header"
                                    >
                                        ✏️ Sửa
                                    </button>
                                )}
                                {products.length > 0 && (
                                    <div className="flex items-center gap-3 bg-blue-50 px-4 py-3 rounded-lg border border-blue-200">
                                        <label className="flex items-center gap-2 cursor-pointer">
                                            <input
                                                type="checkbox"
                                                checked={selectedProducts.size > 0 && selectedProducts.size === products.length}
                                                onChange={handleSelectAll}
                                                className="w-4 h-4 rounded accent-blue-500 cursor-pointer"
                                            />
                                            <span className="text-sm font-medium text-gray-700 whitespace-nowrap">
                                                Chọn tất cả<br />({selectedProducts.size}/{products.length})
                                            </span>
                                        </label>
                                    </div>
                                )}
                                <button
                                    onClick={() => setIsModalOpen(true)}
                                    className="bg-green-600 hover:bg-green-700 text-white px-4 py-3 rounded-lg font-semibold transition flex items-center gap-2 whitespace-nowrap"
                                >
                                    ➕ Tạo khuyến mãi
                                </button>
                            </div>
                        </div>
                    </div>

                    {/* Products Section */}
                    <div className="px-4 md:px-8 py-6 md:py-8">

                        {/* Products List */}
                        {loading ? (
                            <div className="flex justify-center items-center h-48">
                                <div className="text-center">
                                    <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-red-500 mb-2"></div>
                                    <p className="text-gray-500 text-sm">Đang tải sản phẩm...</p>
                                </div>
                            </div>
                        ) : error ? (
                            <div className="text-center py-6 bg-red-50 rounded-xl">
                                <p className="text-red-600 text-sm font-medium">{error}</p>
                            </div>
                        ) : products.length > 0 ? (
                            <div className="space-y-2 max-h-96 overflow-y-auto border border-gray-200 rounded-lg p-4">
                                {products.map((product) => (
                                    <label
                                        key={product._id}
                                        className="flex items-center gap-3 p-3 hover:bg-gray-100 rounded-lg transition cursor-pointer group"
                                    >
                                        <input
                                            type="checkbox"
                                            checked={selectedProducts.has(product._id)}
                                            onChange={() => handleSelectProduct(product._id)}
                                            className="w-5 h-5 rounded accent-blue-500 cursor-pointer flex-shrink-0"
                                        />
                                        <span className="text-sm font-medium text-gray-900 group-hover:text-blue-600 flex-1">
                                            {product.name}
                                        </span>
                                    </label>
                                ))}
                            </div>
                        ) : (
                            <div className="text-center py-8">
                                <p className="text-gray-500 text-sm font-medium">
                                    Không có sản phẩm đang giảm giá
                                </p>
                            </div>
                        )}
                    </div>

                    {/* Promotions Created Section */}
                    {!isModalOpen && promotions.length > 0 && (
                        <div className="px-4 md:px-8 py-6 md:py-8 border-t border-gray-100/50">
                            <h3 className="text-lg font-semibold text-gray-800 mb-4">Các sản phẩm được tặng khi mua hàng</h3>
                            {loadingPromotions ? (
                                <div className="text-center py-4">
                                    <div className="inline-block animate-spin rounded-full h-6 w-6 border-b-2 border-blue-500"></div>
                                </div>
                            ) : (
                                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                                    {promotions.map((promo) => (
                                        <div
                                            key={promo._id}
                                            className="border border-gray-200 rounded-lg overflow-hidden hover:shadow-lg transition"
                                        >
                                            <div className="relative h-40 bg-gray-100 overflow-hidden">
                                                <Image
                                                    src={promo.image}
                                                    alt={promo.name}
                                                    fill
                                                    className="object-cover"
                                                />
                                            </div>
                                            <div className="p-4">
                                                <h4 className="font-semibold text-gray-900 mb-2 line-clamp-2">
                                                    {promo.name}
                                                </h4>
                                                <p className="text-red-600 font-bold mb-3">
                                                    {promo.price.toLocaleString('vi-VN')}₫
                                                </p>
                                                <p className="text-xs text-gray-600 mb-3">
                                                    {Array.isArray(promo.productIds) && promo.productIds.length} sản phẩm
                                                </p>
                                                <div className="flex gap-2">
                                                    <button
                                                        onClick={() => handleEditPromotion(promo)}
                                                        className="flex-1 px-3 py-2 bg-blue-500 text-white text-sm font-semibold rounded-lg hover:bg-blue-600 transition"
                                                    >
                                                        ✏️ Sửa
                                                    </button>
                                                    <button
                                                        onClick={() => handleDeletePromotion(promo._id)}
                                                        disabled={deletingPromoId === promo._id}
                                                        className="flex-1 px-3 py-2 bg-red-500 text-white text-sm font-semibold rounded-lg hover:bg-red-600 disabled:bg-gray-400 transition"
                                                    >
                                                        {deletingPromoId === promo._id ? '⏳...' : '🗑️ Xóa'}
                                                    </button>
                                                </div>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>
                    )}
                </div>
            </div>

            {/* Toast notifications */}
            {promoToast && (
                <div
                    className={`fixed top-4 left-1/2 z-[9999] -translate-x-1/2 px-4 py-2 rounded-lg shadow-lg text-white text-xs font-semibold transition-all duration-300
                        ${promoToast.type === 'success' ? 'bg-green-500' : 'bg-red-500'}`}
                    style={{ minWidth: 200, textAlign: 'center' }}
                >
                    {promoToast.message}
                </div>
            )}

            {/* Promotion Creation Modal */}
            {isModalOpen && (
                <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-[10000] p-4">
                    <div className="bg-white rounded-xl shadow-xl max-w-md w-full max-h-[90vh] overflow-y-auto">
                        <div className="p-6 border-b border-gray-200 flex justify-between items-center sticky top-0 bg-white">
                            <h2 className="text-xl font-bold text-gray-800">
                                {editingPromoId ? 'Sửa khuyến mãi' : 'Tạo khuyến mãi mới'}
                            </h2>
                            <button
                                onClick={closeModal}
                                className="text-gray-500 hover:text-gray-700 text-2xl"
                            >
                                ✕
                            </button>
                        </div>

                        <div className="p-6 space-y-4">
                            {/* Name */}
                            <div>
                                <label className="block text-sm font-semibold text-gray-700 mb-2">
                                    Tên khuyến mãi *
                                </label>
                                <input
                                    type="text"
                                    placeholder="Nhập tên khuyến mãi"
                                    value={promoteForm.name}
                                    onChange={(e) => setPromoteForm(prev => ({ ...prev, name: e.target.value }))}
                                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500"
                                />
                            </div>

                            {/* Price */}
                            <div>
                                <label className="block text-sm font-semibold text-gray-700 mb-2">
                                    Giá (VNĐ) *
                                </label>
                                <input
                                    type="number"
                                    placeholder="Nhập giá"
                                    value={promoteForm.price}
                                    onChange={(e) => setPromoteForm(prev => ({ ...prev, price: e.target.value }))}
                                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500"
                                />
                            </div>

                            {/* Image Upload */}
                            <div>
                                <label className="block text-sm font-semibold text-gray-700 mb-2">
                                    Ảnh khuyến mãi *
                                </label>
                                <div className="border-2 border-dashed border-gray-300 rounded-lg p-4 text-center hover:border-green-500 transition cursor-pointer">
                                    <input
                                        type="file"
                                        accept="image/*"
                                        onChange={handleImageUpload}
                                        disabled={uploadingImage}
                                        className="hidden"
                                        id="promo-image-input"
                                    />
                                    <label htmlFor="promo-image-input" className="cursor-pointer flex flex-col items-center gap-2">
                                        {promoteForm.image ? (
                                            <>
                                                <div className="w-full h-40 relative">
                                                    <Image
                                                        src={promoteForm.image}
                                                        alt="preview"
                                                        fill
                                                        className="object-contain"
                                                    />
                                                </div>
                                                <p className="text-sm text-green-600">✓ Ảnh đã tải lên</p>
                                            </>
                                        ) : (
                                            <>
                                                <span className="text-2xl">📷</span>
                                                <span className="text-sm text-gray-600">
                                                    {uploadingImage ? 'Đang tải lên...' : 'Click để chọn ảnh'}
                                                </span>
                                            </>
                                        )}
                                    </label>
                                </div>
                            </div>

                            {/* Selected Products Info */}
                            <div className="bg-blue-50 p-3 rounded-lg">
                                <p className="text-sm font-semibold text-blue-700">
                                    Số sản phẩm được chọn: {selectedProducts.size}
                                </p>
                                {selectedProducts.size === 0 && (
                                    <p className="text-xs text-red-600 mt-1">⚠️ Vui lòng chọn ít nhất một sản phẩm</p>
                                )}
                            </div>
                        </div>

                        <div className="p-6 border-t border-gray-200 flex gap-3 sticky bottom-0 bg-white">
                            <button
                                onClick={closeModal}
                                className="flex-1 px-4 py-2 bg-gray-200 text-gray-800 rounded-lg hover:bg-gray-300 transition font-semibold"
                            >
                                Hủy
                            </button>
                            <button
                                onClick={handleCreatePromotion}
                                disabled={submittingPromo || selectedProducts.size === 0}
                                className="flex-1 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:bg-gray-400 transition font-semibold flex items-center justify-center gap-2"
                            >
                                {submittingPromo ? (
                                    <>
                                        <Loader size={16} className="animate-spin" />
                                        Đang {editingPromoId ? 'cập nhật' : 'tạo'}...
                                    </>
                                ) : (
                                    `✓ ${editingPromoId ? 'Cập nhật' : 'Tạo'} khuyến mãi`
                                )}
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}

export default PromotionPage;