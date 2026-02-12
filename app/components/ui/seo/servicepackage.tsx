'use client';
import React, { RefObject, useState } from 'react';
import { Check, X } from 'lucide-react';

interface Package {
    name: string;
    price: string;
    period: string;
    icon: React.ComponentType<{ className?: string }>;
    color: string;
    titleColor: string;
    buttonColor: string;
    description: string;
    features: string[];
    notIncluded: string[];
    recommended: boolean;
}

interface ServicePackageProps {
    packages: Package[];
    packagesRef: RefObject<HTMLElement | null>;
    packagesVisible: boolean;
}

function ServicePackage({ packages, packagesRef, packagesVisible }: ServicePackageProps) {
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [selectedPackage, setSelectedPackage] = useState<Package | null>(null);
    const [formData, setFormData] = useState({
        fullName: '',
        email: '',
        phone: '',
        company: '',
        website: '',
        message: ''
    });

    const handleOpenModal = (pkg: Package) => {
        setSelectedPackage(pkg);
        setIsModalOpen(true);
    };

    const handleCloseModal = () => {
        setIsModalOpen(false);
        setSelectedPackage(null);
        setFormData({
            fullName: '',
            email: '',
            phone: '',
            company: '',
            website: '',
            message: ''
        });
    };

    const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
        const { name, value } = e.target;
        setFormData(prev => ({
            ...prev,
            [name]: value
        }));
    };

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        console.log('Form submitted:', { package: selectedPackage?.name, ...formData });
        // Thêm logic gửi form ở đây
        handleCloseModal();
    };
    return (
        <div>
            {/* Gói Dịch Vụ */}
            <section
                ref={packagesRef}
                className="mb-24 transition-all duration-1000"
                style={{
                    opacity: packagesVisible ? 1 : 0,
                    transform: packagesVisible ? 'translateY(0)' : 'translateY(30px)'
                }}
            >
                <h2 className="text-4xl font-bold text-gray-900 mb-4 text-center">
                    <span className="text-orange-600">Bảng giá Seo Website tổng thể</span> <span className="text-red-600">giá rẻ, trọn gói, bảo hành</span> <span className="text-orange-600">trọn đời</span>
                </h2>
                <div className="w-16 h-1 bg-orange-600 mb-8 rounded-full mx-auto"></div>
                <p className="text-lg text-gray-700 leading-relaxed mb-12 text-center">
                    Bảng giá <strong>dịch vụ seo tổng thể giá rẻ</strong> tại Anbi luôn niêm yết bảng giá, công khai và minh bạch trong từng gói dịch vụ. Cụ thể như sau:
                </p>

                <div className="grid md:grid-cols-3 gap-8">
                    {packages.map((pkg: Package, idx: number) => {
                        const Icon = pkg.icon;
                        return (
                            <div
                                key={idx}
                                className={`border-2 rounded-xl overflow-hidden transition-all duration-700 ${pkg.recommended
                                    ? 'md:mt-0 border-orange-600 shadow-lg md:scale-105'
                                    : 'border-gray-200 hover:border-orange-300'
                                    }`}
                                style={{
                                    opacity: packagesVisible ? 1 : 0,
                                    transform: packagesVisible ? `translateY(0) scale(1)` : `translateY(20px) scale(0.95)`,
                                    transitionDelay: packagesVisible ? `${idx * 150}ms` : '0ms'
                                }}
                            >

                                <div className="p-8 border-b border-gray-200">
                                    <Icon className="w-10 h-10 text-orange-600 mb-4" />
                                    <h3 className="text-2xl font-bold text-gray-900 mb-2">{pkg.name}</h3>
                                    <p className="text-gray-600 text-sm mb-6">{pkg.description}</p>
                                    <div className="mb-6">
                                        <span className="text-4xl font-bold text-orange-600">{pkg.price}</span>
                                        {pkg.period && <span className="text-gray-600 text-sm ml-2">{pkg.period}</span>}
                                    </div>
                                    <button
                                        onClick={() => handleOpenModal(pkg)}
                                        className={`w-full py-3 rounded-lg font-semibold transition ${pkg.buttonColor}`}
                                    >
                                        {pkg.price === "Liên hệ" ? "Đăng ký" : "Đăng ký "}
                                    </button>
                                </div>

                                <div className="p-8">
                                    <ul className="space-y-3">
                                        {pkg.features.map((feature: string, fidx: number) => (
                                            <li key={fidx} className="flex items-start gap-3">
                                                <Check className="w-5 h-5 text-orange-600 flex-shrink-0 mt-0.5" />
                                                <span className="text-gray-700">{feature}</span>
                                            </li>
                                        ))}
                                    </ul>
                                </div>
                            </div>
                        );
                    })}
                </div>
            </section>

            {/* Modal */}
            {isModalOpen && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
                    <div className="bg-white rounded-2xl shadow-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
                        {/* Modal Header */}
                        <div className="sticky top-0 bg-white border-b border-gray-200 px-8 py-6 flex items-center justify-between">
                            <div>
                                <h3 className="text-2xl font-bold text-gray-900">
                                    Đăng ký {selectedPackage?.name}
                                </h3>
                                <p className="text-sm text-gray-600 mt-1">
                                    Giá: <span className="font-semibold text-orange-600">{selectedPackage?.price}</span>
                                    {selectedPackage?.period && <span className="text-gray-600"> {selectedPackage.period}</span>}
                                </p>
                            </div>
                            <button
                                onClick={handleCloseModal}
                                className="p-2 hover:bg-gray-100 rounded-lg transition"
                            >
                                <X className="w-6 h-6 text-gray-600" />
                            </button>
                        </div>

                        {/* Modal Body */}
                        <form onSubmit={handleSubmit} className="p-8 space-y-6">
                            {/* Thông tin cá nhân */}
                            <div>
                                <h4 className="text-lg font-semibold text-gray-900 mb-4">Thông tin cá nhân</h4>
                                <div className="space-y-4">
                                    <div>
                                        <label className="block text-sm font-medium text-gray-700 mb-2">
                                            Họ và tên <span className="text-red-600">*</span>
                                        </label>
                                        <input
                                            type="text"
                                            name="fullName"
                                            value={formData.fullName}
                                            onChange={handleInputChange}
                                            required
                                            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500 focus:border-transparent"
                                            placeholder="Nhập họ và tên"
                                        />
                                    </div>

                                    <div className="grid md:grid-cols-2 gap-4">
                                        <div>
                                            <label className="block text-sm font-medium text-gray-700 mb-2">
                                                Email <span className="text-red-600">*</span>
                                            </label>
                                            <input
                                                type="email"
                                                name="email"
                                                value={formData.email}
                                                onChange={handleInputChange}
                                                required
                                                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500 focus:border-transparent"
                                                placeholder="example@email.com"
                                            />
                                        </div>

                                        <div>
                                            <label className="block text-sm font-medium text-gray-700 mb-2">
                                                Số điện thoại <span className="text-red-600">*</span>
                                            </label>
                                            <input
                                                type="tel"
                                                name="phone"
                                                value={formData.phone}
                                                onChange={handleInputChange}
                                                required
                                                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500 focus:border-transparent"
                                                placeholder="0901234567"
                                            />
                                        </div>
                                    </div>

                                    <div>
                                        <label className="block text-sm font-medium text-gray-700 mb-2">
                                            Tên công ty / Cơ quan
                                        </label>
                                        <input
                                            type="text"
                                            name="company"
                                            value={formData.company}
                                            onChange={handleInputChange}
                                            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500 focus:border-transparent"
                                            placeholder="Tên công ty (tùy chọn)"
                                        />
                                    </div>

                                    <div>
                                        <label className="block text-sm font-medium text-gray-700 mb-2">
                                            Website / Blog
                                        </label>
                                        <input
                                            type="url"
                                            name="website"
                                            value={formData.website}
                                            onChange={handleInputChange}
                                            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500 focus:border-transparent"
                                            placeholder="https://example.com (tùy chọn)"
                                        />
                                    </div>

                                    <div>
                                        <label className="block text-sm font-medium text-gray-700 mb-2">
                                            Ghi chú / Yêu cầu thêm
                                        </label>
                                        <textarea
                                            name="message"
                                            value={formData.message}
                                            onChange={handleInputChange}
                                            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500 focus:border-transparent resize-none"
                                            placeholder="Mô tả nhu cầu của bạn..."
                                            rows={4}
                                        />
                                    </div>
                                </div>
                            </div>

                            {/* Gói dịch vụ được chọn */}
                            <div className="border-t pt-6">
                                <h4 className="text-lg font-semibold text-gray-900 mb-3">Gói dịch vụ được chọn</h4>
                                <div className="bg-orange-50 rounded-lg p-4 border border-orange-200">
                                    <p className="font-semibold text-gray-900">{selectedPackage?.name}</p>
                                    <p className="text-sm text-gray-600 mt-1">{selectedPackage?.description}</p>
                                    <div className="mt-3 pt-3 border-t border-orange-200">
                                        <p className="text-2xl font-bold text-orange-600">
                                            {selectedPackage?.price}
                                            {selectedPackage?.period && <span className="text-sm text-gray-600 ml-2">{selectedPackage.period}</span>}
                                        </p>
                                    </div>
                                </div>
                            </div>

                            {/* Buttons */}
                            <div className="border-t pt-6 flex gap-4">
                                <button
                                    type="button"
                                    onClick={handleCloseModal}
                                    className="flex-1 px-6 py-3 border border-gray-300 rounded-lg font-semibold text-gray-700 hover:bg-gray-50 transition"
                                >
                                    Hủy
                                </button>
                                <button
                                    type="submit"
                                    className="flex-1 px-6 py-3 bg-orange-600 text-white rounded-lg font-semibold hover:bg-orange-700 transition"
                                >
                                    Gửi đăng ký
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
}

export default ServicePackage;