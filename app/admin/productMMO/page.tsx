'use client';
import React, { useState, useEffect } from 'react';
import { Trash2, Edit2, Plus, X, Image as ImageIcon, Copy } from 'lucide-react';

interface Product {
    _id?: string;
    name: string;
    sellingPrice: number;
    originalPrice: number;
    category: string;
    description: string;
    images: string[];
    tags: string[];
    variants?: Variant[];
    discountCode?: string;
    discountStartDate?: string;
    discountEndDate?: string;
    notes?: string;
    uses?: string;
    inventory: number;
    sold: number;
    isOutstanding: boolean;
    isDiscounted: boolean;
    isBestSelling: boolean;
}

interface Category {
    _id: string;
    name: string;
}

interface Variant {
    _id?: string;
    title?: string;
    name: string;
    sellingPrice: number;
    originalPrice: number;
    images: string[];
    inventory: number;
    isOutOfStock?: boolean;
}

type ProductListItem = Pick<
    Product,
    | '_id'
    | 'name'
    | 'sellingPrice'
    | 'category'
    | 'discountCode'
    | 'discountStartDate'
    | 'discountEndDate'
    | 'uses'
    | 'inventory'
    | 'sold'
    | 'isOutstanding'
    | 'isDiscounted'
    | 'isBestSelling'
> & {
    variants?: Variant[];
};

function ProductMMOPage() {
    const [products, setProducts] = useState<ProductListItem[]>([]);
    const [categories, setCategories] = useState<Category[]>([]);
    const [isOpen, setIsOpen] = useState(false);
    const [editingId, setEditingId] = useState<string | null>(null);
    const [loading, setLoading] = useState(false);
    const [updatingSoldCounts, setUpdatingSoldCounts] = useState(false);
    const [updatingVariantIndex, setUpdatingVariantIndex] = useState<number | null>(null);
    const [variantTitle, setVariantTitle] = useState('');
    const [variantName, setVariantName] = useState('');
    const [variantSellingPrice, setVariantSellingPrice] = useState(0);
    const [variantOriginalPrice, setVariantOriginalPrice] = useState(0);
    const [variantImage, setVariantImage] = useState<string>('');
    const [editingVariantIndex, setEditingVariantIndex] = useState<number | null>(null);
    const [searchTerm, setSearchTerm] = useState('');
    const [currentPage, setCurrentPage] = useState(1);
    const [initialDiscountCode, setInitialDiscountCode] = useState('');
    const ITEMS_PER_PAGE = 10;
    const [formData, setFormData] = useState<Product>({
        name: '',
        sellingPrice: 0,
        originalPrice: 0,
        category: '',
        description: '',
        images: [],
        tags: [],
        variants: [],
        discountCode: '',
        discountStartDate: '',
        discountEndDate: '',
        notes: '',
        uses: '',
        inventory: 0,
        sold: 0,
        isOutstanding: false,
        isDiscounted: false,
        isBestSelling: false,
    });
    // State xác nhận xóa variant
    const [confirmDeleteVariantIndex, setConfirmDeleteVariantIndex] = useState<number | null>(null);

    // Search and pagination logic
    const filteredProducts = products.filter(product =>
        product.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        product.category.toLowerCase().includes(searchTerm.toLowerCase()) ||
        product.discountCode?.toLowerCase().includes(searchTerm.toLowerCase())
    );
    const totalPages = Math.ceil(filteredProducts.length / ITEMS_PER_PAGE);
    const paginatedProducts = filteredProducts.slice(
        (currentPage - 1) * ITEMS_PER_PAGE,
        currentPage * ITEMS_PER_PAGE
    );

    const handleSearch = (e: React.ChangeEvent<HTMLInputElement>) => {
        setSearchTerm(e.target.value);
        setCurrentPage(1);
    };

    // Fetch products
    const fetchProducts = async () => {
        try {
            const response = await fetch('/api/admin/products-mmo/listing');
            if (!response.ok) {
                throw new Error(`HTTP error! status: ${response.status}`);
            }
            const data = await response.json();
            setProducts(Array.isArray(data.data) ? data.data as ProductListItem[] : []);
        } catch (error) {
            console.error('Error fetching products:', error);
            alert('Lỗi khi tải danh sách sản phẩm');
        }
    };

    const toggleVariantOutOfStock = async (index: number) => {
        const variant = formData.variants?.[index];
        if (!variant) return;

        const isOutOfStock = !variant.isOutOfStock;
        if (!editingId) {
            setFormData(prev => ({
                ...prev,
                variants: prev.variants?.map((item, itemIndex) =>
                    itemIndex === index ? { ...item, isOutOfStock } : item
                )
            }));
            return;
        }

        setUpdatingVariantIndex(index);
        try {
            const response = await fetch(`/api/admin/products-mmo/${editingId}`, {
                method: 'PATCH',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    action: 'update',
                    variantIndex: index,
                    variantData: { ...variant, isOutOfStock }
                })
            });
            if (!response.ok) {
                const errorData = await response.json();
                throw new Error(errorData.error || 'Không thể cập nhật trạng thái loại sản phẩm');
            }

            setFormData(prev => ({
                ...prev,
                variants: prev.variants?.map((item, itemIndex) =>
                    itemIndex === index ? { ...item, isOutOfStock } : item
                )
            }));
            setProducts(prev => prev.map(product =>
                product._id === editingId
                    ? {
                        ...product,
                        variants: product.variants?.map((item, itemIndex) =>
                            itemIndex === index ? { ...item, isOutOfStock } : item
                        )
                    }
                    : product
            ));
        } catch (error) {
            console.error('Error updating variant stock status:', error);
            alert('Lỗi khi cập nhật trạng thái loại sản phẩm: ' + (error instanceof Error ? error.message : 'Unknown error'));
        } finally {
            setUpdatingVariantIndex(null);
        }
    };

    // Fetch categories
    const fetchCategories = async () => {
        try {
            const response = await fetch('/api/admin/categories-mmo');
            if (!response.ok) {
                throw new Error(`HTTP error! status: ${response.status}`);
            }
            const data = await response.json();
            setCategories(Array.isArray(data.data) ? data.data : []);
        } catch (error) {
            console.error('Error fetching categories:', error);
            alert('Lỗi khi tải danh mục');
        }
    };

    useEffect(() => {
        fetchProducts();
        fetchCategories();
    }, []);

    const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
        const { name, value, type } = e.target;
        setFormData(prev => ({
            ...prev,
            [name]: type === 'checkbox'
                ? (e.target as HTMLInputElement).checked
                : (type === 'number' ? parseFloat(value) : value)
        }));
    };

    const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const files = Array.from(e.target.files || []);

        for (const file of files) {
            try {
                const uploadFormData = new FormData();
                uploadFormData.append('file', file);

                const response = await fetch('/api/admin/products-mmo/upload', {
                    method: 'POST',
                    body: uploadFormData,
                });

                const data = await response.json();
                if (data.success && data.data?.secure_url) {
                    setFormData(prev => ({
                        ...prev,
                        images: [...prev.images, data.data.secure_url]
                    }));
                } else {
                    alert('Lỗi: ' + (data.error || 'Không thể tải ảnh'));
                }
            } catch (error) {
                console.error('Error uploading image:', error);
                alert('Lỗi khi tải ảnh: ' + (error instanceof Error ? error.message : 'Unknown error'));
            }
        }

        // Reset input
        e.target.value = '';
    };

    const handleAddTag = (e: React.KeyboardEvent<HTMLInputElement>) => {
        if (e.key === 'Enter' && e.currentTarget.value) {
            setFormData(prev => ({
                ...prev,
                tags: [...prev.tags, e.currentTarget.value]
            }));
            e.currentTarget.value = '';
            e.preventDefault();
        }
    };

    const removeTag = (index: number) => {
        setFormData(prev => ({
            ...prev,
            tags: prev.tags.filter((_, i) => i !== index)
        }));
    };

    const removeImage = (index: number) => {
        setFormData(prev => {
            const imageToRemove = prev.images[index];
            // Xóa ảnh khỏi danh sách images
            const newImages = prev.images.filter((_, i) => i !== index);
            // Xóa ảnh khỏi tất cả các variant đang dùng ảnh này
            const newVariants = (prev.variants || []).map(variant => ({
                ...variant,
                images: (variant.images || []).filter(img => img !== imageToRemove)
            }));
            return {
                ...prev,
                images: newImages,
                variants: newVariants
            };
        });
    };

    const insertImageIntoDescription = (imageUrl: string) => {
        const descriptionEditor = document.getElementById('description-editor');
        if (descriptionEditor) {
            descriptionEditor.focus();

            const img = document.createElement('img');
            img.src = imageUrl;
            img.alt = 'Inserted image';
            img.style.maxWidth = '400px';
            img.style.maxHeight = '300px';
            img.style.height = 'auto';
            img.style.borderRadius = '8px';
            img.style.margin = '8px 0';
            img.style.border = '1px solid rgb(209, 213, 219)';
            img.style.cursor = 'pointer';
            img.className = 'description-image';

            const br = document.createElement('br');

            const selection = window.getSelection();
            if (selection && selection.rangeCount > 0) {
                const range = selection.getRangeAt(0);
                range.insertNode(img);
                range.insertNode(br);
                range.setStartAfter(br);
                range.collapse(true);
                selection.removeAllRanges();
                selection.addRange(range);
            } else {
                descriptionEditor.appendChild(img);
                descriptionEditor.appendChild(br);
            }

            // Update formData immediately
            setTimeout(() => {
                setFormData(prev => ({
                    ...prev,
                    description: descriptionEditor.innerHTML
                }));
            }, 0);
        }
    };

    const handleAddVariant = async () => {
        if (variantName && variantSellingPrice > 0 && variantImage) {
            if (editingVariantIndex !== null) {
                // Update existing variant
                if (!editingId) {
                    setFormData(prev => {
                        const updatedVariants = [...(prev.variants || [])];
                        updatedVariants[editingVariantIndex] = {
                            ...updatedVariants[editingVariantIndex],
                            title: variantTitle,
                            name: variantName,
                            sellingPrice: variantSellingPrice,
                            originalPrice: variantOriginalPrice,
                            images: [variantImage],
                            inventory: updatedVariants[editingVariantIndex].inventory,
                            isOutOfStock: updatedVariants[editingVariantIndex].isOutOfStock || false
                        };
                        return { ...prev, variants: updatedVariants };
                    });
                } else {
                    // Gọi API PATCH để update variant
                    try {
                        const variantData = {
                            name: variantName,
                            title: variantTitle,
                            sellingPrice: variantSellingPrice,
                            originalPrice: variantOriginalPrice,
                            images: [variantImage],
                            inventory: formData.variants?.[editingVariantIndex]?.inventory ?? 0,
                            isOutOfStock: formData.variants?.[editingVariantIndex]?.isOutOfStock ?? false
                        };
                        const response = await fetch(`/api/admin/products-mmo/${editingId}`, {
                            method: 'PATCH',
                            headers: { 'Content-Type': 'application/json' },
                            body: JSON.stringify({ action: 'update', variantIndex: editingVariantIndex, variantData })
                        });
                        if (response.ok) {
                            await fetchProducts();
                        } else {
                            const errorData = await response.json();
                            alert('Lỗi cập nhật loại sản phẩm: ' + (errorData.error || 'Không thể cập nhật loại sản phẩm'));
                        }
                    } catch (error) {
                        alert('Lỗi khi cập nhật loại sản phẩm: ' + (error instanceof Error ? error.message : 'Unknown error'));
                    }
                }
                setEditingVariantIndex(null);
            } else {
                // Add new variant
                setFormData(prev => ({
                    ...prev,
                    variants: [
                        ...(prev.variants || []),
                        {
                            title: variantTitle,
                            name: variantName,
                            sellingPrice: variantSellingPrice,
                            originalPrice: variantOriginalPrice,
                            images: [variantImage],
                            inventory: 0,
                            isOutOfStock: false
                        }
                    ]
                }));
            }
            setVariantTitle('');
            setVariantName('');
            setVariantSellingPrice(0);
            setVariantOriginalPrice(0);
            setVariantImage('');
        }
    };

    const removeVariant = async (index: number) => {
        setConfirmDeleteVariantIndex(index);
    };

    const confirmRemoveVariant = async () => {
        if (confirmDeleteVariantIndex === null) return;
        const index = confirmDeleteVariantIndex;
        if (!editingId) {
            setFormData(prev => ({
                ...prev,
                variants: prev.variants?.filter((_, i) => i !== index) || []
            }));
        } else {
            try {
                const response = await fetch(`/api/admin/products-mmo/${editingId}`, {
                    method: 'PATCH',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ action: 'delete', variantIndex: index })
                });
                if (response.ok) {
                    await fetchProducts();
                    // Lấy lại dữ liệu sản phẩm vừa sửa để cập nhật formData
                    if (editingId) {
                        try {
                            const res = await fetch(`/api/admin/products-mmo/${editingId}`);
                            if (res.ok) {
                                const data = await res.json();
                                if (data.data) {
                                    setFormData({
                                        ...data.data,
                                        uses: data.data.uses || '',
                                        variants: Array.isArray(data.data.variants) ? data.data.variants : [],
                                    });
                                }
                            }
                        } catch { }
                    }
                } else {
                    const errorData = await response.json();
                    alert('Lỗi xóa loại sản phẩm: ' + (errorData.error || 'Không thể xóa loại sản phẩm'));
                }
            } catch (error) {
                alert('Lỗi khi xóa loại sản phẩm: ' + (error instanceof Error ? error.message : 'Unknown error'));
            }
        }
        if (editingVariantIndex === index) {
            setEditingVariantIndex(null);
            setVariantTitle('');
            setVariantName('');
            setVariantSellingPrice(0);
            setVariantOriginalPrice(0);
            setVariantImage('');
        }
        setConfirmDeleteVariantIndex(null);
    };

    const cancelRemoveVariant = () => {
        setConfirmDeleteVariantIndex(null);
    };

    const handleEditVariant = (index: number) => {
        const variant = formData.variants?.[index];
        if (variant) {
            setVariantTitle(variant.title || '');
            setVariantName(variant.name);
            setVariantSellingPrice(variant.sellingPrice);
            setVariantOriginalPrice(variant.originalPrice);
            setVariantImage(variant.images[0] || '');
            setEditingVariantIndex(index);
        }
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setLoading(true);

        // Validate: if discount code is entered or changed, dates are required
        const isNewDiscountCode = editingId && formData.discountCode !== initialDiscountCode;
        const hasDiscountCode = formData.discountCode && formData.discountCode.trim() !== '';

        if (hasDiscountCode && (isNewDiscountCode || !editingId) && (!formData.discountStartDate || !formData.discountEndDate)) {
            alert('Vui lòng nhập cả ngày bắt đầu và ngày kết thúc khi có mã giảm giá');
            setLoading(false);
            return;
        }

        try {
            const url = editingId ? `/api/admin/products-mmo/${editingId}` : '/api/admin/products-mmo';
            const method = editingId ? 'PUT' : 'POST';

            const response = await fetch(url, {
                method,
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(formData),
            });

            if (response.ok) {
                await fetchProducts();
                setIsOpen(false);
                setEditingId(null);
                setFormData({
                    name: '',
                    sellingPrice: 0,
                    originalPrice: 0,
                    category: '',
                    description: '',
                    images: [],
                    tags: [],
                    variants: [],
                    discountCode: '',
                    discountStartDate: '',
                    discountEndDate: '',
                    notes: '',
                    uses: '',
                    inventory: 0,
                    sold: 0,
                    isOutstanding: false,
                    isDiscounted: false,
                    isBestSelling: false,
                });
                setInitialDiscountCode('');
                setVariantTitle('');
                setVariantName('');
                setVariantSellingPrice(0);
                setVariantOriginalPrice(0);
                // Removed unused resets for originalPrice, inventory, and images
                alert(editingId ? 'Cập nhật sản phẩm thành công' : 'Thêm sản phẩm thành công');
            } else {
                const errorData = await response.json();
                alert('Lỗi: ' + (errorData.error || 'Không thể lưu sản phẩm'));
            }
        } catch (error) {
            console.error('Error saving product:', error);
            alert('Lỗi khi lưu sản phẩm: ' + (error instanceof Error ? error.message : 'Unknown error'));
        } finally {
            setLoading(false);
        }
    };

    const handleEdit = async (product: ProductListItem) => {
        if (!product._id) return;

        try {
            const response = await fetch(`/api/admin/products-mmo/${product._id}`);
            const data = await response.json() as { data?: Product; error?: string };
            if (!response.ok || !data.data) {
                throw new Error(data.error || 'Không thể tải thông tin sản phẩm');
            }

            const fullProduct = data.data;
            // Đảm bảo các trường số trong variants luôn là số, không undefined/null
            const safeVariants = (fullProduct.variants || [])
                .filter((variant): variant is Variant => variant != null)
                .map(v => ({
                    ...v,
                    sellingPrice: typeof v.sellingPrice === 'number' ? v.sellingPrice : 0,
                    originalPrice: typeof v.originalPrice === 'number' ? v.originalPrice : 0,
                    inventory: typeof v.inventory === 'number' ? v.inventory : 0,
                    images: Array.isArray(v.images) ? v.images : [],
                }));
            setFormData({
                ...fullProduct,
                uses: fullProduct.uses || '',
                variants: safeVariants,
            });
            setInitialDiscountCode(fullProduct.discountCode || '');
            setEditingId(fullProduct._id || null);
            setIsOpen(true);
        } catch (error) {
            console.error('Error fetching product details:', error);
            alert('Lỗi khi tải thông tin sản phẩm: ' + (error instanceof Error ? error.message : 'Unknown error'));
        }
    };

    const handleDelete = async (id: string) => {
        if (confirm('Bạn chắc chắn muốn xóa sản phẩm này?')) {
            try {
                const response = await fetch(`/api/admin/products-mmo/${id}`, {
                    method: 'DELETE',
                    headers: { 'Content-Type': 'application/json' }
                });

                if (response.ok) {
                    fetchProducts();
                    alert('Xóa sản phẩm thành công');
                } else {
                    const errorData = await response.json();
                    alert('Lỗi: ' + (errorData.error || 'Không thể xóa sản phẩm'));
                }
            } catch (error) {
                console.error('Error deleting product:', error);
                alert('Lỗi khi xóa sản phẩm: ' + (error instanceof Error ? error.message : 'Unknown error'));
            }
        }
    };

    const handleIncreaseSoldCounts = async () => {
        if (products.length === 0 || updatingSoldCounts) return;
        if (!confirm('Bạn có chắc chắn muốn tăng số lượng đã bán thêm 2 cho tất cả sản phẩm hiện tại?')) return;

        setUpdatingSoldCounts(true);
        try {
            const response = await fetch('/api/admin/products-mmo', {
                method: 'PATCH',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ action: 'increase-sold' }),
            });
            const data = await response.json();
            if (!response.ok) {
                throw new Error(data.error || 'Không thể cập nhật số lượng đã bán');
            }

            setProducts(prev => prev.map(product => ({
                ...product,
                sold: (product.sold || 0) + 2,
            })));
            alert(`Đã tăng số lượng đã bán thêm 2 cho ${data.modifiedCount} sản phẩm`);
        } catch (error) {
            console.error('Error increasing sold counts:', error);
            alert('Lỗi khi tăng số lượng đã bán: ' + (error instanceof Error ? error.message : 'Unknown error'));
        } finally {
            setUpdatingSoldCounts(false);
        }
    };

    return (
        <div className="w-full min-h-screen bg-gray-50 p-6">
            <div className="max-w-7xl mx-auto">
                <div className="flex flex-wrap justify-between items-center gap-3 mb-6">
                    <h1 className="text-3xl font-bold text-gray-900">Quản Lý Sản Phẩm MMO</h1>
                    <div className="flex flex-wrap gap-2">
                        <button
                            type="button"
                            onClick={handleIncreaseSoldCounts}
                            disabled={products.length === 0 || updatingSoldCounts}
                            className="bg-green-600 hover:bg-green-700 text-white px-4 py-2 rounded-lg flex items-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                            <Plus size={20} /> {updatingSoldCounts ? 'Đang cập nhật...' : 'Tăng đã bán +2'}
                        </button>
                        <button
                            onClick={() => {
                                setIsOpen(true);
                                setEditingId(null);
                                setFormData({
                                    name: '',
                                    sellingPrice: 0,
                                    originalPrice: 0,
                                    category: '',
                                    description: '',
                                    images: [],
                                    tags: [],
                                    variants: [],
                                    discountCode: '',
                                    discountStartDate: '',
                                    discountEndDate: '',
                                    notes: '',
                                    inventory: 0,
                                    sold: 0,
                                    isOutstanding: false,
                                    isDiscounted: false,
                                    isBestSelling: false,
                                });
                                setInitialDiscountCode('');
                                setVariantTitle('');
                                setVariantName('');
                                setVariantSellingPrice(0);
                                setVariantOriginalPrice(0);
                                // Removed unused resets for originalPrice, inventory, and images
                            }}
                            className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg flex items-center gap-2"
                        >
                            <Plus size={20} /> Thêm sản phẩm
                        </button>
                    </div>
                </div>

                {/* Search Bar */}
                <div className="mb-6">
                    <input
                        type="text"
                        placeholder="Tìm kiếm theo tên sản phẩm, danh mục hoặc mã giảm giá..."
                        value={searchTerm}
                        onChange={handleSearch}
                        className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                </div>

                {/* Results Info */}
                <div className="mb-4 text-sm text-gray-600">
                    Tìm thấy <span className="font-semibold text-gray-900">{filteredProducts.length}</span> sản phẩm
                </div>

                {/* Product List Table */}
                <div className="bg-white rounded-lg shadow overflow-x-auto">
                    <table className="w-full">
                        <thead className="bg-gray-100 border-b">
                            <tr>
                                <th className="px-6 py-3 text-left text-sm font-semibold text-gray-900">Tên</th>
                                <th className="px-6 py-3 text-left text-sm font-semibold text-gray-900">Giá bán</th>
                                <th className="px-6 py-3 text-left text-sm font-semibold text-gray-900">Danh mục</th>
                                <th className="px-6 py-3 text-left text-sm font-semibold text-gray-900">Mã giảm giá</th>
                                <th className="px-6 py-3 text-left text-sm font-semibold text-gray-900">Ngày bắt đầu</th>
                                <th className="px-6 py-3 text-left text-sm font-semibold text-gray-900">Ngày kết thúc</th>
                                <th className="px-6 py-3 text-left text-sm font-semibold text-gray-900">Tồn kho</th>
                                <th className="px-6 py-3 text-left text-sm font-semibold text-gray-900">Đã bán</th>
                                <th className="px-6 py-3 text-left text-sm font-semibold text-gray-900">Công dụng</th>
                                <th className="px-6 py-3 text-left text-sm font-semibold text-gray-900">Trạng thái</th>
                                <th className="px-6 py-3 text-center text-sm font-semibold text-gray-900">Thao tác</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y">
                            {paginatedProducts.map((product) => (
                                <tr key={product._id} className="hover:bg-gray-50">
                                    <td className="px-6 py-4 text-sm text-gray-900">{product.name}</td>
                                    <td className="px-6 py-4 text-sm text-gray-900">{product.sellingPrice.toLocaleString()} đ</td>
                                    <td className="px-6 py-4 text-sm text-gray-900">{product.category}</td>
                                    <td className="px-6 py-4 text-sm text-gray-900">
                                        {product.discountCode ? (
                                            <span className="bg-purple-100 text-purple-800 px-2 py-1 rounded text-xs font-semibold">{product.discountCode}</span>
                                        ) : (
                                            <span className="text-gray-400">-</span>
                                        )}
                                    </td>
                                    <td className="px-6 py-4 text-sm text-gray-900">
                                        {product.discountStartDate ? (
                                            new Date(product.discountStartDate).toLocaleDateString('vi-VN')
                                        ) : (
                                            <span className="text-gray-400">-</span>
                                        )}
                                    </td>
                                    <td className="px-6 py-4 text-sm text-gray-900">
                                        {product.discountEndDate ? (
                                            new Date(product.discountEndDate).toLocaleDateString('vi-VN')
                                        ) : (
                                            <span className="text-gray-400">-</span>
                                        )}
                                    </td>
                                    <td className="px-6 py-4 text-sm text-gray-900">{product.inventory}</td>
                                    <td className="px-6 py-4 text-sm text-gray-900">{product.sold}</td>
                                    {/* Hiển thị công dụng */}
                                    <td className="px-6 py-4 text-sm text-gray-900">
                                        {product.uses ? (
                                            <ul className="list-disc pl-4">
                                                {product.uses.split('\n').filter(line => line.trim() !== '').map((line, idx) => (
                                                    <li key={idx}>{line}</li>
                                                ))}
                                            </ul>
                                        ) : <span className="text-gray-400">-</span>}
                                    </td>
                                    <td className="px-6 py-4 text-sm">
                                        <div className="flex gap-2 flex-wrap">
                                            {product.isOutstanding && <span className="bg-yellow-100 text-yellow-800 px-2 py-1 rounded text-xs">Nổi bật</span>}
                                            {product.isDiscounted && <span className="bg-red-100 text-red-800 px-2 py-1 rounded text-xs">Giảm giá</span>}
                                            {product.isBestSelling && <span className="bg-green-100 text-green-800 px-2 py-1 rounded text-xs">Bán chạy</span>}
                                        </div>
                                    </td>
                                    <td className="px-6 py-4 text-center">
                                        <button
                                            onClick={() => handleEdit(product)}
                                            className="text-blue-600 hover:text-blue-900 mr-4"
                                        >
                                            <Edit2 size={18} />
                                        </button>
                                        <button
                                            onClick={() => handleDelete(product._id || '')}
                                            className="text-red-600 hover:text-red-900"
                                        >
                                            <Trash2 size={18} />
                                        </button>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>

                {/* Pagination Controls */}
                {filteredProducts.length > 0 && (
                    <div className="mt-6 flex items-center justify-between">
                        <div className="text-sm text-gray-600">
                            Trang <span className="font-semibold">{currentPage}</span> / <span className="font-semibold">{totalPages}</span> (Hiển thị {paginatedProducts.length} / {filteredProducts.length} sản phẩm)
                        </div>
                        <div className="flex gap-2">
                            <button
                                onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}
                                disabled={currentPage === 1}
                                className="px-4 py-2 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
                            >
                                Trang trước
                            </button>
                            <div className="flex gap-1 items-center">
                                {Array.from({ length: totalPages }, (_, i) => i + 1).map(page => (
                                    <button
                                        key={page}
                                        onClick={() => setCurrentPage(page)}
                                        className={`px-3 py-2 rounded-lg border ${currentPage === page
                                            ? 'bg-blue-600 text-white border-blue-600'
                                            : 'border-gray-300 text-gray-700 hover:bg-gray-50'
                                            }`}
                                    >
                                        {page}
                                    </button>
                                ))}
                            </div>
                            <button
                                onClick={() => setCurrentPage(prev => Math.min(prev + 1, totalPages))}
                                disabled={currentPage === totalPages}
                                className="px-4 py-2 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
                            >
                                Trang sau
                            </button>
                        </div>
                    </div>
                )}

                {filteredProducts.length === 0 && searchTerm && (
                    <div className="text-center py-12">
                        <p className="text-gray-500 text-lg">Không tìm thấy sản phẩm nào</p>
                    </div>
                )}

                {/* Modal Form */}
                {isOpen && (
                    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
                        <div className="bg-white rounded-lg max-w-3xl w-full max-h-screen overflow-y-auto">
                            <div className="sticky top-0 bg-white border-b p-6 flex justify-between items-center">
                                <h2 className="text-2xl font-bold">{editingId ? 'Sửa sản phẩm' : 'Thêm sản phẩm mới'}</h2>
                                <button onClick={() => setIsOpen(false)} className="text-gray-500 hover:text-gray-700">
                                    <X size={24} />
                                </button>
                            </div>

                            <form onSubmit={handleSubmit} className="p-6 space-y-6">
                                {/* Images */}
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-1">Hình ảnh</label>
                                    <div className="border-2 border-dashed border-gray-300 rounded-lg p-4">
                                        <input
                                            type="file"
                                            accept="image/*"
                                            onChange={handleImageUpload}
                                            className="hidden"
                                            id="image-upload"
                                        />
                                        <label htmlFor="image-upload" className="cursor-pointer flex flex-col items-center gap-2 text-gray-600 hover:text-gray-900">
                                            <ImageIcon size={24} />
                                            <span>Click để chọn ảnh</span>
                                        </label>
                                    </div>
                                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-4">
                                        {formData.images.map((img, index) => (
                                            <div key={index} className="relative">
                                                {/* eslint-disable-next-line @next/next/no-img-element */}
                                                <img src={img} alt={`Preview ${index}`} className="w-full h-32 object-cover rounded-lg" />
                                                <button
                                                    type="button"
                                                    onClick={() => removeImage(index)}
                                                    className="absolute top-2 right-2 bg-red-600 text-white p-1 rounded-lg hover:bg-red-700"
                                                >
                                                    <X size={16} />
                                                </button>
                                            </div>
                                        ))}
                                    </div>
                                </div>

                                {/* Images with Variants */}
                                <div className="border-t border-gray-200 pt-6">
                                    <h3 className="text-lg font-semibold text-gray-900 mb-4">Hình Ảnh & Loại Sản Phẩm</h3>

                                    {formData.images.length === 0 ? (
                                        <div className="bg-gray-50 p-6 rounded-lg text-center text-gray-600">
                                            Vui lòng tải lên ảnh trước để gán loại sản phẩm
                                        </div>
                                    ) : (
                                        <div className="space-y-6">
                                            {/* Add New Variant Form */}
                                            <div className="bg-blue-50 p-4 rounded-lg border border-blue-200">
                                                <h4 className="font-medium text-gray-900 mb-3">Thêm loại sản phẩm mới</h4>
                                                <div className="mb-4">
                                                    <label className="block text-sm font-medium text-gray-700 mb-1">Tiêu đề loại</label>
                                                    <input
                                                        type="text"
                                                        value={variantTitle}
                                                        onChange={(e) => setVariantTitle(e.target.value)}
                                                        placeholder="VD: Chọn gói, Chọn loại tài khoản..."
                                                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                                                    />
                                                </div>
                                                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
                                                    <div>
                                                        <label className="block text-sm font-medium text-gray-700 mb-1">Tên loại *</label>
                                                        <input
                                                            type="text"
                                                            value={variantName}
                                                            onChange={(e) => setVariantName(e.target.value)}
                                                            placeholder="VD: Silver, Gold, Platinum"
                                                            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                                                        />
                                                    </div>
                                                    <div>
                                                        <label className="block text-sm font-medium text-gray-700 mb-1">Giá gốc *</label>
                                                        <input
                                                            type="number"
                                                            value={variantOriginalPrice}
                                                            onChange={(e) => setVariantOriginalPrice(parseFloat(e.target.value))}
                                                            placeholder="Nhập giá gốc"
                                                            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                                                        />
                                                    </div>
                                                    <div>
                                                        <label className="block text-sm font-medium text-gray-700 mb-1">Giá bán *</label>
                                                        <input
                                                            type="number"
                                                            value={variantSellingPrice}
                                                            onChange={(e) => setVariantSellingPrice(parseFloat(e.target.value))}
                                                            placeholder="Nhập giá bán"
                                                            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                                                        />
                                                    </div>
                                                </div>
                                                <div className="mb-4">
                                                    <label className="block text-sm font-medium text-gray-700 mb-2">Hình ảnh loại (chọn từ ảnh sản phẩm)</label>
                                                    <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
                                                        {formData.images.map((img, idx) => (
                                                            <button
                                                                key={idx}
                                                                type="button"
                                                                onClick={() => setVariantImage(img)}
                                                                className={`relative border-2 rounded-lg overflow-hidden transition ${variantImage === img ? 'border-blue-600' : 'border-gray-300'}`}
                                                            >
                                                                {/* eslint-disable-next-line @next/next/no-img-element */}
                                                                <img src={img} alt={`img ${idx}`} className="w-full h-20 object-cover" />
                                                                {variantImage === img && (
                                                                    <div className="absolute inset-0 bg-blue-500 bg-opacity-30 flex items-center justify-center">
                                                                        <div className="text-white font-bold">✓</div>
                                                                    </div>
                                                                )}
                                                            </button>
                                                        ))}
                                                    </div>
                                                </div>
                                                <button
                                                    type="button"
                                                    onClick={handleAddVariant}
                                                    disabled={!variantName || variantSellingPrice <= 0 || !variantImage}
                                                    className="w-full px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:bg-gray-400 disabled:cursor-not-allowed"
                                                >
                                                    Thêm Loại
                                                </button>
                                            </div>

                                            {/* Danh sách các loại sản phẩm đã thêm */}
                                            {formData.variants && formData.variants.length > 0 && (
                                                <div className="mt-6">
                                                    <h4 className="font-medium text-gray-900 mb-3">Danh sách loại sản phẩm</h4>
                                                    <div className="grid grid-cols-1 gap-4">
                                                        {formData.variants.map((variant, idx) => (
                                                            <div key={idx} className={`flex items-center gap-4 border border-gray-200 rounded-lg p-4 bg-white ${editingVariantIndex === idx ? 'ring-2 ring-yellow-400' : ''}`}>
                                                                <div className="flex gap-2">
                                                                    {variant.images && variant.images[0] && (
                                                                        // eslint-disable-next-line @next/next/no-img-element
                                                                        <img src={variant.images[0]} alt={`variant-img-${idx}`} className="w-16 h-16 object-cover rounded-lg border" />
                                                                    )}
                                                                </div>
                                                                <div className="flex-1">
                                                                    {editingVariantIndex === idx ? (
                                                                        <>
                                                                            <label className="block text-xs text-gray-500 mb-1">Tiêu đề loại</label>
                                                                            <input
                                                                                type="text"
                                                                                value={variantTitle}
                                                                                onChange={e => setVariantTitle(e.target.value)}
                                                                                placeholder="Tiêu đề loại"
                                                                                className="w-full px-2 py-1 border border-gray-300 rounded mb-2"
                                                                            />
                                                                            <label className="block text-xs text-gray-500 mb-1">Tên loại</label>
                                                                            <input
                                                                                type="text"
                                                                                value={variantName}
                                                                                onChange={e => setVariantName(e.target.value)}
                                                                                placeholder="Tên loại"
                                                                                className="w-full px-2 py-1 border border-gray-300 rounded mb-2"
                                                                            />
                                                                            <label className="block text-xs text-gray-500 mb-1">Giá gốc</label>
                                                                            <input
                                                                                type="number"
                                                                                value={variantOriginalPrice}
                                                                                onChange={e => setVariantOriginalPrice(parseFloat(e.target.value))}
                                                                                placeholder="Giá gốc"
                                                                                className="w-full px-2 py-1 border border-gray-300 rounded mb-2"
                                                                            />
                                                                            <label className="block text-xs text-gray-500 mb-1">Giá bán</label>
                                                                            <input
                                                                                type="number"
                                                                                value={variantSellingPrice}
                                                                                onChange={e => setVariantSellingPrice(parseFloat(e.target.value))}
                                                                                placeholder="Giá bán"
                                                                                className="w-full px-2 py-1 border border-gray-300 rounded"
                                                                            />
                                                                        </>
                                                                    ) : (
                                                                        <>
                                                                            <div className="text-xs text-blue-600 font-medium mb-1">{variant.title}</div>
                                                                            <div className="font-semibold text-gray-900">{variant.name}</div>
                                                                            <div className="text-sm text-gray-500 line-through">Giá gốc: {variant.originalPrice.toLocaleString()} đ</div>
                                                                            <div className="text-sm text-gray-700">Giá bán: {variant.sellingPrice.toLocaleString()} đ</div>
                                                                            {variant.isOutOfStock && (
                                                                                <div className="text-sm font-semibold text-red-600 mt-1">Hết hàng</div>
                                                                            )}
                                                                        </>
                                                                    )}
                                                                </div>
                                                                {editingVariantIndex === idx ? (
                                                                    <>
                                                                        <button
                                                                            type="button"
                                                                            onClick={async () => {
                                                                                if (variantName && variantSellingPrice > 0) {
                                                                                    // Lưu thay đổi trực tiếp vào variant
                                                                                    if (!editingId) {
                                                                                        setFormData(prev => {
                                                                                            const updatedVariants = [...(prev.variants || [])];
                                                                                            updatedVariants[idx] = {
                                                                                                ...updatedVariants[idx],
                                                                                                title: variantTitle,
                                                                                                name: variantName,
                                                                                                sellingPrice: variantSellingPrice,
                                                                                                originalPrice: variantOriginalPrice
                                                                                            };
                                                                                            return { ...prev, variants: updatedVariants };
                                                                                        });
                                                                                        setEditingVariantIndex(null);
                                                                                        setVariantTitle('');
                                                                                        setVariantName('');
                                                                                        setVariantSellingPrice(0);
                                                                                        setVariantOriginalPrice(0);
                                                                                        setVariantImage('');
                                                                                    } else {
                                                                                        // Gọi API PATCH để update variant
                                                                                        try {
                                                                                            const variantData = {
                                                                                                title: variantTitle,
                                                                                                name: variantName,
                                                                                                sellingPrice: variantSellingPrice,
                                                                                                originalPrice: variantOriginalPrice,
                                                                                                images: [variant.images[0]],
                                                                                                inventory: variant.inventory,
                                                                                                isOutOfStock: variant.isOutOfStock || false
                                                                                            };
                                                                                            const response = await fetch(`/api/admin/products-mmo/${editingId}`, {
                                                                                                method: 'PATCH',
                                                                                                headers: { 'Content-Type': 'application/json' },
                                                                                                body: JSON.stringify({ action: 'update', variantIndex: idx, variantData })
                                                                                            });
                                                                                            if (response.ok) {
                                                                                                await fetchProducts();
                                                                                                // Lấy lại dữ liệu sản phẩm vừa sửa để cập nhật formData
                                                                                                if (editingId) {
                                                                                                    try {
                                                                                                        const res = await fetch(`/api/admin/products-mmo/${editingId}`);
                                                                                                        if (res.ok) {
                                                                                                            const data = await res.json();
                                                                                                            if (data.data) {
                                                                                                                setFormData({
                                                                                                                    ...data.data,
                                                                                                                    uses: data.data.uses || '',
                                                                                                                    variants: Array.isArray(data.data.variants) ? data.data.variants : [],
                                                                                                                });
                                                                                                            }
                                                                                                        }
                                                                                                    } catch { }
                                                                                                }
                                                                                                setEditingVariantIndex(null);
                                                                                                setVariantTitle('');
                                                                                                setVariantName('');
                                                                                                setVariantSellingPrice(0);
                                                                                                setVariantOriginalPrice(0);
                                                                                                setVariantImage('');
                                                                                            } else {
                                                                                                const errorData = await response.json();
                                                                                                alert('Lỗi cập nhật loại sản phẩm: ' + (errorData.error || 'Không thể cập nhật loại sản phẩm'));
                                                                                            }
                                                                                        } catch (error) {
                                                                                            alert('Lỗi khi cập nhật loại sản phẩm: ' + (error instanceof Error ? error.message : 'Unknown error'));
                                                                                        }
                                                                                    }
                                                                                }
                                                                            }}
                                                                            className="bg-green-600 text-white px-3 py-1 rounded-lg hover:bg-green-700 mr-2"
                                                                        >
                                                                            Lưu
                                                                        </button>
                                                                        <button
                                                                            type="button"
                                                                            onClick={() => {
                                                                                setEditingVariantIndex(null);
                                                                                setVariantTitle('');
                                                                                setVariantName('');
                                                                                setVariantSellingPrice(0);
                                                                                setVariantOriginalPrice(0);
                                                                                setVariantImage('');
                                                                            }}
                                                                            className="bg-gray-300 text-gray-800 px-3 py-1 rounded-lg hover:bg-gray-400"
                                                                        >
                                                                            Hủy
                                                                        </button>
                                                                    </>
                                                                ) : (
                                                                    <>
                                                                        <button
                                                                            type="button"
                                                                            onClick={() => toggleVariantOutOfStock(idx)}
                                                                            disabled={updatingVariantIndex === idx}
                                                                            className={`px-3 py-1 rounded-lg mr-2 disabled:opacity-50 ${variant.isOutOfStock
                                                                                ? 'bg-green-600 text-white hover:bg-green-700'
                                                                                : 'bg-orange-500 text-white hover:bg-orange-600'
                                                                                }`}
                                                                        >
                                                                            {updatingVariantIndex === idx
                                                                                ? 'Đang cập nhật...'
                                                                                : variant.isOutOfStock ? 'Đánh dấu còn hàng' : 'Đánh dấu hết hàng'}
                                                                        </button>
                                                                        <button
                                                                            type="button"
                                                                            onClick={() => {
                                                                                setVariantTitle(variant.title || '');
                                                                                setVariantName(variant.name);
                                                                                setVariantSellingPrice(variant.sellingPrice);
                                                                                setVariantOriginalPrice(variant.originalPrice);
                                                                                setVariantImage(variant.images[0] || '');
                                                                                setEditingVariantIndex(idx);
                                                                            }}
                                                                            className="bg-yellow-500 text-white px-3 py-1 rounded-lg hover:bg-yellow-600 mr-2"
                                                                        >
                                                                            Sửa
                                                                        </button>
                                                                        <button
                                                                            type="button"
                                                                            onClick={() => removeVariant(idx)}
                                                                            className="bg-red-600 text-white px-3 py-1 rounded-lg hover:bg-red-700"
                                                                        >
                                                                            Xóa
                                                                        </button>
                                                                    </>
                                                                )}
                                                                {/* Modal xác nhận xóa variant */}
                                                                {confirmDeleteVariantIndex !== null && (
                                                                    <div className="fixed inset-0 bg-black bg-opacity-40 flex items-center justify-center z-50">
                                                                        <div className="bg-white rounded-lg shadow-lg p-6 max-w-sm w-full">
                                                                            <h3 className="text-lg font-semibold mb-4 text-gray-900">Xác nhận xóa loại sản phẩm</h3>
                                                                            <p className="mb-6 text-gray-700">Bạn có chắc chắn muốn xóa loại sản phẩm này không?</p>
                                                                            <div className="flex justify-end gap-3">
                                                                                <button
                                                                                    onClick={cancelRemoveVariant}
                                                                                    className="px-4 py-2 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50"
                                                                                >
                                                                                    Hủy
                                                                                </button>
                                                                                <button
                                                                                    onClick={confirmRemoveVariant}
                                                                                    className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700"
                                                                                >
                                                                                    Xóa
                                                                                </button>
                                                                            </div>
                                                                        </div>
                                                                    </div>
                                                                )}
                                                            </div>
                                                        ))}
                                                    </div>
                                                </div>
                                            )}

                                            {/* Images list - for reference */}
                                            {formData.images.map((img, imageIndex) => (
                                                <div key={imageIndex} className="border border-gray-300 rounded-lg overflow-hidden">
                                                    <div className="flex gap-4 p-4 bg-white">
                                                        <div className="flex-shrink-0">
                                                            {/* eslint-disable-next-line @next/next/no-img-element */}
                                                            <img src={img} alt={`Product ${imageIndex + 1}`} className="w-24 h-24 object-cover rounded-lg" />
                                                        </div>
                                                        <div className="flex-1">
                                                            <h5 className="font-medium text-gray-900 mb-2">Ảnh số {imageIndex + 1}</h5>
                                                            <div className="flex gap-2">
                                                                <button
                                                                    type="button"
                                                                    onClick={() => removeImage(imageIndex)}
                                                                    className="px-3 py-1 text-sm bg-red-100 text-red-700 rounded hover:bg-red-200"
                                                                >
                                                                    Xóa ảnh
                                                                </button>
                                                            </div>
                                                        </div>
                                                    </div>
                                                </div>
                                            ))}
                                        </div>
                                    )}
                                </div>
                                {/* Basic Info */}
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                </div>
                                {/* Basic Info */}
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                    <div>
                                        <label className="block text-sm font-medium text-gray-700 mb-1">Tên sản phẩm *</label>
                                        <input
                                            type="text"
                                            name="name"
                                            value={formData.name}
                                            onChange={handleInputChange}
                                            required
                                            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                                        />
                                    </div>
                                    <div>
                                        <label className="block text-sm font-medium text-gray-700 mb-1">Danh mục *</label>
                                        <select
                                            name="category"
                                            value={formData.category}
                                            onChange={handleInputChange}
                                            required
                                            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                                        >
                                            <option value="">Chọn danh mục</option>
                                            {categories.map(cat => (
                                                <option key={cat._id} value={cat.name}>{cat.name}</option>
                                            ))}
                                        </select>
                                    </div>
                                </div>

                                {/* Price */}
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                    <div>
                                        <label className="block text-sm font-medium text-gray-700 mb-1">Giá gốc *</label>
                                        <input
                                            type="number"
                                            name="originalPrice"
                                            value={formData.originalPrice}
                                            onChange={handleInputChange}
                                            required
                                            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                                        />
                                    </div>
                                    <div>
                                        <label className="block text-sm font-medium text-gray-700 mb-1">Giá bán *</label>
                                        <input
                                            type="number"
                                            name="sellingPrice"
                                            value={formData.sellingPrice}
                                            onChange={handleInputChange}
                                            required
                                            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                                        />
                                    </div>
                                </div>

                                {/* Inventory */}
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                    <div>
                                        <label className="block text-sm font-medium text-gray-700 mb-1">Tồn kho *</label>
                                        <input
                                            type="number"
                                            name="inventory"
                                            value={formData.inventory}
                                            onChange={handleInputChange}
                                            required
                                            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                                        />
                                    </div>
                                    <div>
                                        <label className="block text-sm font-medium text-gray-700 mb-1">Đã bán *</label>
                                        <input
                                            type="number"
                                            name="sold"
                                            value={formData.sold}
                                            onChange={handleInputChange}
                                            required
                                            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                                        />
                                    </div>
                                </div>
                                {/* Description */}
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-2">Mô tả * (Kéo ảnh hoặc nhấp nút Chèn ảnh để thêm ảnh)</label>
                                    <div
                                        id="description-editor"
                                        contentEditable
                                        onBlur={() => {
                                            const editor = document.getElementById('description-editor');
                                            if (editor) {
                                                setFormData(prev => ({
                                                    ...prev,
                                                    description: editor.innerHTML || ''
                                                }));
                                            }
                                        }}
                                        suppressContentEditableWarning
                                        style={{ whiteSpace: 'pre-wrap', wordWrap: 'break-word' }}
                                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 min-h-32 bg-white"
                                        dangerouslySetInnerHTML={{ __html: formData.description || '' }}
                                    />
                                    {/* Image Insert Palette */}
                                    {formData.images.length > 0 && (
                                        <div className="mt-3 p-3 bg-gray-50 rounded-lg border border-gray-200">
                                            <p className="text-sm font-medium text-gray-700 mb-2">Chèn ảnh vào mô tả:</p>
                                            <div className="grid grid-cols-3 md:grid-cols-5 gap-2">
                                                {formData.images.map((img, idx) => (
                                                    <div key={idx} className="relative group">
                                                        {/* eslint-disable-next-line @next/next/no-img-element */}
                                                        <img src={img} alt={`insert-${idx}`} className="w-full h-16 object-cover rounded border border-gray-300 group-hover:border-blue-500 transition" />
                                                        <button
                                                            type="button"
                                                            onClick={() => insertImageIntoDescription(img)}
                                                            className="absolute inset-0 bg-black bg-opacity-0 group-hover:bg-opacity-40 flex items-center justify-center rounded transition opacity-0 group-hover:opacity-100"
                                                            title="Chèn ảnh"
                                                        >
                                                            <Copy size={16} className="text-white" />
                                                        </button>
                                                    </div>
                                                ))}
                                            </div>
                                        </div>
                                    )}
                                </div>

                                {/* Notes */}
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-1">Lưu ý</label>
                                    <textarea
                                        name="notes"
                                        value={formData.notes || ''}
                                        onChange={handleInputChange}
                                        rows={2}
                                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                                    />
                                </div>

                                {/* Uses (Công dụng) */}
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-1">Công dụng (mỗi dòng là 1 gạch đầu dòng)</label>
                                    <textarea
                                        name="uses"
                                        value={formData.uses || ''}
                                        onChange={handleInputChange}
                                        rows={3}
                                        placeholder="Nhập công dụng, mỗi dòng là một gạch đầu dòng"
                                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                                    />
                                    {/* Hiển thị preview dạng gạch đầu dòng */}
                                    {formData.uses && (
                                        <ul className="list-disc pl-6 mt-2 text-gray-700 text-sm">
                                            {formData.uses.split('\n').filter(line => line.trim() !== '').map((line, idx) => (
                                                <li key={idx}>{line}</li>
                                            ))}
                                        </ul>
                                    )}
                                </div>

                                {/* Tags */}
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-1">Nhãn (Tags)</label>
                                    <input
                                        type="text"
                                        onKeyPress={handleAddTag}
                                        placeholder="Nhập và bấm Enter"
                                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                                    />
                                    <div className="flex flex-wrap gap-2 mt-2">
                                        {formData.tags.map((tag, index) => (
                                            <span key={index} className="bg-blue-100 text-blue-800 px-3 py-1 rounded-full text-sm flex items-center gap-2">
                                                {tag}
                                                <button type="button" onClick={() => removeTag(index)} className="text-blue-600 hover:text-blue-900">
                                                    <X size={14} />
                                                </button>
                                            </span>
                                        ))}
                                    </div>
                                </div>

                                {/* Status Flags */}
                                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                                    <label className="flex items-center gap-2">
                                        <input
                                            type="checkbox"
                                            name="isOutstanding"
                                            checked={formData.isOutstanding}
                                            onChange={handleInputChange}
                                            className="w-4 h-4"
                                        />
                                        <span className="text-sm font-medium">Sản phẩm nổi bật</span>
                                    </label>
                                    <label className="flex items-center gap-2">
                                        <input
                                            type="checkbox"
                                            name="isDiscounted"
                                            checked={formData.isDiscounted}
                                            onChange={handleInputChange}
                                            className="w-4 h-4"
                                        />
                                        <span className="text-sm font-medium">Giảm giá</span>
                                    </label>
                                    <label className="flex items-center gap-2">
                                        <input
                                            type="checkbox"
                                            name="isBestSelling"
                                            checked={formData.isBestSelling}
                                            onChange={handleInputChange}
                                            className="w-4 h-4"
                                        />
                                        <span className="text-sm font-medium">Bán chạy</span>
                                    </label>
                                </div>

                                {/* Submit Buttons */}
                                <div className="flex gap-4 justify-end pt-6 border-t">
                                    <button
                                        type="button"
                                        onClick={() => setIsOpen(false)}
                                        className="px-6 py-2 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50"
                                    >
                                        Hủy
                                    </button>
                                    <button
                                        type="submit"
                                        disabled={loading}
                                        className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50"
                                    >
                                        {loading ? 'Đang lưu...' : 'Lưu sản phẩm'}
                                    </button>
                                </div>
                            </form>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
}

export default ProductMMOPage;