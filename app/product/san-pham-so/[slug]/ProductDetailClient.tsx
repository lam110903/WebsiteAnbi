'use client';
import React, { useState, useEffect, useCallback, useRef } from 'react';
import type { User as FirebaseUser } from 'firebase/auth';
import Image from 'next/image';
import Link from 'next/link';
import { useParams, useRouter, useSearchParams } from 'next/navigation';
import Header from '@/app/components/layout/Header';
import Footer from '@/app/components/layout/Footer';
import useFirebaseAuth from '@/app/hooks/useFirebaseAuth';
import LoginModal from '@/app/components/ui/LoginModal';
import { FiHeart, FiShare2 } from 'react-icons/fi';
import { CreditCard } from 'lucide-react';
import { sanitizeDescriptionHTML } from '@/lib/htmlSanitizer';
import Comment from '@/app/components/ui/sanphamso/Comment';
import Evaluate from '@/app/components/ui/sanphamso/Evaluate';
interface Product {
    _id?: string;
    name: string;
    sellingPrice: number;
    originalPrice: number;
    images: string[];
    inventory: number;
    description?: string;
    category?: string;
    sold?: number;
    isOutstanding?: boolean;
    isBestSelling?: boolean;
    isDiscounted?: boolean;
    variants?: Variant[];
    uses?: string;
    notes?: string;
}

interface Variant {
    _id?: string;
    title?: string;
    name: string;
    images: string[];
    sellingPrice: number;
    originalPrice: number;
    inventory: number;
    isOutOfStock?: boolean;
}

interface Voucher {
    _id?: string;
    code: string;
    title?: string;
    productIds?: string[];
    discountType?: 'percent' | 'fixed' | string;
    discountValue?: number;
    startDate?: string;
    endDate?: string;
    active?: boolean;
}

// Create URL-friendly slugs from product names (remove diacritics, non-alphanum -> '-', lowercased)
const slugify = (s?: string) => {
    if (!s) return '';
    return s
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/[^a-zA-Z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '')
        .toLowerCase();
};

function ProductDetailClient() {
    // Lấy hàm fetchWebUserMeta từ context hoặc import nếu cần
    // Giả sử đã có import hoặc context: import { fetchWebUserMeta } from '...';
    const [showBuyNowModal, setShowBuyNowModal] = useState(false);
    const [buyerName, setBuyerName] = useState('');
    const [buyerPhone, setBuyerPhone] = useState('');
    const [buyerEmail, setBuyerEmail] = useState('');
    const [buyerNote, setBuyerNote] = useState('');
    const [discountCode, setDiscountCode] = useState('');
    const [formError, setFormError] = useState('');
    const [appliedVoucher, setAppliedVoucher] = useState<Voucher | null>(null);
    const [discountAmount, setDiscountAmount] = useState<number>(0);
    const [discountedTotal, setDiscountedTotal] = useState<number | null>(null);
    const [showShare, setShowShare] = useState(false);
    const [copied, setCopied] = useState(false);
    const [errorType, setErrorType] = useState<'auth' | 'balance' | ''>('');
    // Firebase auth
    const { user, loading: authLoading, signInWithGoogle, signInWithGoogleRedirect } = useFirebaseAuth();
    // ...existing code...
    const shareUrl = typeof window !== 'undefined' ? window.location.href : '';
    // Toggle whether to use localStorage fallback when server check is unavailable
    // Disabled — rely on server/database only for favorite state
    const USE_LOCAL_FALLBACK = false;

    const handleShareClick = () => {
        setShowShare((prev) => !prev);
    };
    // Favorite handlers for MMO products (variant-aware)
    const handleToggleFavorite = async () => {
        if (!product || !product._id) return;
        // compute wishlistKey (variant-aware)
        const wishlistKey = selectedVariant && selectedVariant._id ? `${product._id}-${selectedVariant._id}` : String(product._id);
        try {
            setFavoriteLoading(wishlistKey);
            const { getAuth } = await import('firebase/auth');
            const auth = getAuth();
            const current = auth.currentUser;
            if (!current) {
                setFavoriteToast({ message: 'Bạn cần đăng nhập để sử dụng tính năng này!', type: 'error' });
                setTimeout(() => setFavoriteToast(null), 2000);
                setShowLoginModal(true);
                return;
            }
            const idToken = await current.getIdToken();
            const method: 'POST' | 'DELETE' = isFavorited ? 'DELETE' : 'POST';

            // Optimistic UI update; rely on server/database only (no localStorage)
            const prevFavorited = isFavorited;
            setIsFavorited(!prevFavorited);
            const selectedImageUrl = (variantImages && variantImages[selectedImage]) || (product.images && product.images[0]) || '';
            const payload = {
                productId: product._id,
                wishlistKey,
                variantId: selectedVariant?._id || null,
                selectedVersion: selectedVariant?.name || null,
                selectedVersionImage: selectedImageUrl || null,
                productImage: selectedImageUrl || (product.images && product.images[0]) || null,
            };

            const res = await fetch('/api/favoritesMMO', {
                method,
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${idToken}`,
                },
                body: JSON.stringify(payload)
            });
            if (res.ok) {
                // server confirmed — prefer server-provided favorited flag when available
                let serverFavorited: boolean | null = null;
                try {
                    const json = await res.json();
                    if (json && typeof json.favorited !== 'undefined') serverFavorited = Boolean(json.favorited);
                } catch { /* ignore parse errors */ }
                if (serverFavorited !== null) setIsFavorited(serverFavorited);
                else setIsFavorited(method === 'POST');
                setFavoriteToast({ message: method === 'POST' ? 'Đã thêm vào yêu thích!' : 'Đã xóa khỏi yêu thích!', type: 'success' });
                try { if (typeof window !== 'undefined') window.dispatchEvent(new CustomEvent('favorites-updated', { detail: { wishlistKey } })); } catch { }
            } else {
                // revert optimistic change on failure and show server error details if present
                setIsFavorited(prevFavorited);
                let errMsg = 'Có lỗi xác thực!';
                try {
                    const json = await res.json();
                    if (json) {
                        if (typeof json === 'string') errMsg = json;
                        else if (json.message) errMsg = String(json.message);
                        else errMsg = JSON.stringify(json);
                    }
                } catch {
                    try {
                        const txt = await res.text();
                        if (txt) errMsg = txt;
                    } catch { }
                }
                console.warn('[favoritesMMO] server error:', errMsg);
                setFavoriteToast({ message: errMsg.length > 120 ? errMsg.slice(0, 117) + '...' : errMsg, type: 'error' });
            }
        } catch {
            setFavoriteToast({ message: 'Có lỗi xảy ra!', type: 'error' });
        } finally {
            setFavoriteLoading(null);
            setTimeout(() => setFavoriteToast(null), 2000);
        }
    };

    const handleCopy = () => {
        if (shareUrl) {
            navigator.clipboard.writeText(shareUrl);
            setCopied(true);
            setTimeout(() => setCopied(false), 1200);
        }
    };

    const handleSharePlatform = (platform: string) => {
        let url = '';
        const encodedUrl = encodeURIComponent(shareUrl);
        switch (platform) {
            case 'facebook':
                url = `https://www.facebook.com/sharer/sharer.php?u=${encodedUrl}`;
                break;
            case 'zalo':
                url = `https://zalo.me/share/url?url=${encodedUrl}`;
                break;
            case 'messenger':
                url = `https://www.facebook.com/dialog/send?link=${encodedUrl}&app_id=123456789&redirect_uri=${encodedUrl}`;
                break;
            default:
                break;
        }
        if (url) {
            window.open(url, '_blank', 'noopener,noreferrer');
        }
        setShowShare(false);
    };
    const params = useParams();
    const slug = params?.slug as string || '';

    const [product, setProduct] = useState<Product | null>(null);
    const [relatedProducts, setRelatedProducts] = useState<Product[]>([]);
    const [loading, setLoading] = useState(true);
    const router = useRouter();
    const [selectedImage, setSelectedImage] = useState(0);
    const [quantity, setQuantity] = useState(1);
    const [selectedVariant, setSelectedVariant] = useState<Variant | null>(null);
    const searchParams = useSearchParams();
    const [, setWebUserMeta] = useState<{ balance: number; totalRecharged: number; group: string; points: number } | null>(null);
    const [showLoginModal, setShowLoginModal] = useState(false);
    const [pendingBuyAfterLogin, setPendingBuyAfterLogin] = useState(false);
    const [favoriteLoading, setFavoriteLoading] = useState<string | null>(null);
    const [favoriteToast, setFavoriteToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
    const [isFavorited, setIsFavorited] = useState<boolean>(false);
    const [expandDesc, setExpandDesc] = useState<boolean>(false);
    const [descriptionOverflow, setDescriptionOverflow] = useState(false);
    const descriptionRef = useRef<HTMLDivElement>(null);
    const [showAllRelated, setShowAllRelated] = useState(false);

    const fetchProductDetail = useCallback(async () => {
        try {
            const response = await fetch('/api/admin/products-mmo');
            if (!response.ok) throw new Error('Failed to fetch products');
            const data = await response.json();
            const products = Array.isArray(data.data) ? data.data : [];

            const foundProduct = products.find((p: Product) => {
                // allow either id or slugified-name in the URL
                if (p._id === slug) return true;
                const nameSlug = slugify(p.name);
                return nameSlug === slug;
            });
            if (foundProduct) {
                setProduct(foundProduct);
                // Set default variant if available
                if (foundProduct.variants && foundProduct.variants.length > 0) {
                    setSelectedVariant(foundProduct.variants[0]);
                    setSelectedImage(0);
                } else {
                    setSelectedVariant(null);
                }
                // Lấy 4 sản phẩm cùng danh mục làm sản phẩm liên quan
                const related = products
                    .filter((p: Product) => p.category === foundProduct.category && !(p._id === slug || slugify(p.name) === slug));
                setRelatedProducts(related);
                setShowAllRelated(false);
            }
        } catch (error) {
            console.error('Error fetching product:', error);
        } finally {
            setLoading(false);
        }
    }, [slug]);

    useEffect(() => {
        if (slug) {
            fetchProductDetail();
        }
    }, [slug, fetchProductDetail]);

    useEffect(() => {
        if (!product?.description) {
            setDescriptionOverflow(false);
            return;
        }

        if (expandDesc) {
            setDescriptionOverflow(true);
            return;
        }

        const descriptionElement = descriptionRef.current;
        if (!descriptionElement) return;

        const updateOverflow = () => {
            setDescriptionOverflow(descriptionElement.scrollHeight > descriptionElement.clientHeight + 1);
        };

        updateOverflow();
        const resizeObserver = new ResizeObserver(updateOverflow);
        resizeObserver.observe(descriptionElement);

        return () => resizeObserver.disconnect();
    }, [product?.description, expandDesc]);

    // Auto-fill email when Firebase user is available
    useEffect(() => {
        if (user && user.email) {
            setBuyerEmail(user.email);
            // clear previous auth error if any
            if (errorType === 'auth') setErrorType('');
        }
    }, [user, errorType]);

    // Show a temporary message while auth state is being determined
    useEffect(() => {
        if (authLoading) {
            setFormError('Đang xác thực người dùng...');
        } else {
            if (formError === 'Đang xác thực người dùng...') setFormError('');
        }
    }, [authLoading, formError]);

    // Reset image index when variant changes
    useEffect(() => {
        // If the variant has images, show the first image of that variant
        if (selectedVariant && selectedVariant.images && selectedVariant.images.length > 0) {
            setSelectedImage(0);
        } else {
            setSelectedImage(0);
        }
    }, [selectedVariant]);

    // If the page was opened with query params (from Favorites), prefer those
    useEffect(() => {
        if (!product) return;
        try {
            const imageParam = searchParams?.get('image') ?? null;
            const variantIdParamRaw = searchParams?.get('variantId') ?? searchParams?.get('wishlistKey') ?? null;
            let variantIdParam: string | null = null;
            if (variantIdParamRaw) {
                // wishlistKey may be productId-variantId
                if (String(variantIdParamRaw).includes('-')) {
                    variantIdParam = String(variantIdParamRaw).split('-').slice(1).join('-');
                } else {
                    variantIdParam = String(variantIdParamRaw);
                }
            }
            const versionParam = searchParams?.get('version') ?? null;

            if (variantIdParam && product.variants && product.variants.length > 0) {
                const found = product.variants.find(v => String(v._id) === String(variantIdParam));
                if (found) {
                    setSelectedVariant(found);
                    if (imageParam) {
                        const idx = (found.images || []).indexOf(imageParam);
                        setSelectedImage(idx >= 0 ? idx : 0);
                    } else {
                        setSelectedImage(0);
                    }
                    return;
                }
            }

            if (versionParam && product.variants && product.variants.length > 0) {
                const found = product.variants.find(v => String(v.name) === String(versionParam));
                if (found) {
                    setSelectedVariant(found);
                    if (imageParam) {
                        const idx = (found.images || []).indexOf(imageParam);
                        setSelectedImage(idx >= 0 ? idx : 0);
                    } else {
                        setSelectedImage(0);
                    }
                    return;
                }
            }

            if (imageParam) {
                // try find image inside any variant first
                if (product.variants && product.variants.length > 0) {
                    const v = product.variants.find(v0 => (v0.images || []).includes(imageParam));
                    if (v) {
                        setSelectedVariant(v);
                        setSelectedImage((v.images || []).indexOf(imageParam));
                        return;
                    }
                }
                // then fallback to product images
                const idx = (product.images || []).indexOf(imageParam);
                if (idx >= 0) {
                    setSelectedVariant(null);
                    setSelectedImage(idx);
                    return;
                }
            }
        } catch {
            // ignore
        }
    }, [product, searchParams]);

    const calculateDiscount = (originalPrice: number, sellingPrice: number): number => {
        if (originalPrice === 0) return 0;
        return Math.round(((originalPrice - sellingPrice) / originalPrice) * 100);
    };

    // load favorite state for this product when auth/product/variant changes
    useEffect(() => {
        let mounted = true;
        if (!product) return;

        // if auth is still loading, don't change state yet (avoid flicker)
        if (!user && authLoading) return;

        if (!user && !authLoading) {
            setIsFavorited(false);
            return;
        }

        const fetchFavoriteStatus = async () => {
            try {
                // compute wishlistKey (variant-aware)
                const wishlistKey = selectedVariant && selectedVariant._id ? `${product._id}-${selectedVariant._id}` : String(product._id);

                // Prefer token from the `user` object returned by our auth hook.
                let idToken: string | null = null;
                if (user && typeof (user as FirebaseUser).getIdToken === 'function') {
                    idToken = await (user as FirebaseUser).getIdToken();
                } else {
                    const { getAuth } = await import('firebase/auth');
                    const auth = getAuth();
                    const current = auth.currentUser;
                    if (current) idToken = await current.getIdToken();
                }

                if (!idToken) {
                    // fallback to localStorage flag when token not available
                    if (mounted) {
                        if (USE_LOCAL_FALLBACK) {
                            try {
                                const key = `favoritesMMO:${wishlistKey}`;
                                const local = typeof window !== 'undefined' ? localStorage.getItem(key) : null;
                                setIsFavorited(local === '1');
                            } catch {
                                setIsFavorited(false);
                            }
                        } else {
                            setIsFavorited(false);
                        }
                    }
                    return;
                }

                // Use dedicated status endpoint (single-check) and include wishlistKey to support variants
                const statusUrl = `/api/favoritesMMO/status?productId=${encodeURIComponent(String(product._id))}&wishlistKey=${encodeURIComponent(wishlistKey)}`;
                const statusRes = await fetch(statusUrl, {
                    headers: { 'Authorization': `Bearer ${idToken}` }
                });
                if (!statusRes.ok) {
                    if (mounted) setIsFavorited(false);
                    return;
                }
                const statusJson = await statusRes.json();
                if (!mounted) return;
                setIsFavorited(Boolean(statusJson.favorited));
            } catch (err) {
                console.warn('Failed to fetch favorite status', err);
                if (mounted) setIsFavorited(false);
            }
        };

        // Initial fetch
        fetchFavoriteStatus();

        // Re-check when other parts of the app update favorites
        try {
            if (typeof window !== 'undefined') window.addEventListener('favorites-updated', fetchFavoriteStatus);
        } catch { }

        return () => {
            mounted = false;
            try { if (typeof window !== 'undefined') window.removeEventListener('favorites-updated', fetchFavoriteStatus); } catch { }
        };
    }, [user, product, selectedVariant, authLoading, USE_LOCAL_FALLBACK]);

    const handleAddToCart = () => {
        if (variantInventory === 0) return;
        // If not authenticated, open login modal and remember intent
        if (!user) {
            setFormError('Vui lòng đăng nhập để tiếp tục.');
            setErrorType('auth');
            setPendingBuyAfterLogin(true);
            setShowLoginModal(true);
            return;
        }
        setShowBuyNowModal(true);
    };

    // When user signs in and had pending buy intent, open buy modal
    useEffect(() => {
        if (user && pendingBuyAfterLogin) {
            setPendingBuyAfterLogin(false);
            setShowLoginModal(false);
            setShowBuyNowModal(true);
            setFormError('');
            setErrorType('');
        }
    }, [user, pendingBuyAfterLogin]);

    const handleBuyNowSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setFormError('');
        // Kiểm tra họ tên: không ký tự đặc biệt, không để trống
        const nameRegex = /^[a-zA-ZÀ-ỹ\s]+$/u;
        if (!buyerName.trim()) {
            setFormError('Vui lòng nhập họ và tên.');
            return;
        }
        if (!nameRegex.test(buyerName.trim())) {
            setFormError('Họ và tên không được chứa ký tự đặc biệt hoặc số.');
            return;
        }
        // Kiểm tra số điện thoại: chỉ số, 9-11 số, bắt đầu bằng 0
        const phoneRegex = /^0\d{9,10}$/;
        if (!buyerPhone.trim()) {
            setFormError('Vui lòng nhập số điện thoại.');
            return;
        }
        if (!phoneRegex.test(buyerPhone.trim())) {
            setFormError('Số điện thoại không đúng định dạng.');
            return;
        }
        // Kiểm tra email: bắt buộc, đúng định dạng
        const emailRegex = /^[\w-\.]+@([\w-]+\.)+[\w-]{2,}$/;
        if (!buyerEmail.trim()) {
            setFormError('Vui lòng nhập địa chỉ email.');
            return;
        }
        if (!emailRegex.test(buyerEmail.trim())) {
            setFormError('Địa chỉ email không đúng định dạng.');
            return;
        }

        // Kiểm tra số dư tài khoản thực tế trước khi đặt hàng
        try {
            if (!product) {
                setFormError('Không tìm thấy thông tin sản phẩm.');
                return;
            }
            const normalizedBuyerEmail = buyerEmail.trim().toLowerCase();
            // Lấy số dư thực tế từ API nếu có email
            let currentBalance: number | null = null;
            let userExists = false;
            const parseBalanceClient = (v: unknown): number => {
                if (v === undefined || v === null) return 0;
                if (typeof v === 'number') return v;
                try {
                    const s = String(v);
                    const digits = s.replace(/[^0-9-]/g, '');
                    return digits ? Number(digits) : 0;
                } catch {
                    return 0;
                }
            };
            const normalizeDisplayedBalance = (balance: number, expectedTotal = 0): number => {
                if (balance > 0 && balance < 10000 && !Number.isInteger(balance)) {
                    const scaled = Math.round(balance * 1000);
                    if (expectedTotal <= 0 || scaled >= expectedTotal) return scaled;
                }
                return Math.round(balance);
            };
            if (normalizedBuyerEmail) {
                const balanceRes = await fetch(`/api/sanphamso/order?email=${encodeURIComponent(normalizedBuyerEmail)}`);
                if (balanceRes.ok) {
                    const balanceData = await balanceRes.json();
                    console.log('Balance API response:', balanceData, 'buyerEmail:', normalizedBuyerEmail);
                    if (balanceData) {
                        if (balanceData.balance != null) currentBalance = parseBalanceClient(balanceData.balance);
                        userExists = !!balanceData.userExists;
                    }
                } else {
                    console.log('Balance API fetch failed:', balanceRes.status, await balanceRes.text());
                }
            }
            // Fallback: if API says user doesn't exist but we have Firebase uid, query by uid directly
            const firebaseUid = user && (user as { uid?: string }).uid ? (user as { uid?: string }).uid : undefined;
            if (!userExists && firebaseUid) {
                try {
                    const uidRes = await fetch(`/api/sanphamso/order?uid=${encodeURIComponent(firebaseUid)}`);
                    if (uidRes.ok) {
                        const uidData = await uidRes.json();
                        console.log('Fallback uid lookup result:', uidData);
                        if (uidData && uidData.userExists) {
                            currentBalance = parseBalanceClient(uidData.balance);
                            userExists = true;
                        }
                    }
                } catch (err) {
                    console.error('Fallback uid balance fetch failed', err);
                }
            }
            const finalTotal = discountedTotal != null ? discountedTotal : totalPrice;
            const normalizedBalance = normalizeDisplayedBalance(Number(currentBalance ?? 0), Number(finalTotal));
            console.log('Balance check:', {
                currentBalance,
                normalizedBalance,
                userExists,
                totalPrice,
                discountedTotal,
                finalTotal,
                variantSellingPrice
            });
            console.log('Compare numbers:', { currentBalanceNum: Number(normalizedBalance), finalTotal: Number(finalTotal) });
            // Nếu user không tồn tại trong DB
            if (!userExists) {
                setFormError('Không tìm thấy ví số dư của tài khoản. Vui lòng đăng nhập lại hoặc liên hệ hỗ trợ.');
                setErrorType('auth');
                return;
            }
            if (Number(normalizedBalance) < Number(finalTotal)) {
                setFormError('Số dư tài khoản không đủ để mua sản phẩm này.');
                setErrorType('balance');
                return;
            }
            setErrorType('');
            const orderData = {
                productId: product._id,
                productName: selectedVariant?.title || product.name,
                productImage: (selectedVariant && selectedVariant.images && selectedVariant.images[0]) || (product.images && product.images[0]) || '',
                variantName: selectedVariant?.name || '',
                variantId: selectedVariant?._id || undefined,
                originalPrice: (selectedVariant && (typeof selectedVariant.originalPrice === 'number' ? selectedVariant.originalPrice : selectedVariant.sellingPrice)) || product.originalPrice,
                // legacy/order-detail fields
                productOriginalPrice: (selectedVariant && (typeof selectedVariant.originalPrice === 'number' ? selectedVariant.originalPrice : selectedVariant.sellingPrice)) || product.originalPrice,
                productVersion: selectedVariant?.name || '',
                quantity,
                price: variantSellingPrice,
                originalTotalPrice: totalPrice,
                totalPrice: finalTotal,
                finalTotal,
                buyerName,
                buyerPhone,
                buyerEmail: normalizedBuyerEmail,
                buyerNote,
            };
            const res = await fetch('/api/sanphamso/order', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ order: orderData, userEmail: normalizedBuyerEmail, userUid: (user as { uid?: string })?.uid || null, voucher: appliedVoucher, discountAmount })
            });
            const result = await res.json();
            console.log('Order API response:', result);
            // Nếu API trả về lỗi, hiển thị message lỗi
            if (!res.ok) {
                const msg = result?.message || 'Có lỗi xảy ra, vui lòng thử lại.';
                if (msg.includes('Không đủ số dư')) {
                    setFormError('Số dư tài khoản không đủ để mua sản phẩm này.');
                } else {
                    setFormError(msg);
                }
                return;
            }
            // Thành công: cập nhật số dư phía client (nếu server trả về) rồi chuyển sang checkout
            setShowBuyNowModal(false);
            setBuyerName(''); setBuyerPhone(''); setBuyerEmail(''); setBuyerNote(''); setDiscountCode('');
            setErrorType('');
            if (result && result.newBalance !== undefined && result.newBalance !== null) {
                // Update webUserMeta if present
                try {
                    setWebUserMeta((prev) => prev ? { ...prev, balance: Number(result.newBalance) } : prev);
                    // notify other pages/components about balance update
                    if (typeof window !== 'undefined') {
                        window.dispatchEvent(new CustomEvent('balanceUpdated', { detail: Number(result.newBalance) }));
                    }
                } catch (e) {
                    console.warn('Failed to update webUserMeta with newBalance', e);
                }
            }
            if (result._id) {
                router.push(`/product/san-pham-so/checkout?orderId=${result._id}`);
            } else {
                router.push('/product/san-pham-so/checkout');
            }
            // ...existing code...
        } catch {
            setFormError('Không thể kết nối máy chủ. Vui lòng thử lại.');
        }
    };

    const applyVoucher = async () => {
        setFormError('');
        setAppliedVoucher(null);
        setDiscountAmount(0);
        setDiscountedTotal(null);
        const code = discountCode.trim();
        if (!code) return setFormError('Vui lòng nhập mã giảm giá');
        try {
            const res = await fetch('/api/voucherMMO');
            if (!res.ok) return setFormError('Không thể kiểm tra mã giảm giá');
            const data = await res.json();
            const list = Array.isArray(data.vouchers) ? data.vouchers as Voucher[] : [];
            const found = list.find(v => (v.code || '').toLowerCase() === code.toLowerCase());
            if (!found) return setFormError('Mã giảm giá không tồn tại');
            if (!found.active) return setFormError('Mã giảm giá không hợp lệ');
            const now = new Date();
            const start = found.startDate ? new Date(found.startDate) : null;
            const end = found.endDate ? new Date(found.endDate) : null;
            if (start && now < start) return setFormError('Mã giảm giá chưa bắt đầu');
            if (end && now > end) return setFormError('Mã giảm giá đã hết hạn');
            // check product applicability
            if (found.productIds && found.productIds.length > 0) {
                const pid = product?._id;
                if (!pid || !found.productIds.includes(pid)) return setFormError('Mã giảm giá không áp dụng cho sản phẩm này');
            }
            // calculate discount
            const getCurrentSellingPrice = () => {
                const activeV = selectedVariant || (product?.variants?.[0] || null);
                const vSellingPrice = (activeV?.sellingPrice && activeV.sellingPrice > 0) ? activeV.sellingPrice : (product?.sellingPrice || 0);
                return vSellingPrice;
            };
            const tp = Number(getCurrentSellingPrice() * quantity) || 0;
            let amount = 0;
            if (found.discountType === 'percent') {
                amount = Math.round(tp * (Number(found.discountValue || 0) / 100));
            } else {
                amount = Number(found.discountValue || 0);
            }
            if (amount < 0) amount = 0;
            if (amount > tp) amount = tp;
            setAppliedVoucher(found);
            setDiscountAmount(amount);
            setDiscountedTotal(Math.max(0, tp - amount));
            setFormError('');
        } catch (err) {
            console.error('Apply voucher error', err);
            setFormError('Lỗi khi áp dụng mã giảm giá');
        }
    };

    // recalc discount when totalPrice changes
    useEffect(() => {
        if (!appliedVoucher) return;
        const getCurrentSellingPrice = () => {
            const activeV = selectedVariant || (product?.variants?.[0] || null);
            const vSellingPrice = (activeV?.sellingPrice && activeV.sellingPrice > 0) ? activeV.sellingPrice : (product?.sellingPrice || 0);
            return vSellingPrice;
        };
        const tp = Number(getCurrentSellingPrice() * quantity) || 0;
        let amount = 0;
        if (appliedVoucher.discountType === 'percent') {
            amount = Math.round(tp * (Number(appliedVoucher.discountValue || 0) / 100));
        } else {
            amount = Number(appliedVoucher.discountValue || 0);
        }
        if (amount < 0) amount = 0;
        if (amount > tp) amount = tp;
        setDiscountAmount(amount);
        setDiscountedTotal(Math.max(0, tp - amount));
    }, [quantity, selectedVariant, product, appliedVoucher]);

    const handleImageClick = (imageUrl: string) => {
        // If product has variants, find which variant has this image
        if (product?.variants && product.variants.length > 0) {
            const variantWithImage = product.variants.find(v =>
                v.images && Array.isArray(v.images) && v.images.some((img: string) => img === imageUrl)
            );

            if (variantWithImage) {
                // Switch to the variant that has this image
                setSelectedVariant(variantWithImage);
                // Find the correct image index in that variant
                const imgIndex = variantWithImage.images.indexOf(imageUrl);
                setSelectedImage(imgIndex >= 0 ? imgIndex : 0);
                return;
            }
        }

        // If no variants or image not found in variants, just find index in current images
        const imgIndex = variantImages.indexOf(imageUrl);
        if (imgIndex >= 0) {
            setSelectedImage(imgIndex);
        }
    };

    if (loading) {
        return (
            <div className="min-h-screen flex flex-col bg-white">
                <Header />
                <div className="flex-1 flex items-center justify-center">
                    <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
                </div>
                <Footer />
            </div>
        );
    }

    if (!product) {
        return (
            <div className="min-h-screen flex flex-col bg-white">
                <Header />
                <div className="flex-1 flex items-center justify-center">
                    <div className="text-center">
                        <p className="text-gray-500 text-lg mb-4">Không tìm thấy sản phẩm</p>
                    </div>
                </div>
                <Footer />
            </div>
        );
    }

    const mainImage = product.images?.[0] || '/images/placeholder.jpg';

    // Get active variant data with safe fallbacks
    const activeVariant = selectedVariant || (product.variants?.[0] || null);
    const variantImages = activeVariant?.images || product.images || [];
    const variantSellingPrice = (activeVariant?.sellingPrice && activeVariant.sellingPrice > 0)
        ? activeVariant.sellingPrice
        : product.sellingPrice;
    const variantOriginalPrice = (activeVariant?.originalPrice && activeVariant.originalPrice > 0)
        ? activeVariant.originalPrice
        : product.originalPrice;
    const variantInventory = activeVariant?.isOutOfStock
        ? 0
        : (activeVariant?.inventory && activeVariant.inventory > 0)
            ? activeVariant.inventory
            : product.inventory;
    const variantDiscount = calculateDiscount(variantOriginalPrice, variantSellingPrice);

    // Tính tổng giá theo số lượng
    const totalPrice = variantSellingPrice * quantity;
    // wishlistKey used for per-variant favorite tracking
    const wishlistKey = product && selectedVariant && selectedVariant._id ? `${product._id}-${selectedVariant._id}` : (product ? String(product._id) : '');
    // Tính tổng giá cho modal (có thể tách biến riêng nếu cần)

    return (
        <div className="min-h-screen flex flex-col bg-white">
            <Header />

            {/* Product Detail Section */}
            <div className="flex-1 py-8">
                <div className="max-w-7xl mx-auto px-4">
                    {/* Breadcrumb */}
                    <nav className="flex items-center gap-1 text-sm mb-4" aria-label="Breadcrumb">
                        <ol className="flex items-center gap-2">
                            <li>
                                <button
                                    onClick={() => window.location.href = '/'}
                                    className="flex items-center gap-1 text-gray-500 hover:text-orange-600 transition-colors font-medium px-2 py-1 rounded hover:bg-blue-50 text-sm"
                                    aria-label="Trang chủ"
                                >
                                    <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 mr-1" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 12l2-2m0 0l7-7 7 7m-9 2v8m4-8v8m5 0a2 2 0 002-2V7a2 2 0 00-.59-1.41l-7-7a2 2 0 00-2.82 0l-7 7A2 2 0 003 7v11a2 2 0 002 2h3" /></svg>
                                    Trang chủ
                                </button>
                            </li>
                            <li>
                                <span className="text-gray-400 text-sm">/</span>
                            </li>
                            <li>
                                <button
                                    onClick={() => window.history.back()}
                                    className="flex items-center gap-1 text-gray-500 hover:text-orange-600 transition-colors font-medium px-2 py-1 rounded hover:bg-blue-50 text-sm"
                                    aria-label="Sản phẩm số"
                                >
                                    <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 mr-1" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 7h18M3 12h18M3 17h18" /></svg>
                                    Sản phẩm số
                                </button>
                            </li>
                            <li>
                                <span className="text-gray-400 text-sm">/</span>
                            </li>
                            <li>
                                <span className="text-gray-900 font-bold bg-blue-50 px-2 py-1 rounded text-sm">
                                    {product.name}
                                </span>
                            </li>
                        </ol>
                    </nav>

                    {/* Main Content */}
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mb-16">
                        {/* Image Gallery */}
                        <div className="flex flex-col gap-5 items-center">
                            <div className="relative bg-gray-100 flex items-center justify-center" style={{ width: '380px', height: '380px', borderRadius: '12px' }}>
                                {/* eslint-disable-next-line @next/next/no-img-element */}
                                <img
                                    src={variantImages?.[selectedImage] || mainImage}
                                    alt={product.name}
                                    className="object-contain w-full h-full"
                                    style={{ maxWidth: '380px', maxHeight: '380px', margin: '0 auto', borderRadius: '12px' }}
                                />
                                {/* Discount badge removed from image, now shown next to original price */}
                                {variantInventory === 0 && (
                                    <div className="absolute inset-0 bg-black/40 flex items-center justify-center">
                                        <span className="text-white font-bold uppercase tracking-widest border border-white px-5 py-2 text-lg">
                                            Hết hàng
                                        </span>
                                    </div>
                                )}
                            </div>

                            {/* Thumbnail Images: show all product images below the main image */}
                            {product.images && product.images.length === 1 && (
                                <div className="mt-2 text-xs text-gray-400 italic text-center">Sản phẩm chỉ có 1 ảnh</div>
                            )}
                            {product.images && product.images.length > 1 && (
                                <div className="flex gap-4 justify-center mt-2 flex-wrap">
                                    {product.images.map((img, index) => {
                                        // Determine if this image is currently shown as main
                                        const isSelected = variantImages[selectedImage] === img;
                                        return (
                                            <button
                                                key={index}
                                                onClick={() => handleImageClick(img)}
                                                className={`relative w-16 h-16 rounded border-2 transition-all ${isSelected
                                                    ? 'border-orange-600'
                                                    : 'border-gray-200 hover:border-gray-400'
                                                    }`}
                                            >
                                                {/* eslint-disable-next-line @next/next/no-img-element */}
                                                <img
                                                    src={img}
                                                    alt={`Thumbnail ${index + 1}`}
                                                    className="w-full h-full object-cover"
                                                    style={{ maxWidth: '64px', maxHeight: '64px' }}
                                                />
                                            </button>
                                        );
                                    })}
                                </div>
                            )}
                        </div>

                        {/* Product Info */}
                        <div className="flex flex-col gap-6">
                            {/* Badges */}
                            <div className="flex gap-2 flex-wrap">
                                {product.isOutstanding && (
                                    <span className="bg-yellow-100 text-yellow-800 text-xs font-bold px-3 py-1 rounded-full">
                                        Nổi bật
                                    </span>
                                )}
                                {product.isBestSelling && (
                                    <span className="bg-green-100 text-green-800 text-xs font-bold px-3 py-1 rounded-full">
                                        Bán chạy
                                    </span>
                                )}
                                {product.isDiscounted && (
                                    <span className="bg-red-100 text-red-800 text-xs font-bold px-3 py-1 rounded-full">
                                        Khuyến mãi
                                    </span>
                                )}
                            </div>

                            {/* Product Name */}
                            <div>
                                <h1 className="text-xl md:text-2xl font-bold text-gray-900 mb-1">
                                    {selectedVariant?.title || product.name}
                                </h1>
                                {/* Price Section - now directly under name */}
                                <div className="bg-gray-50 p-3 rounded-lg mb-1">
                                    <div className="flex items-center gap-3 mb-0">
                                        <span className="text-2xl md:text-3xl font-black text-red-600">
                                            {variantSellingPrice.toLocaleString('vi-VN')}đ
                                        </span>
                                        {variantDiscount > 0 && (
                                            <>
                                                <span className="text-base md:text-lg text-gray-400 line-through">
                                                    {variantOriginalPrice.toLocaleString('vi-VN')}đ
                                                </span>
                                                <span className="ml-2 inline-block bg-red-600 text-white font-bold px-2 py-0.5 rounded text-xs align-middle">
                                                    -{variantDiscount}%
                                                </span>
                                            </>
                                        )}
                                    </div>
                                    {variantDiscount > 0 && (
                                        <p className="text-xs md:text-sm text-green-600 font-semibold">
                                            Tiết kiệm: {((variantOriginalPrice - variantSellingPrice) * (quantity || 1)).toLocaleString('vi-VN')}đ
                                        </p>
                                    )}
                                </div>
                                {/* Công dụng - moved up, right below price */}
                                {product.uses && (
                                    <div className="bg-gray-50 p-3 rounded-lg mb-2 mt-0">
                                        <h4 className="text-sm font-bold text-gray-900 mb-2">Công dụng</h4>
                                        <ul className="list-disc pl-6 text-gray-700 text-sm">
                                            {product.uses.split('\n').filter((line: string) => line.trim() !== '').map((line: string, idx: number) => (
                                                <li key={idx}>{line}</li>
                                            ))}
                                        </ul>
                                    </div>
                                )}
                                {product.sold !== undefined && (
                                    <p className="text-sm text-gray-600 mb-2">
                                        Đã bán: <span className="font-semibold text-gray-900">{product.sold.toLocaleString('vi-VN')}</span>
                                    </p>
                                )}
                            </div>

                            {/* Variants Selection */}
                            {product.variants && product.variants.length > 0 && (
                                <div className="border-t border-gray-200 pt-6">
                                    <h3 className="text-sm font-bold text-gray-900 mb-3">Phân loại:</h3>
                                    <div className="flex flex-wrap gap-3">
                                        {product.variants.map((variant) => {
                                            // Use variant price if available, otherwise use product price
                                            const vSellingPrice = (variant.sellingPrice && variant.sellingPrice > 0) ? variant.sellingPrice : product.sellingPrice;
                                            const vInventory = variant.isOutOfStock
                                                ? 0
                                                : (variant.inventory && variant.inventory > 0) ? variant.inventory : product.inventory;

                                            return (
                                                <button
                                                    key={variant._id}
                                                    onClick={() => {
                                                        setSelectedVariant(variant);
                                                        // Show the first image of the selected variant if available
                                                        if (variant.images && variant.images.length > 0) {
                                                            setSelectedImage(0);
                                                        } else {
                                                            setSelectedImage(0);
                                                        }
                                                    }}
                                                    className={`px-4 py-2 rounded-lg border-2 font-semibold transition-all ${vInventory === 0
                                                        ? selectedVariant?._id === variant._id
                                                            ? 'border-gray-500 bg-gray-200 text-gray-600'
                                                            : 'border-gray-300 bg-gray-100 text-gray-500 hover:border-gray-400'
                                                        : selectedVariant?._id === variant._id
                                                            ? 'border-blue-600 bg-blue-50 text-blue-700'
                                                            : 'border-gray-300 text-gray-700 hover:border-gray-400'}`}
                                                >
                                                    <div className="text-center">
                                                        <div className={`text-sm font-semibold ${vInventory === 0 ? 'text-gray-600' : 'text-gray-800'}`}>{variant.name}</div>
                                                        <div className="flex items-center justify-center gap-2 mt-1">
                                                            <span className={`text-sm font-bold ${vInventory === 0 ? 'text-gray-500' : 'text-red-600'}`}>
                                                                {vSellingPrice.toLocaleString('vi-VN')}đ
                                                            </span>
                                                        </div>
                                                        {vInventory === 0 && (
                                                            <div className="text-[10px] text-gray-600 mt-1">Hết hàng</div>
                                                        )}
                                                    </div>
                                                </button>
                                            );
                                        })}
                                    </div>
                                </div>
                            )}

                            {/* Inventory Status */}
                            <div className={`p-4 rounded-lg text-sm font-semibold ${variantInventory > 0
                                ? 'bg-green-50 text-green-700'
                                : 'bg-red-50 text-red-700'
                                }`}>
                                {variantInventory > 0
                                    ? `✓ Còn ${variantInventory} sản phẩm`
                                    : '✗ Hết hàng'}
                            </div>

                            {/* Quantity & Add to Cart */}
                            <div className="flex gap-4">
                                <div className="flex items-center border border-gray-300 rounded-lg">
                                    <button
                                        onClick={() => setQuantity(Math.max(1, quantity - 1))}
                                        className="px-3 py-2 text-sm text-gray-600 hover:bg-gray-100"
                                    >
                                        −
                                    </button>
                                    <input
                                        type="number"
                                        value={quantity}
                                        onChange={(e) => setQuantity(Math.max(1, parseInt(e.target.value) || 1))}
                                        className="w-14 text-sm text-center py-2 outline-none"
                                    />
                                    <button
                                        onClick={() => setQuantity(quantity + 1)}
                                        className="px-3 py-2 text-sm text-gray-600 hover:bg-gray-100"
                                    >
                                        +
                                    </button>
                                </div>

                                <button
                                    onClick={handleAddToCart}
                                    disabled={variantInventory === 0}
                                    className={`flex-1 py-2.5 px-5 rounded-lg font-bold text-sm text-white flex items-center justify-center gap-2 transition-all ${variantInventory > 0
                                        ? 'bg-orange-600 hover:bg-orange-700 active:scale-95'
                                        : 'bg-gray-400 cursor-not-allowed'
                                        }`}
                                >
                                    <CreditCard className="w-5 h-5" />
                                    {variantInventory > 0 ? 'Mua Ngay' : 'Hết hàng'}
                                </button>
                                {/* Modal mua ngay */}
                                {showBuyNowModal && (
                                    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40">
                                        <div className="bg-white rounded-xl shadow-lg w-full max-w-4xl md:max-w-3xl sm:max-w-lg p-0 relative animate-fadeIn overflow-y-auto max-h-[95vh]">
                                            <button className="absolute top-4 right-4 text-gray-400 hover:text-red-500 text-2xl font-bold z-10" onClick={() => setShowBuyNowModal(false)}>&times;</button>
                                            <div className="flex flex-col md:flex-row min-h-95 w-full">
                                                {/* Left: Ảnh, tên, giá, lưu ý */}
                                                <div className="md:w-1/2 w-full p-8 sm:p-4 flex flex-col items-center border-b md:border-b-0 md:border-r border-gray-200 justify-center">
                                                    <Image
                                                        src={variantImages?.[selectedImage] || mainImage}
                                                        alt={product.name}
                                                        width={128}
                                                        height={128}
                                                        className="w-32 h-32 sm:w-24 sm:h-24 object-cover rounded mb-4 border max-w-full"
                                                        style={{ maxWidth: '100%', height: 'auto' }}
                                                    />
                                                    <div className="font-bold text-lg text-gray-900 text-center mb-1 wrap-break-word">{selectedVariant?.title || product.name}{selectedVariant && !selectedVariant.title ? ` - ${selectedVariant.name}` : ''}</div>
                                                    <div className="text-red-600 font-black text-2xl mb-3">{variantSellingPrice.toLocaleString('vi-VN')}đ</div>
                                                    <div className="text-left w-full">
                                                        <div className="font-semibold text-base text-gray-700 mb-1">Lưu ý:</div>
                                                        <ul className="text-sm md:text-base text-gray-700 list-disc pl-4 mb-2">
                                                            <li>Chúng tôi sẽ gửi thông tin sản phẩm như tài khoản, mật khẩu...Thông qua gmail và hóa đơn bảo hành điện tử qua thông tin Quý khách cung cấp trong đơn hàng (từ 5 - 10 phút) hoặc lâu hơn nếu đơn hàng có nhiều tài khoản mua
                                                                . <span className="font-bold">Vui lòng nhập gmail và số điện thoại chính xác .</span></li>
                                                            <li>Nếu có thắc mắc về đơn hàng hoặc thắc mắc trong quá trình sử dụng vui lòng liên hệ hotline: <span className="font-semibold">0363801223</span> để được hỗ trợ nhanh nhất!</li>
                                                            <li>Giữa muôn vàn lựa chọn, cảm ơn Quý khách đã cho Anbi được phục vụ, xin cảm ơn!</li>
                                                        </ul>
                                                    </div>
                                                </div>
                                                {/* Right: Form nhập thông tin */}
                                                <div className="md:w-1/2 w-full p-8 sm:p-4 flex flex-col justify-center">
                                                    <h3 className="text-lg font-bold text-orange-500 mb-3">Thông tin người mua</h3>
                                                    <form onSubmit={handleBuyNowSubmit} className="flex flex-col gap-3">
                                                        <div className="flex flex-col sm:flex-row gap-3">
                                                            <input type="text" className="border rounded px-3 py-2 text-sm flex-1 min-w-0" placeholder="Họ và tên" value={buyerName} onChange={e => setBuyerName(e.target.value)} required />
                                                            <input type="tel" className="border rounded px-3 py-2 text-sm flex-1 min-w-0 mt-2 sm:mt-0" placeholder="Số điện thoại" value={buyerPhone} onChange={e => setBuyerPhone(e.target.value)} required />
                                                        </div>
                                                        <input type="email" className="border rounded px-3 py-2 text-sm" placeholder="Địa chỉ email" value={buyerEmail} onChange={e => setBuyerEmail(e.target.value)} required />
                                                        <textarea className="border rounded px-3 py-2 text-sm" placeholder="Ghi chú đơn hàng (Không bắt buộc)" value={buyerNote} onChange={e => setBuyerNote(e.target.value)} rows={2} />
                                                        <div className="mt-2 mb-1">
                                                            <div className="font-semibold text-sm mb-1">Hình thức thanh toán</div>
                                                            <label className="flex items-center gap-2 text-sm">
                                                                <input type="radio" checked readOnly className="accent-blue-600" />
                                                                Thanh toán trực tiếp bằng số dư tài khoản
                                                            </label>
                                                        </div>
                                                        <div className="flex flex-col sm:flex-row gap-2 items-center mb-1">
                                                            <input type="text" className="border rounded px-3 py-2 text-sm flex-1 min-w-0 mb-2 sm:mb-0" placeholder="Mã giảm giá" value={discountCode} onChange={e => setDiscountCode(e.target.value)} />
                                                            <button type="button" onClick={applyVoucher} className="bg-orange-500 hover:bg-orange-600 text-white rounded px-3 py-2 text-xs font-bold transition-all w-full sm:w-auto">ÁP DỤNG</button>
                                                        </div>
                                                        <div className="flex items-center justify-between mt-2 mb-2">
                                                            <span className="font-semibold text-gray-700 text-sm">
                                                                Tổng:
                                                                {discountedTotal != null ? (
                                                                    <>
                                                                        <span className='text-sm line-through text-gray-400 ml-2'>{totalPrice.toLocaleString('vi-VN')}đ</span>
                                                                        <span className='font-bold text-xl text-red-600 ml-3'>{(discountedTotal).toLocaleString('vi-VN')}đ</span>
                                                                        <span className="ml-2 text-sm text-green-600">-{discountAmount.toLocaleString('vi-VN')}đ</span>
                                                                    </>
                                                                ) : (
                                                                    <span className='font-bold text-xl text-red-600 ml-2'>{totalPrice.toLocaleString('vi-VN')}đ</span>
                                                                )}
                                                                <span className="ml-2 text-sm text-gray-500">({quantity} sản phẩm)</span>
                                                            </span>
                                                        </div>
                                                        {formError && <div className="text-red-600 text-sm font-semibold mb-1">{formError}</div>}
                                                        {errorType === 'balance' && (
                                                            <div className="flex gap-2 mt-2">
                                                                <Link href="/topup" className="bg-blue-600 hover:bg-blue-700 text-white font-bold py-2 px-3 rounded">Nạp tiền</Link>
                                                            </div>
                                                        )}
                                                        {errorType === 'auth' && (
                                                            <div className="flex gap-2 mt-2">
                                                                <Link href="/user/login" className="bg-gray-200 hover:bg-gray-300 text-gray-800 font-semibold py-2 px-3 rounded">Đăng nhập</Link>
                                                            </div>
                                                        )}
                                                        <button type="submit" className="mt-2 bg-orange-600 hover:bg-orange-700 text-white font-bold py-3 rounded-lg transition-all text-lg w-full">ĐẶT HÀNG NGAY</button>
                                                        {/* Responsive: modal gần full màn hình nhỏ, padding nhỏ, ảnh luôn hiển thị phía trên trên mobile */}
                                                        <style jsx global>{`
                                                                                                                        @media (max-width: 640px) {
                                                                                                                            .fixed.inset-0.z-50>div {
                                                                                                                                max-width: 98vw !important;
                                                                                                                                min-width: 0 !important;
                                                                                                                            }
                                                                                                                            .md\\:flex-row {
                                                                                                                                flex-direction: column !important;
                                                                                                                            }
                                                                                                                            .md\\:w-1\/2 {
                                                                                                                                width: 100% !important;
                                                                                                                            }
                                                                                                                            .p-8, .sm\\:p-4 {
                                                                                                                                padding: 12px !important;
                                                                                                                            }
                                                                                                                        }
                                                                                                                    `}</style>
                                                    </form>
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                )}
                            </div>

                            {/* Action Buttons */}
                            <div className="flex gap-3 mt-2">
                                <button
                                    onClick={handleToggleFavorite}
                                    disabled={favoriteLoading === wishlistKey}
                                    aria-pressed={isFavorited}
                                    title={isFavorited ? 'Đã yêu thích' : 'Thêm vào yêu thích'}
                                    className={`flex-1 py-2.5 border-2 rounded-lg font-semibold text-sm flex items-center justify-center gap-2 transition-all ${isFavorited ? 'bg-red-50 border-red-300 text-red-600' : 'border-gray-300 text-gray-700 hover:bg-gray-50'}`}
                                >
                                    <FiHeart className={`w-5 h-5 ${isFavorited ? 'text-red-600' : 'text-current'}`} />
                                    {isFavorited ? 'Đã yêu thích' : 'Yêu thích'}
                                </button>
                                <div className="relative flex-1">
                                    <button
                                        type="button"
                                        onClick={handleShareClick}
                                        className="w-full py-2.5 border-2 border-gray-300 rounded-lg font-semibold text-sm text-gray-700 hover:bg-gray-50 transition-all flex items-center justify-center gap-2"
                                    >
                                        <FiShare2 className="w-5 h-5" />
                                        Chia sẻ
                                    </button>
                                    {showShare && (
                                        <div className="absolute z-20 top-full right-0 mt-2 w-56 bg-white border border-gray-200 rounded-lg shadow-lg p-3 animate-fadeIn">
                                            <div className="flex flex-col gap-2">
                                                <button onClick={() => handleSharePlatform('facebook')} className="flex items-center gap-2 px-3 py-2 rounded hover:bg-blue-50 text-blue-700 font-semibold transition-all">
                                                    <svg width="20" height="20" viewBox="0 0 32 32" fill="currentColor"><path d="M29 0h-26c-1.654 0-3 1.346-3 3v26c0 1.654 1.346 3 3 3h13v-12h-4v-5h4v-3.5c0-3.033 2.467-5.5 5.5-5.5h4.5v5h-4.5c-.276 0-.5.224-.5.5v3.5h5l-1 5h-4v12h7c1.654 0 3-1.346 3-3v-26c0-1.654-1.346-3-3-3z" /></svg>
                                                    Facebook
                                                </button>
                                                <button onClick={() => handleSharePlatform('zalo')} className="flex items-center gap-2 px-3 py-2 rounded hover:bg-blue-50 text-cyan-700 font-semibold transition-all">
                                                    <svg width="20" height="20" viewBox="0 0 48 48" fill="currentColor"><circle cx="24" cy="24" r="24" fill="#0088FF" /><text x="50%" y="55%" text-anchor="middle" fill="#fff" font-size="16" font-family="Arial" dy=".3em">Zalo</text></svg>
                                                    Zalo
                                                </button>
                                                <button onClick={() => handleSharePlatform('messenger')} className="flex items-center gap-2 px-3 py-2 rounded hover:bg-blue-50 text-blue-600 font-semibold transition-all">
                                                    <svg width="20" height="20" viewBox="0 0 32 32" fill="currentColor"><path d="M16 3c-7.168 0-13 5.168-13 11.5 0 3.168 1.664 6.002 4.5 7.998v5.002c0 .276.224.5.5.5.104 0 .205-.033.289-.096l4.211-3.154c1.13.312 2.33.5 3.5.5 7.168 0 13-5.168 13-11.5s-5.832-11.5-13-11.5zM9.5 17.5l3.5-4.5 4 4.5 5.5-7-9 7z" /></svg>
                                                    Messenger
                                                </button>
                                                <button onClick={handleCopy} className="flex items-center gap-2 px-3 py-2 rounded hover:bg-green-50 text-green-700 font-semibold transition-all">
                                                    <svg width="18" height="18" fill="none" viewBox="0 0 24 24" stroke="currentColor"><rect x="9" y="9" width="13" height="13" rx="2" stroke="currentColor" strokeWidth="2" /><rect x="3" y="3" width="13" height="13" rx="2" stroke="currentColor" strokeWidth="2" /></svg>
                                                    Sao chép liên kết
                                                    {copied && <span className="ml-2 text-green-600">✓</span>}
                                                </button>
                                            </div>
                                        </div>
                                    )}
                                </div>
                            </div>

                            {/* Product Info Stats */}
                            <div className="grid grid-cols-3 gap-4 py-6 border-t border-gray-200">
                                <div className="text-center">
                                    <p className="text-2xl font-bold text-blue-600">100%</p>
                                    <p className="text-xs text-gray-600">Chính hãng</p>
                                </div>
                                <div className="text-center">
                                    <p className="text-2xl font-bold text-green-600">10/10</p>
                                    <p className="text-xs text-gray-600">Bảo mật</p>
                                </div>
                                <div className="text-center">
                                    <p className="text-2xl font-bold text-red-600">7 ngày</p>
                                    <p className="text-xs text-gray-600">Hoàn tiền</p>
                                </div>
                            </div>
                        </div>
                    </div>
                    {/* Lưu ý */}
                    {product.notes && product.notes.trim() !== '' && (
                        <div className="mt-8 p-4 bg-yellow-50 border-l-4 border-yellow-400 rounded">
                            <h3 className="text-lg font-semibold text-yellow-700 mb-2">Lưu ý</h3>
                            <div className="text-yellow-800 whitespace-pre-line text-sm">{product.notes}</div>
                        </div>
                    )}

                    {/* Product Description */}
                    {product.description && (
                        <div className="bg-gray-50 p-8 rounded-lg mb-16">
                            <h2 className="text-2xl font-bold text-gray-900 mb-4">Chi tiết sản phẩm</h2>

                            <div
                                ref={descriptionRef}
                                className={`description-content text-gray-700 leading-relaxed ${expandDesc ? '' : 'max-h-32 overflow-hidden'}`}
                                dangerouslySetInnerHTML={{
                                    __html: sanitizeDescriptionHTML(product.description)
                                }}
                            />

                            {descriptionOverflow && (
                                <button
                                    onClick={() => setExpandDesc(prev => !prev)}
                                    className="mt-3 text-sm text-blue-600 font-semibold hover:underline"
                                >
                                    {expandDesc ? 'Thu gọn' : 'Xem thêm'}
                                </button>
                            )}
                            <style jsx>{`
                              .description-content img {
                                max-width: 100%;
                                height: auto;
                                border-radius: 0.375rem;
                                border: 1px solid rgb(209, 213, 219);
                                margin: 1rem 0;
                                display: block;
                              }
                              .description-content h1,
                              .description-content h2,
                              .description-content h3,
                              .description-content h4,
                              .description-content h5,
                              .description-content h6 {
                                font-weight: bold;
                                margin: 1rem 0 0.5rem 0;
                                color: rgb(17, 24, 39);
                              }
                              .description-content h1 { font-size: 1.875rem; }
                              .description-content h2 { font-size: 1.5rem; }
                              .description-content h3 { font-size: 1.25rem; }
                              .description-content p {
                                margin: 0.5rem 0;
                                color: rgb(31, 41, 55);
                                line-height: 1.625;
                              }
                              .description-content ul,
                              .description-content ol {
                                margin: 1rem 0 1rem 1.5rem;
                                color: rgb(31, 41, 55);
                              }
                              .description-content li {
                                margin: 0.5rem 0;
                              }
                              .description-content strong,
                              .description-content b {
                                font-weight: bold;
                              }
                              .description-content a {
                                color: rgb(37, 99, 235);
                                text-decoration: underline;
                              }
                            `}</style>
                        </div>
                    )}
                    <Comment productId={product?._id || ''} productName={product?.name} />
                    {/* Related Products */}
                    {relatedProducts.length > 0 && (
                        <div className="mb-16">
                            <h2 className="text-2xl font-bold text-gray-900 mb-6">Sản phẩm liên quan</h2>
                            <div className="grid grid-cols-2 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
                                {relatedProducts.slice(0, showAllRelated ? relatedProducts.length : 4).map((p) => {
                                    const relatedDiscount = calculateDiscount(p.originalPrice, p.sellingPrice);
                                    return (
                                        <a
                                            key={p._id}
                                            href={`/product/san-pham-so/${slugify(p.name)}`}
                                            className="bg-white rounded-lg border border-gray-100 overflow-hidden hover:shadow-lg transition-all"
                                        >
                                            <div className="relative h-40 sm:h-48 md:h-56 lg:h-64 bg-gray-100 flex items-center justify-center overflow-hidden">
                                                {/* eslint-disable-next-line @next/next/no-img-element */}
                                                <img
                                                    src={p.images?.[0] || '/images/placeholder.jpg'}
                                                    alt={p.name}
                                                    className="w-full h-full object-contain hover:scale-105 transition-transform"
                                                    style={{ maxWidth: '100%', maxHeight: '100%' }}
                                                />
                                                {relatedDiscount > 0 && (
                                                    <div className="absolute top-2 left-2 bg-red-600 text-white text-xs font-bold px-2 py-1 rounded">
                                                        -{relatedDiscount}%
                                                    </div>
                                                )}
                                            </div>
                                            <div className="p-2 sm:p-3 md:p-4">
                                                <h3 className="text-sm sm:text-base font-semibold text-gray-800 line-clamp-2 mb-2 sm:mb-3">
                                                    {p.name}
                                                </h3>
                                                <div className="flex items-baseline gap-2 flex-wrap">
                                                    <span className="text-base sm:text-lg font-black text-red-600">
                                                        {p.sellingPrice.toLocaleString('vi-VN')}đ
                                                    </span>
                                                    {relatedDiscount > 0 && (
                                                        <span className="text-xs text-gray-400 line-through">
                                                            {p.originalPrice.toLocaleString('vi-VN')}đ
                                                        </span>
                                                    )}
                                                </div>
                                            </div>
                                        </a>
                                    );
                                })}
                            </div>
                            {relatedProducts.length > 4 && (
                                <div className="mt-6 text-center">
                                    <button
                                        type="button"
                                        onClick={() => setShowAllRelated(prev => !prev)}
                                        className="px-5 py-2 border border-blue-600 text-blue-600 rounded-lg font-semibold hover:bg-blue-50 transition-colors"
                                    >
                                        {showAllRelated ? 'Thu gọn' : 'Xem thêm'}
                                    </button>
                                </div>
                            )}
                        </div>
                    )}
                </div>
            </div>

            {/* Favorite toast */}
            {favoriteToast && (
                <div className={`fixed right-4 bottom-6 z-50 px-4 py-2 rounded shadow-lg text-white ${favoriteToast.type === 'success' ? 'bg-green-500' : 'bg-red-500'}`}>
                    {favoriteToast.message}
                </div>
            )}

            {showLoginModal && (
                <LoginModal
                    open={showLoginModal}
                    onClose={() => setShowLoginModal(false)}
                    onGoogleSignIn={async () => { await signInWithGoogle(); }}
                    onGoogleSignInRedirect={async () => { await signInWithGoogleRedirect(); }}
                />
            )}

            {/* <Evaluate /> */}
            {/* <Comment productId={product?._id || ''} productName={product?.name} /> */}
            <Footer />
        </div>
    );
}

export default ProductDetailClient;
