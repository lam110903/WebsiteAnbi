"use client";
import React from 'react';
import { useRouter } from 'next/navigation';

const CategoryPage = ({ params }: { params: { slug: string } }) => {
    // You can fetch data based on params.slug here
    return (
        <div className="max-w-2xl mx-auto py-10">
            <h1 className="text-2xl font-bold mb-4">Danh mục: {decodeURIComponent(params.slug)}</h1>
            {/* TODO: Hiển thị sản phẩm thuộc danh mục này */}
            <p>Đây là trang danh mục cho: <b>{decodeURIComponent(params.slug)}</b></p>
        </div>
    );
};

export default CategoryPage;
