import React from "react";
import { Star } from "lucide-react";

export interface MiniEvaluateProps {
    averageRating: number | string;
    totalReviews: number;
    size?: number;
    debugKey?: string;
}

export default function MiniEvaluate({ averageRating, totalReviews, size = 16, debugKey }: MiniEvaluateProps) {
    const avg = typeof averageRating === "string" ? parseFloat(averageRating) : averageRating;
    React.useEffect(() => {
        if (debugKey) {
            // Log key và giá trị khi có debugKey truyền vào
            // eslint-disable-next-line no-console
            console.log("[MiniEvaluate] debugKey:", debugKey, "averageRating:", avg, "totalReviews:", totalReviews);
        }
    }, [debugKey, avg, totalReviews]);
    return (
        <div className="flex flex-col items-center gap-0.5">
            <div className="flex items-center gap-1">
                {[1, 2, 3, 4, 5].map((star) => (
                    <Star
                        key={star}
                        size={size}
                        className={star <= Math.round(avg) ? "fill-yellow-400 text-yellow-400" : "text-gray-300"}
                    />
                ))}
                <span className="text-xs text-gray-600 ml-1">{avg}/5</span>
            </div>
            <span className="text-xs text-gray-500">({totalReviews} lượt đánh giá)</span>
            {debugKey && (
                <span className="text-[10px] text-gray-400">debug: {debugKey}</span>
            )}
        </div>
    );
}
