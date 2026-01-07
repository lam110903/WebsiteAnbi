"use client";

import React, { useState, useEffect } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { Cpu } from 'lucide-react';

interface Category {
    _id: string;
    name: string;
    image?: string;
}

export default function CategorySection() {
    const [categories, setCategories] = useState<Category[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        fetch("/api/admin/category")
            .then(res => res.json())
            .then(data => {
                setCategories(data.categories || []);
                setLoading(false);
            })
            .catch(() => setLoading(false));
    }, []);

    if (loading) {
        return (
            <section className="py-12 bg-white">
                <div className="container mx-auto px-4">
                    <div className="text-center">
                        <div className="inline-block h-8 w-8 animate-spin rounded-full border-4 border-solid border-orange-500 border-r-transparent"></div>
                    </div>
                </div>
            </section>
        );
    }

    return (
        <section className="py-12 bg-gray-50">
            <div className="container mx-auto px-4">
                {/* Header */}
                <div className="mb-8">
                    <h2 className="text-2xl md:text-3xl font-bold text-gray-900">
                        Linh kiện máy tính <span className="text-orange-500">&</span> Công nghệ
                    </h2>
                    <p className="text-gray-600 mt-2">Khám phá sản phẩm theo danh mục</p>
                </div>

                {/* Category Grid */}
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-4">
                    {categories.map((category) => (
                        <Link
                            key={category._id}
                            href={`/product?category=${category._id}`}
                            className="group bg-white rounded-2xl p-6 shadow-sm hover:shadow-xl transition-all duration-300 flex flex-col items-center justify-center gap-4 border border-gray-100 hover:border-orange-200"
                        >
                            {/* Icon/Image Container */}
                            <div className="w-16 h-16 flex items-center justify-center rounded-xl bg-gradient-to-br from-orange-50 to-orange-100 group-hover:from-orange-100 group-hover:to-orange-200 transition-all duration-300">
                                {category.image ? (
                                    <div className="w-12 h-12 relative">
                                        <Image 
                                            src={category.image} 
                                            alt={category.name}
                                            fill
                                            className="object-contain"
                                        />
                                    </div>
                                ) : (
                                    <Cpu size={32} className="text-orange-500" />
                                )}
                            </div>

                            {/* Category Name */}
                            <h3 className="text-sm font-bold text-gray-900 text-center group-hover:text-orange-600 transition-colors">
                                {category.name}
                            </h3>
                        </Link>
                    ))}
                </div>
            </div>
        </section>
    );
}
