"use client";
import React, { useState, useEffect, useCallback, useRef, useLayoutEffect } from 'react';
import Link from 'next/link';
import { useParams, useRouter, useSearchParams } from 'next/navigation';
import Header from '@/app/components/layout/Header';
import Footer from '@/app/components/layout/Footer';
import RelatedProducts from '@/app/components/ui/digital/detail/RelatedProducts';
import LoginModal from '@/app/components/ui/LoginModal';
import useFirebaseAuth from '@/app/hooks/useFirebaseAuth';
import { Star, ShoppingCart, Heart, ArrowLeft, Loader, Check, ChevronLeft, ChevronRight } from 'lucide-react';
import { useWishlist } from '../../../hooks/WishlistContext';
import Evaluate from '@/app/components/ui/digital/detail/Evaluate';
import Ask from '@/app/components/ui/digital/detail/Ask';
import { useSharedApiData } from '@/app/hooks/useSharedApiData';

interface IProduct {
    _id: string;
    name: string;
    slug: string;
    image: string;
    subImages?: string[];
    colors?: (string | { color: string; image?: string; colorCode?: string })[];
    originalPrice: number;
    sellingPrice: number;
    rating: number;
    isFeatured: boolean;
    isSale: boolean;
    isDiscount: boolean;
    stock: number;
    author?: string;
    description?: string;
    category?: { _id: string; name: string };
    manufacturer?: { _id: string; name: string };
    version?: string;
    versions?: (string | { name: string; image?: string; _id?: string })[];
}

interface ICartItem extends IProduct {
    quantity: number;
    selectedVersion?: string;
    selectedColor?: string;
    selectedVersionImage?: string;
    selectedColorImage?: string;
    selectedColorCode?: string;
    price?: number;
}

interface SimpleReview {
    productId?: string;
    productName?: string;
    rating?: number;
}

interface ProductVideo {
    _id?: string;
    title: string;
    youtubeLink: string;
}

interface PromotionGift {
    _id: string;
    name: string;
    price: number;
    image: string;
    productIds: string[];
    active: boolean;
}

interface SupportItem {
    label?: string;
    value?: string;
    href?: string;
}

export default function ProductDetailPage() {
    const { wishlist, refreshWishlist } = useWishlist();
    // Review stats state
    const [reviewStats, setReviewStats] = useState<{ count: number; avg: number } | null>(null);
    const [productVideo, setProductVideo] = useState<ProductVideo | null>(null);
    const { data: footerResponse } = useSharedApiData<{ data?: { support?: unknown } }>('/api/admin/footer');
    const params = useParams();
    const router = useRouter();
    const searchParams = useSearchParams();
    const productId = (params?.id as string) || '';
    const { user, signInWithGoogle } = useFirebaseAuth();

    const [product, setProduct] = useState<IProduct | null>(null);
    const [relatedProducts, setRelatedProducts] = useState<IProduct[]>([]);
    const [loading, setLoading] = useState(true);
    const [cart, setCart] = useState<ICartItem[]>([]);
    const [notification, setNotification] = useState<{ message: string; type: 'success' | 'info' } | null>(null);
    const [selectedImage, setSelectedImage] = useState<string>('');
    const [currentImageIndex, setCurrentImageIndex] = useState(0);
    const [quantity, setQuantity] = useState(1);
    const [isDescriptionExpanded, setIsDescriptionExpanded] = useState(false);
    const descRef = useRef<HTMLDivElement | null>(null);
    const [descOverflow, setDescOverflow] = useState(false);
    const [collapsedHeightPx, setCollapsedHeightPx] = useState(0);
    const [selectedVersion, setSelectedVersion] = useState<string>('');
    const [selectedColor, setSelectedColor] = useState<string>('');
    const [selectedVersionImage, setSelectedVersionImage] = useState<string>('');
    const [selectedColorImage, setSelectedColorImage] = useState<string>('');
    const [selectedColorCode, setSelectedColorCode] = useState<string>('');
    const [showLoginModal, setShowLoginModal] = useState(false);
    const [showVideoModal, setShowVideoModal] = useState(false);
    const [hotline, setHotline] = useState<string>('0123456789');

    // Gift promotions
    const [giftPromotions, setGiftPromotions] = useState<PromotionGift[]>([]);

    const fetchProduct = useCallback(async () => {
        try {
            setLoading(true);
            const res = await fetch('/api/admin/products');
            const data = await res.json();
            const products = Array.isArray(data) ? data : data.data || [];

            const createSlug = (name?: string) => {
                if (!name) return '';
                return name
                    .toLowerCase()
                    .normalize('NFD')
                    .replace(/\u0300-\u036f/g, '')
                    .replace(/[\u0300-\u036f]/g, '')
                    .replace(/đ/g, 'd')
                    .replace(/[^a-z0-9\s-]/g, '')
                    .trim()
                    .replace(/\s+/g, '-')
                    .replace(/-+/g, '-');
            };

            // Tìm sản phẩm theo slug, ID, hoặc slug phát sinh từ tên hiện tại
            const found = products.find((p: IProduct) => p.slug === productId || p._id === productId || createSlug(p.name) === productId);

            if (found) {
                // Redirect to canonical slug based on current product name so URL reflects updated name
                const canonical = createSlug(found.name) || found.slug || found._id;
                if (canonical && canonical !== productId) {
                    try {
                        router.replace(`/product/linh-kien/${canonical}`);
                    } catch {
                        // ignore routing errors
                    }
                    return;
                }

                setProduct(found);
                // Fetch related products từ cùng danh mục
                const categoryId = typeof found.category === 'string' ? found.category : found.category?._id;
                if (categoryId) {
                    const related = products.filter((p: IProduct) => {
                        const pCategoryId = typeof p.category === 'string' ? p.category : p.category?._id;
                        return pCategoryId === categoryId && p._id !== found._id;
                    }).slice(0, 8);
                    setRelatedProducts(related);
                }
            }
        } catch (error) {
            console.error('Error fetching product:', error);
        } finally {
            setLoading(false);
        }
    }, [productId, router]);

    useEffect(() => {
        if (productId) {
            fetchProduct();
        }
        const savedCart = localStorage.getItem('cart');
        if (savedCart) setCart(JSON.parse(savedCart));
        // Không cần setWishlist, đã dùng context useWishlist
    }, [productId, fetchProduct]);

    useEffect(() => {
        if (product) {
            let initialImage = product.image;
            let initialVersion = '';
            let initialVersionImage = '';
            let initialColor = '';
            let initialColorImage = '';
            let initialColorCode = '';

            // Ưu tiên version đầu tiên nếu có
            if (product.versions && product.versions.length > 0) {
                const firstVersion = product.versions[0];
                initialVersion = typeof firstVersion === 'string' ? firstVersion : firstVersion.name;
                if (typeof firstVersion === 'object' && firstVersion.image) {
                    initialVersionImage = firstVersion.image;
                    initialImage = firstVersion.image;
                }
            } else if (product.version) {
                initialVersion = product.version;
            }

            // Nếu có ảnh version, tìm màu có cùng ảnh để auto chọn
            if (initialVersionImage && product.colors && product.colors.length > 0) {
                const matchingColor = product.colors.find(c => {
                    const colorImage = typeof c === 'object' && c.image ? c.image : null;
                    return colorImage === initialVersionImage;
                });
                if (matchingColor) {
                    initialColor = typeof matchingColor === 'string' ? matchingColor : matchingColor.color;
                    initialColorImage = typeof matchingColor === 'object' && matchingColor.image ? matchingColor.image : '';
                    initialColorCode = typeof matchingColor === 'object' && matchingColor.colorCode ? matchingColor.colorCode : '';
                }
            }

            // Nếu chưa có màu từ version, lấy màu đầu tiên
            if (!initialColor && product.colors && product.colors.length > 0) {
                const firstColor = product.colors[0];
                initialColor = typeof firstColor === 'string' ? firstColor : firstColor.color;
                initialColorImage = typeof firstColor === 'object' && firstColor.image ? firstColor.image : '';
                initialColorCode = typeof firstColor === 'object' && firstColor.colorCode ? firstColor.colorCode : '';
                // Nếu màu đầu tiên có ảnh và chưa có ảnh từ version, dùng ảnh màu
                if (initialColorImage && !initialVersionImage && initialImage === product.image) {
                    initialImage = initialColorImage;
                }
            }

            // Nếu có màu đã chọn, ưu tiên ảnh màu
            if (initialColorImage) {
                initialImage = initialColorImage;
            }

            // Override with query params if present (coming from favorites link)
            const qpColor = searchParams?.get('color');
            const qpVersion = searchParams?.get('version');
            if (qpVersion) {
                const matchingVersion = product.versions?.find(v => {
                    if (typeof v === 'string') return v === qpVersion;
                    return (v.name === qpVersion) || (v._id && v._id === qpVersion);
                });
                if (matchingVersion) {
                    const versionName = typeof matchingVersion === 'string' ? matchingVersion : matchingVersion.name;
                    const versionImg = typeof matchingVersion === 'object' && matchingVersion.image ? matchingVersion.image : '';
                    initialVersion = versionName;
                    initialVersionImage = versionImg;
                    if (versionImg) initialImage = versionImg;
                }
            }
            if (qpColor) {
                const matchingColor = product.colors?.find(c => {
                    if (typeof c === 'string') return c === qpColor;
                    const code = (c.colorCode || '').toString().toLowerCase();
                    return (c.color === qpColor) || (code === qpColor.toLowerCase());
                });
                if (matchingColor) {
                    const colorValue = typeof matchingColor === 'string' ? matchingColor : matchingColor.color;
                    const colorImg = typeof matchingColor === 'object' && matchingColor.image ? matchingColor.image : '';
                    const colorCode = typeof matchingColor === 'object' && matchingColor.colorCode ? matchingColor.colorCode : '';
                    initialColor = colorValue;
                    initialColorImage = colorImg;
                    initialColorCode = colorCode;
                    if (colorImg) initialImage = colorImg;
                }
            }

            setSelectedVersion(initialVersion);
            setSelectedVersionImage(initialVersionImage);
            setSelectedColor(initialColor);
            setSelectedColorImage(initialColorImage);
            setSelectedColorCode(initialColorCode);
            setSelectedImage(initialImage);

            // Tìm index của ảnh ban đầu trong danh sách tất cả ảnh
            const images = new Set<string>();
            if (product.image) images.add(product.image);
            if (product.subImages) product.subImages.forEach(img => images.add(img));
            if (product.versions) {
                product.versions.forEach(v => {
                    if (typeof v === 'object' && v.image) images.add(v.image);
                });
            }
            if (product.colors) {
                product.colors.forEach(c => {
                    if (typeof c === 'object' && c.image) images.add(c.image);
                });
            }
            const allImages = Array.from(images);
            const initialIndex = allImages.indexOf(initialImage);
            setCurrentImageIndex(initialIndex !== -1 ? initialIndex : 0);
        }
    }, [product, searchParams]);

    useLayoutEffect(() => {
        const el = descRef.current;
        if (!el) {
            setDescOverflow(false);
            return;
        }

        const cs = getComputedStyle(el);
        const lineHeight = parseFloat(cs.lineHeight || '24') || 24;
        const collapsedLines = 6;
        const collapsedPx = lineHeight * collapsedLines;
        setCollapsedHeightPx(collapsedPx);

        // scrollHeight gives full content height
        const isOverflowing = el.scrollHeight > collapsedPx + 1;
        setDescOverflow(isOverflowing);
    }, [product, isDescriptionExpanded]);

    // Fetch reviews and compute stats (count and average) for this product
    useEffect(() => {
        const fetchReviewStats = async () => {
            if (!product) return;
            try {
                const res = await fetch('/api/reviews');
                const data = await res.json();
                const reviews: SimpleReview[] = Array.isArray(data.reviews) ? data.reviews : (data.reviews || []);
                // Filter by productId or productName
                const filtered = reviews.filter((r: SimpleReview) => (product._id && r.productId === product._id) || (!r.productId && product.name && r.productName === product.name));
                const count = filtered.length;
                const avg = count > 0 ? filtered.reduce((sum: number, r: SimpleReview) => sum + (r.rating || 0), 0) / count : 0;
                setReviewStats({ count, avg });
            } catch (err) {
                console.error('Failed to fetch review stats', err);
                setReviewStats({ count: 0, avg: 0 });
            }
        };
        fetchReviewStats();
    }, [product]);

    // Fetch product video
    useEffect(() => {
        const fetchProductVideo = async () => {
            if (!product || !product._id) return;
            try {
                const res = await fetch(`/api/admin/products/${product._id}/video`);
                const data = await res.json();
                if (data.data && data.data._id) {
                    setProductVideo(data.data);
                }
            } catch (err) {
                console.error('Failed to fetch product video', err);
            }
        };
        fetchProductVideo();
    }, [product]);

    // Fetch gift promotions for this product
    useEffect(() => {
        const fetchGiftPromotions = async () => {
            if (!product || !product._id) return;
            try {
                const response = await fetch('/api/admin/promotion');
                if (!response.ok) throw new Error('Failed to fetch promotions');
                const data = await response.json();
                const promoList = Array.isArray(data.data) ? data.data : (Array.isArray(data) ? data : []);
                console.log('All promotions:', promoList);
                console.log('Current product ID:', product._id);

                // Filter promotions that include this product
                const giftsForProduct = promoList.filter((promo: PromotionGift) => {
                    const productIds = Array.isArray(promo.productIds)
                        ? promo.productIds.map((p: string | { _id: string }) => typeof p === 'string' ? p : p._id)
                        : [];
                    console.log('Promo:', promo.name, 'productIds:', productIds);
                    const match = productIds.includes(product._id);
                    console.log('Match:', match);
                    return match;
                });

                console.log('Gifts for this product:', giftsForProduct);
                setGiftPromotions(giftsForProduct);
            } catch (error) {
                console.error('Error fetching gift promotions:', error);
                setGiftPromotions([]);
            }
        };

        fetchGiftPromotions();
    }, [product]);

    useEffect(() => {
        const support = footerResponse?.data?.support;
        if (!Array.isArray(support)) return;
        const hotline = support.find((item): item is SupportItem =>
            typeof item === 'object'
            && item !== null
            && 'label' in item
            && typeof item.label === 'string'
            && item.label.toLowerCase() === 'hotline'
            && (!('value' in item) || typeof item.value === 'string')
        );
        if (hotline?.value) setHotline(hotline.value);
    }, [footerResponse]);

    const getAllImages = () => {
        if (!product) return [];

        const images = new Set<string>();

        // Thêm ảnh chính
        if (product.image) images.add(product.image);

        // Thêm ảnh phụ
        if (product.subImages) {
            product.subImages.forEach(img => images.add(img));
        }

        // Thêm ảnh từ versions
        if (product.versions) {
            product.versions.forEach(v => {
                if (typeof v === 'object' && v.image) {
                    images.add(v.image);
                }
            });
        }

        // Thêm ảnh từ colors
        if (product.colors) {
            product.colors.forEach(c => {
                if (typeof c === 'object' && c.image) {
                    images.add(c.image);
                }
            });
        }

        return Array.from(images);
    };

    const handlePreviousImage = () => {
        const allImages = getAllImages();
        const newIndex = currentImageIndex === 0 ? allImages.length - 1 : currentImageIndex - 1;
        setCurrentImageIndex(newIndex);
        setSelectedImage(allImages[newIndex]);
    };

    // Xử lý khi chọn phiên bản - hiển thị ảnh tương ứng và tự động chọn màu
    const handleVersionSelect = (versionItem: string | { name: string; image?: string; _id?: string }) => {
        const versionName = typeof versionItem === 'string' ? versionItem : versionItem.name;
        const versionImage = typeof versionItem === 'object' && versionItem.image ? versionItem.image : null;

        setSelectedVersion(versionName);
        setSelectedVersionImage(versionImage || '');

        // Nếu phiên bản có ảnh riêng, hiển thị ảnh đó
        if (versionImage) {
            const allImages = getAllImages();
            const imageIndex = allImages.indexOf(versionImage);
            setSelectedImage(versionImage);
            setCurrentImageIndex(imageIndex !== -1 ? imageIndex : 0);

            // Tự động chọn màu nếu có màu nào có cùng ảnh
            if (product?.colors) {
                const matchingColor = product.colors.find(c => {
                    const colorImage = typeof c === 'object' && c.image ? c.image : null;
                    return colorImage === versionImage;
                });
                if (matchingColor) {
                    const colorValue = typeof matchingColor === 'string' ? matchingColor : matchingColor.color;
                    const colorImg = typeof matchingColor === 'object' && matchingColor.image ? matchingColor.image : '';
                    const colorCode = typeof matchingColor === 'object' && matchingColor.colorCode ? matchingColor.colorCode : '';
                    setSelectedColor(colorValue);
                    setSelectedColorImage(colorImg);
                    setSelectedColorCode(colorCode);
                }
            }
        } else if (product) {
            setSelectedVersionImage('');
            setSelectedImage(product.image);
            setCurrentImageIndex(0);
            // Nếu không có ảnh riêng, tự động chọn màu đầu tiên nếu có
            if (product.colors && product.colors.length > 0) {
                const firstColor = product.colors[0];
                const colorValue = typeof firstColor === 'string' ? firstColor : firstColor.color;
                const colorImg = typeof firstColor === 'object' && firstColor.image ? firstColor.image : '';
                const colorCode = typeof firstColor === 'object' && firstColor.colorCode ? firstColor.colorCode : '';
                setSelectedColor(colorValue);
                setSelectedColorImage(colorImg);
                setSelectedColorCode(colorCode);
            }
        }
    };

    // Xử lý khi chọn màu sắc - hiển thị ảnh tương ứng và tự động chọn phiên bản
    const handleColorSelect = (colorItem: string | { color: string; image?: string; colorCode?: string }) => {
        const colorValue = typeof colorItem === 'string' ? colorItem : colorItem.color;
        const colorImage = typeof colorItem === 'object' && colorItem.image ? colorItem.image : '';
        const colorCode = typeof colorItem === 'object' && colorItem.colorCode ? colorItem.colorCode : '';

        setSelectedColor(colorValue);
        setSelectedColorImage(colorImage);
        setSelectedColorCode(colorCode);

        // Nếu màu có ảnh riêng, hiển thị ảnh đó
        if (colorImage) {
            const allImages = getAllImages();
            const imageIndex = allImages.indexOf(colorImage);
            setSelectedImage(colorImage);
            setCurrentImageIndex(imageIndex !== -1 ? imageIndex : 0);

            // Tự động chọn phiên bản nếu có phiên bản nào có cùng ảnh
            if (product?.versions) {
                const matchingVersion = product.versions.find(v => {
                    const versionImage = typeof v === 'object' && v.image ? v.image : null;
                    return versionImage === colorImage;
                });
                if (matchingVersion) {
                    const versionName = typeof matchingVersion === 'string' ? matchingVersion : matchingVersion.name;
                    const versionImg = typeof matchingVersion === 'object' && matchingVersion.image ? matchingVersion.image : '';
                    setSelectedVersion(versionName);
                    setSelectedVersionImage(versionImg);
                }
            }
        } else if (product) {
            setSelectedImage(product.image);
            setCurrentImageIndex(0);
            // Nếu không có ảnh riêng, tự động chọn phiên bản đầu tiên nếu có
            if (product.versions && product.versions.length > 0) {
                const firstVersion = product.versions[0];
                const versionName = typeof firstVersion === 'string' ? firstVersion : firstVersion.name;
                const versionImg = typeof firstVersion === 'object' && firstVersion.image ? firstVersion.image : '';
                setSelectedVersion(versionName);
                setSelectedVersionImage(versionImg);
            }
        }
    };

    const handleNextImage = () => {
        const allImages = getAllImages();
        const newIndex = currentImageIndex === allImages.length - 1 ? 0 : currentImageIndex + 1;
        setCurrentImageIndex(newIndex);
        setSelectedImage(allImages[newIndex]);
    };

    const addToCart = (product: IProduct) => {
        // Check if user is logged in
        if (!user) {
            setShowLoginModal(true);
            showNotification('Vui lòng đăng nhập để thêm sản phẩm vào giỏ hàng', 'info');
            return;
        }
        console.log('🛒 addToCart called with:', { selectedVersion, selectedColor, selectedVersionImage, selectedColorImage });
        // Thêm đúng số lượng đã chọn, phân biệt theo phiên bản và màu sắc
        const existingItem = cart.find(item =>
            item._id === product._id &&
            item.selectedVersion === selectedVersion &&
            item.selectedColor === selectedColor
        );
        let updatedCart: ICartItem[];

        if (existingItem) {
            updatedCart = cart.map(item =>
                item._id === product._id &&
                    item.selectedVersion === selectedVersion &&
                    item.selectedColor === selectedColor
                    ? { ...item, quantity: item.quantity + quantity }
                    : item
            );
        } else {
            // Đảm bảo đủ tất cả trường của ICartItem
            const cartItem: ICartItem = {
                _id: product._id,
                name: product.name,
                slug: product.slug,
                image: product.image,
                subImages: product.subImages,
                colors: product.colors,
                originalPrice: product.originalPrice,
                sellingPrice: product.sellingPrice,
                rating: product.rating,
                isFeatured: product.isFeatured,
                isSale: product.isSale,
                isDiscount: product.isDiscount,
                stock: product.stock,
                author: product.author,
                description: product.description,
                category: product.category,
                manufacturer: product.manufacturer,
                version: product.version,
                versions: product.versions,
                quantity: quantity,
                selectedVersion: selectedVersion,
                selectedColor: selectedColor,
                selectedVersionImage: selectedVersionImage,
                selectedColorImage: selectedColorImage,
                selectedColorCode: selectedColorCode
            };
            updatedCart = [...cart, cartItem];
        }

        setCart(updatedCart);
        localStorage.setItem('cart', JSON.stringify(updatedCart));
        // Gọi API để đồng bộ với backend nếu đã đăng nhập
        if (user) {
            user.getIdToken().then(token => {
                fetch('/api/cart', {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                        'Authorization': `Bearer ${token}`,
                    },
                    body: JSON.stringify({
                        product: {
                            _id: product._id,
                            name: product.name,
                            image: product.image,
                            subImages: product.subImages,
                            stock: product.stock,
                            price: product.sellingPrice,
                            originalPrice: product.originalPrice,
                            quantity: quantity,
                            selectedVersion: selectedVersion,
                            selectedColor: selectedColor,
                            selectedVersionImage: selectedVersionImage,
                            selectedColorImage: selectedColorImage,
                            selectedColorCode: selectedColorCode,
                            versions: product.versions,
                            colors: product.colors
                        }
                    })
                })
                    .then(res => res.json())
                    .then(data => {
                        if (data.success) {
                            showNotification(`${product.name} đã được thêm vào giỏ hàng! Đã thêm ${quantity} sản phẩm. Giá: ${typeof product.sellingPrice === 'number' ? product.sellingPrice.toLocaleString('vi-VN') : '0'}₫`, 'success');
                            if (typeof window !== 'undefined') {
                                window.dispatchEvent(new Event('cart-updated'));
                            }
                        } else {
                            showNotification('Có lỗi khi thêm vào giỏ hàng!', 'info');
                        }
                    })
                    .catch(() => showNotification('Có lỗi khi thêm vào giỏ hàng!', 'info'));
            });
        } else {
            showNotification(`${product.name} đã được thêm vào giỏ hàng! Đã thêm ${quantity} sản phẩm. Giá: ${typeof product.sellingPrice === 'number' ? product.sellingPrice.toLocaleString('vi-VN') : '0'}₫`, 'success');
            if (typeof window !== 'undefined') {
                window.dispatchEvent(new Event('cart-updated'));
            }
        }
        setQuantity(1);
    };

    // Thêm/xóa sản phẩm vào mục yêu thích qua API và context
    const getWishlistKey = (id: string) => `${id}-${selectedVersion || ''}-${selectedColor || ''}`;

    const isInWishlistVariant = (id: string) => {
        // accept both legacy productId entries or new variant keys
        const key = getWishlistKey(id);
        return wishlist.includes(key) || wishlist.includes(id);
    };

    const toggleWishlist = async (productId: string) => {
        if (!user) {
            setShowLoginModal(true);
            showNotification('Vui lòng đăng nhập để thêm vào yêu thích', 'info');
            return;
        }
        try {
            const idToken = await user.getIdToken();
            const key = getWishlistKey(productId);
            const isFav = wishlist.includes(key) || wishlist.includes(productId);

            // send variant info so backend can store image for selected version/color
            const bodyPayload = {
                productId,
                selectedVersion: selectedVersion || null,
                selectedVersionImage: selectedVersionImage || null,
                selectedColor: selectedColor || null,
                selectedColorImage: selectedColorImage || null,
                selectedColorCode: selectedColorCode || null,
                wishlistKey: key
            };

            const res = await fetch('/api/favorites', {
                method: isFav ? 'DELETE' : 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${idToken}`,
                },
                body: JSON.stringify(bodyPayload)
            });

            if (res.ok) {
                await refreshWishlist();
                showNotification(isFav ? 'Đã xóa khỏi yêu thích' : 'Đã thêm vào yêu thích', isFav ? 'info' : 'success');
            } else {
                showNotification('Có lỗi xác thực!', 'info');
            }
        } catch (err) {
            console.error('Wishlist error', err);
            showNotification('Có lỗi xảy ra!', 'info');
        }
    };

    const showNotification = (message: string, type: 'success' | 'info') => {
        setNotification({ message, type });
        setTimeout(() => setNotification(null), 2000);
    };

    const handleGoogleSignIn = async () => {
        if (!signInWithGoogle) return;
        try {
            await signInWithGoogle();
            setShowLoginModal(false);
        } catch (err) {
            console.error('Google sign-in failed', err);
        }
    };

    const getColorName = (hexColor: string): string => {
        const colorMap: { [key: string]: string } = {
            '#FFFFFF': 'Trắng',
            '#000000': 'Đen',
            '#FF0000': 'Đỏ',
            '#00FF00': 'Xanh lá',
            '#0000FF': 'Xanh dương',
            '#FFFF00': 'Vàng',
            '#FF00FF': 'Hồng',
            '#00FFFF': 'Xanh ngọc',
            '#808080': 'Xám',
            '#FFC0CB': 'Hồng nhạt',
            '#FFD700': 'Vàng gold',
            '#C0C0C0': 'Bạc',
            '#3C8796': 'Xanh biển'
        };
        return colorMap[hexColor.toUpperCase()] || hexColor;
    };

    const getYoutubeVideoId = (url: string): string => {
        let videoId = '';
        if (url.includes('youtu.be/')) {
            videoId = url.split('youtu.be/')[1].split('?')[0];
        } else if (url.includes('youtube.com/watch?v=')) {
            videoId = url.split('v=')[1].split('&')[0];
        } else if (url.includes('youtube.com/embed/')) {
            videoId = url.split('embed/')[1];
        }
        return videoId;
    };

    const getYoutubeThumbnail = (url: string): string => {
        const videoId = getYoutubeVideoId(url);
        return `https://img.youtube.com/vi/${videoId}/hqdefault.jpg`;
    };

    const getYoutubeEmbedUrl = (url: string): string => {
        const videoId = getYoutubeVideoId(url);
        return `https://www.youtube.com/embed/${videoId}`;
    };

    const escapeHtml = (unsafe: string) => {
        return unsafe
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#039;');
    };

    const renderDescriptionHTML = (desc: string) => {
        if (!desc) return '';
        const escaped = escapeHtml(desc);

        // Replace markdown image syntax ![alt](url) with <img>, trimming accidental trailing punctuation and allowing newlines inside parentheses
        let withImages = escaped.replace(/!\[([^\]]*)\]\(([\s\S]*?)\)/g, (_match, alt, src) => {
            let s = (src || '').replace(/[\s\n\r]+/g, '').trim();
            if (s.startsWith('<') && s.endsWith('>')) s = s.slice(1, -1);
            s = s.replace(/[\)\]\.,;!]+$/g, '');
            return `<img src="${s}" alt="${alt}" class="max-w-full rounded-md my-2" />`;
        });

        // Also convert plain image URLs and absolute/relative paths into images.
        // Capture optional trailing punctuation and keep it outside the <img> tag
        withImages = withImages.replace(/((?:https?:\/\/|\/)[^\s<>]+?\.(?:png|jpe?g|gif|webp)(?:\?\S*)?)([)\]\.,;!]?(?=[\s<>]|$))/gi, (_match, url, trailing) => {
            const trail = trailing || '';
            return `<img src="${url}" alt="image" class="max-w-full rounded-md my-2" />${trail}`;
        });

        // Also handle cases where the closing parenthesis is on the next line after the URL
        withImages = withImages.replace(/((?:https?:\/\/|\/)[^\s<>]+?\.(?:png|jpe?g|gif|webp)(?:\?\S*)?)\s*\)\s*(?=[\s<>]|$)/gi, (_match, url) => {
            return `<img src="${url}" alt="image" class="max-w-full rounded-md my-2" />)`;
        });

        return withImages.replace(/\n/g, '<br/>');
    };



    if (loading) {
        return (
            <div className="min-h-screen flex flex-col bg-[#F3F4F6]">
                <div className="sticky top-0 z-50 shadow-sm">
                    <Header />
                </div>
                <main className="flex-grow flex items-center justify-center">
                    <Loader className="w-12 h-12 text-orange-500 animate-spin" />
                </main>
                <Footer />
            </div>
        );
    }

    if (!product) {
        return (
            <div className="min-h-screen flex flex-col bg-[#F3F4F6]">
                <div className="sticky top-0 z-50 shadow-sm">
                    <Header />
                </div>
                <main className="flex-grow flex flex-col items-center justify-center">
                    <p className="text-xl text-gray-600 mb-4">Sản phẩm không tìm thấy</p>
                    <button
                        onClick={() => router.back()}
                        className="flex items-center gap-2 text-orange-500 font-bold hover:text-orange-600"
                    >
                        <ArrowLeft className="w-5 h-5" />
                        Quay lại
                    </button>
                </main>
                <Footer />
            </div>
        );
    }

    return (
        <div className="min-h-screen flex flex-col bg-[#F3F4F6]">
            <div className="sticky top-0 z-50 shadow-sm">
                <Header />
            </div>

            <main className="flex-grow pb-20 lg:pb-0">
                {/* Breadcrumb */}
                <div className="bg-gradient-to-r from-gray-50 to-white border-b border-gray-200">
                    <div className="max-w-screen-2xl mx-auto px-4 sm:px-6 lg:px-10 py-3">
                        <div className="flex items-center gap-2 text-sm">
                            <Link href="/" className="text-gray-500 hover:text-orange-500 transition-colors">Trang chủ</Link>
                            <span className="text-gray-300">/</span>
                            <Link href="/product/linh-kien" className="text-gray-500 hover:text-orange-500 transition-colors">Linh kiện</Link>
                            <span className="text-gray-300">/</span>
                            <span className="text-orange-600 font-semibold">{product.name.substring(0, 40)}</span>
                        </div>
                    </div>
                </div>

                {/* Product Detail */}
                <section className="max-w-screen-2xl mx-auto px-3 sm:px-4 md:px-6 lg:px-10 py-6 md:py-10">
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 md:gap-6 lg:gap-8">
                        {/* Ảnh sản phẩm */}
                        <div className="space-y-4">
                            {/* Ảnh chính với navigation arrows */}
                            <div className="relative bg-white rounded-xl md:rounded-2xl p-4 md:p-6 lg:p-8 flex items-center justify-center h-64 sm:h-80 md:h-96 shadow-lg border border-gray-100 group">
                                {showVideoModal && productVideo ? (
                                    <div className="w-full h-full flex items-center justify-center relative">
                                        <iframe
                                            width="100%"
                                            height="100%"
                                            src={getYoutubeEmbedUrl(productVideo.youtubeLink)}
                                            title={productVideo.title}
                                            frameBorder="0"
                                            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                                            allowFullScreen
                                            className="w-full h-full rounded"
                                        ></iframe>

                                        {/* Close Video Button */}
                                        <button
                                            onClick={() => setShowVideoModal(false)}
                                            className="absolute top-2 left-2 bg-white/90 hover:bg-white p-2 rounded-full shadow-lg transition-all z-10"
                                            aria-label="Back to images"
                                        >
                                            <ChevronLeft className="w-5 h-5 md:w-6 md:h-6 text-gray-700" />
                                        </button>

                                        {/* Fullscreen Button */}
                                        <button
                                            onClick={() => {
                                                // Tìm fullscreen API method phù hợp
                                                const elem = document.querySelector('iframe[title="' + productVideo.title + '"]');
                                                if (elem && elem.requestFullscreen) {
                                                    elem.requestFullscreen();
                                                }
                                            }}
                                            className="absolute top-2 right-2 bg-white/90 hover:bg-white p-2 rounded-full shadow-lg transition-all z-10"
                                            aria-label="Fullscreen"
                                        >
                                            <svg className="w-5 h-5 md:w-6 md:h-6 text-gray-700" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 6H6v4m12-4h4v4M6 18h4v-4m6 4h4v-4" />
                                            </svg>
                                        </button>
                                    </div>
                                ) : selectedImage ? (
                                    <>
                                        {/* eslint-disable-next-line @next/next/no-img-element */}
                                        <img
                                            src={selectedImage}
                                            alt={product.name}
                                            className="max-w-full max-h-full object-contain"
                                        />

                                        {/* Previous Arrow */}
                                        {getAllImages().length > 1 && (
                                            <>
                                                <button
                                                    onClick={handlePreviousImage}
                                                    className="absolute left-2 md:left-4 top-1/2 -translate-y-1/2 bg-white/90 hover:bg-white p-2 md:p-3 rounded-full shadow-lg transition-all opacity-0 group-hover:opacity-100 hover:scale-110 z-10"
                                                    aria-label="Previous image"
                                                >
                                                    <ChevronLeft className="w-5 h-5 md:w-6 md:h-6 text-gray-700" />
                                                </button>

                                                {/* Next Arrow */}
                                                <button
                                                    onClick={handleNextImage}
                                                    className="absolute right-2 md:right-4 top-1/2 -translate-y-1/2 bg-white/90 hover:bg-white p-2 md:p-3 rounded-full shadow-lg transition-all opacity-0 group-hover:opacity-100 hover:scale-110 z-10"
                                                    aria-label="Next image"
                                                >
                                                    <ChevronRight className="w-5 h-5 md:w-6 md:h-6 text-gray-700" />
                                                </button>

                                                {/* Image Counter */}
                                                <div className="absolute bottom-3 md:bottom-4 right-3 md:right-4 bg-black/60 text-white text-xs md:text-sm px-3 py-1 rounded-full">
                                                    {currentImageIndex + 1} / {getAllImages().length}
                                                </div>
                                            </>
                                        )}
                                    </>
                                ) : null}
                            </div>

                            {/* Thumbnail Gallery - Tất cả ảnh và video */}
                            {(getAllImages().length > 1 || productVideo) && (
                                <div className="bg-white rounded-lg md:rounded-xl p-2 md:p-3 shadow-sm">
                                    <div className="flex gap-2 overflow-x-auto pb-2 scrollbar-thin scrollbar-thumb-gray-300 scrollbar-track-gray-100">
                                        {/* Video Thumbnail */}
                                        {productVideo && (
                                            <div
                                                onClick={() => setShowVideoModal(true)}
                                                className="flex-shrink-0 w-16 h-16 sm:w-20 sm:h-20 rounded-lg overflow-hidden cursor-pointer border-2 border-gray-200 hover:border-orange-300 transition-all hover:scale-105 relative group"
                                            >
                                                {/* eslint-disable-next-line @next/next/no-img-element */}
                                                <img
                                                    src={getYoutubeThumbnail(productVideo.youtubeLink)}
                                                    alt={productVideo.title}
                                                    className="w-full h-full object-cover"
                                                    onError={(e) => {
                                                        const target = e.target as HTMLImageElement;
                                                        target.style.display = 'none';
                                                    }}
                                                />
                                                <div className="absolute inset-0 bg-black/40 group-hover:bg-black/30 transition-all flex items-center justify-center">
                                                    <svg className="w-6 h-6 sm:w-8 sm:h-8 text-white opacity-90 group-hover:opacity-100 group-hover:scale-110 transition-all" fill="currentColor" viewBox="0 0 24 24">
                                                        <path d="M8 5v14l11-7z" />
                                                    </svg>
                                                </div>
                                            </div>
                                        )}

                                        {/* Image Thumbnails */}
                                        {getAllImages().map((image, idx) => (
                                            <div
                                                key={`img-${idx}`}
                                                onClick={() => {
                                                    setSelectedImage(image);
                                                    setCurrentImageIndex(idx);
                                                    setShowVideoModal(false);

                                                    // Tự động chọn version nếu ảnh thuộc về version nào đó
                                                    if (product.versions) {
                                                        const matchingVersion = product.versions.find(v => {
                                                            const versionImage = typeof v === 'object' && v.image ? v.image : null;
                                                            return versionImage === image;
                                                        });

                                                        if (matchingVersion) {
                                                            const versionName = typeof matchingVersion === 'string' ? matchingVersion : matchingVersion.name;
                                                            const versionImg = typeof matchingVersion === 'object' && matchingVersion.image ? matchingVersion.image : '';
                                                            setSelectedVersion(versionName);
                                                            setSelectedVersionImage(versionImg);
                                                        }
                                                    }

                                                    // Tự động chọn color nếu ảnh thuộc về color nào đó
                                                    if (product.colors) {
                                                        const matchingColor = product.colors.find(c => {
                                                            const colorImage = typeof c === 'object' && c.image ? c.image : null;
                                                            return colorImage === image;
                                                        });

                                                        if (matchingColor) {
                                                            const colorValue = typeof matchingColor === 'string' ? matchingColor : matchingColor.color;
                                                            const colorImg = typeof matchingColor === 'object' && matchingColor.image ? matchingColor.image : '';
                                                            const colorCode = typeof matchingColor === 'object' && matchingColor.colorCode ? matchingColor.colorCode : '';
                                                            setSelectedColor(colorValue);
                                                            setSelectedColorImage(colorImg);
                                                            setSelectedColorCode(colorCode);
                                                        }
                                                    }
                                                }}
                                                className={`flex-shrink-0 w-16 h-16 sm:w-20 sm:h-20 rounded-lg overflow-hidden cursor-pointer border-2 transition-all hover:scale-105 ${selectedImage === image
                                                    ? 'border-orange-500 ring-2 ring-orange-200 shadow-md'
                                                    : 'border-gray-200 hover:border-orange-300'
                                                    }`}
                                            >
                                                {/* eslint-disable-next-line @next/next/no-img-element */}
                                                <img
                                                    src={image}
                                                    alt={`Thumbnail ${idx + 1}`}
                                                    className="w-full h-full object-cover"
                                                    suppressHydrationWarning
                                                />
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            )}
                            {/* Thông tin chi tiết */}
                            <div className="bg-white rounded-lg md:rounded-xl border border-gray-200 p-4 md:p-5 space-y-3 md:space-y-4 shadow-sm">
                                <h3 className="font-bold text-gray-900 text-base md:text-lg">Thông tin sản phẩm</h3>
                                {product.category && (
                                    <div className="flex items-center justify-between py-3 border-b border-gray-100">
                                        <span className="text-gray-600 font-semibold">Danh mục:</span>
                                        <span className="text-gray-900 font-bold bg-purple-50 px-3 py-1 rounded">
                                            {typeof product.category === 'string' ? product.category : product.category?.name}
                                        </span>
                                    </div>
                                )}
                                {product.manufacturer && (
                                    <div className="flex items-center justify-between py-3 border-b border-gray-100">
                                        <span className="text-gray-600 font-semibold">Hãng sản xuất:</span>
                                        <span className="text-gray-900 font-bold bg-indigo-50 px-3 py-1 rounded">
                                            {typeof product.manufacturer === 'string' ? product.manufacturer : product.manufacturer?.name}
                                        </span>
                                    </div>
                                )}

                                <div className="flex items-center justify-between py-3">
                                    <span className="text-gray-600 font-semibold">Tồn kho:</span>
                                    <div className="flex items-center gap-2">
                                        <span className={`w-3 h-3 rounded-full ${product.stock > 0 ? 'bg-green-500' : 'bg-red-500'}`}></span>
                                        <span className={`font-bold ${product.stock > 0 ? 'text-green-600' : 'text-red-600'}`}>
                                            {product.stock > 0 ? `${product.stock} sản phẩm` : 'Hết hàng'}
                                        </span>
                                    </div>
                                </div>
                            </div>

                            {/* Mô tả sản phẩm - Full Width bên dưới */}
                            {product.description && (
                                <div className="mt-4 md:mt-6 lg:mt-8 bg-blue-50 rounded-lg md:rounded-xl border border-blue-200 p-4 md:p-5 lg:p-6 shadow-sm">
                                    <h3 className="text-lg md:text-xl lg:text-2xl font-bold text-gray-900 mb-3 md:mb-4">Mô tả sản phẩm</h3>
                                    <div className="relative">
                                        <div
                                            ref={descRef}
                                            className="text-gray-700 leading-relaxed transition-[max-height] duration-300 ease-in-out"
                                            style={{
                                                maxHeight: isDescriptionExpanded ? undefined : (collapsedHeightPx || 144),
                                                overflow: 'hidden'
                                            }}
                                        >
                                            <div dangerouslySetInnerHTML={{ __html: renderDescriptionHTML(product.description || '') }} />
                                        </div>

                                        {/* gradient fade when collapsed and overflowing */}
                                        {!isDescriptionExpanded && descOverflow && (
                                            <div className="pointer-events-none absolute left-0 right-0 bottom-0 h-12 bg-gradient-to-t from-blue-50 to-transparent z-0" />
                                        )}

                                        {/* Toggle button */}
                                        {descOverflow && (
                                            <div className="mt-4 relative z-10">
                                                <button
                                                    onClick={() => setIsDescriptionExpanded(!isDescriptionExpanded)}
                                                    className="text-orange-600 font-semibold text-sm hover:text-orange-700 transition-colors flex items-center gap-1"
                                                >
                                                    {isDescriptionExpanded ? 'Thu gọn ↑' : 'Xem thêm →'}
                                                </button>
                                            </div>
                                        )}
                                    </div>
                                </div>
                            )}
                        </div>


                        {/* Thông tin sản phẩm */}
                        <div className="space-y-4">
                            {/* Product Title & Badges Card */}
                            <div className="bg-white rounded-lg p-5">
                                {/* Product Name */}
                                <h1 className="text-xl md:text-2xl font-bold text-gray-900 mb-3">
                                    {product.name}
                                </h1>

                                {/* Status Badges */}
                                {(product.isSale || product.isDiscount || product.isFeatured) && (
                                    <div className="flex gap-2 flex-wrap">
                                        {product.isSale && (
                                            <span className="bg-red-500 text-white px-3 py-1 rounded text-xs font-semibold">
                                                Giảm giá {Math.round(((product.originalPrice - product.sellingPrice) / product.originalPrice) * 100)}%
                                            </span>
                                        )}
                                        {/* {product.isDiscount && (
                                            <span className="bg-blue-500 text-white px-3 py-1 rounded text-xs font-semibold">
                                                Trả góp 0%
                                            </span>
                                        )} */}
                                        {product.isFeatured && (
                                            <span className="bg-orange-500 text-white px-3 py-1 rounded text-xs font-semibold">
                                                Bán chạy
                                            </span>
                                        )}
                                    </div>
                                )}
                            </div>

                            {/* Rating Card */}
                            <div className="bg-white rounded-lg p-4 border border-gray-200">
                                <div className="flex items-center gap-3">
                                    {/* Star Rating */}
                                    <div className="flex gap-0.5">
                                        {[...Array(5)].map((_, i) => (
                                            <Star
                                                key={i}
                                                className={`w-4 h-4 ${i < Math.round(reviewStats?.avg || 0)
                                                    ? 'text-yellow-400 fill-yellow-400'
                                                    : 'text-gray-300 fill-gray-300'
                                                    }`}
                                            />
                                        ))}
                                    </div>

                                    {/* Rating Score */}
                                    <span className="text-sm font-medium text-gray-900">
                                        {(reviewStats?.avg ?? 0).toFixed(1)}
                                    </span>
                                    <span className="text-gray-400">|</span>
                                    <span className="text-sm text-gray-600">
                                        <span className="font-medium">{reviewStats?.count ?? 0}</span> đánh giá
                                    </span>
                                </div>
                            </div>

                            {/* Price Card */}
                            <div className="bg-gray-50 rounded-lg p-4 border border-gray-200">
                                <div className="flex items-center gap-3">
                                    <span className="text-3xl font-bold text-red-600">
                                        {product.sellingPrice.toLocaleString('vi-VN')}₫
                                    </span>
                                    {product.originalPrice > product.sellingPrice && (
                                        <span className="text-lg text-gray-500 line-through">
                                            {product.originalPrice.toLocaleString('vi-VN')}₫
                                        </span>
                                    )}
                                </div>
                            </div>

                            {/* Gift Promotions Section */}
                            {giftPromotions.length > 0 && (
                                <div className="bg-gradient-to-r from-emerald-50 to-teal-50 rounded-lg border border-emerald-200 p-4">
                                    <div className="flex items-center gap-2 mb-3">
                                        <span className="text-lg font-bold text-emerald-600">🎁</span>
                                        <h3 className="font-bold text-emerald-900">Sản phẩm tặng kèm</h3>
                                    </div>
                                    <div className="space-y-2">
                                        {giftPromotions.map((gift) => (
                                            <div key={gift._id} className="bg-white rounded-lg p-3 flex items-center gap-3 hover:shadow-md transition-shadow">
                                                {/* Gift Image */}
                                                {gift.image && (
                                                    <div className="relative w-16 h-16 flex-shrink-0 bg-gray-100 rounded border border-emerald-200">
                                                        {/* eslint-disable-next-line @next/next/no-img-element */}
                                                        <img
                                                            src={gift.image}
                                                            alt={gift.name}
                                                            className="w-full h-full object-contain p-1"
                                                        />
                                                    </div>
                                                )}

                                                {/* Gift Info */}
                                                <div className="flex-1 min-w-0">
                                                    <p className="text-sm font-semibold text-gray-900 line-clamp-2">
                                                        {gift.name}
                                                    </p>
                                                    <p className="text-sm font-bold text-emerald-600 mt-1">
                                                        {gift.price.toLocaleString('vi-VN')}₫
                                                    </p>
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            )}



                            {/* Product Variants Section */}
                            <div className="space-y-4">
                                {/* Versions */}
                                {((product.versions && product.versions.length > 0) || product.version) && (
                                    <div className="bg-white rounded-lg border border-gray-200 p-4">
                                        <h3 className="text-sm font-semibold text-gray-700 mb-3">Phiên bản</h3>
                                        <div className="flex flex-wrap gap-2">
                                            {(product.versions && product.versions.length > 0 ? product.versions : [product.version!]).map((versionItem, idx) => {
                                                const versionName = typeof versionItem === 'string' ? versionItem : versionItem.name;
                                                const isSelected = selectedVersion === versionName;

                                                return (
                                                    <button
                                                        key={idx}
                                                        onClick={() => handleVersionSelect(versionItem)}
                                                        className={`px-4 py-2 rounded border text-sm font-medium transition-colors ${isSelected
                                                            ? 'border-red-500 bg-red-50 text-red-700'
                                                            : 'border-gray-300 bg-white text-gray-700 hover:border-gray-400'
                                                            }`}
                                                    >
                                                        {versionName}
                                                    </button>
                                                );
                                            })}
                                        </div>
                                    </div>
                                )}

                                {/* Colors */}
                                {product.colors && product.colors.length > 0 && (
                                    <div className="bg-white rounded-lg border border-gray-200 p-4">
                                        <h3 className="text-sm font-semibold text-gray-700 mb-3">Màu sắc</h3>
                                        <div className="flex flex-wrap gap-2">
                                            {product.colors.map((colorItem, idx) => {
                                                const colorValue = typeof colorItem === 'string' ? colorItem : colorItem.color;
                                                const colorCode = typeof colorItem === 'object' && colorItem.colorCode ? colorItem.colorCode : '';
                                                const colorName = colorCode || (colorValue.startsWith('#') ? getColorName(colorValue) : colorValue);
                                                const isSelected = selectedColor === colorValue;

                                                return (
                                                    <button
                                                        key={idx}
                                                        onClick={() => handleColorSelect(colorItem)}
                                                        className={`flex items-center gap-2 px-3 py-2 rounded border text-sm font-medium transition-colors ${isSelected
                                                            ? 'border-red-500 bg-red-50 text-red-700'
                                                            : 'border-gray-300 bg-white text-gray-700 hover:border-gray-400'
                                                            }`}
                                                    >
                                                        <div
                                                            className="w-5 h-5 rounded-full border border-gray-300"
                                                            style={{ backgroundColor: colorValue }}
                                                        />
                                                        <span>{colorName}</span>
                                                    </button>
                                                );
                                            })}
                                        </div>
                                    </div>
                                )}
                            </div>
                            {/* Action Buttons Container */}
                            <div className="hidden lg:block space-y-3 pt-4 border-t border-gray-200">

                                {/* Row 1: Quantity, Add to Cart, Wishlist */}
                                <div className="flex items-center gap-2">
                                    {/* Quantity Selector */}
                                    <div className="flex items-center border border-gray-300 rounded h-10">
                                        <button
                                            onClick={() => setQuantity(Math.max(1, quantity - 1))}
                                            className="px-3 h-full hover:bg-gray-50 text-gray-600"
                                        >
                                            −
                                        </button>
                                        <input
                                            type="number"
                                            value={quantity}
                                            onChange={(e) => setQuantity(Math.max(1, parseInt(e.target.value) || 1))}
                                            className="w-14 text-center font-medium focus:outline-none"
                                        />
                                        <button
                                            onClick={() => setQuantity(quantity + 1)}
                                            className="px-3 h-full hover:bg-gray-50 text-gray-600"
                                        >
                                            +
                                        </button>
                                    </div>

                                    {/* Add to Cart Button */}
                                    <button
                                        onClick={() => addToCart(product)}
                                        disabled={product.stock === 0}
                                        className={`flex-1 h-10 px-4 rounded font-medium transition-colors ${product.stock === 0
                                            ? 'bg-gray-200 text-gray-500 cursor-not-allowed'
                                            : 'bg-white border border-red-500 text-red-500 hover:bg-red-50'
                                            }`}
                                    >
                                        {product.stock === 0 ? 'Hết hàng' : 'Thêm vào giỏ'}
                                    </button>

                                    {/* Wishlist Button */}
                                    <button
                                        onClick={() => toggleWishlist(product._id)}
                                        className={`w-10 h-10 flex items-center justify-center border border-gray-300 rounded hover:bg-gray-50 transition-all
                                            ${isInWishlistVariant(product._id) ? 'ring-2 ring-red-400 bg-red-50 scale-110' : ''}`}
                                        aria-label={isInWishlistVariant(product._id) ? 'Đã thêm vào yêu thích' : 'Thêm vào yêu thích'}
                                    >
                                        <Heart
                                            className={`w-5 h-5 transition-all duration-200
                                                ${isInWishlistVariant(product._id)
                                                    ? 'text-red-500 fill-red-500 drop-shadow-[0_0_2px_rgba(239,68,68,0.5)] scale-110'
                                                    : 'text-gray-400'}
                                            `}
                                        />
                                    </button>
                                </div>

                                {/* Row 2: Buy Now */}
                                <button
                                    disabled={product.stock === 0}
                                    className={`w-full py-3 rounded font-semibold text-base transition-colors ${product.stock === 0
                                        ? 'bg-gray-300 text-gray-500 cursor-not-allowed'
                                        : 'bg-red-600 text-white hover:bg-red-700'
                                        }`}
                                    onClick={async () => {
                                        // Check if user is logged in
                                        if (!user) {
                                            setShowLoginModal(true);
                                            showNotification('Vui lòng đăng nhập để mua sản phẩm', 'info');
                                            return;
                                        }
                                        // Thêm vào giỏ hàng, phân biệt theo phiên bản và màu sắc
                                        const existingItem = cart.find(item =>
                                            item._id === product._id &&
                                            item.selectedVersion === selectedVersion &&
                                            item.selectedColor === selectedColor
                                        );
                                        let updatedCart;
                                        if (existingItem) {
                                            updatedCart = cart.map(item =>
                                                item._id === product._id &&
                                                    item.selectedVersion === selectedVersion &&
                                                    item.selectedColor === selectedColor
                                                    ? { ...item, quantity: item.quantity + quantity }
                                                    : item
                                            );
                                        } else {
                                            const cartItem = {
                                                ...product,
                                                quantity: quantity,
                                                selectedVersion: selectedVersion,
                                                selectedColor: selectedColor,
                                                selectedVersionImage: selectedVersionImage,
                                                selectedColorImage: selectedColorImage,
                                                selectedColorCode: selectedColorCode
                                            };
                                            updatedCart = [...cart, cartItem];
                                        }
                                        setCart(updatedCart);
                                        localStorage.setItem('cart', JSON.stringify(updatedCart));
                                        // Gọi API để đồng bộ với backend nếu đã đăng nhập
                                        if (user) {
                                            const token = await user.getIdToken();
                                            await fetch('/api/cart', {
                                                method: 'POST',
                                                headers: {
                                                    'Content-Type': 'application/json',
                                                    'Authorization': `Bearer ${token}`,
                                                },
                                                body: JSON.stringify({
                                                    product: {
                                                        _id: product._id,
                                                        name: product.name,
                                                        image: product.image,
                                                        subImages: product.subImages,
                                                        stock: product.stock,
                                                        price: product.sellingPrice,
                                                        originalPrice: product.originalPrice,
                                                        quantity: quantity,
                                                        selectedVersion: selectedVersion,
                                                        selectedColor: selectedColor,
                                                        selectedVersionImage: selectedVersionImage,
                                                        selectedColorImage: selectedColorImage,
                                                        selectedColorCode: selectedColorCode,
                                                        versions: product.versions,
                                                        colors: product.colors
                                                    }
                                                })
                                            });
                                        }
                                        // Lưu key sản phẩm vừa mua để tích chọn sẵn khi vào giỏ hàng
                                        localStorage.setItem('selectedCartItems', JSON.stringify([`${product._id}-${selectedVersion || ''}-${selectedColor || ''}`]));
                                        if (typeof window !== 'undefined') {
                                            window.dispatchEvent(new Event('cart-updated'));
                                        }
                                        router.push('/cart');
                                    }}
                                >
                                    Mua ngay
                                </button>

                                {/* Row 3: Trust Badges */}
                                <div className="flex flex-wrap gap-3 pt-2 text-xs text-gray-600">
                                    <span className="flex items-center gap-1">
                                        <Check className="w-4 h-4 text-green-600" /> Hàng chính hãng
                                    </span>
                                    <span className="flex items-center gap-1">
                                        <Check className="w-4 h-4 text-green-600" /> Bảo hành 12 tháng
                                    </span>
                                    <span className="flex items-center gap-1">
                                        <Check className="w-4 h-4 text-green-600" /> Miễn phí vận chuyển
                                    </span>
                                </div>
                            </div>
                        </div>
                    </div>
                </section>
                <RelatedProducts products={relatedProducts} />
                <Evaluate productName={product.name} />
                <Ask />
            </main>
            <Footer />
            {/* Mobile Sticky Bottom Bar */}
            <div className="lg:hidden fixed bottom-0 left-0 right-0 bg-white border-t border-gray-200 shadow-2xl z-40 safe-bottom">
                <div className="flex items-center gap-2 p-3">
                    {/* Price Section */}
                    <div className="flex-shrink-0">
                        <div className="text-xs text-gray-500 line-through">
                            {product.originalPrice.toLocaleString('vi-VN')}₫
                        </div>
                        <div className="text-lg font-bold text-orange-600">
                            {product.sellingPrice.toLocaleString('vi-VN')}₫
                        </div>
                    </div>

                    {/* Action Buttons */}
                    <div className="flex-1 flex gap-2">
                        <button
                            onClick={() => toggleWishlist(product._id)}
                            className="flex-shrink-0 p-3 border-2 border-red-500 rounded-lg hover:bg-red-50 transition-all active:scale-95"
                        >
                            <Heart className={`w-5 h-5 ${isInWishlistVariant(product._id) ? 'fill-red-500 text-red-500' : 'text-red-500'}`} />
                        </button>

                        {/* Add to Cart Button */}
                        <button
                            onClick={() => addToCart(product)}
                            disabled={product.stock <= 0}
                            className="w-full bg-gradient-to-r from-orange-600 to-orange-500 hover:from-orange-700 hover:to-orange-600 text-white font-bold py-1.5 sm:py-2 px-2 sm:px-3 rounded-lg flex items-center justify-center gap-1 sm:gap-1.5 disabled:from-gray-400 disabled:to-gray-400 disabled:cursor-not-allowed transition-all duration-300 shadow-md hover:shadow-lg transform hover:scale-105 active:scale-95 text-sm sm:text-base"
                        >
                            <ShoppingCart className="w-3.5 h-3.5" />
                            <span>{product.stock > 0 ? 'Thêm vào giỏ' : 'Hết hàng'}</span>
                        </button>

                        <button
                            disabled={product.stock === 0}
                            className={`flex-1 py-3 px-4 rounded-lg font-bold transition-all active:scale-95 ${product.stock === 0
                                ? 'bg-gray-300 text-gray-500 cursor-not-allowed'
                                : 'bg-gradient-to-r from-red-600 to-red-700 text-white shadow-lg'
                                }`}
                            onClick={async () => {
                                console.log('🛍️ MUA NGAY clicked with:', { selectedVersion, selectedColor, selectedVersionImage, selectedColorImage });
                                // Check if user is logged in
                                if (!user) {
                                    setShowLoginModal(true);
                                    showNotification('Vui lòng đăng nhập để mua sản phẩm', 'info');
                                    return;
                                }
                                // Thêm vào giỏ hàng
                                const existingItem = cart.find(item => item._id === product._id);
                                let updatedCart;
                                if (existingItem) {
                                    updatedCart = cart.map(item =>
                                        item._id === product._id
                                            ? { ...item, quantity: item.quantity + quantity }
                                            : item
                                    );
                                } else {
                                    const cartItem = {
                                        ...product,
                                        quantity: quantity,
                                        selectedVersion: selectedVersion,
                                        selectedColor: selectedColor,
                                        selectedVersionImage: selectedVersionImage,
                                        selectedColorImage: selectedColorImage,
                                        selectedColorCode: selectedColorCode
                                    };
                                    updatedCart = [...cart, cartItem];
                                }
                                setCart(updatedCart);
                                localStorage.setItem('cart', JSON.stringify(updatedCart));
                                // Gọi API để đồng bộ với backend nếu đã đăng nhập
                                if (user) {
                                    const token = await user.getIdToken();
                                    await fetch('/api/cart', {
                                        method: 'POST',
                                        headers: {
                                            'Content-Type': 'application/json',
                                            'Authorization': `Bearer ${token}`,
                                        },
                                        body: JSON.stringify({
                                            product: {
                                                _id: product._id,
                                                name: product.name,
                                                image: product.image,
                                                subImages: product.subImages,
                                                stock: product.stock,
                                                price: product.sellingPrice,
                                                originalPrice: product.originalPrice,
                                                quantity: quantity,
                                                selectedVersion: selectedVersion,
                                                selectedColor: selectedColor,
                                                selectedVersionImage: selectedVersionImage,
                                                selectedColorImage: selectedColorImage,
                                                selectedColorCode: selectedColorCode,
                                                versions: product.versions,
                                                colors: product.colors
                                            }
                                        })
                                    });
                                }
                                // Lưu id sản phẩm vừa mua để tích chọn sẵn khi vào giỏ hàng
                                localStorage.setItem('selectedCartItems', JSON.stringify([product._id]));
                                if (typeof window !== 'undefined') {
                                    window.dispatchEvent(new Event('cart-updated'));
                                }
                                router.push('/cart');
                            }}
                        >
                            <div className="text-sm">MUA NGAY</div>
                        </button>
                    </div>
                </div>
            </div>

            {/* Floating Contact Button */}
            <a
                href={`tel:${hotline}`}
                className="fixed bottom-20 right-4 lg:bottom-6 lg:right-6 bg-orange-600 text-white p-4 rounded-full shadow-2xl hover:bg-red-700 transition-all z-40 flex items-center gap-2 group"
            >
                <span className="hidden group-hover:inline-block text-sm font-semibold mr-1">Liên hệ</span>
                <svg className="w-6 h-6" fill="currentColor" viewBox="0 0 20 20">
                    <path d="M2 3a1 1 0 011-1h2.153a1 1 0 01.986.836l.74 4.435a1 1 0 01-.54 1.06l-1.548.773a11.037 11.037 0 006.105 6.105l.774-1.548a1 1 0 011.059-.54l4.435.74a1 1 0 01.836.986V17a1 1 0 01-1 1h-2C7.82 18 2 12.18 2 5V3z" />
                </svg>
            </a>

            {/* Notification */}
            {notification && (
                <div className={`fixed bottom-4 right-4 md:bottom-6 md:right-6 px-4 md:px-6 py-3 md:py-4 rounded-lg md:rounded-xl shadow-2xl text-white font-medium animate-in slide-in-from-bottom-4 max-w-[90vw] md:max-w-md ${notification.type === 'success' ? 'bg-gradient-to-r from-green-500 to-green-600' : 'bg-gradient-to-r from-blue-500 to-blue-600'}`}>
                    <div className="flex items-center gap-2 text-sm md:text-base">
                        {notification.type === 'success' ? '✅' : 'ℹ️'}
                        <span className="line-clamp-2">{notification.message}</span>
                    </div>
                </div>
            )}

            {/* Login Modal */}
            <LoginModal
                open={showLoginModal}
                onClose={() => setShowLoginModal(false)}
                onGoogleSignIn={handleGoogleSignIn}
            />
        </div>
    );
}
