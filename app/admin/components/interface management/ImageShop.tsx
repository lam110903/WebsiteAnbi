'use client';
import React, { useState, useEffect } from 'react';
import Image from 'next/image';
import { getShopImages, ShopImage, uploadShopImage } from '@/lib/shopImageService';

interface SelectedImage {
    imageId: string;
    link: string;
    displayOrder: number;
}

function ImageShop() {
    const [images, setImages] = useState<ShopImage[]>([]);
    const [loading, setLoading] = useState(false);
    const [selectedImages, setSelectedImages] = useState<SelectedImage[]>([]);
    const [success, setSuccess] = useState<string>('');
    const [showImageModal, setShowImageModal] = useState(false);
    const [uploadingFile, setUploadingFile] = useState<File | null>(null);
    const [uploadingFileName, setUploadingFileName] = useState<string>('');

    useEffect(() => {
        fetchImages();
        loadSelectedImages();
    }, []);

    const fetchImages = async () => {
        setLoading(true);
        const result = await getShopImages();
        if (result.success && result.data) {
            setImages(result.data);
        }
        setLoading(false);
    };

    const handleSelectImage = (imageId: string) => {
        const exists = selectedImages.find(img => img.imageId === imageId);
        if (exists) {
            setSelectedImages(selectedImages.filter(img => img.imageId !== imageId));
        } else {
            setSelectedImages([...selectedImages, {
                imageId,
                link: '',
                displayOrder: selectedImages.length
            }]);
        }
    };

    const handleLinkChange = (imageId: string, link: string) => {
        setSelectedImages(selectedImages.map(img =>
            img.imageId === imageId ? { ...img, link } : img
        ));
    };

    const handleOrderChange = (imageId: string, order: number) => {
        setSelectedImages(selectedImages.map(img =>
            img.imageId === imageId ? { ...img, displayOrder: order } : img
        ));
    };

    const handleSave = async () => {
        try {
            setLoading(true);
            console.log('Saving selected images:', selectedImages);
            const response = await fetch('/api/selected-shop-images', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ selectedImages }),
            });

            console.log('Save response status:', response.status);
            const result = await response.json();
            console.log('Save result:', result);

            if (result.success) {
                setSuccess(`✅ Đã lưu ${selectedImages.length} ảnh và thứ tự hiển thị thành công`);
                setTimeout(() => setSuccess(''), 3000);
            } else {
                setSuccess(`❌ Lỗi: ${result.error || 'Không rõ lỗi'}`);
            }
        } catch (error) {
            setSuccess('❌ Lỗi khi lưu dữ liệu: ' + String(error));
            console.error('Save error:', error);
        } finally {
            setLoading(false);
        }
    };

    const loadSelectedImages = async () => {
        try {
            const response = await fetch('/api/selected-shop-images');
            const result = await response.json();
            console.log('Loaded selected images:', result);

            if (response.ok && result.success && Array.isArray(result.data)) {
                setSelectedImages(result.data);
                console.log('Successfully set selected images:', result.data);
            } else {
                console.warn('No selected images found or invalid response');
                setSelectedImages([]);
            }
        } catch (error) {
            console.error('Lỗi khi tải ảnh đã chọn:', error);
            setSelectedImages([]);
        }
    };

    const isImageSelected = (imageId: string) => {
        return selectedImages.some(img => img.imageId === imageId);
    };

    const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (file) {
            setUploadingFile(file);
            setUploadingFileName(file.name.replace(/\.[^/.]+$/, ''));
        }
    };

    const handleUploadImage = async () => {
        if (!uploadingFile || !uploadingFileName.trim()) {
            alert('Vui lòng chọn ảnh và nhập tên');
            return;
        }

        setLoading(true);
        const result = await uploadShopImage(
            uploadingFile,
            uploadingFileName,
            '',
            '',
            0
        );

        if (result.success) {
            setSuccess('✅ Ảnh mới đã được thêm thành công');
            fetchImages();
            setUploadingFile(null);
            setUploadingFileName('');

            setTimeout(() => {
                if (result.data && result.data._id) {
                    setSelectedImages([...selectedImages, {
                        imageId: result.data._id,
                        link: '',
                        displayOrder: selectedImages.length
                    }]);
                }
            }, 500);
        } else {
            setSuccess(`❌ ${result.error || 'Lỗi khi tải ảnh lên'}`);
            console.error('Upload error:', result.details);
        }
        setLoading(false);
    };

    return (
        <div className="container mx-auto p-6 max-w-7xl">
            <h1 className="text-3xl font-bold mb-8 text-gray-800">📷 Chọn Ảnh &amp; Gắn Link</h1>

            {success && (
                <div className="bg-green-100 border border-green-400 text-green-700 px-4 py-3 rounded mb-4">
                    {success}
                </div>
            )}

            <div className="bg-white rounded-lg shadow-md p-6 mb-8">
                <div className="flex items-center justify-between mb-4">
                    <h2 className="text-xl font-semibold text-gray-700">🎯 Chọn Ảnh</h2>
                    <button
                        onClick={() => setShowImageModal(true)}
                        className="bg-blue-500 hover:bg-blue-600 text-white font-medium py-2 px-4 rounded-md transition"
                    >
                        ➕ Thêm Ảnh
                    </button>
                </div>

                <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-4">
                    <h3 className="text-sm font-semibold text-blue-900 mb-3">📤 Tải Ảnh Mới Lên</h3>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                        <div>
                            <label className="block text-xs font-medium text-gray-700 mb-1">Chọn Ảnh</label>
                            <input
                                type="file"
                                accept="image/*"
                                onChange={handleFileChange}
                                disabled={loading}
                                className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                            />
                        </div>
                        <div>
                            <label className="block text-xs font-medium text-gray-700 mb-1">Tên Ảnh</label>
                            <input
                                type="text"
                                value={uploadingFileName}
                                onChange={(e) => setUploadingFileName(e.target.value)}
                                placeholder="Nhập tên ảnh"
                                disabled={loading}
                                className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                            />
                        </div>
                        <div className="flex items-end">
                            <button
                                onClick={handleUploadImage}
                                disabled={loading || !uploadingFile}
                                className="w-full bg-green-500 hover:bg-green-600 disabled:bg-gray-400 text-white font-medium py-2 rounded-md transition text-sm"
                            >
                                {loading ? '⏳ Đang tải...' : '📤 Tải Lên'}
                            </button>
                        </div>
                    </div>
                </div>

                {selectedImages.length === 0 ? (
                    <p className="text-gray-600 py-4">Chưa chọn ảnh nào. Nhấn &quot;Thêm Ảnh&quot; để bắt đầu.</p>
                ) : (
                    <div className="flex flex-wrap gap-3">
                        {selectedImages.map(selected => {
                            const image = images.find(img => img._id === selected.imageId);
                            return (
                                <div key={selected.imageId} className="relative">
                                    <div className="relative h-20 w-20 rounded-md overflow-hidden border-2 border-blue-500 shadow-md">
                                        {image && (
                                            <Image
                                                src={image.imageUrl}
                                                alt={image.name}
                                                fill
                                                className="object-cover"
                                            />
                                        )}
                                    </div>
                                    <button
                                        onClick={() => handleSelectImage(selected.imageId)}
                                        className="absolute -top-2 -right-2 bg-red-500 hover:bg-red-600 text-white rounded-full w-6 h-6 flex items-center justify-center text-xs font-bold"
                                    >
                                        ✕
                                    </button>
                                </div>
                            );
                        })}
                    </div>
                )}
            </div>

            {showImageModal && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-50">
                    <div className="bg-white rounded-lg shadow-xl p-6 max-w-4xl max-h-[80vh] w-full mx-4 overflow-y-auto">
                        <div className="flex items-center justify-between mb-4">
                            <h2 className="text-2xl font-semibold text-gray-800">📚 Thư Viện Ảnh ({images.length})</h2>
                            <button
                                onClick={() => setShowImageModal(false)}
                                className="bg-gray-400 hover:bg-gray-500 text-white font-bold py-2 px-4 rounded-md"
                            >
                                ✕ Đóng
                            </button>
                        </div>

                        {loading ? (
                            <p className="text-center text-gray-600 py-8">⏳ Đang tải...</p>
                        ) : images.length === 0 ? (
                            <p className="text-center text-gray-600 py-8">Không có ảnh nào</p>
                        ) : (
                            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
                                {images.map(image => (
                                    <div
                                        key={image._id}
                                        onClick={() => handleSelectImage(image._id || '')}
                                        className={`cursor-pointer border-2 rounded-lg overflow-hidden transition-all ${isImageSelected(image._id || '')
                                            ? 'border-blue-500 shadow-lg ring-2 ring-blue-300 bg-blue-50'
                                            : 'border-gray-200 shadow-md hover:shadow-lg'
                                            }`}
                                    >
                                        <div className="relative bg-gray-100 h-40 w-full">
                                            <Image
                                                src={image.imageUrl}
                                                alt={image.name}
                                                fill
                                                className="object-cover"
                                            />
                                        </div>
                                        <div className="p-3">
                                            <h3 className="font-semibold text-sm text-gray-800 truncate">{image.name}</h3>
                                            {isImageSelected(image._id || '') && (
                                                <div className="mt-2 text-blue-600 text-sm font-bold flex items-center gap-1">
                                                    ✓ Đã chọn
                                                </div>
                                            )}
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}

                        <div className="flex gap-2 mt-6">
                            <button
                                onClick={() => setShowImageModal(false)}
                                className="flex-1 bg-green-500 hover:bg-green-600 text-white font-bold py-2 px-4 rounded-md"
                            >
                                ✓ Xong ({selectedImages.length} ảnh)
                            </button>
                            <button
                                onClick={() => setShowImageModal(false)}
                                className="flex-1 bg-gray-400 hover:bg-gray-500 text-white font-bold py-2 px-4 rounded-md"
                            >
                                ✕ Hủy
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {selectedImages.length > 0 && (
                <div className="bg-white rounded-lg shadow-md p-6 mb-8">
                    <h2 className="text-xl font-semibold mb-4 text-gray-700">
                        ⚙️ Cấu Hình Ảnh Đã Chọn ({selectedImages.length})
                    </h2>

                    <div className="space-y-6">
                        {selectedImages.map((selectedImg) => {
                            const image = images.find(img => img._id === selectedImg.imageId);
                            if (!image) return null;

                            return (
                                <div key={selectedImg.imageId} className="border border-gray-200 rounded-lg p-4">
                                    <div className="grid grid-cols-1 md:grid-cols-4 gap-4 items-end">
                                        <div className="md:col-span-1">
                                            <div className="relative h-32 w-full">
                                                <Image
                                                    src={image.imageUrl}
                                                    alt={image.name}
                                                    fill
                                                    className="object-cover rounded-md"
                                                />
                                            </div>
                                            <p className="text-sm font-medium text-gray-700 mt-2 truncate">{image.name}</p>
                                        </div>

                                        <div className="md:col-span-2">
                                            <label className="block text-sm font-medium text-gray-700 mb-1">
                                                Gắn Link (URL) 🔗
                                            </label>
                                            <input
                                                type="url"
                                                value={selectedImg.link}
                                                onChange={(e) => handleLinkChange(selectedImg.imageId, e.target.value)}
                                                placeholder="https://example.com"
                                                className="w-full px-4 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                                            />
                                        </div>

                                        <div>
                                            <label className="block text-sm font-medium text-gray-700 mb-1">
                                                Thứ Tự #️⃣
                                            </label>
                                            <input
                                                type="number"
                                                min="0"
                                                value={selectedImg.displayOrder}
                                                onChange={(e) => handleOrderChange(selectedImg.imageId, parseInt(e.target.value))}
                                                className="w-full px-4 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                                            />
                                        </div>

                                        <div>
                                            <button
                                                onClick={() => handleSelectImage(selectedImg.imageId)}
                                                className="w-full bg-red-500 hover:bg-red-600 text-white font-medium py-2 rounded-md transition text-sm"
                                            >
                                                ✕ Bỏ Chọn
                                            </button>
                                        </div>
                                    </div>
                                </div>
                            );
                        })}
                    </div>

                    <div className="mt-6">
                        <button
                            onClick={handleSave}
                            className="w-full bg-blue-500 hover:bg-blue-600 text-white font-bold py-3 rounded-md transition text-lg"
                        >
                            💾 Lưu Cấu Hình ({selectedImages.length} ảnh)
                        </button>
                    </div>
                </div>
            )}
        </div>
    );
}

export default ImageShop;