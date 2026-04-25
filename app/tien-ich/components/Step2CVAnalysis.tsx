'use client';
import { useMemo, useState } from 'react';
import Image from 'next/image';

interface Step2CVAnalysisProps {
    currentStep: number;
    uploadedFile?: File | null;
    filePreview?: string;
}

const categories = [
    'Thông tin',
    'Kinh nghiệm',
    'Kĩ năng',
    'Học vấn',
    'Mục tiêu nghề nghiệp',
    'Thành tích'
];

export default function Step2CVAnalysis({ currentStep, uploadedFile, filePreview }: Step2CVAnalysisProps) {
    // State for scores - can be populated from API later
    const [scores, setScores] = useState<Record<string, number>>(
        Object.fromEntries(categories.map(cat => [cat, 0]))
    );

    const imagePreview = useMemo(() => {
        if (!uploadedFile) return null;
        const fileExtension = uploadedFile.name.split('.').pop()?.toLowerCase();
        if (['png', 'jpg', 'jpeg', 'gif'].includes(fileExtension || '')) {
            return URL.createObjectURL(uploadedFile);
        }
        return null;
    }, [uploadedFile]);

    const pdfPreview = useMemo(() => {
        if (!uploadedFile) return null;
        const fileExtension = uploadedFile.name.split('.').pop()?.toLowerCase();
        if (fileExtension === 'pdf') {
            return URL.createObjectURL(uploadedFile);
        }
        return null;
    }, [uploadedFile]);

    const totalScore = useMemo(() => {
        const sum = Object.values(scores).reduce((acc, score) => acc + score, 0);
        return Math.round((sum / categories.length) * 10) / 10; // Average rounded to 1 decimal
    }, [scores]);

    if (currentStep !== 2) return null;

    return (
        <>
            <div className="mb-4">
                <h2 className="text-2xl font-bold text-gray-900 mb-1">Bước 2: Phân Tích Đánh Giá CV</h2>
                <p className="text-sm text-orange-600 font-medium text-center">Đánh giá CV bởi Anbi AI</p>
            </div>
            <div className="bg-white rounded-2xl shadow-lg p-4 sm:p-8 mb-8">
                <div className="flex flex-col lg:flex-row gap-4 sm:gap-6">
                    {/* Left Sidebar - CV Preview */}
                    <div className="shrink-0 border border-gray-300 rounded-lg p-4 bg-gray-50 flex flex-col w-full lg:w-[500px] h-auto lg:h-[850px]">
                        {uploadedFile && (
                            <div className="flex flex-col h-full overflow-hidden">
                                <p className="text-sm font-semibold text-gray-900 mb-3">CV của bạn:</p>
                                <div className="flex-1 overflow-auto rounded-lg border border-gray-200">
                                    {imagePreview ? (
                                        <div className="relative w-full h-full">
                                            <Image
                                                src={imagePreview}
                                                alt="CV Preview"
                                                fill
                                                className="w-full h-full object-contain"
                                            />
                                        </div>
                                    ) : pdfPreview ? (
                                        <iframe
                                            src={pdfPreview}
                                            className="w-full h-full border-0"
                                            title="CV Preview"
                                        />
                                    ) : (
                                        <div className="flex items-center justify-center h-full p-4">
                                            <div className="text-center">
                                                <p className="text-gray-600 text-sm mb-2">📄 {filePreview}</p>
                                                <p className="text-xs text-gray-500 mb-4">
                                                    Định dạng: {uploadedFile.name.split('.').pop()?.toUpperCase()}
                                                </p>
                                                <a
                                                    href={URL.createObjectURL(uploadedFile)}
                                                    download={uploadedFile.name}
                                                    className="inline-block px-4 py-2 bg-orange-600 text-white rounded-lg hover:bg-orange-700 transition text-sm"
                                                >
                                                    Tải xuống
                                                </a>
                                            </div>
                                        </div>
                                    )}
                                </div>
                            </div>
                        )}
                    </div>

                    {/* Right Content - Table */}
                    <div className="flex-1 flex flex-col">
                        {/* Total Score Card */}
                        <div className="bg-gradient-to-r from-orange-500 to-orange-600 rounded-lg p-4 mb-4 text-white">
                            <p className="text-sm font-medium mb-1">Tổng Điểm CV</p>
                            <div className="flex items-baseline gap-2">
                                <span className="text-4xl font-bold">{totalScore}</span>
                                <span className="text-sm">/10</span>
                            </div>
                        </div>

                        {/* Scores Table */}
                        <div className="overflow-x-auto flex-1">
                            <table className="w-full border-collapse">
                                <thead>
                                    <tr className="border-b-2 border-gray-300">
                                        <th className="text-left py-3 px-4 font-semibold text-gray-900">Thành phần</th>
                                        <th className="text-center py-3 px-4 font-semibold text-gray-900">Điểm</th>
                                        <th className="text-left py-3 px-4 font-semibold text-gray-900">Mô tả</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {categories.map((category) => (
                                        <tr key={category} className="border-b border-gray-200 hover:bg-gray-50">
                                            <td className="py-3 px-4 text-gray-900 font-medium">{category}</td>
                                            <td className="py-3 px-4 text-center text-gray-700">{scores[category] || '--'}</td>
                                            <td className="py-3 px-4 text-gray-700">Sẽ được cập nhật sớm</td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    </div>
                </div>
            </div>
        </>
    );
}
