// Lấy tất cả đánh giá từ user (có thể dùng cho admin hoặc user)
// Ví dụ: lấy về và lưu vào state allUserReviews
import { useEffect, useState } from "react";

interface UserReview {
    _id: string;
    productId: string;
    productName?: string;
    rating: number;
    comment: string;
    images: string[];
    email?: string;
    photoURL?: string;
    displayName?: string;
    createdAt?: string;
}

export function useAllUserReviews() {
    const [allUserReviews, setAllUserReviews] = useState<UserReview[]>([]);
    const [loadingUserReviews, setLoadingUserReviews] = useState(false);

    useEffect(() => {
        const fetchAllReviews = async () => {
            setLoadingUserReviews(true);
            try {
                const res = await fetch('/api/reviews');
                const data = await res.json();
                setAllUserReviews(data.reviews || []);
            } catch {
                setAllUserReviews([]);
            } finally {
                setLoadingUserReviews(false);
            }
        };
        fetchAllReviews();
    }, []);

    return { allUserReviews, loadingUserReviews };
}
