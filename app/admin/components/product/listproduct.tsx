"use client";
import React, { useState, useEffect, useRef } from "react";
import { Plus, Edit, Trash, Eye, X, Loader, Star, Upload } from "lucide-react";
import Image from "next/image";
import VideoProduct from "./videoproduct";

interface ICategory {
    _id: string;
    name: string;
}

interface IManufacturer {
    _id: string;
    name: string;
    country: string;
}

interface IProduct {
    _id?: string;
    name: string;
    description: string;
    image: string;
    subImages?: string[];
    colors?: { color: string; image?: string; colorCode?: string }[];
    version?: string;
    versions?: { name: string; image?: string }[];
    originalPrice: number;
    sellingPrice: number;
    stock: number;
    category: ICategory | string;
    manufacturer: IManufacturer | string;
    rating?: number;
    comments?: { name: string; text: string; createdAt?: string }[];
    isFeatured?: boolean;
    isSale?: boolean;
    isDiscount?: boolean;
    views?: number;
    sold?: number;
}

interface ReviewItem {
    productId?: string;
    productName?: string;
    rating?: number;
}

const ListProduct = () => {
    // State quản lý danh sách sản phẩm
    const [products, setProducts] = useState<IProduct[]>([]);
    const [categories, setCategories] = useState<ICategory[]>([]);
    const [manufacturers, setManufacturers] = useState<IManufacturer[]>([]);
    const [loading, setLoading] = useState(true);
    const [reviewStats, setReviewStats] = useState<Record<string, { count: number; avg: number }>>({});
    const [submitting, setSubmitting] = useState(false);
    const [uploading, setUploading] = useState(false);
    const [dragActive, setDragActive] = useState(false);
    const [versions, setVersions] = useState<{ name: string; image?: string }[]>([]);
    const [newVersion, setNewVersion] = useState('');
    const [colors, setColors] = useState<{ color: string; image?: string; colorCode?: string }[]>([]);

    // State cho việc upload và gán ảnh
    const [variantImages, setVariantImages] = useState<string[]>([]); // Danh sách ảnh đã upload
    const [showAssignModal, setShowAssignModal] = useState(false);
    const [selectedImageToAssign, setSelectedImageToAssign] = useState<string>('');
    const [selectedVersions, setSelectedVersions] = useState<string[]>([]); // Các version được chọn
    const [selectedColors, setSelectedColors] = useState<string[]>([]); // Các color được chọn

    // State cho Modal (Thêm/Sửa)
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [editingId, setEditingId] = useState<string | null>(null);

    // State cho Modal xem chi tiết
    const [isDetailOpen, setIsDetailOpen] = useState(false);
    const [detailProduct, setDetailProduct] = useState<IProduct | null>(null);

    // Form state
    const [formData, setFormData] = useState<IProduct>({
        name: "",
        description: "",
        image: "",
        subImages: [],
        colors: [],
        version: "",
        versions: [],
        originalPrice: 0,
        sellingPrice: 0,
        stock: 0,
        category: "",
        manufacturer: "",
        rating: 0,
        comments: [],
        isFeatured: false,
        isSale: false,
        isDiscount: false,
        views: 0,
    });

    const descRef = useRef<HTMLTextAreaElement | null>(null);

    const [pastedImages, setPastedImages] = useState<string[]>([]);

    // Upload helper used for pasted/dropped images into description
    const uploadFile = async (file: File): Promise<string | null> => {
        try {
            const fd = new FormData();
            fd.append('file', file);
            const res = await fetch('/api/upload', { method: 'POST', body: fd });
            if (!res.ok) return null;
            const data = await res.json();
            return data.url || null;
        } catch (err) {
            console.error('uploadFile error', err);
            return null;
        }
    };

    const insertAtCursor = (textarea: HTMLTextAreaElement | null, text: string) => {
        if (!textarea) return text;
        const start = textarea.selectionStart || 0;
        const end = textarea.selectionEnd || 0;
        const prev = textarea.value || '';
        const next = prev.slice(0, start) + text + prev.slice(end);
        // update form state
        setFormData(prevState => ({ ...prevState, description: next }));
        // restore cursor after React updates
        window.requestAnimationFrame(() => {
            try {
                textarea.selectionStart = textarea.selectionEnd = start + text.length;
                textarea.focus();
            } catch { }
        });
        return next;
    };

    const escapeRegex = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

    const removePastedImage = (url: string) => {
        setPastedImages(prev => prev.filter(u => u !== url));
        setFormData(prev => ({
            ...prev,
            description: prev.description.replace(new RegExp(`!\[[^\]]*\]\(${escapeRegex(url)}\)`, 'g'), '')
        }));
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
        // escape to avoid XSS, then convert markdown image syntax to <img>
        const escaped = escapeHtml(desc);
        let withImages = escaped.replace(/!\[([^\]]*)\]\(([^)\s]+)\)/g, '<img src="$2" alt="$1" class="max-w-full rounded-md my-2" />');
        withImages = withImages.replace(/((?:https?:\/\/|\/)[^\s)]+\.(?:png|jpe?g|gif|webp)(?:\?\S*)?)/gi, '<img src="$1" alt="image" class="max-w-full rounded-md my-2" />');
        return withImages.replace(/\n/g, '<br/>');
    };

    const handlePasteDescription = async (e: React.ClipboardEvent<HTMLTextAreaElement>) => {
        // If HTML present (e.g., copying from web), parse and convert images
        const htmlData = e.clipboardData?.getData('text/html');
        if (htmlData) {
            e.preventDefault();
            const doc = new DOMParser().parseFromString(htmlData, 'text/html');
            const body = doc.body;
            const parts: string[] = [];

            const processNode = async (node: ChildNode): Promise<string> => {
                if (node.nodeType === Node.TEXT_NODE) {
                    return (node.textContent || '');
                }
                if (node.nodeType === Node.ELEMENT_NODE) {
                    const el = node as Element;
                    if (el.tagName.toLowerCase() === 'img') {
                        const src = (el as HTMLImageElement).src || '';
                        if (!src) return '';
                        // If data URL, upload it
                        if (src.startsWith('data:')) {
                            try {
                                setUploading(true);
                                const resp = await fetch(src);
                                const blob = await resp.blob();
                                const file = new File([blob], 'pasted-image.' + (blob.type.split('/')[1] || 'png'), { type: blob.type });
                                const url = await uploadFile(file);
                                setUploading(false);
                                if (url) {
                                    setPastedImages(prev => [url, ...prev]);
                                    return `![](${url})`;
                                }
                            } catch (err) {
                                console.error('upload pasted data URL failed', err);
                                setUploading(false);
                                return '';
                            }
                        }
                        // For http(s) src, keep as-is (avoid CORS fetch)
                        if (src.startsWith('http')) {
                            setPastedImages(prev => [src, ...prev]);
                            return `![](${src})`;
                        }
                        return '';
                    }

                    // Block-level elements: ensure spacing/newlines
                    const tag = el.tagName.toLowerCase();
                    const isBlock = ['div', 'p', 'br', 'li', 'ul', 'ol', 'table', 'tr'].includes(tag);
                    const childResults: string[] = [];
                    for (let i = 0; i < node.childNodes.length; i++) {
                        // eslint-disable-next-line no-await-in-loop
                        const r = await processNode(node.childNodes[i]);
                        childResults.push(r);
                    }
                    const joined = childResults.join('');
                    return isBlock ? joined + '\n' : joined;
                }
                return '';
            };

            for (let i = 0; i < body.childNodes.length; i++) {
                // eslint-disable-next-line no-await-in-loop
                const part = await processNode(body.childNodes[i]);
                parts.push(part);
            }

            const finalText = parts.join('\n').replace(/\r\n/g, '\n');
            if (finalText.trim()) {
                insertAtCursor(descRef.current, finalText);
                return;
            }
        }

        // First try Clipboard files (works for many OS-level copy operations)
        const files = e.clipboardData?.files;
        if (files && files.length > 0) {
            let insertedAny = false;
            for (let i = 0; i < files.length; i++) {
                const file = files[i];
                if (file && file.type && file.type.startsWith('image/')) {
                    e.preventDefault();
                    setUploading(true);
                    const url = await uploadFile(file);
                    setUploading(false);
                    if (url) {
                        insertAtCursor(descRef.current, `![](${url})`);
                        setPastedImages(prev => [url, ...prev]);
                        insertedAny = true;
                    }
                }
            }
            if (insertedAny) return;
        }

        // Fallback: iterate clipboard items (some browsers expose images here)
        const items = e.clipboardData?.items;
        if (!items) return;
        for (let i = 0; i < items.length; i++) {
            const item = items[i];
            try {
                if (item.kind === 'file' && item.type && item.type.startsWith('image/')) {
                    e.preventDefault();
                    const file = item.getAsFile();
                    if (!file) continue;
                    setUploading(true);
                    const url = await uploadFile(file);
                    setUploading(false);
                    if (url) {
                        insertAtCursor(descRef.current, `![](${url})`);
                        setPastedImages(prev => [url, ...prev]);
                    }
                }
            } catch (err) {
                // ignore individual item errors and continue
                console.error('clipboard item handling error', err);
            }
        }
        // allow normal paste for non-image content
    };

    const handleDescriptionDrop = async (e: React.DragEvent<HTMLTextAreaElement>) => {
        e.preventDefault();
        const files = e.dataTransfer?.files;
        if (!files || files.length === 0) return;
        const file = files[0];
        if (!file.type.startsWith('image/')) return alert('Vui lòng thả file ảnh');
        setUploading(true);
        const url = await uploadFile(file);
        setUploading(false);
        if (url) {
            insertAtCursor(descRef.current, `![](${url})`);
            setPastedImages(prev => [url, ...prev]);
        }
    };

    // Fetch dữ liệu khi component load
    useEffect(() => {
        const fetchData = async () => {
            try {
                setLoading(true);
                const [productsRes, categoriesRes, manufacturersRes] = await Promise.all([
                    fetch("/api/admin/products"),
                    fetch("/api/admin/categories"),
                    fetch("/api/admin/manufacturers"),
                ]);

                if (productsRes.ok) {
                    const data = await productsRes.json();
                    setProducts(data.data || []);
                }
                if (categoriesRes.ok) {
                    const data = await categoriesRes.json();
                    setCategories(data.data || []);
                }
                if (manufacturersRes.ok) {
                    const data = await manufacturersRes.json();
                    setManufacturers(data.data || []);
                }
            } catch (error) {
                console.error("Error fetching data:", error);
            } finally {
                setLoading(false);
            }
        };

        fetchData();
    }, []);

    // Fetch all reviews and compute stats per product
    useEffect(() => {
        const fetchReviewStats = async () => {
            try {
                const res = await fetch('/api/reviews');
                if (!res.ok) return;
                const data = await res.json();
                const reviews = Array.isArray(data.reviews) ? data.reviews : (data.reviews || []);
                const map: Record<string, { count: number; avg: number }> = {};
                reviews.forEach((r: ReviewItem) => {
                    const pid = r.productId || r.productName || '';
                    if (!pid) return;
                    if (!map[pid]) map[pid] = { count: 0, avg: 0 };
                    map[pid].count += 1;
                    map[pid].avg += (r.rating || 0);
                });
                // finalize avg
                Object.keys(map).forEach((k) => {
                    const entry = map[k];
                    entry.avg = entry.count > 0 ? entry.avg / entry.count : 0;
                });
                setReviewStats(map);
            } catch (err) {
                console.error('Failed to fetch review stats', err);
            }
        };
        fetchReviewStats();
    }, []);

    // Xử lý thêm phiên bản
    const handleAddVersion = () => {
        if (newVersion.trim() && !versions.find(v => v.name === newVersion.trim())) {
            const newVer = { name: newVersion.trim(), image: '' };
            setVersions([...versions, newVer]);
            setFormData(prev => ({
                ...prev,
                versions: [...(prev.versions || []), newVer]
            }));
            setNewVersion('');
        }
    };

    // Xử lý xóa phiên bản
    const handleRemoveVersion = (versionName: string) => {
        setVersions(versions.filter(v => v.name !== versionName));
        setFormData(prev => ({
            ...prev,
            versions: prev.versions?.filter(v => v.name !== versionName) || []
        }));
    };

    // Xử lý xóa ảnh variant
    const handleRemoveVariantImage = (imageUrl: string) => {
        setVariantImages(variantImages.filter(img => img !== imageUrl));
        // Xóa ảnh khỏi versions và colors nếu đang được gán
        setVersions(versions.map(v => v.image === imageUrl ? { ...v, image: '' } : v));
        setColors(colors.map(c => c.image === imageUrl ? { ...c, image: '' } : c));
        setFormData(prev => ({
            ...prev,
            versions: prev.versions?.map(v => v.image === imageUrl ? { ...v, image: '' } : v),
            colors: prev.colors?.map(c => c.image === imageUrl ? { ...c, image: '' } : c)
        }));
    };

    // Xử lý upload ảnh cho variant (chung)
    const handleVariantImageUpload = async (file: File) => {
        setUploading(true);
        try {
            const formDataToSend = new FormData();
            formDataToSend.append('file', file);

            const response = await fetch('/api/upload', {
                method: 'POST',
                body: formDataToSend,
            });

            if (response.ok) {
                const data = await response.json();
                setVariantImages([...variantImages, data.url]);
                alert('Upload ảnh thành công! Bây giờ bạn có thể gán ảnh này cho phiên bản hoặc màu sắc.');
            }
        } catch (error) {
            console.error('Error uploading variant image:', error);
        } finally {
            setUploading(false);
        }
    };

    // Xử lý gán ảnh cho version và/hoặc color
    const handleAssignImage = () => {
        if (!selectedImageToAssign) {
            alert('Vui lòng chọn ảnh!');
            return;
        }

        if (selectedVersions.length === 0 && selectedColors.length === 0) {
            alert('Vui lòng chọn ít nhất một phiên bản hoặc màu sắc!');
            return;
        }

        // Gán ảnh cho các versions được chọn
        if (selectedVersions.length > 0) {
            setVersions(versions.map(v =>
                selectedVersions.includes(v.name) ? { ...v, image: selectedImageToAssign } : v
            ));
            setFormData(prev => ({
                ...prev,
                versions: prev.versions?.map(v =>
                    selectedVersions.includes(v.name) ? { ...v, image: selectedImageToAssign } : v
                )
            }));
        }

        // Gán ảnh cho các colors được chọn
        if (selectedColors.length > 0) {
            setColors(colors.map(c =>
                selectedColors.includes(c.color) ? { ...c, image: selectedImageToAssign } : c
            ));
            setFormData(prev => ({
                ...prev,
                colors: prev.colors?.map(c =>
                    selectedColors.includes(c.color) ? { ...c, image: selectedImageToAssign } : c
                )
            }));
        }

        setShowAssignModal(false);
        setSelectedImageToAssign('');
        setSelectedVersions([]);
        setSelectedColors([]);
    };

    // Xử lý upload ảnh cho phiên bản (giữ lại cho backward compatibility)
    // Xử lý thêm màu
    const handleAddColor = (colorValue: string) => {
        if (!colors.find(c => c.color === colorValue)) {
            const newColor = { color: colorValue, image: '' };
            setColors([...colors, newColor]);
            setFormData(prev => ({
                ...prev,
                colors: [...(prev.colors || []), newColor]
            }));
        }
    };

    // Xử lý xóa màu
    const handleRemoveColor = (colorValue: string) => {
        setColors(colors.filter(c => c.color !== colorValue));
        setFormData(prev => ({
            ...prev,
            colors: prev.colors?.filter(c => c.color !== colorValue) || []
        }));
    };

    // Mở modal thêm mới
    const handleOpenModal = () => {
        setEditingId(null);
        setVersions([]);
        setNewVersion('');
        setColors([]);
        setVariantImages([]);
        setFormData({
            name: "",
            description: "",
            image: "",
            subImages: [],
            colors: [],
            version: "",
            versions: [],
            originalPrice: 0,
            sellingPrice: 0,
            stock: 0,
            category: "",
            manufacturer: "",
            rating: 0,
            comments: [],
            isFeatured: false,
            isSale: false,
            isDiscount: false,
            views: 0,
        });
        setIsModalOpen(true);
    };

    // Mở modal sửa
    const handleOpenEditModal = (product: IProduct) => {
        setEditingId(product._id || null);
        setFormData(product);
        setVersions(product.versions || []);
        setColors(product.colors || []);
        setNewVersion('');

        // Tập hợp tất cả ảnh từ versions và colors
        const allVariantImages: string[] = [];
        if (product.versions) {
            product.versions.forEach(v => {
                if (v.image && !allVariantImages.includes(v.image)) {
                    allVariantImages.push(v.image);
                }
            });
        }
        if (product.colors) {
            product.colors.forEach(c => {
                if (c.image && !allVariantImages.includes(c.image)) {
                    allVariantImages.push(c.image);
                }
            });
        }
        setVariantImages(allVariantImages);

        setIsModalOpen(true);
    };

    // Xử lý drag & drop
    const handleDrag = (e: React.DragEvent) => {
        e.preventDefault();
        e.stopPropagation();
        if (e.type === "dragenter" || e.type === "dragover") {
            setDragActive(true);
        } else if (e.type === "dragleave") {
            setDragActive(false);
        }
    };

    const handleDrop = (e: React.DragEvent, isSubImage: boolean = false) => {
        e.preventDefault();
        e.stopPropagation();
        setDragActive(false);

        const files = e.dataTransfer.files;
        if (files && files[0]) {
            const file = files[0];
            if (file.type.startsWith('image/')) {
                handleImageUpload(file, isSubImage);
            } else {
                alert('Vui lòng chọn file ảnh!');
            }
        }
    };

    // Xử lý Xóa
    const handleDelete = async (id: string) => {
        if (!confirm("Bạn có chắc chắn muốn xóa sản phẩm này?")) return;

        try {
            const response = await fetch(`/api/admin/products?id=${id}`, {
                method: "DELETE",
            });

            if (response.ok) {
                setProducts(products.filter(p => p._id !== id));
                alert("Xóa sản phẩm thành công!");
            } else {
                alert("Lỗi khi xóa sản phẩm!");
            }
        } catch (error) {
            console.error("Error deleting product:", error);
            alert("Lỗi khi xóa sản phẩm!");
        }
    };

    // Xử lý upload file ảnh
    const handleImageUpload = async (file: File, isSubImage: boolean = false) => {
        if (!file) return;

        setUploading(true);
        try {
            const formDataToSend = new FormData();
            formDataToSend.append('file', file);

            const response = await fetch('/api/upload', {
                method: 'POST',
                body: formDataToSend,
            });

            if (response.ok) {
                const data = await response.json();

                if (isSubImage) {
                    // Thêm vào subImages
                    setFormData(prev => ({
                        ...prev,
                        subImages: [...(prev.subImages || []), data.url]
                    }));
                } else {
                    // Set ảnh chính
                    setFormData(prev => ({
                        ...prev,
                        image: data.url
                    }));
                }
                alert('Upload ảnh thành công!');
            } else {
                const errorData = await response.json();
                alert(`Lỗi: ${errorData.error}`);
            }
        } catch (error) {
            console.error('Error uploading image:', error);
            alert('Lỗi khi upload ảnh!');
        } finally {
            setUploading(false);
        }
    };

    // Xử lý Submit Form
    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setSubmitting(true);

        try {
            const url = editingId ? "/api/admin/products" : "/api/admin/products";
            const method = editingId ? "PUT" : "POST";

            // Gộp versions và colors vào formData trước khi gửi
            const payload = editingId
                ? { ...formData, versions, colors, id: editingId }
                : { ...formData, versions, colors };

            console.log('Sending payload:', payload);

            const response = await fetch(url, {
                method,
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(payload),
            });

            console.log('Response status:', response.status);
            console.log('Response ok:', response.ok);

            if (response.ok) {
                const data = await response.json();

                if (editingId) {
                    setProducts(products.map(p => p._id === editingId ? data.data : p));
                    alert("Cập nhật sản phẩm thành công!");
                } else {
                    setProducts([...products, data.data]);
                    alert("Thêm sản phẩm thành công!");
                }

                setIsModalOpen(false);
                setVersions([]);
                setNewVersion('');
                setColors([]);
                setVariantImages([]);
                setFormData({
                    name: "",
                    description: "",
                    image: "",
                    subImages: [],
                    colors: [],
                    version: "",
                    versions: [],
                    originalPrice: 0,
                    sellingPrice: 0,
                    stock: 0,
                    category: "",
                    manufacturer: "",
                    rating: 0,
                    comments: [],
                    isFeatured: false,
                    isSale: false,
                    isDiscount: false,
                    views: 0,
                });
            } else {
                const responseText = await response.text();
                console.error('Error status:', response.status);
                console.error('Error response text:', responseText);
                try {
                    const errorData = JSON.parse(responseText);
                    console.error('Error response:', errorData);
                    alert(`Lỗi: ${errorData.error || errorData.details || 'Unknown error'}`);
                } catch {
                    alert(`Lỗi: ${responseText || 'Failed to create product'}`);
                }
            }
        } catch (error) {
            console.error("Error submitting form:", error);
            alert("Lỗi khi lưu sản phẩm!");
        } finally {
            setSubmitting(false);
        }
    };

    return (
        <div className="p-6 bg-gray-50 min-h-screen">
            <div className="flex justify-between items-center mb-6">
                <h1 className="text-2xl font-bold text-gray-800">Quản lý sản phẩm</h1>
                <button
                    onClick={handleOpenModal}
                    className="flex items-center gap-2 bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition"
                >
                    <Plus size={20} /> Thêm sản phẩm
                </button>
            </div>

            {/* Bảng danh sách */}
            <div className="bg-white rounded-xl shadow overflow-x-auto">
                {loading ? (
                    <div className="flex justify-center items-center h-64">
                        <Loader className="animate-spin text-blue-600" size={32} />
                    </div>
                ) : (
                    <table className="w-full text-left border-collapse">
                        <thead className="bg-gray-100 text-gray-600 uppercase text-sm">
                            <tr>
                                <th className="p-4">STT</th>
                                <th className="p-4">Ảnh</th>
                                <th className="p-4">Tên sản phẩm</th>
                                <th className="p-4">Danh mục/Hãng</th>
                                <th className="p-4">Giá bán</th>
                                <th className="p-4 text-center">Đánh giá</th>
                                <th className="p-4 text-center">Lượt xem</th>
                                <th className="p-4 text-center">Trạng thái</th>
                                <th className="p-4 text-center">Thao tác</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-200">
                            {products.length === 0 ? (
                                <tr>
                                    <td colSpan={7} className="p-8 text-center text-gray-500">
                                        Chưa có sản phẩm nào
                                    </td>
                                </tr>
                            ) : (
                                products.map((product, index) => {
                                    const categoryName = typeof product.category === 'string'
                                        ? product.category
                                        : (product.category as ICategory)?.name || 'N/A';
                                    const manufacturerName = typeof product.manufacturer === 'string'
                                        ? product.manufacturer
                                        : (product.manufacturer as IManufacturer)?.name || 'N/A';

                                    return (
                                        <tr key={product._id} className="hover:bg-gray-50 transition">
                                            <td className="p-4 font-medium">{index + 1}</td>
                                            <td className="p-4">
                                                {product.image ? (
                                                    <Image src={product.image} alt={product.name} width={48} height={48} className="w-12 h-12 object-cover rounded-md border" />
                                                ) : (
                                                    <div className="w-12 h-12 bg-gray-200 rounded-md border flex items-center justify-center text-xs text-gray-400">Không ảnh</div>
                                                )}
                                            </td>
                                            <td className="p-4">
                                                <div className="font-semibold">{product.name}</div>
                                                <div className="text-xs text-gray-500">{product.description?.substring(0, 30)}...</div>
                                            </td>
                                            <td className="p-4 text-sm">
                                                <div className="font-medium">{categoryName}</div>
                                                <div className="text-gray-400">{manufacturerName}</div>
                                            </td>
                                            <td className="p-4">
                                                <div className="text-red-600 font-bold">{product.sellingPrice.toLocaleString()}đ</div>
                                                <div className="text-xs text-gray-400 line-through">{product.originalPrice.toLocaleString()}đ</div>
                                                {/* Hiển thị màu đã gán */}
                                                {product.colors && product.colors.length > 0 && (
                                                    <div className="flex flex-wrap gap-1 mt-2">
                                                        {product.colors.map((colorObj, idx) => (
                                                            <span key={idx} className="flex items-center gap-1 px-2 py-0.5 rounded-full border text-xs" style={{ backgroundColor: '#fff', borderColor: colorObj.color }}>
                                                                <span className="inline-block w-3 h-3 rounded-full border" style={{ backgroundColor: colorObj.color, borderColor: '#ccc' }} />
                                                                <span>{colorObj.colorCode || colorObj.color}</span>
                                                            </span>
                                                        ))}
                                                    </div>
                                                )}
                                            </td>
                                            {/* Đánh giá */}
                                            <td className="p-4 text-center">
                                                <div className="flex items-center justify-center gap-1">
                                                    {(() => {
                                                        const stats = reviewStats[product._id || ''] || reviewStats[product.name || ''] || { count: 0, avg: product.rating || 0 };
                                                        if (stats.count > 0 || (product.rating && product.rating > 0)) {
                                                            const avgRounded = Math.round(stats.avg || product.rating || 0);
                                                            return (
                                                                <>
                                                                    {[...Array(5)].map((_, i) => (
                                                                        <Star
                                                                            key={i}
                                                                            size={14}
                                                                            className={i < avgRounded ? 'fill-yellow-400 text-yellow-400' : 'text-gray-300'}
                                                                        />
                                                                    ))}
                                                                    <span className="text-xs text-gray-600 ml-1">{(stats.avg || product.rating || 0).toFixed(1)}/5</span>
                                                                    <span className="text-xs text-gray-500 ml-2">({stats.count} lượt)</span>
                                                                </>
                                                            );
                                                        }
                                                        return <span className="text-xs text-gray-400">Chưa có</span>;
                                                    })()}
                                                </div>
                                            </td>
                                            <td className="p-4 text-center text-sm">
                                                <div className="font-semibold text-blue-600">{product.views || 0}</div>
                                            </td>
                                            <td className="p-4 text-center">
                                                <div className="flex flex-col gap-1 items-center">
                                                    {product.isFeatured && <span className="text-[10px] bg-yellow-100 text-yellow-700 px-2 py-0.5 rounded-full">Nổi bật</span>}
                                                    {product.isSale && <span className="text-[10px] bg-red-100 text-red-700 px-2 py-0.5 rounded-full">Sale</span>}
                                                </div>
                                            </td>
                                            <td className="p-4 text-center">
                                                <div className="flex justify-center gap-2">
                                                    <button
                                                        onClick={() => { setDetailProduct(product); setIsDetailOpen(true); }}
                                                        className="p-2 text-green-600 hover:bg-green-50 rounded-full"
                                                        title="Xem chi tiết"
                                                    >
                                                        <Eye size={18} />
                                                    </button>
                                                    <button
                                                        onClick={() => handleOpenEditModal(product)}
                                                        className="p-2 text-blue-600 hover:bg-blue-50 rounded-full"
                                                        title="Chỉnh sửa"
                                                    >
                                                        <Edit size={18} />
                                                    </button>
                                                    <button
                                                        onClick={() => handleDelete(product._id || '')}
                                                        className="p-2 text-red-600 hover:bg-red-50 rounded-full"
                                                        title="Xóa"
                                                    >
                                                        <Trash size={18} />
                                                    </button>
                                                </div>
                                            </td>
                                        </tr>
                                    );
                                })
                            )}
                        </tbody>
                    </table>
                )}
            </div>

            {/* Modal xem chi tiết sản phẩm */}
            {isDetailOpen && detailProduct && (
                <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
                    <div className="bg-white rounded-2xl w-full max-w-4xl max-h-[90vh] overflow-y-auto p-6 shadow-2xl">
                        <div className="flex justify-between items-center mb-6 border-b pb-4">
                            <h2 className="text-xl font-bold">Chi tiết sản phẩm</h2>
                            <button onClick={() => setIsDetailOpen(false)} className="p-1 hover:bg-gray-100 rounded">
                                <X size={24} />
                            </button>
                        </div>
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                            {/* Phần ảnh */}
                            <div className="md:col-span-1">
                                <label className="text-sm font-medium text-gray-700 block mb-2">Ảnh sản phẩm</label>
                                <div className="space-y-2">
                                    {detailProduct.image ? (
                                        <Image src={detailProduct.image} alt={detailProduct.name} width={250} height={250} className="w-full h-auto object-cover rounded border" />
                                    ) : (
                                        <div className="w-full h-60 bg-gray-200 rounded border flex items-center justify-center text-gray-400">Không có ảnh chính</div>
                                    )}
                                    {detailProduct.subImages && detailProduct.subImages.length > 0 && (
                                        <div className="grid grid-cols-4 gap-2">
                                            {detailProduct.subImages.map((img, idx) => (
                                                <Image key={idx} src={img} alt={`sub-${idx}`} width={60} height={60} className="w-full h-16 object-cover rounded border" />
                                            ))}
                                        </div>
                                    )}
                                </div>
                            </div>

                            {/* Phần thông tin */}
                            <div className="md:col-span-2 space-y-4">
                                <div>
                                    <label className="text-sm font-medium text-gray-700">Tên sản phẩm</label>
                                    <p className="text-xl font-bold">{detailProduct.name}</p>
                                </div>

                                <div className="grid grid-cols-2 gap-4">
                                    <div>
                                        <label className="text-sm font-medium text-gray-700">Danh mục</label>
                                        <p className="font-semibold">{typeof detailProduct.category === 'string' ? detailProduct.category : (detailProduct.category as ICategory)?.name}</p>
                                    </div>
                                    <div>
                                        <label className="text-sm font-medium text-gray-700">Hãng sản xuất</label>
                                        <p className="font-semibold">{typeof detailProduct.manufacturer === 'string' ? detailProduct.manufacturer : (detailProduct.manufacturer as IManufacturer)?.name}</p>
                                    </div>
                                </div>

                                <div className="grid grid-cols-2 gap-4">
                                    <div>
                                        <label className="text-sm font-medium text-gray-700">Phiên bản</label>
                                        <p>{detailProduct.version || 'N/A'}</p>
                                    </div>
                                    <div>
                                        <label className="text-sm font-medium text-gray-700">Màu sắc</label>
                                        <div className="flex gap-2 flex-wrap mt-1">
                                            {detailProduct.colors && detailProduct.colors.length > 0 ? (
                                                detailProduct.colors.map((colorObj, idx) => (
                                                    <span
                                                        key={idx}
                                                        className="inline-block w-6 h-6 rounded-full border border-gray-300"
                                                        style={{ backgroundColor: typeof colorObj === 'string' ? colorObj : colorObj.color }}
                                                        title={typeof colorObj === 'string' ? colorObj : colorObj.color}
                                                    />
                                                ))
                                            ) : (
                                                <span className="text-gray-500 text-sm">Không có</span>
                                            )}
                                        </div>
                                    </div>
                                </div>

                                <div className="grid grid-cols-2 gap-4">
                                    <div>
                                        <label className="text-sm font-medium text-gray-700">Giá gốc</label>
                                        <p className="text-lg line-through text-gray-500">{detailProduct.originalPrice.toLocaleString()}đ</p>
                                    </div>
                                    <div>
                                        <label className="text-sm font-medium text-gray-700">Giá bán</label>
                                        <p className="text-xl font-bold text-red-600">{detailProduct.sellingPrice.toLocaleString()}đ</p>
                                    </div>
                                </div>

                                <div className="grid grid-cols-3 gap-4">
                                    <div>
                                        <label className="text-sm font-medium text-gray-700">Kho hàng</label>
                                        <p className="font-semibold">{detailProduct.stock} đơn vị</p>
                                    </div>
                                    <div>
                                        <label className="text-sm font-medium text-gray-700">Lượt xem</label>
                                        <p className="font-semibold text-blue-600">{detailProduct.views || 0}</p>
                                    </div>
                                    <div>
                                        <label className="text-sm font-medium text-gray-700">Đã bán</label>
                                        <p className="font-semibold text-green-600">{detailProduct.sold || 0}</p>
                                    </div>
                                </div>

                                <div>
                                    <label className="text-sm font-medium text-gray-700">Đánh giá</label>
                                    <div className="flex items-center gap-2 mt-1">
                                        {[...Array(5)].map((_, i) => (
                                            <Star
                                                key={i}
                                                size={18}
                                                className={i < (detailProduct.rating || 0) ? 'fill-yellow-400 text-yellow-400' : 'text-gray-300'}
                                            />
                                        ))}
                                        <span className="text-sm font-semibold">{detailProduct.rating || 0}/5</span>
                                    </div>
                                </div>

                                <div className="flex flex-wrap gap-2">
                                    {detailProduct.isFeatured && <span className="px-3 py-1 bg-yellow-100 text-yellow-700 text-xs font-semibold rounded-full">⭐ Nổi bật</span>}
                                    {detailProduct.isSale && <span className="px-3 py-1 bg-red-100 text-red-700 text-xs font-semibold rounded-full">🔥 Sale</span>}
                                    {detailProduct.isDiscount && <span className="px-3 py-1 bg-blue-100 text-blue-700 text-xs font-semibold rounded-full">📉 Giảm giá</span>}
                                </div>
                            </div>
                        </div>

                        {/* Mô tả */}
                        <div className="mt-6 pt-6 border-t">
                            <label className="text-sm font-medium text-gray-700">Mô tả chi tiết</label>
                            <div className="text-gray-700 mt-2" dangerouslySetInnerHTML={{ __html: renderDescriptionHTML(detailProduct.description || '') }} />
                        </div>

                        {/* Bình luận */}
                        <div className="mt-6 pt-6 border-t">
                            <label className="text-sm font-medium text-gray-700 block mb-3">Bình luận ({detailProduct.comments?.length || 0})</label>
                            <div className="space-y-3 max-h-60 overflow-y-auto">
                                {detailProduct.comments && detailProduct.comments.length > 0 ? (
                                    detailProduct.comments.map((comment, idx) => (
                                        <div key={idx} className="bg-gray-50 rounded-lg p-3 border-l-4 border-blue-400">
                                            <div className="flex justify-between items-start">
                                                <p className="font-semibold text-sm">{comment.name}</p>
                                                <span className="text-xs text-gray-500">{new Date(comment.createdAt || '').toLocaleDateString('vi-VN')}</span>
                                            </div>
                                            <p className="text-sm text-gray-700 mt-1">{comment.text}</p>
                                        </div>
                                    ))
                                ) : (
                                    <p className="text-sm text-gray-500 text-center py-4">Chưa có bình luận</p>
                                )}
                            </div>
                        </div>

                        <div className="flex justify-end gap-3 mt-8 pt-4 border-t">
                            <button onClick={() => setIsDetailOpen(false)} className="px-6 py-2 border rounded-lg hover:bg-gray-100">Đóng</button>
                        </div>
                    </div>
                </div>
            )}

            {/* Modal thêm/sửa sản phẩm */}
            {isModalOpen && (
                <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
                    <div className="bg-white rounded-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto p-6 shadow-2xl">
                        <div className="flex justify-between items-center mb-6 border-b pb-4">
                            <h2 className="text-xl font-bold">{editingId ? 'Chỉnh sửa sản phẩm' : 'Thêm sản phẩm mới'}</h2>
                            <button onClick={() => setIsModalOpen(false)} className="p-1 hover:bg-gray-100 rounded">
                                <X size={24} />
                            </button>
                        </div>
                        <form onSubmit={handleSubmit} className="space-y-4">
                            {/* Tên sản phẩm */}
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">Tên sản phẩm *</label>
                                <input
                                    type="text"
                                    value={formData.name}
                                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                                    placeholder="Nhập tên sản phẩm"
                                    className="w-full border p-2 rounded-md"
                                    required
                                />
                            </div>

                            {/* Mô tả */}
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">Mô tả chi tiết</label>
                                <textarea
                                    ref={descRef}
                                    value={formData.description}
                                    onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                                    onPaste={handlePasteDescription}
                                    onDrop={handleDescriptionDrop}
                                    onDragOver={(e) => e.preventDefault()}
                                    placeholder="Nhập mô tả sản phẩm (có thể dán ảnh từ clipboard)"
                                    className="w-full border p-2 rounded-md h-40 md:h-64"
                                />
                                {uploading && <div className="text-xs text-green-600 mt-1">Đang upload ảnh...</div>}

                                {pastedImages.length > 0 && (
                                    <div className="mt-3 grid grid-cols-4 gap-2">
                                        {pastedImages.map((url) => (
                                            <div key={url} className="relative w-full h-24 bg-gray-100 rounded overflow-hidden border">
                                                <img src={url} alt="pasted" className="w-full h-full object-cover" />
                                                <button
                                                    type="button"
                                                    onClick={() => removePastedImage(url)}
                                                    className="absolute top-1 right-1 bg-red-500 text-white rounded-full w-6 h-6 text-xs flex items-center justify-center"
                                                    aria-label="Xóa ảnh"
                                                >
                                                    ×
                                                </button>
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </div>
                            <VideoProduct />

                            {/* Ảnh chính */}
                            <div className="border rounded-lg p-4 bg-gray-50">
                                <label className="block text-sm font-medium text-gray-700 mb-2">Ảnh chính</label>
                                <div className="space-y-3">
                                    {/* Drag & Drop Area */}
                                    <div
                                        onDragEnter={handleDrag}
                                        onDragLeave={handleDrag}
                                        onDragOver={handleDrag}
                                        onDrop={(e) => handleDrop(e, false)}
                                        className={`flex items-center justify-center gap-2 border-2 border-dashed rounded-lg p-6 cursor-pointer transition ${dragActive
                                            ? 'border-blue-500 bg-blue-100'
                                            : 'border-blue-300 hover:bg-blue-50'
                                            }`}
                                    >
                                        <label className="flex-1 flex flex-col items-center justify-center gap-2 cursor-pointer">
                                            <Upload size={24} className="text-blue-600" />
                                            <div className="text-center">
                                                <span className="text-sm font-semibold text-blue-600">Kéo ảnh vào đây</span>
                                                <span className="text-xs text-gray-500 block">hoặc click để chọn</span>
                                            </div>
                                            <input
                                                type="file"
                                                accept="image/*"
                                                onChange={(e) => {
                                                    const file = e.target.files?.[0];
                                                    if (file) {
                                                        handleImageUpload(file, false);
                                                    }
                                                }}
                                                className="hidden"
                                                disabled={uploading}
                                            />
                                        </label>
                                    </div>

                                    {/* URL input */}
                                    <div>
                                        <label className="text-xs text-gray-600 block mb-1">Hoặc nhập URL ảnh</label>
                                        <input
                                            type="url"
                                            value={formData.image}
                                            onChange={(e) => setFormData({ ...formData, image: e.target.value })}
                                            placeholder="https://example.com/image.jpg"
                                            className="w-full border p-2 rounded-md text-sm"
                                        />
                                    </div>

                                    {/* Preview & Status */}
                                    <div className="flex items-center gap-3">
                                        {formData.image && (
                                            <div className="relative">
                                                <Image src={formData.image} alt="preview" width={80} height={80} className="w-20 h-20 object-cover rounded border-2 border-green-400" />
                                                <span className="absolute -top-2 -right-2 bg-green-500 text-white text-xs rounded-full w-5 h-5 flex items-center justify-center">✓</span>
                                            </div>
                                        )}
                                        {uploading && (
                                            <div className="flex items-center gap-2">
                                                <Loader size={18} className="animate-spin text-blue-600" />
                                                <span className="text-xs text-blue-600">Đang upload...</span>
                                            </div>
                                        )}
                                    </div>
                                </div>
                            </div>

                            {/* Ảnh phụ */}
                            <div className="border rounded-lg p-4 bg-gray-50">
                                <label className="block text-sm font-medium text-gray-700 mb-2">Ảnh phụ (tối đa 10 ảnh)</label>
                                <div className="space-y-3">
                                    {/* Drag & Drop Area for SubImages */}
                                    <div
                                        onDragEnter={handleDrag}
                                        onDragLeave={handleDrag}
                                        onDragOver={handleDrag}
                                        onDrop={(e) => handleDrop(e, true)}
                                        className={`flex items-center justify-center gap-2 border-2 border-dashed rounded-lg p-4 transition ${dragActive
                                            ? 'border-green-500 bg-green-100'
                                            : 'border-green-300 hover:bg-green-50'
                                            } ${(formData.subImages?.length || 0) >= 10 ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'}`}
                                    >
                                        <label className="flex items-center justify-center gap-2 w-full cursor-pointer">
                                            <Upload size={20} className="text-green-600" />
                                            <div className="text-center">
                                                <span className="text-sm font-semibold text-green-600">Kéo ảnh vào đây</span>
                                                <span className="text-xs text-gray-500 block">hoặc click để chọn ({formData.subImages?.length || 0}/10)</span>
                                            </div>
                                            <input
                                                type="file"
                                                accept="image/*"
                                                onChange={(e) => {
                                                    const file = e.target.files?.[0];
                                                    if (file) {
                                                        if ((formData.subImages?.length || 0) >= 10) {
                                                            alert('Tối đa 10 ảnh phụ!');
                                                            return;
                                                        }
                                                        handleImageUpload(file, true);
                                                    }
                                                }}
                                                className="hidden"
                                                disabled={uploading || (formData.subImages?.length || 0) >= 10}
                                            />
                                        </label>
                                    </div>

                                    {/* Text input */}
                                    <div>
                                        <label className="text-xs text-gray-600 block mb-1">Hoặc nhập URL ảnh phụ (cách nhau bằng dấu phẩy)</label>
                                        <textarea
                                            value={formData.subImages?.join(',') || ''}
                                            onChange={(e) => setFormData({ ...formData, subImages: e.target.value.split(',').filter(s => s.trim()).slice(0, 10) })}
                                            placeholder="url1, url2, url3..."
                                            className="w-full border p-2 rounded-md h-12 text-xs"
                                        />
                                    </div>

                                    {/* Preview ảnh phụ */}
                                    {formData.subImages && formData.subImages.length > 0 && (
                                        <div>
                                            <div className="flex gap-2 flex-wrap">
                                                {formData.subImages.map((img, idx) => (
                                                    <div key={idx} className="relative group">
                                                        <Image src={img} alt={`sub-${idx}`} width={60} height={60} className="w-16 h-16 object-cover rounded border-2 border-green-300" />
                                                        <span className="absolute -top-1 -left-1 bg-gray-700 text-white text-xs rounded-full w-5 h-5 flex items-center justify-center">{idx + 1}</span>
                                                        <button
                                                            type="button"
                                                            onClick={() => setFormData(prev => ({
                                                                ...prev,
                                                                subImages: prev.subImages?.filter((_, i) => i !== idx) || []
                                                            }))}
                                                            className="absolute -top-2 -right-2 bg-red-500 text-white rounded-full w-5 h-5 flex items-center justify-center text-xs opacity-0 group-hover:opacity-100 transition hover:bg-red-600"
                                                        >
                                                            ×
                                                        </button>
                                                    </div>
                                                ))}
                                            </div>
                                            {uploading && (
                                                <div className="flex items-center gap-2 mt-2">
                                                    <Loader size={16} className="animate-spin text-green-600" />
                                                    <span className="text-xs text-green-600">Đang upload...</span>
                                                </div>
                                            )}
                                        </div>
                                    )}
                                </div>
                            </div>

                            {/* Upload ảnh cho phiên bản và màu sắc */}
                            {(versions.length > 0 || colors.length > 0) && (
                                <div className="border rounded-lg p-4 bg-gradient-to-r from-purple-50 to-pink-50">
                                    <label className="block text-sm font-medium text-gray-700 mb-3">📸 Ảnh cho phiên bản & màu sắc</label>

                                    {/* Khu vực upload ảnh */}
                                    <div className="mb-4">
                                        <label className="flex items-center justify-center gap-2 border-2 border-dashed border-purple-300 rounded-lg p-4 cursor-pointer hover:bg-purple-100 transition">
                                            <Upload size={20} className="text-purple-600" />
                                            <span className="text-sm font-semibold text-purple-600">Upload ảnh mới</span>
                                            <input
                                                type="file"
                                                accept="image/*"
                                                onChange={(e) => {
                                                    const file = e.target.files?.[0];
                                                    if (file) handleVariantImageUpload(file);
                                                }}
                                                className="hidden"
                                            />
                                        </label>
                                    </div>

                                    {/* Danh sách ảnh đã upload */}
                                    {variantImages.length > 0 && (
                                        <div>
                                            <p className="text-xs text-gray-600 mb-2">Ảnh đã upload ({variantImages.length}):</p>
                                            <div className="grid grid-cols-4 gap-2">
                                                {variantImages.map((img, idx) => (
                                                    <div key={idx} className="relative group">
                                                        <Image src={img} alt={`variant-${idx}`} width={80} height={80} className="w-full h-20 object-cover rounded border-2 border-purple-300" />
                                                        <button
                                                            type="button"
                                                            onClick={() => {
                                                                setSelectedImageToAssign(img);
                                                                setShowAssignModal(true);
                                                            }}
                                                            className="absolute inset-0 bg-black bg-opacity-50 text-white text-xs flex items-center justify-center opacity-0 group-hover:opacity-100 transition"
                                                        >
                                                            Gán
                                                        </button>
                                                        <button
                                                            type="button"
                                                            onClick={() => handleRemoveVariantImage(img)}
                                                            className="absolute -top-2 -right-2 bg-red-500 text-white rounded-full w-5 h-5 flex items-center justify-center text-xs hover:bg-red-600"
                                                        >
                                                            ×
                                                        </button>
                                                    </div>
                                                ))}
                                            </div>
                                        </div>
                                    )}
                                </div>
                            )}

                            {/* Phiên bản & Màu sắc */}
                            <div className="grid grid-cols-2 gap-4">
                                <div className="space-y-2">
                                    <label className="block text-sm font-medium text-gray-700">Phiên bản (nếu có)</label>
                                    <div className="flex gap-2 items-center">
                                        <input
                                            type="text"
                                            value={newVersion}
                                            onChange={(e) => setNewVersion(e.target.value)}
                                            onKeyPress={(e) => e.key === 'Enter' && (e.preventDefault(), handleAddVersion())}
                                            placeholder="VD: 16GB/512GB"
                                            className="flex-1 border p-2 rounded cursor-pointer text-sm"
                                        />
                                        <button
                                            type="button"
                                            onClick={handleAddVersion}
                                            className="px-3 py-2 bg-blue-600 text-white rounded text-sm hover:bg-blue-700 transition"
                                        >
                                            Thêm
                                        </button>
                                    </div>

                                    {/* Danh sách phiên bản đã thêm */}
                                    {versions.length > 0 && (
                                        <div className="space-y-2 mt-2">
                                            {versions.map((version, idx) => (
                                                <div key={idx} className="flex items-center gap-2 p-2 bg-white rounded border">
                                                    <div className="flex-shrink-0 w-12 h-12 bg-gray-100 rounded border flex items-center justify-center relative overflow-hidden">
                                                        {version.image ? (
                                                            <>
                                                                <Image src={version.image} alt={version.name} width={48} height={48} className="w-full h-full object-cover" />
                                                                <span className="absolute top-0 right-0 bg-green-500 text-white text-xs px-1">✓</span>
                                                            </>
                                                        ) : (
                                                            <span className="text-xs text-gray-400">Chưa gán</span>
                                                        )}
                                                    </div>
                                                    <span className="flex-1 text-sm font-medium">{version.name}</span>
                                                    <button
                                                        type="button"
                                                        onClick={() => handleRemoveVersion(version.name)}
                                                        className="text-red-500 hover:text-red-700 p-1"
                                                    >
                                                        <X size={16} />
                                                    </button>
                                                </div>
                                            ))}
                                        </div>
                                    )}
                                </div>
                                <div className="space-y-2">
                                    <label className="block text-sm font-medium text-gray-700">Chọn màu sắc</label>
                                    <div className="flex gap-2 items-center">
                                        <input
                                            type="color"
                                            id="colorPicker"
                                            defaultValue="#FF0000"
                                            className="w-12 h-10 border rounded cursor-pointer"
                                        />
                                        <button
                                            type="button"
                                            onClick={() => {
                                                const colorInput = document.getElementById('colorPicker') as HTMLInputElement;
                                                const color = colorInput?.value || '#FF0000';
                                                handleAddColor(color);
                                                colorInput.value = '#FF0000';
                                            }}
                                            className="px-3 py-2 bg-blue-600 text-white rounded text-sm hover:bg-blue-700 transition"
                                        >
                                            Thêm màu
                                        </button>
                                    </div>

                                    {/* Danh sách màu đã chọn */}
                                    {colors.length > 0 && (
                                        <div className="space-y-2 mt-2">
                                            {colors.map((colorObj: { color: string; image?: string; colorCode?: string }, idx) => (
                                                <div key={idx} className="flex items-center gap-2 p-2 bg-white rounded border">
                                                    <div className="flex-shrink-0 w-12 h-12 bg-gray-100 rounded border flex items-center justify-center relative overflow-hidden">
                                                        {colorObj.image ? (
                                                            <>
                                                                <Image src={colorObj.image} alt={colorObj.color} width={48} height={48} className="w-full h-full object-cover" />
                                                                <span className="absolute top-0 right-0 bg-green-500 text-white text-xs px-1">✓</span>
                                                            </>
                                                        ) : (
                                                            <span className="text-xs text-gray-400">Chưa gán</span>
                                                        )}
                                                    </div>
                                                    <div
                                                        className="w-8 h-8 rounded border-2 border-gray-300 flex-shrink-0"
                                                        style={{ backgroundColor: colorObj.color }}
                                                        title={colorObj.color}
                                                    />
                                                    {/* Input để sửa tên màu */}
                                                    <input
                                                        type="text"
                                                        value={colorObj.colorCode || ''}
                                                        placeholder="Nhập tên màu (VD: Đỏ, Xanh...)"
                                                        className="flex-1 text-sm border rounded px-2 py-1"
                                                        onChange={e => {
                                                            const newName = e.target.value;
                                                            setColors(prev => prev.map((c, i) => i === idx ? { ...c, colorCode: newName } : c));
                                                        }}
                                                    />
                                                    <button
                                                        type="button"
                                                        onClick={() => handleRemoveColor(colorObj.color)}
                                                        className="text-red-500 hover:text-red-700 p-1"
                                                    >
                                                        <X size={16} />
                                                    </button>
                                                </div>
                                            ))}
                                        </div>
                                    )}
                                </div>
                            </div>

                            {/* Giá */}
                            <div className="grid grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-1">Giá gốc *</label>
                                    <input
                                        type="number"
                                        value={formData.originalPrice}
                                        onChange={(e) => setFormData({ ...formData, originalPrice: Number(e.target.value) })}
                                        placeholder="0"
                                        className="w-full border p-2 rounded-md"
                                        required
                                    />
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-1">Giá bán *</label>
                                    <input
                                        type="number"
                                        value={formData.sellingPrice}
                                        onChange={(e) => setFormData({ ...formData, sellingPrice: Number(e.target.value) })}
                                        placeholder="0"
                                        className="w-full border p-2 rounded-md"
                                        required
                                    />
                                </div>
                            </div>

                            {/* Kho & Đánh giá */}
                            <div className="grid grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-1">Kho hàng</label>
                                    <input
                                        type="number"
                                        value={formData.stock}
                                        onChange={(e) => setFormData({ ...formData, stock: Number(e.target.value) })}
                                        placeholder="0"
                                        className="w-full border p-2 rounded-md"
                                    />
                                </div>

                            </div>
                            {/* Danh mục */}
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">Danh mục *</label>
                                <select
                                    value={typeof formData.category === 'string' ? formData.category : formData.category?._id || ''}
                                    onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                                    className="w-full border p-2 rounded-md"
                                    required
                                >
                                    <option value="">-- Chọn danh mục --</option>
                                    {categories.map((cat) => (
                                        <option key={cat._id} value={cat._id}>{cat.name}</option>
                                    ))}
                                </select>
                            </div>

                            {/* Hãng sản xuất */}
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">Hãng sản xuất *</label>
                                <select
                                    value={typeof formData.manufacturer === 'string' ? formData.manufacturer : formData.manufacturer?._id || ''}
                                    onChange={(e) => setFormData({ ...formData, manufacturer: e.target.value })}
                                    className="w-full border p-2 rounded-md"
                                    required
                                >
                                    <option value="">-- Chọn hãng sản xuất --</option>
                                    {manufacturers.map((mfr) => (
                                        <option key={mfr._id} value={mfr._id}>{mfr.name}</option>
                                    ))}
                                </select>
                            </div>

                            {/* Trạng thái */}
                            <div className="bg-gray-50 p-4 rounded-md border">
                                <label className="block text-sm font-medium text-gray-700 mb-3">Trạng thái sản phẩm</label>
                                <div className="space-y-2">
                                    <label className="flex items-center gap-2 cursor-pointer">
                                        <input
                                            type="checkbox"
                                            checked={formData.isFeatured || false}
                                            onChange={(e) => setFormData({ ...formData, isFeatured: e.target.checked })}
                                            className="w-4 h-4 rounded border-gray-300"
                                        />
                                        <span className="text-sm">⭐ Sản phẩm nổi bật</span>
                                    </label>
                                    <label className="flex items-center gap-2 cursor-pointer">
                                        <input
                                            type="checkbox"
                                            checked={formData.isSale || false}
                                            onChange={(e) => setFormData({ ...formData, isSale: e.target.checked })}
                                            className="w-4 h-4 rounded border-gray-300"
                                        />
                                        <span className="text-sm">🔥 Sale / Khuyến mãi</span>
                                    </label>
                                    <label className="flex items-center gap-2 cursor-pointer">
                                        <input
                                            type="checkbox"
                                            checked={formData.isDiscount || false}
                                            onChange={(e) => setFormData({ ...formData, isDiscount: e.target.checked })}
                                            className="w-4 h-4 rounded border-gray-300"
                                        />
                                        <span className="text-sm">📉 Đang giảm giá</span>
                                    </label>
                                </div>
                            </div>

                            {/* Buttons */}
                            <div className="flex justify-end gap-3 mt-8 pt-4 border-t">
                                <button
                                    type="button"
                                    onClick={() => setIsModalOpen(false)}
                                    className="px-6 py-2 border rounded-lg hover:bg-gray-100"
                                >
                                    Hủy
                                </button>
                                <button
                                    type="submit"
                                    disabled={submitting}
                                    className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 flex items-center gap-2"
                                >
                                    {submitting && <Loader className="animate-spin" size={18} />}
                                    {editingId ? 'Cập nhật sản phẩm' : 'Thêm sản phẩm mới'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* Modal gán ảnh cho phiên bản/màu sắc */}
            {showAssignModal && (
                <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-[60] p-4">
                    <div className="bg-white rounded-2xl w-full max-w-md p-6 shadow-2xl">
                        <div className="flex justify-between items-center mb-4 border-b pb-3">
                            <div>
                                <h3 className="text-lg font-bold">Gán ảnh</h3>
                                {(selectedVersions.length > 0 || selectedColors.length > 0) && (
                                    <p className="text-xs text-gray-600 mt-1">
                                        Đã chọn: {selectedVersions.length} phiên bản, {selectedColors.length} màu
                                    </p>
                                )}
                            </div>
                            <button onClick={() => {
                                setShowAssignModal(false);
                                setSelectedImageToAssign('');
                                setSelectedVersions([]);
                                setSelectedColors([]);
                            }} className="p-1 hover:bg-gray-100 rounded">
                                <X size={20} />
                            </button>
                        </div>

                        {/* Hiển thị ảnh đã chọn */}
                        <div className="mb-4">
                            <label className="text-sm font-medium text-gray-700 block mb-2">Ảnh đã chọn:</label>
                            <Image src={selectedImageToAssign} alt="Selected" width={200} height={200} className="w-full h-40 object-cover rounded border" />
                        </div>

                        {/* Chọn phiên bản */}
                        {versions.length > 0 && (
                            <div className="mb-4">
                                <label className="text-sm font-medium text-gray-700 block mb-2">
                                    📦 Chọn phiên bản (có thể chọn nhiều):
                                </label>
                                <div className="max-h-40 overflow-y-auto border rounded p-2 space-y-2">
                                    {versions.map((v) => (
                                        <label key={v.name} className="flex items-center gap-2 cursor-pointer hover:bg-gray-50 p-2 rounded">
                                            <input
                                                type="checkbox"
                                                checked={selectedVersions.includes(v.name)}
                                                onChange={(e) => {
                                                    if (e.target.checked) {
                                                        setSelectedVersions([...selectedVersions, v.name]);
                                                    } else {
                                                        setSelectedVersions(selectedVersions.filter(name => name !== v.name));
                                                    }
                                                }}
                                                className="w-4 h-4"
                                            />
                                            <span className="text-sm flex-1">{v.name}</span>
                                            {v.image && <span className="text-xs text-orange-600">(Đã có ảnh - sẽ ghi đè)</span>}
                                        </label>
                                    ))}
                                </div>
                            </div>
                        )}

                        {/* Chọn màu sắc */}
                        {colors.length > 0 && (
                            <div className="mb-4">
                                <label className="text-sm font-medium text-gray-700 block mb-2">
                                    🎨 Chọn màu sắc (có thể chọn nhiều):
                                </label>
                                <div className="max-h-40 overflow-y-auto border rounded p-2 space-y-2">
                                    {colors.map((c) => (
                                        <label key={c.color} className="flex items-center gap-2 cursor-pointer hover:bg-gray-50 p-2 rounded">
                                            <input
                                                type="checkbox"
                                                checked={selectedColors.includes(c.color)}
                                                onChange={(e) => {
                                                    if (e.target.checked) {
                                                        setSelectedColors([...selectedColors, c.color]);
                                                    } else {
                                                        setSelectedColors(selectedColors.filter(color => color !== c.color));
                                                    }
                                                }}
                                                className="w-4 h-4"
                                            />
                                            <div
                                                className="w-6 h-6 rounded border-2 border-gray-300 flex-shrink-0"
                                                style={{ backgroundColor: c.color }}
                                            />
                                            <span className="text-sm flex-1">{c.color}</span>
                                            {c.image && <span className="text-xs text-orange-600">(Đã có ảnh - sẽ ghi đè)</span>}
                                        </label>
                                    ))}
                                </div>
                            </div>
                        )}

                        {/* Buttons */}
                        <div className="flex justify-end gap-3 pt-4 border-t">
                            <button
                                type="button"
                                onClick={() => {
                                    setShowAssignModal(false);
                                    setSelectedImageToAssign('');
                                    setSelectedVersions([]);
                                    setSelectedColors([]);
                                }}
                                className="px-4 py-2 border rounded-lg hover:bg-gray-100"
                            >
                                Hủy
                            </button>
                            <button
                                type="button"
                                onClick={handleAssignImage}
                                className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
                            >
                                Gán ảnh
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default ListProduct;