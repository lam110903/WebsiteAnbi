'use client';
import React, { useState, useRef, useEffect } from 'react';
import Image from 'next/image';
import { Upload, X, Save, Loader } from 'lucide-react';

interface ImageData {
    id?: string;
    file?: File;
    url: string;
    link: string;
    preview?: string;
}

interface ImageProductProps {
    productId?: string;
    onSave?: (images: ImageData[]) => Promise<void>;
    initialImages?: ImageData[];
}

function ImageProduct({ productId, onSave, initialImages = [] }: ImageProductProps) {
    const [images, setImages] = useState<ImageData[]>(initialImages);
    const [loading, setLoading] = useState(false);
    const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
    const fileInputRef = useRef<HTMLInputElement>(null);

    const MAX_IMAGES = 5;
    const storageKey = productId ? `images-${productId}` : 'images-temp';

    // Load images from localStorage on mount
    useEffect(() => {
        if (typeof window !== 'undefined' && initialImages.length === 0) {
            const savedImages = localStorage.getItem(storageKey);
            if (savedImages) {
                try {
                    const parsed = JSON.parse(savedImages);
                    setImages(parsed);
                } catch (error) {
                    console.error('Failed to parse saved images:', error);
                }
            }
        }
    }, [storageKey, initialImages.length]);

    // Save images to localStorage whenever they change
    useEffect(() => {
        if (typeof window !== 'undefined' && images.length > 0) {
            const imagesToSave = images.map(img => ({
                id: img.id,
                url: img.url,
                link: img.link,
                preview: img.preview,
                // Don't save file object
            }));
            localStorage.setItem(storageKey, JSON.stringify(imagesToSave));
        }
    }, [images, storageKey]);

    const showMessage = (type: 'success' | 'error', text: string) => {
        setMessage({ type, text });
        setTimeout(() => setMessage(null), 3000);
    };

    // Xử lý chọn file
    const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const files = e.currentTarget.files;
        if (!files) return;

        const newImages: ImageData[] = [];

        for (let i = 0; i < files.length; i++) {
            if (images.length + newImages.length >= MAX_IMAGES) {
                showMessage('error', `Tối đa ${MAX_IMAGES} ảnh`);
                break;
            }

            const file = files[i];
            const preview = URL.createObjectURL(file);

            newImages.push({
                id: `new-${Date.now()}-${i}`,
                file,
                url: '',
                link: '',
                preview,
            });
        }

        setImages([...images, ...newImages]);
        if (fileInputRef.current) fileInputRef.current.value = '';
    };

    // Cập nhật link cho ảnh
    const updateImageLink = (id: string, link: string) => {
        setImages(images.map(img =>
            img.id === id ? { ...img, link } : img
        ));
    };

    // Xóa ảnh
    const deleteImage = (id: string) => {
        setImages(images.filter(img => img.id !== id));
    };

    // Upload ảnh lên Cloudinary (via backend)
    const uploadToCloudinary = async (file: File): Promise<string> => {
        try {
            const formData = new FormData();
            formData.append('file', file);

            console.log('Uploading to backend:', file.name);

            const response = await fetch('/api/admin/upload-image', {
                method: 'POST',
                body: formData,
            });

            const data = await response.json();
            console.log('Upload response status:', response.status, 'data:', data);

            if (!response.ok) {
                console.error('Upload error response:', data);
                throw new Error(data.error || `Upload failed with status ${response.status}`);
            }

            console.log('Upload success:', data.secure_url);
            return data.secure_url;
        } catch (error) {
            console.error('Upload error:', error);
            throw error;
        }
    };

    // Upload ảnh lên Cloudinary
    const handleSave = async () => {
        try {
            setLoading(true);

            console.log('Starting upload, images count:', images.length);

            // Upload ảnh chưa có URL
            const processedImages: ImageData[] = await Promise.all(
                images.map(async (img) => {
                    let url = img.url;

                    if (img.file && !url) {
                        console.log('Uploading new image:', img.file.name);
                        url = await uploadToCloudinary(img.file);
                        console.log('Got URL from Cloudinary:', url);
                    }

                    return {
                        id: img.id,
                        url,
                        link: img.link,
                        preview: url || img.preview, // Use URL as preview if available
                    };
                })
            );

            console.log('Processed images:', processedImages);

            // Update state with uploaded images
            setImages(processedImages.map(img => ({
                ...img,
                file: undefined, // Remove file after upload
            })));

            // Gọi callback nếu có
            if (onSave) {
                console.log('Using custom onSave callback');
                await onSave(processedImages);
            } else if (productId) {
                // Nếu có productId, lưu vào database
                console.log('Calling API with:', { productId, images: processedImages });
                const response = await fetch('/api/admin/product-images', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                        productId,
                        images: processedImages,
                    }),
                });

                const data = await response.json();
                console.log('API response:', data);

                if (!response.ok) {
                    throw new Error(data.error || data.details || 'Lưu thất bại');
                }
            }
            // Nếu không có productId và không có onSave, chỉ upload lên Cloudinary

            showMessage('success', 'Upload ảnh thành công!');
        } catch (error) {
            console.error('Save error:', error);
            showMessage('error', error instanceof Error ? error.message : 'Lỗi khi upload');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="w-full max-w-4xl mx-auto p-6 bg-white rounded-lg shadow-lg">
            <h2 className="text-2xl font-bold mb-6 text-gray-800">Quản lý ảnh sản phẩm</h2>

            {/* Upload Area */}
            <div className="mb-8">
                <label className="block text-sm font-medium text-gray-700 mb-3">
                    Thêm ảnh (Tối đa {MAX_IMAGES})
                </label>
                <div
                    className="border-2 border-dashed border-blue-300 rounded-lg p-8 text-center cursor-pointer hover:border-blue-500 hover:bg-blue-50 transition-all"
                    onClick={() => fileInputRef.current?.click()}
                >
                    <Upload className="w-10 h-10 mx-auto text-blue-500 mb-2" />
                    <p className="text-gray-600">
                        Click để chọn ảnh hoặc kéo thả ảnh vào đây
                    </p>
                    <p className="text-xs text-gray-500 mt-2">
                        Hỗ trợ: JPG, PNG, GIF (Tối đa {MAX_IMAGES - images.length} ảnh)
                    </p>
                </div>
                <input
                    ref={fileInputRef}
                    type="file"
                    multiple
                    accept="image/*"
                    onChange={handleFileSelect}
                    className="hidden"
                    disabled={images.length >= MAX_IMAGES}
                />
            </div>

            {/* Images Grid */}
            <div className="mb-8">
                <h3 className="text-lg font-semibold mb-4 text-gray-800">
                    Ảnh ({images.length}/{MAX_IMAGES})
                </h3>

                {images.length === 0 ? (
                    <div className="text-center py-8 text-gray-500">
                        Chưa có ảnh nào. Hãy thêm ảnh để bắt đầu.
                    </div>
                ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                        {images.map((image, index) => (
                            <div key={image.id} className="border border-gray-200 rounded-lg overflow-hidden shadow-md hover:shadow-lg transition-shadow">
                                {/* Image Preview */}
                                <div className="relative w-full h-48 bg-gray-100">
                                    {image.preview && (
                                        <Image
                                            src={image.preview}
                                            alt={`Preview ${index + 1}`}
                                            fill
                                            className="object-cover"
                                        />
                                    )}
                                    <div className="absolute top-2 right-2 bg-blue-500 text-white px-2 py-1 rounded text-xs font-semibold">
                                        #{index + 1}
                                    </div>
                                </div>

                                {/* Content */}
                                <div className="p-4">
                                    {/* Link Input */}
                                    <div className="mb-4">
                                        <label className="block text-sm font-medium text-gray-700 mb-2">
                                            Link (URL)
                                        </label>
                                        <input
                                            type="text"
                                            placeholder="https://example.com"
                                            value={image.link}
                                            onChange={(e) => updateImageLink(image.id!, e.target.value)}
                                            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm"
                                        />
                                    </div>

                                    {/* Status */}
                                    <div className="mb-4 p-3 bg-blue-50 rounded-lg text-xs text-blue-700">
                                        {image.url ? (
                                            <div>
                                                <p className="font-semibold mb-2">✅ Đã upload</p>
                                                <p className="break-all text-blue-600 cursor-pointer hover:underline" title="Click để copy" onClick={() => {
                                                    navigator.clipboard.writeText(image.url);
                                                    showMessage('success', 'Đã copy URL!');
                                                }}>
                                                    {image.url}
                                                </p>
                                            </div>
                                        ) : image.file ? (
                                            <p>📤 Chờ upload</p>
                                        ) : (
                                            <p>✅ Đã lưu</p>
                                        )}
                                        {image.link && <p className="mt-2">🔗 Link: {image.link}</p>}
                                    </div>

                                    {/* Actions */}
                                    <div className="flex gap-2">
                                        <button
                                            onClick={() => deleteImage(image.id!)}
                                            className="flex-1 flex items-center justify-center gap-2 px-3 py-2 bg-red-500 text-white rounded-lg hover:bg-red-600 transition-colors text-sm font-medium"
                                        >
                                            <X className="w-4 h-4" />
                                            Xóa
                                        </button>
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </div>

            {/* Action Buttons */}
            <div className="flex gap-3">
                <button
                    onClick={handleSave}
                    disabled={images.length === 0 || loading}
                    className="flex-1 flex items-center justify-center gap-2 px-4 py-3 bg-green-500 text-white rounded-lg hover:bg-green-600 disabled:bg-gray-400 transition-colors font-semibold"
                >
                    {loading ? (
                        <>
                            <Loader className="w-5 h-5 animate-spin" />
                            Đang lưu...
                        </>
                    ) : (
                        <>
                            <Save className="w-5 h-5" />
                            Lưu ảnh
                        </>
                    )}
                </button>
                <button
                    onClick={() => {
                        setImages([]);
                        if (typeof window !== 'undefined') {
                            localStorage.removeItem(storageKey);
                        }
                    }}
                    disabled={images.length === 0 || loading}
                    className="flex items-center justify-center gap-2 px-4 py-3 bg-gray-300 text-gray-700 rounded-lg hover:bg-gray-400 disabled:bg-gray-200 transition-colors font-semibold"
                >
                    <X className="w-5 h-5" />
                    Xóa tất cả
                </button>
            </div>

            {/* Messages */}
            {message && (
                <div
                    className={`mt-6 p-4 rounded-lg flex items-center gap-3 ${message.type === 'success'
                        ? 'bg-green-100 text-green-800 border border-green-300'
                        : 'bg-red-100 text-red-800 border border-red-300'
                        }`}
                >
                    {message.type === 'success' ? '✅' : '❌'}
                    <span>{message.text}</span>
                </div>
            )}
        </div>
    );
}

export default ImageProduct;