const CategoryPage = async ({ params }: { params: Promise<{ slug: string }> }) => {
    const { slug } = await params;

    return (
        <div className="max-w-2xl mx-auto py-10">
            <h1 className="text-2xl font-bold mb-4">Danh mục: {decodeURIComponent(slug)}</h1>
            {/* TODO: Hiển thị sản phẩm thuộc danh mục này */}
            <p>Đây là trang danh mục cho: <b>{decodeURIComponent(slug)}</b></p>
        </div>
    );
};

export default CategoryPage;
