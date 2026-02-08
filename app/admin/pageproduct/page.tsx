'use client';
import React, { useState, useEffect } from 'react';
import Image from 'next/image';
import { Loader, Plus, X, Upload } from 'lucide-react';

interface Product {
    _id: string;
    name: string;
    image?: string;
    slug: string;
    originalPrice: number;
    sellingPrice: number;
    stock: number;
}

interface PageInterface {
    _id: string;
    title: string;
    image?: string;
    products: string[];
    createdAt: string;
}

function PageProductPage() {
    const [products, setProducts] = useState<Product[]>([]);
    const [loading, setLoading] = useState(true);
    const [showCreateForm, setShowCreateForm] = useState(false);
    const [imagePreview, setImagePreview] = useState<string | null>(null);
    const [selectedProducts, setSelectedProducts] = useState<string[]>([]);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
    const [interfaces, setInterfaces] = useState<PageInterface[]>([]);
    const [selectedInterfaceForView, setSelectedInterfaceForView] = useState<PageInterface | null>(null);
    const [showDetailModal, setShowDetailModal] = useState(false);
    const [isEditing, setIsEditing] = useState(false);
    const [editFormData, setEditFormData] = useState({
        title: '',
        image: null as File | null,
    });
    const [editImagePreview, setEditImagePreview] = useState<string | null>(null);
    const [editSelectedProducts, setEditSelectedProducts] = useState<string[]>([]);
    const [formData, setFormData] = useState({
        title: '',
        image: null as File | null,
    });

    // Fetch products
    useEffect(() => {
        const fetchProducts = async () => {
            try {
                setLoading(true);
                const response = await fetch('/api/admin/products');
                if (response.ok) {
                    const data = await response.json();
                    let allProducts: Product[] = [];

                    if (Array.isArray(data)) {
                        allProducts = data;
                    } else if (data.products && Array.isArray(data.products)) {
                        allProducts = data.products;
                    } else if (data.data && Array.isArray(data.data)) {
                        allProducts = data.data;
                    }

                    setProducts(allProducts);
                }
            } catch (error) {
                console.error('Failed to fetch products:', error);
            } finally {
                setLoading(false);
            }
        };

        fetchProducts();
    }, []);

    // Fetch interfaces
    useEffect(() => {
        const fetchInterfaces = async () => {
            try {
                const response = await fetch('/api/admin/page-interfaces');
                if (response.ok) {
                    const data = await response.json();
                    setInterfaces(data);
                }
            } catch (error) {
                console.error('Failed to fetch interfaces:', error);
            }
        };

        fetchInterfaces();
    }, []);



    // Handle form input change
    const handleFormChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const { name, value } = e.target;
        setFormData(prev => ({
            ...prev,
            [name]: value
        }));
    };

    // Handle product selection
    const handleProductToggle = (productId: string) => {
        setSelectedProducts(prev =>
            prev.includes(productId)
                ? prev.filter(id => id !== productId)
                : [...prev, productId]
        );
    };

    // Handle image selection
    const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (file) {
            setFormData(prev => ({
                ...prev,
                image: file
            }));
            // Create preview
            const reader = new FileReader();
            reader.onloadend = () => {
                setImagePreview(reader.result as string);
            };
            reader.readAsDataURL(file);
        }
    };

    // Handle form submission
    const handleCreateProduct = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!formData.title) {
            setToast({ message: 'Vui lòng nhập tiêu đề giao diện', type: 'error' });
            setTimeout(() => setToast(null), 3000);
            return;
        }
        if (selectedProducts.length === 0) {
            setToast({ message: 'Vui lòng chọn ít nhất một sản phẩm', type: 'error' });
            setTimeout(() => setToast(null), 3000);
            return;
        }

        setIsSubmitting(true);
        try {
            let imageUrl = null;

            // Upload image if selected
            if (formData.image) {
                const uploadFormData = new FormData();
                uploadFormData.append('file', formData.image);
                uploadFormData.append('title', formData.title);

                const uploadRes = await fetch('/api/admin/upload-interface-image', {
                    method: 'POST',
                    body: uploadFormData,
                });

                if (!uploadRes.ok) {
                    setToast({ message: 'Lỗi khi upload ảnh', type: 'error' });
                    setTimeout(() => setToast(null), 3000);
                    setIsSubmitting(false);
                    return;
                }

                const uploadData = await uploadRes.json();
                imageUrl = uploadData.secure_url;
            }

            // Save interface to database
            const saveRes = await fetch('/api/admin/page-interfaces', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    title: formData.title,
                    image: imageUrl,
                    products: selectedProducts,
                }),
            });

            if (!saveRes.ok) {
                setToast({ message: 'Lỗi khi lưu giao diện', type: 'error' });
                setTimeout(() => setToast(null), 3000);
                setIsSubmitting(false);
                return;
            }

            const newInterface = await saveRes.json();
            setInterfaces([newInterface, ...interfaces]);

            setToast({ message: 'Tạo giao diện thành công!', type: 'success' });
            setTimeout(() => setToast(null), 3000);

            // Reset form
            setFormData({
                title: '',
                image: null,
            });
            setSelectedProducts([]);
            setImagePreview(null);
            setShowCreateForm(false);
        } catch (error) {
            console.error('Error:', error);
            setToast({ message: 'Có lỗi xảy ra khi tạo giao diện', type: 'error' });
            setTimeout(() => setToast(null), 3000);
        } finally {
            setIsSubmitting(false);
        }
    };

    // Handle delete interface
    const handleDeleteInterface = async (id: string) => {
        if (!confirm('Bạn chắc chắn muốn xóa giao diện này?')) return;

        try {
            const res = await fetch(`/api/admin/page-interfaces/${id}`, {
                method: 'DELETE',
            });

            const data = await res.json();

            if (res.ok) {
                setInterfaces(interfaces.filter(i => i._id !== id));
                setToast({ message: 'Xóa giao diện thành công!', type: 'success' });
                setTimeout(() => setToast(null), 3000);
            } else {
                setToast({ message: data.error || 'Lỗi khi xóa giao diện', type: 'error' });
                setTimeout(() => setToast(null), 3000);
                console.error('Delete error:', data);
            }
        } catch (error) {
            console.error('Error:', error);
            setToast({ message: 'Có lỗi xảy ra khi xóa giao diện', type: 'error' });
            setTimeout(() => setToast(null), 3000);
        }
    };

    // Handle view interface
    const handleViewInterface = (item: PageInterface) => {
        setSelectedInterfaceForView(item);
        setEditFormData({
            title: item.title,
            image: null,
        });
        setEditImagePreview(item.image || null);
        setEditSelectedProducts(item.products || []);
        setShowDetailModal(true);
        setIsEditing(false);
    };

    // Handle image change for edit
    const handleEditImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (file) {
            setEditFormData(prev => ({
                ...prev,
                image: file
            }));
            // Create preview
            const reader = new FileReader();
            reader.onloadend = () => {
                setEditImagePreview(reader.result as string);
            };
            reader.readAsDataURL(file);
        }
    };

    // Handle product toggle for edit
    const handleEditProductToggle = (productId: string) => {
        setEditSelectedProducts(prev =>
            prev.includes(productId)
                ? prev.filter(id => id !== productId)
                : [...prev, productId]
        );
    };

    // Handle edit interface
    const handleEditSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!selectedInterfaceForView) return;
        if (!editFormData.title) {
            setToast({ message: 'Vui lòng nhập tiêu đề', type: 'error' });
            setTimeout(() => setToast(null), 3000);
            return;
        }

        try {
            let imageUrl = selectedInterfaceForView.image;

            // Upload new image if selected
            if (editFormData.image) {
                const uploadFormData = new FormData();
                uploadFormData.append('file', editFormData.image);
                uploadFormData.append('title', editFormData.title);

                const uploadRes = await fetch('/api/admin/upload-interface-image', {
                    method: 'POST',
                    body: uploadFormData,
                });

                if (!uploadRes.ok) {
                    setToast({ message: 'Lỗi khi upload ảnh', type: 'error' });
                    setTimeout(() => setToast(null), 3000);
                    return;
                }

                const uploadData = await uploadRes.json();
                imageUrl = uploadData.secure_url;
            }

            // Update interface
            const updateRes = await fetch(`/api/admin/page-interfaces/${selectedInterfaceForView._id}`, {
                method: 'PUT',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    title: editFormData.title,
                    image: imageUrl,
                    products: editSelectedProducts,
                }),
            });

            if (!updateRes.ok) {
                let errorMessage = 'Lỗi không xác định';
                try {
                    const errorData = await updateRes.json();
                    console.error('Update error response:', errorData);
                    errorMessage = errorData.error || 'Lỗi không xác định';
                } catch (e) {
                    console.error('Error parsing error response:', e);
                    const text = await updateRes.text();
                    console.error('Error response text:', text);
                    console.error('Status:', updateRes.status, updateRes.statusText);
                }
                setToast({ message: `Lỗi khi cập nhật giao diện: ${errorMessage}`, type: 'error' });
                setTimeout(() => setToast(null), 3000);
                return;
            }

            const updatedInterface = await updateRes.json();
            console.log('Updated interface:', updatedInterface);

            // Update interfaces list
            setInterfaces(interfaces.map(item =>
                item._id === selectedInterfaceForView._id ? updatedInterface : item
            ));

            setToast({ message: 'Cập nhật giao diện thành công!', type: 'success' });
            setTimeout(() => setToast(null), 3000);

            setShowDetailModal(false);
            setSelectedInterfaceForView(null);
            setIsEditing(false);
        } catch (error) {
            console.error('Error:', error);
            setToast({ message: 'Có lỗi xảy ra khi cập nhật giao diện', type: 'error' });
            setTimeout(() => setToast(null), 3000);
        }
    };

    if (loading) {
        return (
            <div className="flex items-center justify-center min-h-screen bg-gray-50">
                <Loader className="w-8 h-8 animate-spin text-orange-500" />
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-gray-50 py-8 px-4">
            <div className="max-w-4xl mx-auto">
                {/* Header */}
                <div className="mb-8">
                    <h1 className="text-4xl font-black bg-gradient-to-r from-amber-400 via-orange-500 to-orange-600 bg-clip-text text-transparent mb-4">
                        Tạo Giao Diện Sản Phẩm
                    </h1>
                    <p className="text-gray-600">Nhập tiêu đề, thêm hình ảnh, và chọn sản phẩm để hiển thị</p>
                </div>

                {/* Create Button */}
                <button
                    onClick={() => setShowCreateForm(true)}
                    className="mb-8 bg-green-500 hover:bg-green-600 text-white font-semibold py-3 px-6 rounded-lg transition-colors flex items-center gap-2"
                >
                    <Plus className="w-5 h-5" />
                    Tạo Giao Diện Mới
                </button>

                {/* Interfaces List */}
                <div className="bg-white rounded-lg shadow-md overflow-hidden">
                    <div className="px-6 py-4 border-b border-gray-200 bg-gray-50">
                        <h2 className="text-xl font-bold text-gray-800">Danh Sách Giao Diện Đã Tạo</h2>
                    </div>

                    {interfaces.length === 0 ? (
                        <div className="p-8 text-center text-gray-500">
                            <p>Chưa có giao diện nào. Hãy tạo giao diện mới!</p>
                        </div>
                    ) : (
                        <div className="divide-y divide-gray-200">
                            {interfaces.map((item: PageInterface) => (
                                <div key={item._id} className="p-6 hover:bg-gray-50 transition-colors">
                                    <div className="flex gap-6 items-start">
                                        {/* Image */}
                                        {item.image && (
                                            <div className="w-24 h-24 flex-shrink-0 bg-gray-100 rounded-lg overflow-hidden border border-gray-200">
                                                <Image src={item.image} alt={item.title} width={96} height={96} className="w-full h-full object-cover" />
                                            </div>
                                        )}

                                        {/* Info */}
                                        <div className="flex-1 min-w-0">
                                            <h3 className="text-lg font-bold text-gray-900 mb-2">{item.title}</h3>
                                            <p className="text-sm text-gray-600 mb-3">
                                                Số sản phẩm: <span className="font-semibold text-orange-600">{item.products?.length || 0}</span>
                                            </p>
                                            <p className="text-xs text-gray-500">
                                                Tạo ngày: {item.createdAt ? new Date(item.createdAt).toLocaleString('vi-VN') : 'N/A'}
                                            </p>
                                        </div>

                                        {/* Actions */}
                                        <div className="flex gap-2 flex-shrink-0">
                                            <button
                                                onClick={() => handleViewInterface(item)}
                                                className="px-4 py-2 bg-blue-500 hover:bg-blue-600 text-white font-semibold text-sm rounded-lg transition-colors"
                                            >
                                                Xem
                                            </button>
                                            <button
                                                onClick={() => handleDeleteInterface(item._id)}
                                                className="px-4 py-2 bg-red-500 hover:bg-red-600 text-white font-semibold text-sm rounded-lg transition-colors"
                                            >
                                                Xóa
                                            </button>
                                        </div>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            </div>
            {/* Create Product Modal */}
            {showCreateForm && (
                <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
                    <div className="bg-white rounded-lg shadow-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
                        <div className="sticky top-0 flex items-center justify-between p-6 border-b bg-gradient-to-r from-amber-400 via-orange-500 to-orange-600">
                            <h2 className="text-2xl font-bold text-white">Tạo Giao Diện Mới</h2>
                            <button
                                onClick={() => {
                                    setShowCreateForm(false);
                                    setImagePreview(null);
                                    setSelectedProducts([]);
                                    setFormData({
                                        title: '',
                                        image: null,
                                    });
                                }}
                                className="text-white hover:bg-white hover:bg-opacity-20 p-2 rounded transition-colors"
                            >
                                <X className="w-6 h-6" />
                            </button>
                        </div>

                        <form onSubmit={handleCreateProduct} className="p-6 space-y-6">
                            {/* Interface Title */}
                            <div>
                                <label className="block text-sm font-semibold text-gray-700 mb-2">
                                    Tiêu đề giao diện *
                                </label>
                                <input
                                    type="text"
                                    name="title"
                                    value={formData.title}
                                    onChange={handleFormChange}
                                    placeholder="Nhập tiêu đề giao diện (vd: Sản phẩm bán chạy, Khuyến mãi hôm nay)..."
                                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500"
                                />
                            </div>

                            {/* Image Upload */}
                            <div>
                                <label className="block text-sm font-semibold text-gray-700 mb-2">
                                    Hình ảnh giao diện
                                </label>
                                <div className="flex items-center gap-4">
                                    {/* Image Preview */}
                                    <div className="w-32 h-32 flex-shrink-0 bg-gray-100 rounded-lg flex items-center justify-center border-2 border-dashed border-gray-300 overflow-hidden">
                                        {imagePreview ? (
                                            <Image src={imagePreview} alt="Preview" width={128} height={128} className="w-full h-full object-contain" />
                                        ) : (
                                            <div className="text-center text-gray-400">
                                                <Upload className="w-8 h-8 mx-auto mb-2" />
                                                <span className="text-xs">Chưa chọn ảnh</span>
                                            </div>
                                        )}
                                    </div>

                                    {/* Upload Input */}
                                    <div className="flex-1">
                                        <input
                                            type="file"
                                            id="image-upload"
                                            accept="image/*"
                                            onChange={handleImageChange}
                                            className="hidden"
                                        />
                                        <label
                                            htmlFor="image-upload"
                                            className="inline-block px-4 py-2 bg-orange-500 hover:bg-orange-600 text-white font-semibold rounded-lg cursor-pointer transition-colors"
                                        >
                                            Chọn ảnh
                                        </label>
                                        {imagePreview && (
                                            <button
                                                type="button"
                                                onClick={() => {
                                                    setImagePreview(null);
                                                    setFormData(prev => ({
                                                        ...prev,
                                                        image: null
                                                    }));
                                                }}
                                                className="ml-2 px-4 py-2 bg-red-500 hover:bg-red-600 text-white font-semibold rounded-lg transition-colors"
                                            >
                                                Xóa
                                            </button>
                                        )}
                                    </div>
                                </div>
                            </div>

                            {/* Product Selection */}
                            <div>
                                <label className="block text-sm font-semibold text-gray-700 mb-3">
                                    Chọn sản phẩm để hiển thị * ({selectedProducts.length} sản phẩm)
                                </label>
                                <div className="max-h-96 overflow-y-auto border border-gray-300 rounded-lg">
                                    {products.length === 0 ? (
                                        <div className="p-4 text-center text-gray-500">
                                            Không có sản phẩm nào
                                        </div>
                                    ) : (
                                        <div className="space-y-2 p-3">
                                            {products.map((product) => (
                                                <label
                                                    key={product._id}
                                                    className="flex items-center gap-3 p-3 hover:bg-orange-50 rounded-lg cursor-pointer transition-colors"
                                                >
                                                    <input
                                                        type="checkbox"
                                                        checked={selectedProducts.includes(product._id)}
                                                        onChange={() => handleProductToggle(product._id)}
                                                        className="w-5 h-5 text-orange-500 rounded cursor-pointer"
                                                    />
                                                    <div className="flex-1 min-w-0">
                                                        <p className="font-semibold text-gray-800 truncate">
                                                            {product.name}
                                                        </p>
                                                        <p className="text-xs text-gray-600">
                                                            Giá: {product.sellingPrice.toLocaleString('vi-VN')}₫
                                                        </p>
                                                    </div>
                                                </label>
                                            ))}
                                        </div>
                                    )}
                                </div>
                            </div>



                            {/* Action Buttons */}
                            <div className="flex gap-3 pt-6 border-t">
                                <button
                                    type="button"
                                    disabled={isSubmitting}
                                    onClick={() => {
                                        setShowCreateForm(false);
                                        setImagePreview(null);
                                        setSelectedProducts([]);
                                        setFormData({
                                            title: '',
                                            image: null,
                                        });
                                    }}
                                    className="flex-1 px-4 py-2 bg-gray-300 hover:bg-gray-400 disabled:bg-gray-200 text-gray-800 font-semibold rounded-lg transition-colors disabled:cursor-not-allowed"
                                >
                                    Hủy
                                </button>
                                <button
                                    type="submit"
                                    disabled={isSubmitting}
                                    className="flex-1 px-4 py-2 bg-green-500 hover:bg-green-600 disabled:bg-green-400 text-white font-semibold rounded-lg transition-colors disabled:cursor-not-allowed flex items-center justify-center gap-2"
                                >
                                    {isSubmitting ? (
                                        <>
                                            <Loader className="w-4 h-4 animate-spin" />
                                            Đang tạo...
                                        </>
                                    ) : (
                                        'Tạo Giao Diện'
                                    )}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* Detail Modal */}
            {showDetailModal && selectedInterfaceForView && (
                <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
                    <div className="bg-white rounded-lg shadow-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
                        <div className="sticky top-0 flex items-center justify-between p-6 border-b bg-gradient-to-r from-amber-400 via-orange-500 to-orange-600">
                            <h2 className="text-2xl font-bold text-white">
                                {isEditing ? 'Chỉnh sửa Giao Diện' : 'Chi tiết Giao Diện'}
                            </h2>
                            <button
                                onClick={() => {
                                    setShowDetailModal(false);
                                    setSelectedInterfaceForView(null);
                                    setIsEditing(false);
                                    setEditFormData({ title: '', image: null });
                                    setEditImagePreview(null);
                                }}
                                className="text-white hover:bg-white hover:bg-opacity-20 p-2 rounded transition-colors"
                            >
                                <X className="w-6 h-6" />
                            </button>
                        </div>

                        {isEditing ? (
                            // Edit Form
                            <form onSubmit={handleEditSubmit} className="p-6 space-y-6">
                                {/* Title */}
                                <div>
                                    <label className="block text-sm font-semibold text-gray-700 mb-2">
                                        Tiêu đề giao diện *
                                    </label>
                                    <input
                                        type="text"
                                        value={editFormData.title}
                                        onChange={(e) => setEditFormData(prev => ({ ...prev, title: e.target.value }))}
                                        className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500"
                                    />
                                </div>

                                {/* Image */}
                                <div>
                                    <label className="block text-sm font-semibold text-gray-700 mb-2">
                                        Hình ảnh giao diện
                                    </label>
                                    <div className="flex items-center gap-4">
                                        {/* Image Preview */}
                                        <div className="w-32 h-32 flex-shrink-0 bg-gray-100 rounded-lg flex items-center justify-center border-2 border-dashed border-gray-300 overflow-hidden">
                                            {editImagePreview ? (
                                                <Image src={editImagePreview} alt="Preview" width={128} height={128} className="w-full h-full object-contain" />
                                            ) : (
                                                <div className="text-center text-gray-400">
                                                    <Upload className="w-8 h-8 mx-auto mb-2" />
                                                    <span className="text-xs">Chưa chọn ảnh</span>
                                                </div>
                                            )}
                                        </div>

                                        {/* Upload Input */}
                                        <div className="flex-1">
                                            <input
                                                type="file"
                                                id="edit-image-upload"
                                                accept="image/*"
                                                onChange={handleEditImageChange}
                                                className="hidden"
                                            />
                                            <label
                                                htmlFor="edit-image-upload"
                                                className="inline-block px-4 py-2 bg-orange-500 hover:bg-orange-600 text-white font-semibold rounded-lg cursor-pointer transition-colors"
                                            >
                                                Chọn ảnh
                                            </label>
                                            {editImagePreview && (
                                                <button
                                                    type="button"
                                                    onClick={() => {
                                                        setEditImagePreview(null);
                                                        setEditFormData(prev => ({ ...prev, image: null }));
                                                    }}
                                                    className="ml-2 px-4 py-2 bg-red-500 hover:bg-red-600 text-white font-semibold rounded-lg transition-colors"
                                                >
                                                    Xóa
                                                </button>
                                            )}
                                        </div>
                                    </div>
                                </div>

                                {/* Product Selection */}
                                <div>
                                    <label className="block text-sm font-semibold text-gray-700 mb-3">
                                        Chọn sản phẩm để hiển thị * ({editSelectedProducts.length} sản phẩm)
                                    </label>
                                    <div className="max-h-64 overflow-y-auto border border-gray-300 rounded-lg">
                                        {products.length === 0 ? (
                                            <div className="p-4 text-center text-gray-500">
                                                Không có sản phẩm nào
                                            </div>
                                        ) : (
                                            <div className="space-y-2 p-3">
                                                {products.map((product) => (
                                                    <label
                                                        key={product._id}
                                                        className="flex items-center gap-3 p-3 hover:bg-orange-50 rounded-lg cursor-pointer transition-colors"
                                                    >
                                                        <input
                                                            type="checkbox"
                                                            checked={editSelectedProducts.includes(product._id)}
                                                            onChange={() => handleEditProductToggle(product._id)}
                                                            className="w-5 h-5 text-orange-500 rounded cursor-pointer"
                                                        />
                                                        <div className="flex-1 min-w-0">
                                                            <p className="font-semibold text-gray-800 truncate">
                                                                {product.name}
                                                            </p>
                                                            <p className="text-xs text-gray-600">
                                                                Giá: {product.sellingPrice.toLocaleString('vi-VN')}₫
                                                            </p>
                                                        </div>
                                                    </label>
                                                ))}
                                            </div>
                                        )}
                                    </div>
                                </div>

                                {/* Action Buttons */}
                                <div className="flex gap-3 pt-6 border-t">
                                    <button
                                        type="button"
                                        onClick={() => setIsEditing(false)}
                                        className="flex-1 px-4 py-2 bg-gray-300 hover:bg-gray-400 text-gray-800 font-semibold rounded-lg transition-colors"
                                    >
                                        Hủy
                                    </button>
                                    <button
                                        type="submit"
                                        className="flex-1 px-4 py-2 bg-green-500 hover:bg-green-600 text-white font-semibold rounded-lg transition-colors"
                                    >
                                        Lưu Thay Đổi
                                    </button>
                                </div>
                            </form>
                        ) : (
                            // View Mode
                            <div className="p-6 space-y-6">
                                {/* Image */}
                                {selectedInterfaceForView.image && (
                                    <div className="w-full h-64 bg-gray-100 rounded-lg flex items-center justify-center overflow-hidden border border-gray-200">
                                        <Image
                                            src={selectedInterfaceForView.image}
                                            alt={selectedInterfaceForView.title}
                                            width={300}
                                            height={200}
                                            className="w-full h-full object-cover"
                                        />
                                    </div>
                                )}

                                {/* Details */}
                                <div>
                                    <label className="block text-sm font-semibold text-gray-700 mb-1">
                                        Tiêu đề
                                    </label>
                                    <p className="text-gray-900 font-semibold text-lg">
                                        {selectedInterfaceForView.title}
                                    </p>
                                </div>

                                <div>
                                    <label className="block text-sm font-semibold text-gray-700 mb-1">
                                        Số sản phẩm
                                    </label>
                                    <p className="text-orange-600 font-bold text-lg">
                                        {selectedInterfaceForView.products?.length || 0}
                                    </p>
                                </div>

                                <div>
                                    <label className="block text-sm font-semibold text-gray-700 mb-1">
                                        Ngày tạo
                                    </label>
                                    <p className="text-gray-600">
                                        {new Date(selectedInterfaceForView.createdAt).toLocaleString('vi-VN')}
                                    </p>
                                </div>

                                {/* Action Buttons */}
                                <div className="flex gap-3 pt-6 border-t">
                                    <button
                                        onClick={() => setIsEditing(true)}
                                        className="flex-1 px-4 py-2 bg-blue-500 hover:bg-blue-600 text-white font-semibold rounded-lg transition-colors"
                                    >
                                        Chỉnh sửa
                                    </button>
                                    <button
                                        onClick={() => {
                                            setShowDetailModal(false);
                                            setSelectedInterfaceForView(null);
                                            handleDeleteInterface(selectedInterfaceForView._id);
                                        }}
                                        className="flex-1 px-4 py-2 bg-red-500 hover:bg-red-600 text-white font-semibold rounded-lg transition-colors"
                                    >
                                        Xóa
                                    </button>
                                </div>
                            </div>
                        )}
                    </div>
                </div>
            )}

            {/* Toast Notification */}
            {toast && (
                <div
                    className={`fixed top-6 left-1/2 -translate-x-1/2 px-6 py-3 rounded-lg shadow-lg text-white font-semibold transition-all duration-300 z-[9999] flex items-center gap-3 ${toast.type === 'success' ? 'bg-green-500' : 'bg-red-500'
                        }`}
                >
                    {toast.type === 'success' ? (
                        <div className="w-5 h-5 rounded-full bg-white/30 flex items-center justify-center">
                            <span className="text-sm">✓</span>
                        </div>
                    ) : (
                        <div className="w-5 h-5 rounded-full bg-white/30 flex items-center justify-center">
                            <span className="text-sm">!</span>
                        </div>
                    )}
                    {toast.message}
                </div>
            )}
        </div>
    );
}

export default PageProductPage;