'use client';
import { useState, useEffect } from "react";
import styles from "./page.module.css";

interface IQuestion {
    _id: string;
    question: string;
    answer: string;
    createdAt: string;
}

function QuestionSeoPage() {
    const [activeTab, setActiveTab] = useState("create");
    const [questions, setQuestions] = useState<IQuestion[]>([]);
    const [loading, setLoading] = useState(false);
    const [editingId, setEditingId] = useState<string | null>(null);
    const [sortOrder, setSortOrder] = useState<"newest" | "oldest" | "a-z" | "z-a">("newest");

    // Form states
    const [formData, setFormData] = useState({
        question: "",
        answer: "",
    });

    // Fetch questions on mount
    useEffect(() => {
        fetchQuestions();
    }, []);

    const fetchQuestions = async () => {
        try {
            setLoading(true);
            const response = await fetch("/api/admin/questionseo");
            const data = await response.json();
            if (data.questions) {
                setQuestions(data.questions);
            }
        } catch (error) {
            console.error("Error fetching questions:", error);
            alert("Lỗi khi tải danh sách câu hỏi");
        } finally {
            setLoading(false);
        }
    };

    const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
        const { name, value } = e.target;
        setFormData(prev => ({
            ...prev,
            [name]: value
        }));
    };

    const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
        e.preventDefault();

        if (!formData.question.trim() || !formData.answer.trim()) {
            alert("Vui lòng điền đầy đủ thông tin");
            return;
        }

        try {
            setLoading(true);
            const url = editingId
                ? `/api/admin/questionseo/${editingId}`
                : "/api/admin/questionseo";

            const method = editingId ? "PUT" : "POST";

            const response = await fetch(url, {
                method,
                headers: {
                    "Content-Type": "application/json",
                },
                body: JSON.stringify(formData),
            });

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.error || "Có lỗi xảy ra");
            }

            alert(editingId ? "Cập nhật thành công" : "Tạo câu hỏi thành công");
            setFormData({ question: "", answer: "" });
            setEditingId(null);
            setActiveTab("list");
            fetchQuestions();
        } catch (error) {
            console.error("Error:", error);
            alert(error instanceof Error ? error.message : "Có lỗi xảy ra");
        } finally {
            setLoading(false);
        }
    };

    const handleEdit = (question: IQuestion) => {
        setFormData({
            question: question.question,
            answer: question.answer,
        });
        setEditingId(question._id);
        setActiveTab("create");
    };

    const handleDelete = async (id: string) => {
        if (!confirm("Bạn chắc chắn muốn xóa câu hỏi này?")) {
            return;
        }

        try {
            setLoading(true);
            const response = await fetch(`/api/admin/questionseo/${id}`, {
                method: "DELETE",
            });

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.error || "Có lỗi xảy ra");
            }

            alert("Xóa thành công");
            fetchQuestions();
        } catch (error) {
            console.error("Error:", error);
            alert(error instanceof Error ? error.message : "Có lỗi xảy ra");
        } finally {
            setLoading(false);
        }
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

    const handleCancelEdit = () => {
        setEditingId(null);
        setFormData({ question: "", answer: "" });
    };

    return (
        <div className={styles.container}>
            <h1>Quản lý câu hỏi về SEO</h1>

            <div className={styles.tabs}>
                <button
                    className={`${styles.tabButton} ${activeTab === "create" ? styles.active : ""}`}
                    onClick={() => {
                        setActiveTab("create");
                        if (!editingId) {
                            setFormData({ question: "", answer: "" });
                        }
                    }}
                >
                    {editingId ? "Chỉnh sửa câu hỏi" : "Tạo câu hỏi mới"}
                </button>
                <button
                    className={`${styles.tabButton} ${activeTab === "list" ? styles.active : ""}`}
                    onClick={() => setActiveTab("list")}
                >
                    Danh sách câu hỏi ({questions.length})
                </button>
            </div>

            {/* Create/Edit Form */}
            {activeTab === "create" && (
                <div className={styles.formSection}>
                    <h2>{editingId ? "Chỉnh sửa câu hỏi" : "Tạo câu hỏi mới"}</h2>
                    <form onSubmit={handleSubmit} className={styles.form}>
                        <div className={styles.formGroup}>
                            <label htmlFor="question">Câu hỏi *</label>
                            <input
                                type="text"
                                id="question"
                                name="question"
                                value={formData.question}
                                onChange={handleInputChange}
                                placeholder="Nhập câu hỏi..."
                                required
                            />
                        </div>

                        <div className={styles.formGroup}>
                            <label htmlFor="answer">Câu trả lời *</label>
                            <textarea
                                id="answer"
                                name="answer"
                                value={formData.answer}
                                onChange={handleInputChange}
                                placeholder="Nhập câu trả lời..."
                                rows={6}
                                required
                            />
                        </div>

                        <div className={styles.buttonGroup}>
                            <button
                                type="submit"
                                className={styles.submitButton}
                                disabled={loading}
                            >
                                {loading ? "Đang xử lý..." : editingId ? "Cập nhật" : "Tạo"}
                            </button>
                            {editingId && (
                                <button
                                    type="button"
                                    className={styles.cancelButton}
                                    onClick={handleCancelEdit}
                                    disabled={loading}
                                >
                                    Hủy
                                </button>
                            )}
                        </div>
                    </form>
                </div>
            )}

            {/* Questions List */}
            {activeTab === "list" && (
                <div className={styles.listSection}>
                    <div className={styles.listHeader}>
                        <h2>Danh sách câu hỏi</h2>
                        <div className={styles.sortControls}>
                            <label htmlFor="sort">Sắp xếp:</label>
                            <select
                                id="sort"
                                value={sortOrder}
                                onChange={(e) => setSortOrder(e.target.value as "newest" | "oldest" | "a-z" | "z-a")}
                                className={styles.sortSelect}
                            >
                                <option value="newest">Mới nhất trước</option>
                                <option value="oldest">Cũ nhất trước</option>
                                <option value="a-z">A - Z</option>
                                <option value="z-a">Z - A</option>
                            </select>
                        </div>
                    </div>
                    {loading && <p className={styles.loading}>Đang tải...</p>}

                    {!loading && questions.length === 0 && (
                        <p className={styles.empty}>Chưa có câu hỏi nào</p>
                    )}

                    {!loading && questions.length > 0 && (
                        <div className={styles.questionsList}>
                            {getSortedQuestions().map(q => (
                                <div key={q._id} className={styles.questionItem}>
                                    <div className={styles.questionContent}>
                                        <h3>{q.question}</h3>
                                        <p>{q.answer}</p>
                                        <small>
                                            Tạo: {new Date(q.createdAt).toLocaleDateString("vi-VN")}
                                        </small>
                                    </div>
                                    <div className={styles.actions}>
                                        <button
                                            className={styles.editButton}
                                            onClick={() => handleEdit(q)}
                                        >
                                            Sửa
                                        </button>
                                        <button
                                            className={styles.deleteButton}
                                            onClick={() => handleDelete(q._id)}
                                        >
                                            Xóa
                                        </button>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            )}
        </div>
    );
}

export default QuestionSeoPage;