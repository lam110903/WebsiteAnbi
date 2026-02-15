'use client';
import React, { useState, useEffect } from 'react';

interface IQuestion {
    _id: string;
    question: string;
    answer: string;
    createdAt: string;
}

function SeoQuestions() {
    const [questions, setQuestions] = useState<IQuestion[]>([]);
    const [loading, setLoading] = useState(true);
    const [expandedId, setExpandedId] = useState<string | null>(null);
    const [sortOrder, setSortOrder] = useState<"newest" | "oldest" | "a-z" | "z-a">("newest");

    useEffect(() => {
        fetchQuestions();
    }, []);

    const fetchQuestions = async () => {
        try {
            const response = await fetch('/api/admin/questionseo');
            const data = await response.json();
            if (data.questions) {
                setQuestions(data.questions);
            }
        } catch (error) {
            console.error('Error fetching questions:', error);
        } finally {
            setLoading(false);
        }
    };

    const toggleExpand = (id: string) => {
        setExpandedId(expandedId === id ? null : id);
    };

    const getSortedQuestions = () => {
        const sorted = [...questions];

        switch (sortOrder) {
            case "newest":
                return sorted.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
            case "oldest":
                return sorted.sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());
            case "a-z":
                return sorted.sort((a, b) => a.question.localeCompare(b.question, 'vi'));
            case "z-a":
                return sorted.sort((a, b) => b.question.localeCompare(a.question, 'vi'));
            default:
                return sorted;
        }
    };

    return (
        <div className="w-full">
            {/* Header Section */}
            <div className="mb-12">
                <h2 className="text-3xl md:text-4xl font-bold text-gray-900 mb-4">
                    Câu hỏi thường gặp về Dịch Vụ SEO
                </h2>
                <div className="flex gap-3">
                    <div className="w-16 h-1 bg-orange-600 rounded-full"></div>
                    <div className="w-12 h-1 bg-orange-400 rounded-full opacity-60"></div>
                </div>
            </div>



            {/* Loading State */}
            {loading ? (
                <div className="space-y-4">
                    {[1, 2, 3, 4, 5].map((i) => (
                        <div
                            key={i}
                            className="h-16 bg-gradient-to-r from-gray-200 to-gray-100 rounded-lg animate-pulse"
                        ></div>
                    ))}
                </div>
            ) : questions.length === 0 ? (
                <div className="text-center py-20">
                    <div className="mb-4">
                        <svg
                            className="w-16 h-16 mx-auto text-gray-300"
                            fill="none"
                            stroke="currentColor"
                            viewBox="0 0 24 24"
                        >
                            <path
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                strokeWidth={1.5}
                                d="M8.228 9c.549-1.165 2.03-2 3.772-2 2.21 0 4 1.343 4 3 0 1.4-1.278 2.575-3.006 2.907-.542.104-.994.54-.994 1.093m0 3h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
                            />
                        </svg>
                    </div>
                    <p className="text-gray-500 text-lg">Chưa có câu hỏi nào được công bố</p>
                </div>
            ) : (
                <div className="space-y-3">
                    {getSortedQuestions().map((item, index) => (
                        <div
                            key={item._id}
                            className="group animate-fade-in"
                            style={{
                                animationDelay: `${index * 50}ms`,
                            }}
                        >
                            <button
                                onClick={() => toggleExpand(item._id)}
                                className={`w-full px-6 py-5 flex items-center justify-between rounded-xl transition-all duration-300 ${expandedId === item._id
                                    ? 'bg-gradient-to-r from-orange-50 to-orange-100 shadow-lg border border-orange-200'
                                    : 'bg-white border border-gray-200 hover:border-orange-300 hover:shadow-md'
                                    }`}
                            >
                                <div className="flex items-start gap-4 flex-1 text-left">
                                    <div
                                        className={`flex-shrink-0 w-6 h-6 rounded-full flex items-center justify-center mt-0.5 transition-all duration-300 ${expandedId === item._id
                                            ? 'bg-orange-600 text-white'
                                            : 'bg-gray-200 text-gray-600 group-hover:bg-orange-200'
                                            }`}
                                    >
                                        <span className="text-xs font-bold">?</span>
                                    </div>
                                    <h3
                                        className={`text-lg font-semibold transition-colors duration-300 ${expandedId === item._id
                                            ? 'text-orange-900'
                                            : 'text-gray-900 group-hover:text-orange-600'
                                            }`}
                                    >
                                        {item.question}
                                    </h3>
                                </div>
                                <svg
                                    className={`w-5 h-5 text-orange-600 flex-shrink-0 ml-4 transition-transform duration-300 ${expandedId === item._id ? 'rotate-180' : ''
                                        }`}
                                    fill="none"
                                    stroke="currentColor"
                                    viewBox="0 0 24 24"
                                >
                                    <path
                                        strokeLinecap="round"
                                        strokeLinejoin="round"
                                        strokeWidth={2.5}
                                        d="M19 14l-7 7m0 0l-7-7m7 7V3"
                                    />
                                </svg>
                            </button>

                            {/* Answer Section */}
                            {expandedId === item._id && (
                                <div
                                    className="overflow-hidden animate-expand"
                                    onClick={(e) => e.stopPropagation()}
                                >
                                    <div className="px-6 py-5 bg-gradient-to-b from-orange-50 to-white border-t border-orange-200 rounded-b-xl">
                                        <div className="ml-10">
                                            <p className="text-gray-700 leading-relaxed whitespace-pre-wrap text-base">
                                                {item.answer}
                                            </p>
                                            <div className="mt-4 flex items-center text-xs text-gray-500">
                                                <svg className="w-4 h-4 mr-1" fill="currentColor" viewBox="0 0 20 20">
                                                    <path d="M10 18a8 8 0 100-16 8 8 0 000 16zm0-2a6 6 0 100-12 6 6 0 000 12zm.5-11h-1v4l3.5 2.1.6-.9-3.1-1.85V7z" />
                                                </svg>
                                                Cập nhật: {new Date(item.createdAt).toLocaleDateString('vi-VN')}
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            )}
                        </div>
                    ))}
                </div>
            )}

            {/* Styles for animations */}
            <style>{`
                @keyframes fadeIn {
                    from {
                        opacity: 0;
                        transform: translateY(10px);
                    }
                    to {
                        opacity: 1;
                        transform: translateY(0);
                    }
                }

                @keyframes expand {
                    from {
                        opacity: 0;
                        transform: scaleY(0.95);
                        transform-origin: top;
                    }
                    to {
                        opacity: 1;
                        transform: scaleY(1);
                    }
                }

                .animate-fade-in {
                    animation: fadeIn 0.5s ease-out forwards;
                    opacity: 0;
                }

                .animate-expand {
                    animation: expand 0.3s ease-out;
                }
            `}</style>
        </div>
    );
}

export default SeoQuestions;