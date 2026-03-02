"use client";

import Header from "../components/layout/Header";
import Footer from "../components/layout/Footer";
import Image from 'next/image';
import { useRouter } from 'next/navigation';
// ...existing code...

import { useEffect, useState } from 'react';
import useFirebaseAuth from '../hooks/useFirebaseAuth';

interface CartItem {
    _id: string;
    name: string;
    image?: string;
    subImages?: string[];
    stock?: number;
    quantity: number;
    price: number;
    originalPrice?: number;
    selectedVersion?: string;
    selectedColor?: string;
    selectedVersionImage?: string;
    selectedColorImage?: string;
    selectedColorCode?: string;
    versions?: (string | { name: string; image?: string; _id?: string })[];
    colors?: (string | { color: string; image?: string; colorCode?: string })[];
}

// Helper function to create unique key for cart item
const getCartItemKey = (item: CartItem): string => {
    return `${item._id}-${item.selectedVersion || ''}-${item.selectedColor || ''}`;
};

function Cart() {
    const router = useRouter();
    const { user } = useFirebaseAuth();
    const [cartItems, setCartItems] = useState<CartItem[]>([]);
    const [selectedItems, setSelectedItems] = useState<string[]>([]);
    const allSelected = cartItems.length > 0 && selectedItems.length === cartItems.length;
    const [cartLoading, setCartLoading] = useState(false);
    const [itemLoading, setItemLoading] = useState<string | null>(null); // loading cho từng item

    // Fetch cart from backend when user is authenticated
    useEffect(() => {
        const fetchCart = async () => {
            if (!user) return;
            setCartLoading(true);
            try {
                const token = await user.getIdToken();
                const res = await fetch('/api/cart', {
                    headers: {
                        Authorization: `Bearer ${token}`,
                    },
                });
                const data = await res.json();
                console.log('📦 Cart loaded from API:', data.cart);
                setCartItems(data.cart || []);
                // Tích chọn sản phẩm vừa mua nếu có
                if (typeof window !== 'undefined') {
                    const selected = localStorage.getItem('selectedCartItems');
                    if (selected) {
                        try {
                            const ids = JSON.parse(selected);
                            if (Array.isArray(ids) && ids.length > 0) {
                                setSelectedItems(ids);
                            }
                        } catch { }
                        localStorage.removeItem('selectedCartItems');
                    }
                }
            } catch {
                setCartItems([]);
            } finally {
                setCartLoading(false);
            }
        };
        if (user) fetchCart();
    }, [user]);

    // ...existing code...

    // Cập nhật số lượng sản phẩm trong giỏ hàng
    const updateQuantity = async (id: string, quantity: number) => {
        if (!user) return;
        if (quantity < 1) return;
        if (itemLoading) return;
        const item = cartItems.find(i => getCartItemKey(i) === id);
        if (!item) return;
        setItemLoading(id);
        try {
            const token = await user.getIdToken();
            let action = undefined;
            if (quantity > item.quantity) action = 'increment';
            else if (quantity < item.quantity) action = 'decrement';
            const res = await fetch('/api/cart', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    Authorization: `Bearer ${token}`,
                },
                body: JSON.stringify({ product: { ...item }, action }),
            });
            const data = await res.json();
            setCartItems(data.cart || []);
            window.dispatchEvent(new Event('cart-updated'));
        } finally {
            setItemLoading(null);
        }
    };

    // Xóa sản phẩm khỏi giỏ hàng
    const removeFromCart = async (item: CartItem) => {
        if (!user) return;
        setCartLoading(true);
        try {
            const token = await user.getIdToken();
            const res = await fetch('/api/cart', {
                method: 'DELETE',
                headers: {
                    'Content-Type': 'application/json',
                    Authorization: `Bearer ${token}`,
                },
                body: JSON.stringify({
                    productId: item._id,
                    selectedVersion: item.selectedVersion,
                    selectedColor: item.selectedColor
                }),
            });
            let data = { cart: [] };
            if (res.ok) {
                const text = await res.text();
                if (text) {
                    data = JSON.parse(text);
                }
            }
            setCartItems(data.cart || []);
            window.dispatchEvent(new Event('cart-updated'));
        } finally {
            setCartLoading(false);
        }
    };

    // Chọn tất cả sản phẩm
    const handleSelectAll = () => {
        if (allSelected) {
            setSelectedItems([]);
        } else {
            setSelectedItems(cartItems.map(item => getCartItemKey(item)));
        }
    };

    // Chọn từng sản phẩm
    const handleSelectItem = (id: string) => {
        setSelectedItems(prev => prev.includes(id) ? prev.filter(i => i !== id) : [...prev, id]);
    };

    // Xóa nhanh các sản phẩm đã chọn
    const handleRemoveSelected = async () => {
        if (!user) return;
        setCartLoading(true);
        try {
            const token = await user.getIdToken();
            for (const itemKey of selectedItems) {
                const item = cartItems.find(ci => getCartItemKey(ci) === itemKey);
                if (item) {
                    await fetch('/api/cart', {
                        method: 'DELETE',
                        headers: {
                            'Content-Type': 'application/json',
                            Authorization: `Bearer ${token}`,
                        },
                        body: JSON.stringify({
                            productId: item._id,
                            selectedVersion: item.selectedVersion,
                            selectedColor: item.selectedColor
                        }),
                    });
                }
            }
            // Làm mới giỏ hàng
            const res = await fetch('/api/cart', {
                headers: { Authorization: `Bearer ${token}` },
            });
            const data = await res.json();
            setCartItems(data.cart || []);
            setSelectedItems([]);
            window.dispatchEvent(new Event('cart-updated'));
        } finally {
            setCartLoading(false);
        }
    };

    // Đặt hàng nhanh các sản phẩm đã chọn (chuyển sang trang xác nhận với danh sách đã chọn)
    const handleQuickOrder = () => {
        if (selectedItems.length === 0) return;
        // Lưu các sản phẩm đã chọn vào localStorage với thông tin đầy đủ
        const selectedProducts = cartItems.filter(item => selectedItems.includes(getCartItemKey(item)));
        console.log('🛍️ [CART] Saving selectedCartProducts to localStorage:', selectedProducts.map((p: CartItem) => ({
            _id: p._id,
            name: p.name,
            selectedVersion: p.selectedVersion,
            selectedColor: p.selectedColor,
            selectedColorCode: p.selectedColorCode,
            selectedVersionImage: p.selectedVersionImage,
            selectedColorImage: p.selectedColorImage
        })));
        localStorage.setItem('selectedCartProducts', JSON.stringify(selectedProducts));
        router.push('/cart/confirm');
    };

    return (
        <div>
            <Header />
            <main className="flex items-center justify-center py-12 px-4">
                <div className="w-full max-w-7xl">
                    {/* Progress steps (full width) */}
                    <div className="mb-8">
                        <div className="w-full flex items-center justify-center">
                            <div className="w-full px-6">
                                <div className="flex items-center gap-6">
                                    <div className="flex flex-col items-center text-center">
                                        <div className="w-8 h-8 rounded-full bg-orange-500 text-white flex items-center justify-center shadow">●</div>
                                        <div className="mt-2 text-xs text-orange-600">Giỏ hàng</div>
                                    </div>
                                    <div className="flex-1 h-0.5 bg-gray-200" />
                                    <div className="flex flex-col items-center text-center">
                                        <div className="w-8 h-8 rounded-full bg-gray-200 text-gray-600 flex items-center justify-center">2</div>
                                        <div className="mt-2 text-xs text-gray-500">Xác nhận</div>
                                    </div>
                                    <div className="flex-1 h-0.5 bg-gray-200" />
                                    <div className="flex flex-col items-center text-center">
                                        <div className="w-8 h-8 rounded-full bg-gray-200 text-gray-600 flex items-center justify-center">3</div>
                                        <div className="mt-2 text-xs text-gray-500">Thanh toán</div>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                    <div className="bg-white rounded-2xl shadow-lg border border-gray-100 p-8 text-center">
                        <h1 className="text-2xl md:text-3xl font-extrabold text-gray-900 mb-3">Giỏ hàng của bạn</h1>
                        {/* Chọn tất cả, xóa nhanh, đặt hàng nhanh */}
                        {cartItems.length > 0 && (
                            <div className="flex items-center justify-between mb-4">
                                <label className="flex items-center gap-2 cursor-pointer">
                                    <input type="checkbox" checked={allSelected} onChange={handleSelectAll} className="accent-red-500 w-5 h-5" />
                                    <span className="font-semibold">{allSelected ? 'Bỏ chọn tất cả' : 'Chọn tất cả'}</span>
                                </label>
                                <div className="flex items-center gap-4">
                                    <button onClick={handleRemoveSelected} disabled={selectedItems.length === 0 || cartLoading} className="text-red-600 underline text-sm font-medium">Xóa sản phẩm đã chọn</button>
                                </div>
                            </div>
                        )}
                        {cartLoading ? (
                            <p className="text-gray-600 mb-6">Đang tải giỏ hàng...</p>
                        ) : cartItems.length === 0 ? (
                            <p className="text-gray-600 mb-6">Hiện tại giỏ hàng đang trống. Hãy thêm sản phẩm để tiến hành thanh toán nha !!!</p>
                        ) : (
                            <>
                                <div className="mb-6">
                                    {cartItems.map((item) => {
                                        // Hiển thị đúng giá sản phẩm, nếu không có giá thì hiện 'Liên hệ'
                                        const hasPrice = typeof item.price === 'number' && item.price > 0;
                                        const hasOriginal = typeof item.originalPrice === 'number' && item.originalPrice > 0;
                                        const itemKey = getCartItemKey(item);
                                        const checked = selectedItems.includes(itemKey);
                                        const quantity = typeof item.quantity === 'number' ? Number(item.quantity) : 1;
                                        return (
                                            <div key={itemKey} className="flex items-center gap-4 mb-4 p-4 border border-gray-200 rounded-lg">
                                                <input
                                                    type="checkbox"
                                                    checked={checked}
                                                    onChange={() => handleSelectItem(itemKey)}
                                                    className="accent-red-500 w-5 h-5 mr-2"
                                                />
                                                <div className="flex flex-col items-center gap-2">
                                                    <Image src={item.selectedColorImage || item.selectedVersionImage || item.image || '/images/default.png'} alt={item.name} width={64} height={64} className="object-contain rounded" />
                                                    <button
                                                        type="button"
                                                        onClick={() => router.push(`/product/linh-kien/${item._id}`)}
                                                        className="text-xs px-2 py-1 bg-white border border-gray-200 rounded text-orange-600 hover:bg-orange-50 transition"
                                                    >
                                                        Xem sản phẩm
                                                    </button>
                                                </div>
                                                <div className="flex-1 text-left">
                                                    <div className="font-bold mb-1">{item.name}</div>
                                                    {(item.selectedVersion || item.selectedColor || item.selectedColorCode) && (
                                                        <div className="text-xs text-gray-500 mb-2 space-y-0.5">
                                                            {item.selectedVersion && <div>Phiên bản: <span className="font-semibold text-gray-700">{item.selectedVersion}</span></div>}
                                                            {/* Hiển thị đúng tên màu admin đã chọn */}
                                                            {(() => {
                                                                // Nếu có selectedColorCode (tên màu), ưu tiên hiển thị
                                                                if (item.selectedColorCode && item.selectedColorCode.trim()) {
                                                                    return <div>Màu sắc: <span className="font-semibold text-gray-700">{item.selectedColorCode}</span></div>;
                                                                }
                                                                // Nếu selectedColor là hex code, không hiển thị hex mà chỉ hiển thị tên nếu có
                                                                if (item.selectedColor && /^#[0-9A-Fa-f]{6}$/.test(item.selectedColor)) {
                                                                    return null;
                                                                }
                                                                // Nếu selectedColor là tên màu, hiển thị
                                                                if (item.selectedColor && item.selectedColor.trim()) {
                                                                    return <div>Màu sắc: <span className="font-semibold text-gray-700">{item.selectedColor}</span></div>;
                                                                }
                                                                return null;
                                                            })()}
                                                        </div>
                                                    )}
                                                    <div className="flex items-center gap-2 mb-2">
                                                        {item.originalPrice !== undefined && item.originalPrice > 0 && (
                                                            <span className="text-gray-400 line-through mr-2">
                                                                {item.originalPrice.toLocaleString('vi-VN')}đ
                                                            </span>
                                                        )}
                                                        {hasPrice ? (
                                                            <span className="text-red-600 font-bold text-lg">
                                                                {item.price.toLocaleString('vi-VN')}đ
                                                            </span>
                                                        ) : null}
                                                        {!hasPrice && (!item.originalPrice || item.originalPrice <= 0) && (
                                                            <span className="text-gray-500 italic">Liên hệ</span>
                                                        )}
                                                    </div>
                                                    <div className="flex items-center gap-2 mt-2">
                                                        <button
                                                            type="button"
                                                            className="px-2 py-1 bg-gray-200 rounded"
                                                            onClick={e => {
                                                                e.preventDefault();
                                                                e.stopPropagation();
                                                                if (quantity > 1) updateQuantity(itemKey, quantity - 1);
                                                            }}
                                                            disabled={quantity <= 1 || cartLoading || !!itemLoading}
                                                        >-</button>
                                                        <span className="text-sm text-gray-700 font-bold">{quantity}</span>
                                                        <button
                                                            type="button"
                                                            className="px-2 py-1 bg-gray-200 rounded"
                                                            onClick={e => {
                                                                e.preventDefault();
                                                                e.stopPropagation();
                                                                updateQuantity(itemKey, quantity + 1);
                                                            }}
                                                            disabled={cartLoading || !!itemLoading}
                                                        >+</button>
                                                        <button
                                                            type="button"
                                                            className="ml-4 px-2 py-1 bg-red-500 text-white rounded"
                                                            onClick={e => { e.preventDefault(); e.stopPropagation(); removeFromCart(item); }}
                                                            disabled={cartLoading}
                                                        >Xóa</button>
                                                    </div>
                                                </div>
                                            </div>
                                        );
                                    })}
                                </div>
                                {/* Tổng kết giá tạm tính, tiết kiệm, nút mua ngay */}
                                {cartItems.length > 0 && (
                                    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 bg-white rounded-lg p-4 shadow border border-gray-100 mb-2">
                                        <div className="flex-1 text-left">
                                            <div className="font-medium text-base mb-1 sm:mb-0">Tạm tính: <span className="text-red-600 font-bold text-lg">
                                                {((selectedItems.length > 0
                                                    ? cartItems.filter(i => selectedItems.includes(getCartItemKey(i))).reduce((acc, item) => acc + (item.price * item.quantity), 0)
                                                    : 0
                                                )).toLocaleString('vi-VN', { minimumFractionDigits: 0 })}đ
                                            </span></div>
                                            <div className="text-sm text-gray-600">Tiết kiệm <span className="text-blue-600 font-bold">
                                                {((selectedItems.length > 0
                                                    ? cartItems.filter(i => selectedItems.includes(getCartItemKey(i))).reduce((acc, item) => acc + ((item.originalPrice || 0) - item.price) * item.quantity, 0)
                                                    : 0
                                                )).toLocaleString('vi-VN', { minimumFractionDigits: 0 })}đ
                                            </span></div>
                                        </div>
                                        <button
                                            className="w-full sm:w-auto bg-red-600 text-white font-bold px-6 py-2 rounded-lg text-base transition hover:bg-red-700 focus:outline-none focus:ring-2 focus:ring-red-400 focus:ring-opacity-50"
                                            onClick={handleQuickOrder}
                                            disabled={selectedItems.length === 0}
                                        >
                                            Mua ngay ({selectedItems.length > 0
                                                ? cartItems.filter(i => selectedItems.includes(getCartItemKey(i))).reduce((acc, item) => acc + item.quantity, 0)
                                                : 0
                                            })
                                        </button>
                                    </div>
                                )}
                            </>
                        )}
                        {cartItems.length === 0 && (
                            <div className="flex flex-col items-center mb-6">
                                <Image
                                    src="https://res.cloudinary.com/dbrqeq09u/image/upload/v1766306625/meo_hrblj4.png"
                                    alt="Empty Cart"
                                    width={224}
                                    height={224}
                                    className="object-contain rounded-lg"
                                />
                                <button
                                    type="button"
                                    onClick={() => router.push('/product/linh-kien')}
                                    className="mt-4 px-4 py-2 bg-orange-600 text-white rounded-lg hover:bg-orange-700 transition"
                                >
                                    Mua sắm ngay
                                </button>
                            </div>
                        )}
                    </div>
                </div>
            </main>
            <main className="flex items-center justify-center py-2 px-4">
                <div className="w-full max-w-7xl -mt-10">
                    <div className="w-full -mx-4 sm:-mx-6 lg:-mx-8 overflow-visible">
                        <div className="bg-white/90 backdrop-blur-sm rounded-xl shadow-sm border border-gray-100 p-3 sm:p-4 flex items-center px-4 sm:px-6 lg:px-8">
                            <button
                                type="button"
                                onClick={() => router.push('/topup')}
                                aria-label="Xem phương thức thanh toán"
                                className="w-full flex items-center gap-3 sm:gap-6 md:gap-8 justify-center lg:justify-start pl-0 lg:pl-4 flex-nowrap sm:flex-wrap overflow-x-auto sm:overflow-visible scrollbar-hide"
                            >
                                <div className="flex items-center gap-3 lg:gap-5 whitespace-nowrap">
                                    <Image src="https://cdn.divineshop.vn/static/b77a2122717d76696bd2b87d7125fd47.svg" alt="MoMo" width={70} height={30} className="inline-block h-5 sm:h-6 md:h-8 lg:h-9 object-contain" />
                                    <Image src="https://cdn.divineshop.vn/static/72a3a36fc7c66085b3f442940ba45fde.svg" alt="VNPAY" width={70} height={30} className="inline-block h-5 sm:h-6 md:h-8 lg:h-9 object-contain" />
                                    <Image src="https://cdn.divineshop.vn/static/464c7c79044dea88e86adf0e1b9c064c.svg" alt="VISA" width={70} height={30} className="inline-block h-5 sm:h-6 md:h-8 lg:h-9 object-contain" />
                                    <Image src="https://cdn.divineshop.vn/static/ddb866eb1214c914ea62417879046b99.svg" alt="Mastercard" width={70} height={30} className="inline-block h-5 sm:h-6 md:h-8 lg:h-9 object-contain" />
                                </div>
                                <span className="text-xs sm:text-sm text-gray-700 ml-2 hidden md:inline">và nhiều hình thức thanh toán khác</span>
                            </button>
                        </div>
                    </div>
                </div>
            </main>
            <Footer />
        </div>
    );
}
export default Cart;