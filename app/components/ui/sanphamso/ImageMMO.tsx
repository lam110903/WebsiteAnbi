'use client';
import React, { useEffect, useState } from 'react';
import { optimizeCloudinaryUrl } from '@/lib/htmlSanitizer';

type ImageItem = {
    _id?: string;
    imageUrl?: string;
    title?: string;
    link?: string;
    alt?: string;
    slotIndex?: number;
};

function ImageMMO() {
    const [images, setImages] = useState<ImageItem[]>([]);

    useEffect(() => {
        let mounted = true;

        async function load() {
            try {
                const res = await fetch('/api/image-mmo');
                const json = await res.json();
                const items = Array.isArray(json)
                    ? json
                    : Array.isArray(json?.data)
                        ? json.data
                        : Array.isArray(json?.items)
                            ? json.items
                            : [];
                if (mounted) setImages(items as ImageItem[]);
            } catch (e) {
                // ignore
            }
        }

        load();
        return () => {
            mounted = false;
        };
    }, []);

    return (
        <div className="w-full mb-8">
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                {images.map((image, index) => (
                    <div
                        key={image._id ?? index}
                        className="rounded-lg overflow-hidden bg-white shadow-md hover:shadow-lg transition-shadow duration-300 flex flex-col"
                    >
                        {image.link ? (
                            <a href={image.link} target="_blank" rel="noreferrer">
                                <img
                                    src={optimizeCloudinaryUrl(image.imageUrl ?? '/images/placeholder.png')}
                                    alt={image.title ?? image.alt ?? 'Image'}
                                    className="w-full object-contain"
                                    loading="lazy"
                                    decoding="async"
                                />
                            </a>
                        ) : (
                            <img
                                src={optimizeCloudinaryUrl(image.imageUrl ?? '/images/placeholder.png')}
                                alt={image.title ?? image.alt ?? 'Image'}
                                className="w-full object-contain"
                                loading="lazy"
                                decoding="async"
                            />
                        )}

                        {image.title && (
                            <div className="py-2 px-3 bg-white">
                                <span className="text-gray-900 font-semibold text-sm text-center block truncate">
                                    {image.title}
                                </span>
                            </div>
                        )}
                    </div>
                ))}
            </div>
        </div>
    );
}

export default ImageMMO;