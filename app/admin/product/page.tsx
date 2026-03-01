"use client";
import React, { useState } from 'react';
import Image from 'next/image';
import ListProduct from '../components/product/listproduct';
import {
    Plus,
    Tag,
    Factory,
    Search,
    Edit,
    Trash2,
    Star,
    Image as ImageIcon,
    X,
    UploadCloud,
    Check,
    Minimize2,
    Maximize2
} from 'lucide-react';

// --- Khai báo kiểu dữ liệu giả lập ---
type Product = {
    id: number;
    image: string;
    name: string;
    originalPrice: number;
    sellingPrice: number;
    isDiscount: boolean;
    stock: number;
    category: string;
    sold: number;
    rating: number;
};

type Manufacturer = {
    _id: string;
    name: string;
    country: string;
    image?: string;
};

type Category = {
    _id: string;
    name: string;
    image?: string;
    // productCount?: number;
};

// Dữ liệu giả lập
const mockProducts: Product[] = [
    {
        id: 1,
        image: '/placeholder-laptop.jpg',
        name: 'Laptop Gaming XYZ 2024',
        originalPrice: 30000000,
        sellingPrice: 28990000,
        isDiscount: true,
        stock: 50,
        category: 'Laptop',
        sold: 25,
        rating: 4.8
    },
    {
        id: 2,
        image: '/placeholder-phone.jpg',
        name: 'Điện thoại Smart M1 Pro',
        originalPrice: 15000000,
        sellingPrice: 15000000,
        isDiscount: false,
        stock: 120,
        category: 'Điện thoại',
        sold: 80,
        rating: 4.5
    },
];
const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(amount);
};
interface ManufacturerModalProps {
    open: boolean;
    onClose: () => void;
}
const ManufacturerModal: React.FC<ManufacturerModalProps> = ({ open, onClose }) => {
    const [manufacturers, setManufacturers] = useState<Manufacturer[]>([]);
    const [currentPage, setCurrentPage] = useState(1);
    const itemsPerPage = 4;
    const [name, setName] = useState("");
    const [country, setCountry] = useState("");
    const [image, setImage] = useState("");
    const [loading, setLoading] = useState(false);
    const [uploading, setUploading] = useState(false);
    const [editId, setEditId] = useState<string | null>(null);
    const [editName, setEditName] = useState("");
    const [editCountry, setEditCountry] = useState("");
    const [editImage, setEditImage] = useState("");
    const [editUploading, setEditUploading] = useState(false);

    React.useEffect(() => {
        if (open) {
            fetch("/api/admin/manufacturer")
                .then(res => res.json())
                .then(data => setManufacturers(data.manufacturers || []));
            setCurrentPage(1);
        }
    }, [open]);

    if (!open) return null;

    const handleImageUpload = async (file: File, isEdit: boolean = false) => {
        if (!file) return;

        const reader = new FileReader();
        reader.readAsDataURL(file);

        reader.onloadend = async () => {
            const base64String = reader.result as string;

            if (isEdit) {
                setEditUploading(true);
            } else {
                setUploading(true);
            }

            try {
                const res = await fetch('/api/upload-image', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ image: base64String, folder: 'manufacturers' })
                });

                const data = await res.json();

                if (data.success) {
                    if (isEdit) {
                        setEditImage(data.url);
                    } else {
                        setImage(data.url);
                    }
                } else {
                    alert('Lỗi upload ảnh!');
                }
            } catch (error) {
                alert('Lỗi upload ảnh!');
            } finally {
                if (isEdit) {
                    setEditUploading(false);
                } else {
                    setUploading(false);
                }
            }
        };
    };

    const handleAdd = async () => {
        if (!name || !country) return alert("Nhập đầy đủ tên và quốc gia!");
        setLoading(true);
        const res = await fetch("/api/admin/manufacturer", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ name, country, image })
        });
        const data = await res.json();
        setLoading(false);
        if (data.success) {
            setManufacturers(prev => [...prev, data.manufacturer]);
            setName("");
            setCountry("");
            setImage("");
        } else {
            alert(data.error || "Lỗi thêm hãng sản xuất!");
        }
    };

    const handleEdit = (man: Manufacturer) => {
        setEditId(man._id);
        setEditName(man.name);
        setEditCountry(man.country);
        setEditImage(man.image || "");
    };

    const handleEditSave = async () => {
        if (!editId || !editName || !editCountry) return;
        setLoading(true);
        const res = await fetch("/api/admin/manufacturer", {
            method: "PUT",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ id: editId, name: editName, country: editCountry, image: editImage })
        });
        const data = await res.json();
        setLoading(false);
        if (data.success) {
            setManufacturers(prev => prev.map(m => m._id === editId ? data.manufacturer : m));
            setEditId(null);
            setEditName("");
            setEditCountry("");
            setEditImage("");
        } else {
            alert(data.error || "Lỗi cập nhật hãng!");
        }
    };

    const handleDelete = async (id: string) => {
        if (!window.confirm("Bạn có chắc muốn xóa hãng này?")) return;
        setLoading(true);
        const res = await fetch("/api/admin/manufacturer", {
            method: "DELETE",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ id })
        });
        const data = await res.json();
        setLoading(false);
        if (data.success) {
            setManufacturers(prev => prev.filter(m => m._id !== id));
        } else {
            alert(data.error || "Lỗi xóa hãng!");
        }
    };
    return (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-black bg-opacity-50 flex justify-center items-center p-4">
            <div className="bg-white rounded-xl shadow-2xl w-full max-w-2xl p-6 relative animate-scale-in">

                {/* Header Modal */}
                <div className="flex justify-between items-center border-b pb-4 mb-4">
                    <h3 className="text-2xl font-bold text-gray-800 flex items-center gap-2">
                        <Factory size={24} className="text-blue-600" /> Quản Lý Hãng Sản Xuất
                    </h3>
                    <button onClick={onClose} className="text-gray-400 hover:text-gray-700 transition">
                        <X size={24} />
                    </button>
                </div>

                {/* Body Modal (Bảng Hãng SX) */}
                <div className="space-y-4">
                    <div className="space-y-3 mb-4">
                        <div className="flex gap-2">
                            <input
                                type="text"
                                value={name}
                                onChange={e => setName(e.target.value)}
                                placeholder="Tên hãng sản xuất"
                                className="border p-2 rounded-lg flex-1"
                            />
                            <input
                                type="text"
                                value={country}
                                onChange={e => setCountry(e.target.value)}
                                placeholder="Quốc gia"
                                className="border p-2 rounded-lg flex-1"
                            />
                            <button
                                onClick={handleAdd}
                                disabled={loading}
                                className="flex items-center gap-1 px-4 py-2 text-sm font-bold text-white bg-green-500 rounded-lg hover:bg-green-600 transition"
                            >
                                <Plus size={18} /> {loading ? "Đang lưu..." : "Thêm Hãng Mới"}
                            </button>
                        </div>
                        <div className="space-y-2">
                            <div className="flex gap-2 items-center">
                                <input
                                    type="text"
                                    value={image}
                                    onChange={e => setImage(e.target.value)}
                                    placeholder="URL hình ảnh (hoặc chọn file)"
                                    className="border p-2 rounded-lg flex-1"
                                />
                                <label className="cursor-pointer px-4 py-2 bg-blue-500 text-white text-sm font-medium rounded-lg hover:bg-blue-600 transition flex items-center gap-2">
                                    <UploadCloud size={18} />
                                    {uploading ? "Đang tải..." : "Chọn ảnh"}
                                    <input
                                        type="file"
                                        accept="image/*"
                                        onChange={(e) => {
                                            const file = e.target.files?.[0];
                                            if (file) handleImageUpload(file, false);
                                        }}
                                        className="hidden"
                                        disabled={uploading}
                                    />
                                </label>
                                {image && (
                                    <div className="w-12 h-12 rounded-lg border-2 border-gray-300 overflow-hidden flex-shrink-0">
                                        <Image src={image} alt="Preview" width={48} height={48} className="w-full h-full object-cover" />
                                    </div>
                                )}
                            </div>
                            {uploading && (
                                <div className="flex items-center gap-2 text-sm text-blue-600">
                                    <div className="w-4 h-4 border-2 border-blue-600 border-t-transparent rounded-full animate-spin"></div>
                                    Đang upload ảnh lên Cloudinary...
                                </div>
                            )}
                        </div>
                    </div>

                    <div className="overflow-x-auto border rounded-lg">
                        <table className="min-w-full divide-y divide-gray-200">
                            <thead className="bg-gray-50">
                                <tr>
                                    <th className="px-6 py-3 text-left text-xs font-bold text-gray-600 uppercase w-16">ID</th>
                                    <th className="px-6 py-3 text-left text-xs font-bold text-gray-600 uppercase w-20">Hình ảnh</th>
                                    <th className="px-6 py-3 text-left text-xs font-bold text-gray-600 uppercase">Tên Hãng</th>
                                    <th className="px-6 py-3 text-left text-xs font-bold text-gray-600 uppercase">Quốc Gia</th>
                                    <th className="px-6 py-3 text-left text-xs font-bold text-gray-600 uppercase w-24">Hành Động</th>
                                </tr>
                            </thead>
                            <tbody className="bg-white divide-y divide-gray-100">
                                {(() => {
                                    const totalPages = Math.ceil(manufacturers.length / itemsPerPage) || 1;
                                    const indexOfLastItem = currentPage * itemsPerPage;
                                    const indexOfFirstItem = indexOfLastItem - itemsPerPage;
                                    const currentManufacturers = manufacturers.slice(indexOfFirstItem, indexOfLastItem);
                                    return currentManufacturers.map((man) => (
                                        <tr key={man._id}>
                                            <td className="px-6 py-4 text-sm font-medium text-gray-500">{man._id}</td>
                                            <td className="px-6 py-4">
                                                {editId === man._id ? (
                                                    <div className="space-y-2">
                                                        <input
                                                            value={editImage}
                                                            onChange={e => setEditImage(e.target.value)}
                                                            className="border p-1 rounded text-xs w-full"
                                                            placeholder="URL ảnh"
                                                        />
                                                        <label className="cursor-pointer inline-flex items-center gap-1 px-2 py-1 bg-blue-500 text-white text-xs rounded hover:bg-blue-600 transition">
                                                            <UploadCloud size={14} />
                                                            {editUploading ? "Đang tải..." : "Chọn ảnh"}
                                                            <input
                                                                type="file"
                                                                accept="image/*"
                                                                onChange={(e) => {
                                                                    const file = e.target.files?.[0];
                                                                    if (file) handleImageUpload(file, true);
                                                                }}
                                                                className="hidden"
                                                                disabled={editUploading}
                                                            />
                                                        </label>
                                                        {editImage && (
                                                            <div className="w-12 h-12 rounded-lg border overflow-hidden">
                                                                <Image src={editImage} alt="Preview" width={48} height={48} className="w-full h-full object-cover" />
                                                            </div>
                                                        )}
                                                    </div>
                                                ) : (
                                                    man.image ? (
                                                        <div className="w-12 h-12 rounded-lg border-2 border-gray-200 overflow-hidden">
                                                            <Image src={man.image} alt={man.name} width={48} height={48} className="w-full h-full object-cover" />
                                                        </div>
                                                    ) : (
                                                        <div className="w-12 h-12 rounded-lg border-2 border-dashed border-gray-300 flex items-center justify-center bg-gray-50">
                                                            <ImageIcon size={20} className="text-gray-400" />
                                                        </div>
                                                    )
                                                )}
                                            </td>
                                            <td className="px-6 py-4 text-sm font-semibold text-gray-900">
                                                {editId === man._id ? (
                                                    <input value={editName} onChange={e => setEditName(e.target.value)} className="border p-1 rounded" />
                                                ) : man.name}
                                            </td>
                                            <td className="px-6 py-4 text-sm text-gray-600">
                                                {editId === man._id ? (
                                                    <input value={editCountry} onChange={e => setEditCountry(e.target.value)} className="border p-1 rounded" />
                                                ) : man.country}
                                            </td>
                                            <td className="px-6 py-4 text-sm font-medium flex gap-2">
                                                {editId === man._id ? (
                                                    <>
                                                        <button onClick={handleEditSave} disabled={loading} className="text-green-600 hover:text-green-900 p-1 rounded-full hover:bg-green-50 transition"><Check size={16} /></button>
                                                        <button onClick={() => setEditId(null)} className="text-gray-400 hover:text-gray-700 p-1 rounded-full hover:bg-gray-100 transition"><X size={16} /></button>
                                                    </>
                                                ) : (
                                                    <>
                                                        <button onClick={() => handleEdit(man)} className="text-blue-600 hover:text-blue-900 p-1 rounded-full hover:bg-blue-50 transition"><Edit size={16} /></button>
                                                        <button onClick={() => handleDelete(man._id)} className="text-red-600 hover:text-red-900 p-1 rounded-full hover:bg-red-50 transition"><Trash2 size={16} /></button>
                                                    </>
                                                )}
                                            </td>
                                        </tr>
                                    ));
                                })()}
                            </tbody>
                        </table>
                    </div>

                    {/* Pagination for manufacturers */}
                    {manufacturers.length > itemsPerPage && (
                        <div className="flex items-center justify-between pt-4">
                            <div className="text-sm text-gray-600">
                                Hiển thị {(manufacturers.length === 0 ? 0 : (currentPage - 1) * itemsPerPage + 1)}-{Math.min(currentPage * itemsPerPage, manufacturers.length)} trong tổng {manufacturers.length} hãng
                            </div>
                            <div className="flex gap-2">
                                <button
                                    onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                                    disabled={currentPage === 1}
                                    className={`px-3 py-1 rounded-lg text-sm font-medium transition ${currentPage === 1
                                        ? 'bg-gray-100 text-gray-400 cursor-not-allowed'
                                        : 'bg-white border border-gray-300 text-gray-700 hover:bg-gray-50'
                                        }`}
                                >
                                    Trước
                                </button>
                                {[...Array(Math.ceil(manufacturers.length / itemsPerPage))].map((_, index) => (
                                    <button
                                        key={index}
                                        onClick={() => { setCurrentPage(index + 1); setEditId(null); }}
                                        className={`px-3 py-1 rounded-lg text-sm font-medium transition ${currentPage === index + 1
                                            ? 'bg-purple-600 text-white'
                                            : 'bg-white border border-gray-300 text-gray-700 hover:bg-gray-50'
                                            }`}
                                    >
                                        {index + 1}
                                    </button>
                                ))}
                                <button
                                    onClick={() => setCurrentPage(p => Math.min(Math.ceil(manufacturers.length / itemsPerPage), p + 1))}
                                    disabled={currentPage === Math.ceil(manufacturers.length / itemsPerPage)}
                                    className={`px-3 py-1 rounded-lg text-sm font-medium transition ${currentPage === Math.ceil(manufacturers.length / itemsPerPage)
                                        ? 'bg-gray-100 text-gray-400 cursor-not-allowed'
                                        : 'bg-white border border-gray-300 text-gray-700 hover:bg-gray-50'
                                        }`}
                                >
                                    Sau
                                </button>
                            </div>
                        </div>
                    )}
                </div>

                {/* Footer Modal */}
                <div className="flex justify-end pt-4 border-t mt-4">
                    <button onClick={onClose} className="px-6 py-2 bg-gray-200 text-gray-700 font-bold rounded-lg hover:bg-gray-300 transition">
                        Đóng
                    </button>
                </div>
            </div>
        </div>
    );
};
interface CategoryModalProps {
    open: boolean;
    onClose: () => void;
}
const CategoryModal: React.FC<CategoryModalProps> = ({ open, onClose }) => {
    const [categories, setCategories] = useState<Category[]>([]);
    const [name, setName] = useState("");
    const [image, setImage] = useState("");
    const [loading, setLoading] = useState(false);
    const [uploading, setUploading] = useState(false);
    const [editId, setEditId] = useState<string | null>(null);
    const [editName, setEditName] = useState("");
    const [editImage, setEditImage] = useState("");
    const [editUploading, setEditUploading] = useState(false);
    const [currentPage, setCurrentPage] = useState(1);
    const itemsPerPage = 4;

    React.useEffect(() => {
        if (open) {
            fetch("/api/admin/category")
                .then(res => res.json())
                .then(data => setCategories(data.categories || []));
            setCurrentPage(1);
        }
    }, [open]);

    if (!open) return null;

    // Pagination calculations
    const totalPages = Math.ceil(categories.length / itemsPerPage);
    const indexOfLastItem = currentPage * itemsPerPage;
    const indexOfFirstItem = indexOfLastItem - itemsPerPage;
    const currentCategories = categories.slice(indexOfFirstItem, indexOfLastItem);

    const handlePageChange = (pageNumber: number) => {
        setCurrentPage(pageNumber);
        setEditId(null); // Close any open edit
    };

    const handleImageUpload = async (file: File, isEdit: boolean = false) => {
        if (!file) return;

        const reader = new FileReader();
        reader.readAsDataURL(file);

        reader.onloadend = async () => {
            const base64String = reader.result as string;

            if (isEdit) {
                setEditUploading(true);
            } else {
                setUploading(true);
            }

            try {
                const res = await fetch('/api/upload-image', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ image: base64String, folder: 'categories' })
                });

                const data = await res.json();

                if (data.success) {
                    if (isEdit) {
                        setEditImage(data.url);
                    } else {
                        setImage(data.url);
                    }
                } else {
                    alert('Lỗi upload ảnh!');
                }
            } catch (error) {
                alert('Lỗi upload ảnh!');
            } finally {
                if (isEdit) {
                    setEditUploading(false);
                } else {
                    setUploading(false);
                }
            }
        };
    };

    const handleAdd = async () => {
        if (!name) return alert("Nhập tên loại sản phẩm!");
        setLoading(true);
        const res = await fetch("/api/admin/category", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ name, image })
        });
        const data = await res.json();
        setLoading(false);
        if (data.success) {
            setCategories(prev => [...prev, data.category]);
            setName("");
            setImage("");
        } else {
            alert(data.error || "Lỗi thêm loại sản phẩm!");
        }
    };

    const handleEdit = (cat: Category) => {
        setEditId(cat._id);
        setEditName(cat.name);
        setEditImage(cat.image || "");
    };

    const handleEditSave = async () => {
        if (!editId || !editName) return;
        setLoading(true);
        const res = await fetch("/api/admin/category", {
            method: "PUT",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ id: editId, name: editName, image: editImage })
        });
        const data = await res.json();
        setLoading(false);
        if (data.success) {
            setCategories(prev => prev.map(c => c._id === editId ? data.category : c));
            setEditId(null);
            setEditName("");
            setEditImage("");
        } else {
            alert(data.error || "Lỗi cập nhật loại!");
        }
    };

    const handleDelete = async (id: string) => {
        if (!window.confirm("Bạn có chắc muốn xóa loại này?")) return;
        setLoading(true);
        const res = await fetch("/api/admin/category", {
            method: "DELETE",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ id })
        });
        const data = await res.json();
        setLoading(false);
        if (data.success) {
            setCategories(prev => prev.filter(c => c._id !== id));
        } else {
            alert(data.error || "Lỗi xóa loại!");
        }
    };

    return (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-black bg-opacity-50 flex justify-center items-center p-4">
            <div className="bg-white rounded-xl shadow-2xl w-full max-w-2xl p-6 relative animate-scale-in">

                {/* Header Modal */}
                <div className="flex justify-between items-center border-b pb-4 mb-4">
                    <h3 className="text-2xl font-bold text-gray-800 flex items-center gap-2">
                        <Tag size={24} className="text-purple-600" /> Quản Lý Loại Sản Phẩm
                    </h3>
                    <button onClick={onClose} className="text-gray-400 hover:text-gray-700 transition">
                        <X size={24} />
                    </button>
                </div>

                {/* Body Modal (Bảng Loại SP) */}
                <div className="space-y-4">
                    <div className="space-y-3 mb-4">
                        <div className="flex gap-2">
                            <input
                                type="text"
                                value={name}
                                onChange={e => setName(e.target.value)}
                                placeholder="Tên loại sản phẩm"
                                className="border p-2 rounded-lg flex-1"
                            />
                            <button
                                onClick={handleAdd}
                                disabled={loading}
                                className="flex items-center gap-1 px-4 py-2 text-sm font-bold text-white bg-green-500 rounded-lg hover:bg-green-600 transition"
                            >
                                <Plus size={18} /> {loading ? "Đang lưu..." : "Thêm Loại Mới"}
                            </button>
                        </div>
                        <div className="space-y-2">
                            <div className="flex gap-2 items-center">
                                <input
                                    type="text"
                                    value={image}
                                    onChange={e => setImage(e.target.value)}
                                    placeholder="URL hình ảnh (hoặc chọn file)"
                                    className="border p-2 rounded-lg flex-1"
                                />
                                <label className="cursor-pointer px-4 py-2 bg-blue-500 text-white text-sm font-medium rounded-lg hover:bg-blue-600 transition flex items-center gap-2">
                                    <UploadCloud size={18} />
                                    {uploading ? "Đang tải..." : "Chọn ảnh"}
                                    <input
                                        type="file"
                                        accept="image/*"
                                        onChange={(e) => {
                                            const file = e.target.files?.[0];
                                            if (file) handleImageUpload(file, false);
                                        }}
                                        className="hidden"
                                        disabled={uploading}
                                    />
                                </label>
                                {image && (
                                    <div className="w-12 h-12 rounded-lg border-2 border-gray-300 overflow-hidden flex-shrink-0">
                                        <Image src={image} alt="Preview" width={48} height={48} className="w-full h-full object-cover" />
                                    </div>
                                )}
                            </div>
                            {uploading && (
                                <div className="flex items-center gap-2 text-sm text-blue-600">
                                    <div className="w-4 h-4 border-2 border-blue-600 border-t-transparent rounded-full animate-spin"></div>
                                    Đang upload ảnh lên Cloudinary...
                                </div>
                            )}
                        </div>
                    </div>

                    <div className="overflow-x-auto border rounded-lg">
                        <table className="min-w-full divide-y divide-gray-200">
                            <thead className="bg-gray-50">
                                <tr>
                                    <th className="px-6 py-3 text-left text-xs font-bold text-gray-600 uppercase w-16">ID</th>
                                    <th className="px-6 py-3 text-left text-xs font-bold text-gray-600 uppercase w-20">Hình ảnh</th>
                                    <th className="px-6 py-3 text-left text-xs font-bold text-gray-600 uppercase">Tên Loại Sản Phẩm</th>
                                    <th className="px-6 py-3 text-left text-xs font-bold text-gray-600 uppercase">Số SP</th>
                                    <th className="px-6 py-3 text-left text-xs font-bold text-gray-600 uppercase w-24">Hành Động</th>
                                </tr>
                            </thead>
                            <tbody className="bg-white divide-y divide-gray-100">
                                {currentCategories.map((cat) => (
                                    <tr key={cat._id}>
                                        <td className="px-6 py-4 text-sm font-medium text-gray-500">{cat._id}</td>
                                        <td className="px-6 py-4">
                                            {editId === cat._id ? (
                                                <div className="space-y-2">
                                                    <input
                                                        value={editImage}
                                                        onChange={e => setEditImage(e.target.value)}
                                                        className="border p-1 rounded text-xs w-full"
                                                        placeholder="URL ảnh"
                                                    />
                                                    <label className="cursor-pointer inline-flex items-center gap-1 px-2 py-1 bg-blue-500 text-white text-xs rounded hover:bg-blue-600 transition">
                                                        <UploadCloud size={14} />
                                                        {editUploading ? "Đang tải..." : "Chọn ảnh"}
                                                        <input
                                                            type="file"
                                                            accept="image/*"
                                                            onChange={(e) => {
                                                                const file = e.target.files?.[0];
                                                                if (file) handleImageUpload(file, true);
                                                            }}
                                                            className="hidden"
                                                            disabled={editUploading}
                                                        />
                                                    </label>
                                                    {editImage && (
                                                        <div className="w-12 h-12 rounded-lg border overflow-hidden">
                                                            <Image src={editImage} alt="Preview" width={48} height={48} className="w-full h-full object-cover" />
                                                        </div>
                                                    )}
                                                </div>
                                            ) : (
                                                cat.image ? (
                                                    <div className="w-12 h-12 rounded-lg border-2 border-gray-200 overflow-hidden">
                                                        <Image src={cat.image} alt={cat.name} width={48} height={48} className="w-full h-full object-cover" />
                                                    </div>
                                                ) : (
                                                    <div className="w-12 h-12 rounded-lg border-2 border-dashed border-gray-300 flex items-center justify-center bg-gray-50">
                                                        <ImageIcon size={20} className="text-gray-400" />
                                                    </div>
                                                )
                                            )}
                                        </td>
                                        <td className="px-6 py-4 text-sm font-semibold text-gray-900">
                                            {editId === cat._id ? (
                                                <input value={editName} onChange={e => setEditName(e.target.value)} className="border p-1 rounded" />
                                            ) : cat.name}
                                        </td>
                                        <td className="px-6 py-4 text-sm text-center text-gray-600">
                                            <span className={`px-2 py-0.5 rounded-full text-xs font-medium bg-gray-100 text-gray-500`}>
                                                {/* productCount không còn, chỉ hiển thị nếu có */}
                                            </span>
                                        </td>
                                        <td className="px-6 py-4 text-sm font-medium flex gap-2">
                                            {editId === cat._id ? (
                                                <>
                                                    <button onClick={handleEditSave} disabled={loading} className="text-green-600 hover:text-green-900 p-1 rounded-full hover:bg-green-50 transition"><Check size={16} /></button>
                                                    <button onClick={() => setEditId(null)} className="text-gray-400 hover:text-gray-700 p-1 rounded-full hover:bg-gray-100 transition"><X size={16} /></button>
                                                </>
                                            ) : (
                                                <>
                                                    <button onClick={() => handleEdit(cat)} className="text-blue-600 hover:text-blue-900 p-1 rounded-full hover:bg-blue-50 transition"><Edit size={16} /></button>
                                                    <button onClick={() => handleDelete(cat._id)} className="text-red-600 hover:text-red-900 p-1 rounded-full hover:bg-red-50 transition"><Trash2 size={16} /></button>
                                                </>
                                            )}
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>

                    {/* Pagination */}
                    {totalPages > 1 && (
                        <div className="flex items-center justify-between pt-4">
                            <div className="text-sm text-gray-600">
                                Hiển thị {indexOfFirstItem + 1}-{Math.min(indexOfLastItem, categories.length)} trong tổng {categories.length} loại
                            </div>
                            <div className="flex gap-2">
                                <button
                                    onClick={() => handlePageChange(currentPage - 1)}
                                    disabled={currentPage === 1}
                                    className={`px-3 py-1 rounded-lg text-sm font-medium transition ${currentPage === 1
                                        ? 'bg-gray-100 text-gray-400 cursor-not-allowed'
                                        : 'bg-white border border-gray-300 text-gray-700 hover:bg-gray-50'
                                        }`}
                                >
                                    Trước
                                </button>
                                {[...Array(totalPages)].map((_, index) => (
                                    <button
                                        key={index + 1}
                                        onClick={() => handlePageChange(index + 1)}
                                        className={`px-3 py-1 rounded-lg text-sm font-medium transition ${currentPage === index + 1
                                            ? 'bg-purple-600 text-white'
                                            : 'bg-white border border-gray-300 text-gray-700 hover:bg-gray-50'
                                            }`}
                                    >
                                        {index + 1}
                                    </button>
                                ))}
                                <button
                                    onClick={() => handlePageChange(currentPage + 1)}
                                    disabled={currentPage === totalPages}
                                    className={`px-3 py-1 rounded-lg text-sm font-medium transition ${currentPage === totalPages
                                        ? 'bg-gray-100 text-gray-400 cursor-not-allowed'
                                        : 'bg-white border border-gray-300 text-gray-700 hover:bg-gray-50'
                                        }`}
                                >
                                    Sau
                                </button>
                            </div>
                        </div>
                    )}

                    <p className="text-xs text-gray-500 mt-2">Lưu ý: Chỉ có thể xóa Loại Sản Phẩm khi số lượng sản phẩm liên quan là 0.</p>
                </div>

                {/* Footer Modal */}
                <div className="flex justify-end pt-4 border-t mt-4">
                    <button onClick={onClose} className="px-6 py-2 bg-gray-200 text-gray-700 font-bold rounded-lg hover:bg-gray-300 transition">
                        Đóng
                    </button>
                </div>
            </div>
        </div>
    );
};
interface ProductModalProps {
    open: boolean;
    onClose: () => void;
    product?: Product | null; // Null khi thêm mới
}

const ProductModal: React.FC<ProductModalProps> = ({ open, onClose, product }) => {
    // Hooks phải luôn gọi đầu component
    const isEditing = !!product;
    const [name, setName] = useState(product?.name || '');
    const [description, setDescription] = useState('Mô tả chi tiết sản phẩm này...');
    const [images] = useState(Array(5).fill(null).map((_, i) => product && i === 0 ? product.image : null));
    const [isDiscount, setIsDiscount] = useState(product?.isDiscount || false);
    const [versions, setVersions] = useState<string[]>([]);
    const [newVersion, setNewVersion] = useState('');

    if (!open) return null;

    const handleAddVersion = () => {
        if (newVersion.trim() && !versions.includes(newVersion.trim())) {
            const newVer = newVersion.trim();
            setVersions([...versions, newVer]);
            setNewVersion('');
        }
    };

    const handleRemoveVersion = (versionToRemove: string) => {
        setVersions(versions.filter(v => v !== versionToRemove));
    };

    return (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-black bg-opacity-50 flex justify-center items-center p-4">
            <div className="bg-white rounded-xl shadow-2xl w-full max-w-4xl p-6 relative animate-scale-in">

                {/* Header Modal */}
                <div className="flex justify-between items-center border-b pb-4 mb-4">
                    <h3 className="text-2xl font-bold text-gray-800">
                        {isEditing ? `Chỉnh sửa: ${product!.name}` : 'Thêm Sản phẩm Mới'}
                    </h3>
                    <button onClick={onClose} className="text-gray-400 hover:text-gray-700 transition">
                        <X size={24} />
                    </button>
                </div>

                {/* Nội dung Modal (Form) */}
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                    {/* Cột 1: Hình ảnh & Mô tả */}
                    <div className="lg:col-span-2 space-y-4">
                        <h4 className="text-lg font-semibold text-blue-600 border-b pb-2">Hình ảnh & Mô tả</h4>

                        {/* Khu vực Hình ảnh */}
                        <div className="grid grid-cols-5 gap-3">
                            {images.map((imgUrl, index) => (
                                <div key={index} className="aspect-square bg-gray-50 border-2 border-dashed border-gray-300 rounded-lg flex flex-col items-center justify-center relative group overflow-hidden">
                                    {imgUrl ? (
                                        <>
                                            <Image src={imgUrl} alt={`Image ${index + 1}`} width={200} height={200} className="w-full h-full object-cover" />
                                            <div className="absolute inset-0 bg-black bg-opacity-40 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity duration-300">
                                                <button className="text-white bg-red-600 p-1.5 rounded-full hover:bg-red-700">
                                                    <Trash2 size={16} />
                                                </button>
                                            </div>
                                        </>
                                    ) : (
                                        <div className="text-center text-gray-400 p-2 cursor-pointer hover:text-blue-500 transition">
                                            <UploadCloud size={24} />
                                            <span className="text-xs mt-1">Ảnh {index + 1}</span>
                                        </div>
                                    )}
                                </div>
                            ))}
                        </div>
                        <p className="text-xs text-gray-500">Tối đa 5 hình ảnh. Hình 1 là ảnh hiển thị chính.</p>

                        {/* Tên & Mô tả */}
                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">Tên sản phẩm</label>
                            <input
                                type="text"
                                value={name}
                                onChange={(e) => setName(e.target.value)}
                                className="w-full p-2 border border-gray-300 rounded-lg focus:ring-blue-500 focus:border-blue-500"
                                placeholder="Nhập tên sản phẩm"
                            />
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">Mô tả chi tiết</label>
                            <textarea
                                value={description}
                                onChange={(e) => setDescription(e.target.value)}
                                rows={5}
                                className="w-full p-2 border border-gray-300 rounded-lg focus:ring-blue-500 focus:border-blue-500"
                                placeholder="Nhập mô tả chi tiết về sản phẩm"
                            />
                        </div>
                    </div>

                    {/* Cột 2: Giá, Loại, Số lượng & Review */}
                    <div className="lg:col-span-1 space-y-4">
                        <h4 className="text-lg font-semibold text-blue-600 border-b pb-2">Thông tin bán hàng</h4>

                        {/* Giá Gốc */}
                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">Giá Gốc (VND)</label>
                            <input type="number" defaultValue={product?.originalPrice} className="w-full p-2 border border-gray-300 rounded-lg" />
                        </div>

                        {/* Giá Bán */}
                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">Giá Bán (VND)</label>
                            <input type="number" defaultValue={product?.sellingPrice} className="w-full p-2 border border-gray-300 rounded-lg" />
                        </div>

                        {/* Giảm giá */}
                        <div className="flex items-center space-x-2">
                            <input
                                id="is-discount"
                                type="checkbox"
                                checked={isDiscount}
                                onChange={(e) => setIsDiscount(e.target.checked)}
                                className="h-4 w-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
                            />
                            <label htmlFor="is-discount" className="text-sm font-medium text-gray-700">Áp dụng giảm giá</label>
                        </div>

                        {/* Số lượng tồn kho */}
                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">Số lượng tồn kho</label>
                            <input type="number" defaultValue={product?.stock} className="w-full p-2 border border-gray-300 rounded-lg" />
                        </div>

                        {/* Loại sản phẩm */}
                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">Loại sản phẩm</label>
                            <select defaultValue={product?.category} className="w-full p-2 border border-gray-300 rounded-lg">
                                <option value="Laptop">Laptop</option>
                                <option value="Điện thoại">Điện thoại</option>
                                <option value="Phụ kiện">Phụ kiện</option>
                            </select>
                        </div>

                        {/* Phiên bản sản phẩm */}
                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-2">Phiên bản (nếu có)</label>

                            {/* Input và nút thêm */}
                            <div className="flex gap-2 mb-3">
                                <input
                                    type="text"
                                    value={newVersion}
                                    onChange={(e) => setNewVersion(e.target.value)}
                                    onKeyPress={(e) => e.key === 'Enter' && (e.preventDefault(), handleAddVersion())}
                                    placeholder="VD: 16GB/512GB"
                                    className="flex-1 p-2 text-sm border border-gray-300 rounded-lg focus:ring-blue-500 focus:border-blue-500"
                                />
                                <button
                                    type="button"
                                    onClick={handleAddVersion}
                                    className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition text-sm font-medium"
                                >
                                    Thêm
                                </button>
                            </div>

                            {/* Danh sách phiên bản đã thêm */}
                            {versions.length > 0 && (
                                <div className="flex gap-2 flex-wrap mt-3 p-3 bg-gray-50 rounded-lg border border-gray-200">
                                    {versions.map((version, index) => (
                                        <div key={index} className="relative group inline-block">
                                            <div
                                                className="px-3 py-2 bg-white rounded-lg border-2 border-gray-300 text-sm font-medium cursor-pointer hover:border-blue-400 transition"
                                            >
                                                {version}
                                            </div>
                                            <button
                                                type="button"
                                                onClick={() => handleRemoveVersion(version)}
                                                className="absolute -top-2 -right-2 bg-red-500 text-white rounded-full w-5 h-5 flex items-center justify-center text-xs hover:bg-red-600 transition shadow-md"
                                                title="Xóa phiên bản"
                                            >
                                                ×
                                            </button>
                                        </div>
                                    ))}
                                </div>
                            )}
                            <p className="text-xs text-gray-500 mt-2">Thêm các phiên bản để người dùng chọn (VD: 8GB/256GB, 16GB/512GB)</p>
                        </div>

                        {/* Rating & Review */}
                        <div className="pt-2 border-t mt-4">
                            <p className="text-sm font-medium text-gray-700 flex items-center gap-1">
                                <Star size={16} className="text-yellow-400 fill-yellow-400" />
                                Rating: <span className="font-bold">{product?.rating || 0}/5</span>
                            </p>
                            <p className="text-xs text-gray-500 mt-1">
                                Xem 120 Reviews chi tiết...
                            </p>
                        </div>

                    </div>
                </div>

                {/* Footer Modal (Nút lưu) */}
                <div className="flex justify-end pt-4 border-t mt-6">
                    <button
                        onClick={() => { alert(`Đã lưu ${isEditing ? 'chỉnh sửa' : 'sản phẩm mới'}`); onClose(); }}
                        className="flex items-center gap-2 px-6 py-2 bg-blue-600 text-white font-bold rounded-lg hover:bg-blue-700 transition shadow-md shadow-blue-500/50"
                    >
                        <Check size={18} /> Lưu {isEditing ? 'Thay Đổi' : 'Sản Phẩm'}
                    </button>
                </div>
            </div>
        </div>
    );
};

export default function ProductPage() {
    const [searchTerm, setSearchTerm] = useState("");

    // Trạng thái cho 3 modal
    const [isProductModalOpen, setIsProductModalOpen] = useState(false);
    const [isManufacturerModalOpen, setIsManufacturerModalOpen] = useState(false);
    const [isCategoryModalOpen, setIsCategoryModalOpen] = useState(false);

    const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);

    const handleEditProduct = (product: Product) => {
        setSelectedProduct(product);
        setIsProductModalOpen(true);
    };

    const handleAddProduct = () => {
        setSelectedProduct(null); // Đặt về null để mở modal thêm mới
        setIsProductModalOpen(true);
    };

    return (
        <div className="p-4 sm:p-8 bg-gray-50 min-h-screen">
            <div className="max-w-7xl mx-auto">
                {/* 1. HEADER & ACTION BUTTONS */}
                <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-8 p-6 bg-white rounded-2xl shadow-xl">
                    <h2 className="text-3xl font-extrabold text-gray-900 mb-4 md:mb-0 flex items-center gap-3">
                        <ImageIcon size={32} className="text-red-500" />
                        Quản Lý Sản Phẩm
                    </h2>

                    <div className="flex flex-wrap gap-3">
                        {/* Nút mở Manufacturer Modal */}
                        <button
                            onClick={() => setIsManufacturerModalOpen(true)}
                            className="flex items-center gap-2 px-4 py-2 text-sm font-semibold text-gray-700 bg-gray-100 rounded-full hover:bg-gray-200 transition"
                        >
                            <Factory size={18} /> Hãng SX
                        </button>

                        {/* Nút mở Category Modal */}
                        <button
                            onClick={() => setIsCategoryModalOpen(true)}
                            className="flex items-center gap-2 px-4 py-2 text-sm font-semibold text-gray-700 bg-gray-100 rounded-full hover:bg-gray-200 transition"
                        >
                            <Tag size={18} /> Loại SP
                        </button>


                    </div>
                </div>
                <div className="mb-6 p-4 bg-white rounded-xl shadow-md border border-gray-100 flex justify-between items-center">
                    <div className="relative w-full max-w-sm">
                        <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400" />
                        <input
                            type="text"
                            placeholder="Tìm kiếm theo Tên sản phẩm..."
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            className="w-full py-2 pl-10 pr-4 border border-gray-300 rounded-lg focus:ring-blue-500 focus:border-blue-500 transition duration-200"
                        />
                    </div>
                    <div className="text-sm font-medium text-gray-600">
                        Tổng cộng: <span className="font-bold text-red-500">{mockProducts.length}</span> sản phẩm
                    </div>
                </div>
                {/* 3. DANH SÁCH SẢN PHẨM */}
                <ListProduct />
            </div>
            {/* 4. CÁC MODAL HIỂN THỊ */}
            <ProductModal
                open={isProductModalOpen}
                onClose={() => setIsProductModalOpen(false)}
                product={selectedProduct}
            />

            <ManufacturerModal
                open={isManufacturerModalOpen}
                onClose={() => setIsManufacturerModalOpen(false)}
            />

            <CategoryModal
                open={isCategoryModalOpen}
                onClose={() => setIsCategoryModalOpen(false)}
            />
        </div>
    );
}