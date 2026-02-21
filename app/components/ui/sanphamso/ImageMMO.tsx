'use client';
import React, { useEffect, useState } from 'react';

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
                        className="relative rounded-lg overflow-hidden bg-gray-200 shadow-md hover:shadow-lg transition-shadow duration-300 group"
                    >
                        {image.link ? (
                            <a href={image.link} target="_blank" rel="noreferrer">
                                <img
                                    src={image.imageUrl ?? '/images/placeholder.png'}
                                    alt={image.title ?? image.alt ?? 'Image'}
                                    className="w-full h-48 object-cover group-hover:scale-105 transition-transform duration-300"
                                />
                            </a>
                        ) : (
                            <img
                                src={image.imageUrl ?? '/images/placeholder.png'}
                                alt={image.title ?? image.alt ?? 'Image'}
                                className="w-full h-48 object-cover group-hover:scale-105 transition-transform duration-300"
                            />
                        )}

                        {image.title && (
                            <div className="absolute left-0 right-0 bottom-0 bg-white/90 py-2 px-3 transition-all duration-300 opacity-0 translate-y-2 group-hover:opacity-100 group-hover:translate-y-0 pointer-events-none group-hover:pointer-events-auto">
                                <span className="text-gray-900 font-semibold text-lg text-center block truncate">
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