"use client";
import React, { useState } from "react";
import { Upload, Trash2, Save } from "lucide-react";
import Image from "next/image";
import ShootingHistory from "../components/event/shootinghistory";
import ListWinners from "../components/event/listWinners";

interface PrizeProduct {
    id: number;
    name: string;
    image: string;
    probability: number;
    rank: 'none' | 'first' | 'second' | 'third';
    price: number;
    code?: string;
    bonusBalance?: number;
    description?: string;
}

function EventPage() {
    const [products, setProducts] = useState<PrizeProduct[]>([]);
    const [loading, setLoading] = useState(false);

    // Tỷ lệ còn lại của mỗi sản phẩm (dùng cho logic quay)
    const [remainingProbability, setRemainingProbability] = useState<Record<number, number>>({});

    const totalProbability = products.reduce((sum, p) => sum + p.probability, 0);

    // Load dữ liệu từ MongoDB
    const loadProducts = async () => {
        try {
            setLoading(true);
            const response = await fetch('/api/admin/lucky-wheel');
            if (response.ok) {
                const data = await response.json();
                console.log('Data from MongoDB:', data);
                if (data.products && data.products.length > 0) {
                    // Đảm bảo mỗi sản phẩm có trường price
                    const productsWithPrice = data.products.map((p: PrizeProduct) => {
                        console.log('Product:', p.name, 'Price:', p.price);
                        return {
                            ...p,
                            price: p.price !== undefined && p.price !== null ? Number(p.price) : 0
                        };
                    });
                    setProducts(productsWithPrice);
                    const remaining: Record<number, number> = {};
                    productsWithPrice.forEach((p: PrizeProduct) => remaining[p.id] = p.probability);
                    setRemainingProbability(remaining);
                }
            }
        } catch (error) {
            console.error('Lỗi khi load dữ liệu:', error);
        } finally {
            setLoading(false);
        }
    };

    // Lưu dữ liệu vào MongoDB
    const saveProducts = async () => {
        try {
            setLoading(true);

            // Debug: Log dữ liệu trước khi gửi
            console.log('Saving products:', products);

            const response = await fetch('/api/admin/lucky-wheel', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ products })
            });

            const result = await response.json();
            console.log('Save response:', result);

            if (response.ok) {
                alert('Lưu cấu hình thành công!');
                // Reload để đảm bảo dữ liệu đồng bộ
                await loadProducts();
            } else {
                alert(`Lỗi khi lưu cấu hình: ${result.error || 'Unknown error'}`);
            }
        } catch (error) {
            console.error('Lỗi khi lưu:', error);
            alert('Lỗi khi lưu cấu hình!');
        } finally {
            setLoading(false);
        }
    };

    // Load dữ liệu khi component mount
    React.useEffect(() => {
        loadProducts();
    }, []);

    // Tạo mã ngẫu nhiên
    const generateRandomCode = () => {
        const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
        let code = '';
        for (let i = 0; i < 8; i++) {
            code += chars.charAt(Math.floor(Math.random() * chars.length));
        }
        return code;
    };

    // Thêm sản phẩm mới
    const addProduct = () => {
        const newId = products.length > 0 ? Math.max(...products.map(p => p.id)) + 1 : 1;
        const newProduct: PrizeProduct = {
            id: newId,
            name: `Sản phẩm ${newId}`,
            image: '',
            probability: 0,
            rank: 'none',
            price: 0,
            code: generateRandomCode(),
            bonusBalance: 0,
            description: ''
        };
        setProducts([...products, newProduct]);
        setRemainingProbability(prev => ({ ...prev, [newId]: 0 }));
    };

    // Xóa sản phẩm
    const deleteProduct = (id: number) => {
        if (confirm('Bạn có chắc muốn xóa sản phẩm này?')) {
            setProducts(products.filter(p => p.id !== id));
            setRemainingProbability(prev => {
                const newRemaining = { ...prev };
                delete newRemaining[id];
                return newRemaining;
            });
        }
    };

    const updateProduct = (id: number, field: keyof PrizeProduct, value: string | number) => {
        setProducts(prev => prev.map(p =>
            p.id === id ? { ...p, [field]: value } : p
        ));
        // Cập nhật remainingProbability nếu thay đổi probability
        if (field === 'probability') {
            setRemainingProbability(prev => ({ ...prev, [id]: value as number }));
        }
    };

    // Logic quay: chọn sản phẩm có tỷ lệ cao nhất, nếu nhiều sản phẩm cùng tỷ lệ thì random
    const spinWheel = () => {
        // Tìm tỷ lệ cao nhất còn lại
        const maxProb = Math.max(...Object.values(remainingProbability));

        if (maxProb <= 0) {
            alert("Tất cả sản phẩm đã hết tỷ lệ! Vui lòng reset.");
            return null;
        }

        // Lấy tất cả sản phẩm có tỷ lệ cao nhất
        const maxProbProducts = products.filter(p => remainingProbability[p.id] === maxProb);

        // Random 1 sản phẩm từ danh sách
        const selectedProduct = maxProbProducts[Math.floor(Math.random() * maxProbProducts.length)];

        // Giảm tỷ lệ xuống 1%
        setRemainingProbability(prev => ({
            ...prev,
            [selectedProduct.id]: Math.max(0, prev[selectedProduct.id] - 1)
        }));

        return selectedProduct;
    };

    // Reset tất cả tỷ lệ về ban đầu
    const resetProbabilities = () => {
        const reset: Record<number, number> = {};
        products.forEach(p => reset[p.id] = p.probability);
        setRemainingProbability(reset);
    };

    const handleImageUpload = (id: number, file: File) => {
        const reader = new FileReader();
        reader.onloadend = () => {
            updateProduct(id, 'image', reader.result as string);
        };
        reader.readAsDataURL(file);
    };

    const getRankLabel = (rank: string) => {
        switch (rank) {
            case 'first': return 'Giải Nhất';
            case 'second': return 'Giải Nhì';
            case 'third': return 'Giải Ba';
            default: return 'Không';
        }
    };

    const getRankColor = (rank: string) => {
        switch (rank) {
            case 'first': return 'bg-yellow-500 text-white';
            case 'second': return 'bg-gray-400 text-white';
            case 'third': return 'bg-orange-600 text-white';
            default: return 'bg-gray-100 text-gray-600';
        }
    };

    return (
        <div className="p-4 md:p-6 lg:p-8 bg-gray-50 min-h-screen">
            <div className="max-w-7xl mx-auto">
                {/* Header */}
                <div className="bg-white rounded-xl shadow-sm p-6 mb-6">
                    <div className="flex items-center justify-between mb-2">
                        <h1 className="text-2xl md:text-3xl font-black text-slate-900">
                            Quản lý Sản phẩm Vòng quay
                        </h1>
                        <div className="flex gap-2">
                            <button
                                onClick={addProduct}
                                className="flex items-center gap-2 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors font-semibold"
                            >
                                + Thêm sản phẩm
                            </button>
                            <button
                                onClick={resetProbabilities}
                                className="flex items-center gap-2 px-4 py-2 bg-gray-600 text-white rounded-lg hover:bg-gray-700 transition-colors font-semibold"
                            >
                                Reset tỷ lệ
                            </button>
                            <button
                                onClick={saveProducts}
                                disabled={loading}
                                className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors font-semibold disabled:opacity-50"
                            >
                                <Save size={20} />
                                {loading ? 'Đang lưu...' : 'Lưu cấu hình'}
                            </button>
                        </div>
                    </div>

                    {/* Total Probability Info */}
                    <div className="mt-4 p-4 rounded-lg font-semibold bg-blue-100 text-blue-800">
                        Tổng tỷ lệ: {totalProbability}%
                        {totalProbability > 100 && <span className="ml-2 text-red-600">(Vượt quá 100%!)</span>}
                    </div>
                </div>

                {/* Products Grid */}
                {products.length === 0 ? (
                    <div className="bg-white rounded-xl shadow-sm p-12 text-center">
                        <p className="text-gray-500 text-lg mb-4">Chưa có sản phẩm nào</p>
                        <button
                            onClick={addProduct}
                            className="px-6 py-3 bg-orange-500 text-white rounded-lg hover:bg-orange-600 transition-colors font-semibold"
                        >
                            + Tạo sản phẩm đầu tiên
                        </button>
                    </div>
                ) : (
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                        {products.map((product, index) => (
                            <div key={product.id} className="bg-white rounded-xl shadow-sm p-6 hover:shadow-md transition-shadow">
                                {/* Header */}
                                <div className="flex items-center justify-between mb-4">
                                    <div className="flex items-center gap-3">
                                        <span className="flex items-center justify-center w-8 h-8 bg-gradient-to-br from-orange-500 to-orange-600 text-white rounded-full font-bold text-sm">
                                            {index + 1}
                                        </span>
                                        <div>
                                            <h3 className="font-bold text-slate-800">Sản phẩm #{index + 1}</h3>
                                            {product.price > 0 && (
                                                <p className="text-xs font-semibold text-green-600">
                                                    {new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(product.price)}
                                                </p>
                                            )}
                                        </div>
                                    </div>
                                    <div className="flex items-center gap-2">
                                        <span className={`px-3 py-1 rounded-full text-xs font-bold ${getRankColor(product.rank)}`}>
                                            {getRankLabel(product.rank)}
                                        </span>
                                        <button
                                            onClick={() => deleteProduct(product.id)}
                                            className="text-red-500 hover:text-red-700 transition-colors"
                                            title="Xóa sản phẩm"
                                        >
                                            <Trash2 size={18} />
                                        </button>
                                    </div>
                                </div>

                                <div className="space-y-4">
                                    {/* Product Name */}
                                    <div>
                                        <label className="block text-sm font-semibold text-slate-700 mb-2">
                                            Tên sản phẩm
                                        </label>
                                        <input
                                            type="text"
                                            value={product.name}
                                            onChange={(e) => updateProduct(product.id, 'name', e.target.value)}
                                            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-transparent outline-none transition-all"
                                            placeholder="Nhập tên sản phẩm..."
                                        />
                                    </div>

                                    {/* Product Description */}
                                    <div>
                                        <label className="block text-sm font-semibold text-slate-700 mb-2">
                                            Mô tả sản phẩm
                                        </label>
                                        <textarea
                                            value={product.description || ''}
                                            onChange={(e) => updateProduct(product.id, 'description', e.target.value)}
                                            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-transparent outline-none transition-all resize-none"
                                            placeholder="Nhập mô tả chi tiết về sản phẩm..."
                                            rows={3}
                                        />
                                        {product.description && (
                                            <p className="mt-1 text-xs text-gray-500">
                                                {product.description.length} ký tự
                                            </p>
                                        )}
                                    </div>

                                    {/* Product Code */}
                                    <div>
                                        <label className="block text-sm font-semibold text-slate-700 mb-2">
                                            Mã sản phẩm (8 ký tự)
                                        </label>
                                        <div className="flex gap-2">
                                            <input
                                                type="text"
                                                value={product.code || ''}
                                                onChange={(e) => {
                                                    const value = e.target.value
                                                        .replace(/[^A-Za-z0-9]/g, '')
                                                        .toUpperCase()
                                                        .slice(0, 8);
                                                    updateProduct(product.id, 'code', value);
                                                }}
                                                className="flex-1 px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-transparent outline-none transition-all font-mono text-lg tracking-wider"
                                                placeholder="ABC12345"
                                                maxLength={8}
                                            />
                                            <button
                                                onClick={() => updateProduct(product.id, 'code', generateRandomCode())}
                                                className="px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition-colors font-semibold whitespace-nowrap"
                                                title="Tạo mã ngẫu nhiên 8 ký tự"
                                            >
                                                🎲 Tạo mã
                                            </button>
                                        </div>
                                        {product.code && (
                                            <div className="mt-2 px-3 py-2 bg-purple-50 rounded-lg">
                                                <span className="text-xs font-semibold text-purple-700">Mã: </span>
                                                <span className="text-sm font-mono font-bold text-purple-900">{product.code}</span>
                                                {product.code.length < 8 && (
                                                    <span className="ml-2 text-xs text-red-600">(Đủ 8 ký tự)</span>
                                                )}
                                            </div>
                                        )}
                                    </div>

                                    {/* Price Input */}
                                    <div>
                                        <label className="block text-sm font-semibold text-slate-700 mb-2">
                                            Giá sản phẩm
                                        </label>
                                        <div className="relative">
                                            <input
                                                type="number"
                                                value={product.price || 0}
                                                onChange={(e) => updateProduct(product.id, 'price', parseFloat(e.target.value) || 0)}
                                                className="w-full px-4 py-2 pr-12 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-transparent outline-none transition-all"
                                                placeholder="Nhập giá..."
                                                min="0"
                                                step="1000"
                                            />
                                            <span className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-500 font-semibold">
                                                ₫
                                            </span>
                                        </div>
                                        <div className="mt-1 text-xs text-gray-500">
                                            {product.price > 0 && (
                                                <span className="font-medium text-orange-600">
                                                    {new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(product.price)}
                                                </span>
                                            )}
                                        </div>
                                    </div>

                                    {/* Bonus Balance Input */}
                                    <div>
                                        <label className="block text-sm font-semibold text-slate-700 mb-2">
                                            💰 Tiền thưởng thêm (cộng vào số dư)
                                        </label>
                                        <div className="relative">
                                            <input
                                                type="number"
                                                value={product.bonusBalance || 0}
                                                onChange={(e) => updateProduct(product.id, 'bonusBalance', parseFloat(e.target.value) || 0)}
                                                className="w-full px-4 py-2 pr-12 border border-green-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent outline-none transition-all bg-green-50"
                                                placeholder="Nhập số tiền thưởng..."
                                                min="0"
                                                step="1000"
                                            />
                                            <span className="absolute right-4 top-1/2 -translate-y-1/2 text-green-600 font-semibold">
                                                ₫
                                            </span>
                                        </div>
                                        {product.bonusBalance && product.bonusBalance > 0 && (
                                            <div className="mt-2 px-3 py-2 bg-green-50 border border-green-200 rounded-lg">
                                                <span className="text-xs font-semibold text-green-700">🎁 Thưởng: </span>
                                                <span className="text-sm font-bold text-green-800">
                                                    {new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(product.bonusBalance)}
                                                </span>
                                            </div>
                                        )}
                                        <p className="mt-1 text-xs text-gray-500 italic">
                                            Người dùng sẽ được cộng thêm số tiền này vào tài khoản khi trúng
                                        </p>
                                    </div>

                                    {/* Image Upload */}
                                    <div>
                                        <label className="block text-sm font-semibold text-slate-700 mb-2">
                                            Hình ảnh
                                        </label>
                                        <div className="flex items-center gap-4">
                                            {product.image ? (
                                                <div className="relative w-20 h-20 border-2 border-gray-200 rounded-lg overflow-hidden group">
                                                    <Image
                                                        src={product.image}
                                                        alt={product.name}
                                                        fill
                                                        className="object-cover"
                                                    />
                                                    <button
                                                        onClick={() => updateProduct(product.id, 'image', '')}
                                                        className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center"
                                                    >
                                                        <Trash2 size={20} className="text-white" />
                                                    </button>
                                                </div>
                                            ) : (
                                                <label className="w-20 h-20 border-2 border-dashed border-gray-300 rounded-lg flex items-center justify-center cursor-pointer hover:border-orange-500 hover:bg-orange-50 transition-all">
                                                    <input
                                                        type="file"
                                                        accept="image/*"
                                                        className="hidden"
                                                        onChange={(e) => {
                                                            const file = e.target.files?.[0];
                                                            if (file) handleImageUpload(product.id, file);
                                                        }}
                                                    />
                                                    <Upload size={24} className="text-gray-400" />
                                                </label>
                                            )}
                                            <span className="text-xs text-gray-500">
                                                Click để tải ảnh lên
                                            </span>
                                        </div>
                                    </div>

                                    {/* Probability Slider */}
                                    <div>
                                        <div className="flex items-center justify-between mb-2">
                                            <label className="block text-sm font-semibold text-slate-700">
                                                Tỷ lệ trúng thưởng
                                            </label>
                                            <div className="flex items-center gap-2">
                                                <span className="text-lg font-bold text-orange-600">
                                                    {product.probability}%
                                                </span>
                                                <span className="text-sm text-slate-500">
                                                    (Còn: {remainingProbability[product.id]}%)
                                                </span>
                                            </div>
                                        </div>
                                        <input
                                            type="range"
                                            min="0"
                                            max="10"
                                            step="0.1"
                                            value={product.probability}
                                            onChange={(e) => updateProduct(product.id, 'probability', parseFloat(e.target.value))}
                                            className="w-full h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer accent-orange-500"
                                        />
                                        <div className="flex justify-between text-xs text-gray-500 mt-1">
                                            <span>0%</span>
                                            <span>5%</span>
                                            <span>10%</span>
                                        </div>
                                    </div>

                                    {/* Rank Selection */}
                                    <div>
                                        <label className="block text-sm font-semibold text-slate-700 mb-2">
                                            Hạng giải thưởng
                                        </label>
                                        <select
                                            value={product.rank}
                                            onChange={(e) => updateProduct(product.id, 'rank', e.target.value)}
                                            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-transparent outline-none transition-all"
                                        >
                                            <option value="none">Không có hạng</option>
                                            <option value="first">🥇 Giải Đặc biệt</option>
                                            <option value="second">🥈 Giải Nhất</option>
                                            <option value="third">🥉 Giải Nhì</option>
                                        </select>
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>
                )}

                {/* Preview Button
                <div className="mt-8 flex justify-center gap-4">
                    <button
                        onClick={handleTestSpin}
                        className="inline-flex items-center gap-2 px-6 py-3 bg-gradient-to-r from-green-500 to-green-600 text-white rounded-lg hover:from-green-600 hover:to-green-700 transition-all font-bold shadow-lg"
                    >
                        🎯 Test quay (Random)
                    </button>
                    <button className="inline-flex items-center gap-2 px-6 py-3 bg-gradient-to-r from-orange-500 to-orange-600 text-white rounded-lg hover:from-orange-600 hover:to-orange-700 transition-all font-bold shadow-lg">
                        <Eye size={20} />
                        Xem trước vòng quay
                    </button>
                </div> */}
            </div>
            <ShootingHistory />
            <ListWinners />
        </div>


    );
}

export default EventPage;