'use client';
import { useEffect, useState } from 'react';
import { Trash2, Eye, Calendar, Package, DollarSign, Image, Video, X, Info, User } from 'lucide-react';

interface ShopProduct {
    _id: string;
    userId: string;
    name: string;
    description: string;
    category: string;
    price: string;
    sellingPrice?: string;
    images?: string[];
    image?: string;
    videoUrl?: string;
    views: number;
    sold: number;
    isActive: boolean;
    status?: 'active' | 'inactive' | 'sold';
    createdAt: string;
}

interface SellerInfo {
    _id?: string;
    uid?: string;
    displayName?: string;
    email?: string;
    photoURL?: string;
    bio?: string;
    phone?: string;
    createdAt?: string;
}

function ShopMMO() {
    const [products, setProducts] = useState<ShopProduct[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [successMsg, setSuccessMsg] = useState<string | null>(null);
    const [deleting, setDeleting] = useState<string | null>(null);
    const [searchTerm, setSearchTerm] = useState('');
    const [selectedProduct, setSelectedProduct] = useState<ShopProduct | null>(null);
    const [sellerInfo, setSellerInfo] = useState<SellerInfo | null>(null);
    const [loadingSellerInfo, setLoadingSellerInfo] = useState(false);

    useEffect(() => {
        fetchProducts();
    }, []);

    const fetchProducts = async () => {
        try {
            setLoading(true);
            setError(null);
            const res = await fetch('/api/shopmmo/products?limit=1000', {
                cache: 'no-store',
            });
            if (res.ok) {
                const data = await res.json();
                setProducts(Array.isArray(data.data) ? data.data : []);
            } else {
                setError('Không thể tải danh sách sản phẩm');
            }
        } catch (err) {
            setError(err instanceof Error ? err.message : 'Lỗi khi tải dữ liệu');
        } finally {
            setLoading(false);
        }
    };

    const handleDelete = async (productId: string, productName: string) => {
        if (!confirm(`Xóa sản phẩm "${productName}"? Hành động này không thể hoàn tác.`)) return;

        try {
            setDeleting(productId);
            const res = await fetch(`/api/shopmmo/products/${productId}`, {
                method: 'DELETE',
            });

            if (res.ok) {
                setProducts((prev) => prev.filter((p) => p._id !== productId));
                setSuccessMsg('Xóa sản phẩm thành công');
                setTimeout(() => setSuccessMsg(null), 3000);
            } else {
                const body = await res.json().catch(() => ({}));
                alert(body?.error || 'Không thể xóa sản phẩm');
            }
        } catch (err) {
            alert(err instanceof Error ? err.message : 'Lỗi mạng');
        } finally {
            setDeleting(null);
        }
    };

    const filteredProducts = products.filter((p) =>
        p.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        p.description.toLowerCase().includes(searchTerm.toLowerCase()) ||
        p.category.toLowerCase().includes(searchTerm.toLowerCase())
    );

    const fetchSellerInfo = async (userId: string) => {
        try {
            setLoadingSellerInfo(true);
            const res = await fetch(`/api/users/${userId}`, {
                cache: 'no-store',
            });
            if (res.ok) {
                const data = await res.json();
                setSellerInfo(data.data || data);
            } else {
                setSellerInfo(null);
            }
        } catch (err) {
            console.error('Lỗi khi tải thông tin người bán:', err);
            setSellerInfo(null);
        } finally {
            setLoadingSellerInfo(false);
        }
    };

    const handleViewDetail = (product: ShopProduct) => {
        setSelectedProduct(product);
        fetchSellerInfo(product.userId);
    };

    return (
        <div className="min-h-screen bg-gradient-to-b from-white to-orange-50/30">
            {/* Header */}
            <div className="bg-gradient-to-r from-orange-500 to-orange-600 text-white px-6 py-8">
                <h1 className="text-4xl font-bold mb-2">Quản lý Shop MMO</h1>
                <p className="text-orange-100">Hiển thị và quản lý tất cả sản phẩm đã đăng</p>
            </div>

            <main className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-8">
                {/* Stats */}
                <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-8">
                    <div className="bg-white rounded-lg shadow p-6 border-l-4 border-orange-500">
                        <div className="flex items-center justify-between">
                            <div>
                                <p className="text-gray-600 text-sm">Tổng sản phẩm</p>
                                <p className="text-3xl font-bold text-gray-900">{products.length}</p>
                            </div>
                            <Package className="text-orange-500" size={32} />
                        </div>
                    </div>
                    <div className="bg-white rounded-lg shadow p-6 border-l-4 border-green-500">
                        <div className="flex items-center justify-between">
                            <div>
                                <p className="text-gray-600 text-sm">Đang hoạt động</p>
                                <p className="text-3xl font-bold text-gray-900">{products.filter((p) => p.isActive).length}</p>
                            </div>
                            <Eye className="text-green-500" size={32} />
                        </div>
                    </div>
                    <div className="bg-white rounded-lg shadow p-6 border-l-4 border-purple-500">
                        <div className="flex items-center justify-between">
                            <div>
                                <p className="text-gray-600 text-sm">Tổng lượt xem</p>
                                <p className="text-3xl font-bold text-gray-900">{products.reduce((sum, p) => sum + (Number(p.views) || 0), 0)}</p>
                            </div>
                            <Eye className="text-purple-500" size={32} />
                        </div>
                    </div>
                    <div className="bg-white rounded-lg shadow p-6 border-l-4 border-red-500">
                        <div className="flex items-center justify-between">
                            <div>
                                <p className="text-gray-600 text-sm">Tổng đã bán</p>
                                <p className="text-3xl font-bold text-gray-900">{products.reduce((sum, p) => sum + (Number(p.sold) || 0), 0)}</p>
                            </div>
                            <DollarSign className="text-red-500" size={32} />
                        </div>
                    </div>
                </div>

                {/* Search Bar */}
                <div className="mb-6">
                    <input
                        type="text"
                        placeholder="Tìm kiếm sản phẩm..."
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                        className="w-full px-4 py-3 rounded-lg border border-gray-300 focus:outline-none focus:ring-2 focus:ring-orange-500 focus:border-transparent"
                    />
                </div>

                {/* Messages */}
                {error && (
                    <div className="mb-6 rounded-lg bg-red-50 p-4 text-red-700 border border-red-200">
                        {error}
                    </div>
                )}
                {successMsg && (
                    <div className="mb-6 rounded-lg bg-green-50 p-4 text-green-700 border border-green-200 flex items-center gap-2">
                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                        </svg>
                        {successMsg}
                    </div>
                )}

                {/* Loading */}
                {loading && (
                    <div className="flex justify-center py-12">
                        <div className="h-8 w-8 animate-spin rounded-full border-4 border-gray-300 border-t-orange-500"></div>
                    </div>
                )}

                {/* Empty State */}
                {!loading && filteredProducts.length === 0 && (
                    <div className="rounded-lg border-2 border-dashed border-gray-300 bg-gray-50 p-12 text-center">
                        <Package size={48} className="mx-auto mb-4 text-gray-400" />
                        <p className="text-gray-600 text-lg">{searchTerm ? 'Không tìm thấy sản phẩm nào' : 'Không có sản phẩm nào'}</p>
                    </div>
                )}

                {/* Products Table */}
                {!loading && filteredProducts.length > 0 && (
                    <div className="space-y-4">
                        {filteredProducts.map((product) => (
                            <div key={product._id} className="bg-white rounded-lg shadow-md overflow-hidden hover:shadow-lg transition">
                                <div className="p-6">
                                    <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
                                        {/* Image */}
                                        <div className="md:col-span-1">
                                            {(product.images?.[0] || product.image) && (
                                                <div className="relative h-48 w-full overflow-hidden rounded-lg bg-gray-100">
                                                    {/* eslint-disable-next-line @next/next/no-img-element */}
                                                    <img
                                                        src={product.images?.[0] || product.image || ''}
                                                        alt={product.name}
                                                        className="h-full w-full object-cover"
                                                    />
                                                </div>
                                            )}
                                        </div>

                                        {/* Information */}
                                        <div className="md:col-span-3">
                                            <div className="flex justify-between items-start mb-4">
                                                <div>
                                                    <h3 className="text-2xl font-bold text-gray-900 mb-2">{product.name}</h3>
                                                    <div className="flex gap-2 flex-wrap mb-3">
                                                        <span className={`px-3 py-1 rounded-full text-sm font-medium ${product.isActive
                                                            ? 'bg-green-100 text-green-700'
                                                            : 'bg-red-100 text-red-700'
                                                            }`}>
                                                            {product.isActive ? '✓ Hoạt động' : '✗ Tắt'}
                                                        </span>
                                                        {product.status === 'sold' && (
                                                            <span className="px-3 py-1 rounded-full text-sm font-medium bg-purple-100 text-purple-700">
                                                                Đã bán
                                                            </span>
                                                        )}
                                                    </div>
                                                </div>
                                                <div className="flex gap-2">
                                                    <button
                                                        onClick={() => handleViewDetail(product)}
                                                        className="flex items-center gap-2 px-4 py-2 rounded-lg bg-blue-50 text-blue-600 hover:bg-blue-100 transition"
                                                    >
                                                        <Info size={18} />
                                                        Chi tiết
                                                    </button>
                                                    <button
                                                        onClick={() => handleDelete(product._id, product.name)}
                                                        disabled={deleting === product._id}
                                                        className="flex items-center gap-2 px-4 py-2 rounded-lg bg-red-50 text-red-600 hover:bg-red-100 transition disabled:opacity-50"
                                                    >
                                                        <Trash2 size={18} />
                                                        {deleting === product._id ? 'Đang xóa...' : 'Xóa'}
                                                    </button>
                                                </div>
                                            </div>

                                            {/* Description */}
                                            <p className="text-gray-600 mb-4 line-clamp-2">{product.description}</p>

                                            {/* Details Grid */}
                                            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-4">
                                                <div className="bg-orange-50 p-3 rounded-lg">
                                                    <p className="text-gray-600 text-xs">Giá</p>
                                                    <p className="text-xl font-bold text-orange-600">{product.sellingPrice || product.price}</p>
                                                </div>
                                                <div className="bg-blue-50 p-3 rounded-lg">
                                                    <p className="flex items-center gap-1 text-gray-600 text-xs">
                                                        <Eye size={14} />
                                                        Lượt xem
                                                    </p>
                                                    <p className="text-xl font-bold text-blue-600">{product.views}</p>
                                                </div>
                                                <div className="bg-purple-50 p-3 rounded-lg">
                                                    <p className="text-gray-600 text-xs">Đã bán</p>
                                                    <p className="text-xl font-bold text-purple-600">{product.sold}</p>
                                                </div>
                                                <div className="bg-gray-50 p-3 rounded-lg">
                                                    <p className="text-gray-600 text-xs">Danh mục</p>
                                                    <p className="text-sm font-semibold text-gray-900 truncate">{product.category}</p>
                                                </div>
                                            </div>

                                            {/* Additional Info */}
                                            <div className="flex gap-4 flex-wrap text-sm text-gray-600">
                                                <div className="flex items-center gap-1">
                                                    <Calendar size={16} className="text-gray-400" />
                                                    Đăng: {new Date(product.createdAt).toLocaleDateString('vi-VN')}
                                                </div>
                                                {product.images && product.images.length > 0 && (
                                                    <div className="flex items-center gap-1">
                                                        <Image size={16} className="text-gray-400" />
                                                        {product.images.length} ảnh
                                                    </div>
                                                )}
                                                {product.videoUrl && (
                                                    <div className="flex items-center gap-1">
                                                        <Video size={16} className="text-gray-400" />
                                                        Có video
                                                    </div>
                                                )}
                                                <div className="flex items-center gap-1">
                                                    <span>User ID: {product.userId}</span>
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>
                )}

                {/* Result Count */}
                {!loading && (
                    <div className="mt-8 text-center text-gray-600">
                        Hiển thị {filteredProducts.length} / {products.length} sản phẩm
                    </div>
                )}
            </main>

            {/* Detail Modal */}
            {selectedProduct && (
                <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center overflow-y-auto py-8">
                    <div className="bg-white rounded-lg max-w-2xl w-full mx-4 shadow-xl">
                        {/* Header */}
                        <div className="flex justify-between items-center p-6 border-b border-gray-200">
                            <h2 className="text-2xl font-bold text-gray-900">Chi tiết sản phẩm</h2>
                            <button
                                onClick={() => {
                                    setSelectedProduct(null);
                                    setSellerInfo(null);
                                }}
                                className="p-2 hover:bg-gray-100 rounded-full transition"
                            >
                                <X size={24} className="text-gray-600" />
                            </button>
                        </div>

                        {/* Content */}
                        <div className="p-6 space-y-6">
                            {/* Sản phẩm */}
                            <div className="bg-gray-50 p-4 rounded-lg">
                                <h3 className="font-bold text-lg text-gray-900 mb-4">Thông tin sản phẩm</h3>
                                {selectedProduct.images?.[0] || selectedProduct.image ? (
                                    <div className="mb-4">
                                        {/* eslint-disable-next-line @next/next/no-img-element */}
                                        <img
                                            src={selectedProduct.images?.[0] || selectedProduct.image || ''}
                                            alt={selectedProduct.name}
                                            className="w-full h-64 object-cover rounded-lg"
                                        />
                                    </div>
                                ) : null}
                                <div className="space-y-2">
                                    <p><span className="font-semibold text-gray-700">Tên sản phẩm:</span> {selectedProduct.name}</p>
                                    <p><span className="font-semibold text-gray-700">Mô tả:</span> {selectedProduct.description}</p>
                                    <p><span className="font-semibold text-gray-700">Danh mục:</span> {selectedProduct.category}</p>
                                    <p><span className="font-semibold text-gray-700">Giá:</span> {selectedProduct.sellingPrice || selectedProduct.price}</p>
                                    <p><span className="font-semibold text-gray-700">Lượt xem:</span> {selectedProduct.views}</p>
                                    <p><span className="font-semibold text-gray-700">Đã bán:</span> {selectedProduct.sold}</p>
                                    <p><span className="font-semibold text-gray-700">Trạng thái:</span> {selectedProduct.isActive ? '✓ Hoạt động' : '✗ Tắt'}</p>
                                    <p><span className="font-semibold text-gray-700">Ngày đăng:</span> {new Date(selectedProduct.createdAt).toLocaleDateString('vi-VN')}</p>
                                    {selectedProduct.videoUrl && (
                                        <p><span className="font-semibold text-gray-700">Video:</span> <a href={selectedProduct.videoUrl} target="_blank" rel="noopener noreferrer" className="text-blue-600 hover:underline">Xem video</a></p>
                                    )}
                                </div>
                            </div>

                            {/* Thông tin người bán */}
                            <div className="bg-blue-50 p-4 rounded-lg">
                                <div className="flex items-center gap-2 mb-4">
                                    <User size={20} className="text-blue-600" />
                                    <h3 className="font-bold text-lg text-gray-900">Thông tin người bán</h3>
                                </div>
                                {loadingSellerInfo ? (
                                    <div className="flex justify-center py-4">
                                        <div className="h-8 w-8 animate-spin rounded-full border-4 border-blue-300 border-t-blue-600"></div>
                                    </div>
                                ) : sellerInfo ? (
                                    <div className="space-y-2">
                                        {sellerInfo.photoURL && (
                                            <div className="mb-3">
                                                {/* eslint-disable-next-line @next/next/no-img-element */}
                                                <img
                                                    src={sellerInfo.photoURL}
                                                    alt={sellerInfo.displayName || 'User'}
                                                    className="w-24 h-24 rounded-full object-cover border-2 border-blue-200"
                                                />
                                            </div>
                                        )}
                                        <p><span className="font-semibold text-gray-700">Tên:</span> {sellerInfo.displayName || 'N/A'}</p>
                                        <p><span className="font-semibold text-gray-700">Email:</span> {sellerInfo.email || 'N/A'}</p>
                                        <p><span className="font-semibold text-gray-700">Phone:</span> {sellerInfo.phone || 'N/A'}</p>
                                        <p><span className="font-semibold text-gray-700">Bio:</span> {sellerInfo.bio || 'N/A'}</p>
                                        <p><span className="font-semibold text-gray-700">Tham gia:</span> {sellerInfo.createdAt ? new Date(sellerInfo.createdAt).toLocaleDateString('vi-VN') : 'N/A'}</p>
                                        <p><span className="font-semibold text-gray-700">User ID:</span> <span className="text-xs text-gray-600 break-all">{sellerInfo.uid || sellerInfo._id || selectedProduct.userId}</span></p>
                                    </div>
                                ) : (
                                    <p className="text-gray-600">Không tìm thấy thông tin người bán</p>
                                )}
                            </div>
                        </div>

                        {/* Footer */}
                        <div className="px-6 py-4 border-t border-gray-200 flex gap-2">
                            <button
                                onClick={() => {
                                    setSelectedProduct(null);
                                    setSellerInfo(null);
                                }}
                                className="flex-1 px-4 py-2 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 transition font-medium"
                            >
                                Đóng
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
export default ShopMMO;