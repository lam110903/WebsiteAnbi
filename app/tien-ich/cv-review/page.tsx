'use client';
import React, { useState } from "react";
import HeaderMMO from "../../components/ui/forum/HeaderMMO";
import NotifiMMO from "../../components/ui/forum/NotifiMMO";
import { Upload, CheckCircle2, AlertCircle } from "lucide-react";
import Step2CVAnalysis from "../components/Step2CVAnalysis";

function Cvreview() {
    const [currentStep, setCurrentStep] = useState(1);
    const [uploadedFile, setUploadedFile] = useState<File | null>(null);
    const [filePreview, setFilePreview] = useState<string>("");

    const allowedExtensions = [".pdf", ".docx", ".png", ".jpg", ".jpeg", ".gif"];

    const handleFileUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
        const file = event.target.files?.[0];
        if (!file) return;

        const fileExtension = "." + file.name.split(".").pop()?.toLowerCase();
        if (!allowedExtensions.includes(fileExtension)) {
            alert("Định dạng file không được hỗ trợ. Vui lòng tải lên PDF, DOCX, PNG, JPG, hoặc GIF.");
            return;
        }

        setUploadedFile(file);
        setFilePreview(file.name);
        setCurrentStep(2);
    };

    return (
        <div className="min-h-screen bg-gray-50">
            <NotifiMMO />
            <HeaderMMO />

            <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 lg:px-8">
                {/* Step Labels and Indicators */}
                <div className="mb-16 px-4">
                    <div className="bg-white rounded-2xl shadow-sm p-8">
                        <div className="flex items-end justify-between gap-4">
                            {[1, 2, 3].map((step, index) => (
                                <div key={step} className="flex flex-col items-center flex-1">
                                    <div className={`flex-1 flex items-end justify-center mb-3 min-h-12 ${currentStep >= step ? 'text-orange-600' : 'text-gray-400'}`}>
                                        <p className="font-semibold text-xs text-center leading-tight">
                                            {step === 1 && 'Tải lên CV của bạn'}
                                            {step === 2 && 'Phân tích đánh giá CV'}
                                            {step === 3 && 'Sửa lỗi & hoàn thiện CV'}
                                        </p>
                                    </div>
                                    <div className="flex items-center w-full">
                                        {index > 0 && (
                                            <div className={`flex-1 h-1 transition ${step - 1 < currentStep ? 'bg-orange-600' : 'bg-gray-300'
                                                }`}></div>
                                        )}
                                        <div className={`flex items-center justify-center w-12 h-12 rounded-full font-bold text-lg transition shrink-0 ${step <= currentStep
                                            ? 'bg-orange-600 text-white'
                                            : 'bg-gray-300 text-gray-600'
                                            }`}>
                                            {step}
                                        </div>
                                        {index < 2 && (
                                            <div className={`flex-1 h-1 transition ${step < currentStep ? 'bg-orange-600' : 'bg-gray-300'
                                                }`}></div>
                                        )}
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                </div>

                {/* Step 1: Upload CV */}
                {currentStep === 1 && (
                    <div className="bg-white rounded-2xl shadow-lg p-8 mb-8">
                        <h2 className="text-2xl font-bold text-gray-900 mb-6">Bước 1: Tải CV Lên</h2>

                        <div className="mb-6 p-4 bg-orange-50 border border-orange-200 rounded-lg flex items-start gap-3">
                            <AlertCircle className="text-orange-600 mt-1 shrink-0" size={20} />
                            <div>
                                <p className="font-semibold text-orange-900">Định dạng được hỗ trợ</p>
                                <p className="text-orange-800">PDF, DOCX, PNG, JPG, GIF</p>
                            </div>
                        </div>

                        <div className="border-2 border-dashed border-orange-300 rounded-xl p-12 text-center bg-orange-50/50">
                            <input
                                type="file"
                                accept=".pdf,.docx,.png,.jpg,.jpeg,.gif"
                                onChange={handleFileUpload}
                                className="hidden"
                                id="cv-upload"
                            />
                            <label htmlFor="cv-upload" className="cursor-pointer">
                                <div className="flex justify-center mb-4">
                                    <Upload className="text-orange-500" size={48} />
                                </div>
                                <p className="text-xl font-semibold text-gray-900 mb-2">
                                    Kéo và thả file hoặc click để chọn
                                </p>
                                <p className="text-gray-600">
                                    Dung lượng tối đa: 10MB
                                </p>
                            </label>
                        </div>

                        {uploadedFile && (
                            <div className="mt-6 p-4 bg-green-50 border border-green-200 rounded-lg flex items-center gap-3">
                                <CheckCircle2 className="text-green-600" size={20} />
                                <div>
                                    <p className="font-semibold text-green-900">File được chọn</p>
                                    <p className="text-green-800">{filePreview}</p>
                                </div>
                            </div>
                        )}
                    </div>
                )}

                {/* Step 2: CV Analysis */}
                <Step2CVAnalysis currentStep={currentStep} uploadedFile={uploadedFile} filePreview={filePreview} />

                {/* Step 3: Coming Soon */}
                {currentStep === 3 && (
                    <div className="bg-white rounded-2xl shadow-lg p-8">
                        <h2 className="text-2xl font-bold text-gray-900 mb-6">Bước 3: Hoàn Thiện CV</h2>
                        <div className="text-center py-16">
                            <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-orange-100 mb-4">
                                <div className="w-6 h-6 border-4 border-orange-300 border-t-orange-600 rounded-full animate-spin"></div>
                            </div>
                            <p className="text-gray-600 text-lg">Sẽ được cập nhật sớm</p>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
}

export default Cvreview;