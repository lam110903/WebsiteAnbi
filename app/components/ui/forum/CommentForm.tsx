'use client';

import { useState } from 'react';
import { Send, Smile, Sticker, X } from 'lucide-react';

interface CommentFormProps {
    onSubmit: (content: string, files?: File[], gifUrls?: string[]) => Promise<void>;
    isSubmitting?: boolean;
    userAvatar?: string | null;
    userName?: string;
}

const MAX_ATTACHMENTS = 4;
const QUICK_EMOJIS = [
    '😀', '😂', '😍', '👍', '🔥', '🎉', '❤️', '😮',
    '🥳', '👏', '🤩', '🤔', '😭', '😡', '🙏', '💯',
];
const GIF_CATEGORIES = [
    {
        key: 'funny',
        label: 'Hài hước',
        items: [
            'https://media.giphy.com/media/10JhviFuU2gWD6/giphy.gif',
            'https://media.giphy.com/media/3o7aD2saalBwwftBIY/giphy.gif',
            'https://media.giphy.com/media/l0HlPjezGYM5YVGj6/giphy.gif',
            'https://media.giphy.com/media/ICOgUNjpvO0PC/giphy.gif',
        ],
    },
    {
        key: 'happy',
        label: 'Vui vẻ',
        items: [
            'https://media.giphy.com/media/26ufdipQqU2lhNA4g/giphy.gif',
            'https://media.giphy.com/media/5GoVLqeAOo6PK/giphy.gif',
            'https://media.giphy.com/media/3oz8xAFtqoOUUrsh7W/giphy.gif',
            'https://media.giphy.com/media/OSOOHw7N9gb3R06OU7/giphy.gif',
        ],
    },
    {
        key: 'wow',
        label: 'Bất ngờ',
        items: [
            'https://media.giphy.com/media/Aff4ryYiacUO4/giphy.gif',
            'https://media.giphy.com/media/VbnUQpnihPSIgIXuZv/giphy.gif',
            'https://media.giphy.com/media/l3q2K5jinAlChoCLS/giphy.gif',
            'https://media.giphy.com/media/26ufcYAkp8e66vanu/giphy.gif',
        ],
    },
    {
        key: 'love',
        label: 'Yêu thích',
        items: [
            'https://media.giphy.com/media/3oriO0OEd9QIDdllqo/giphy.gif',
            'https://media.giphy.com/media/l0MYt5jPR6QX5pnqM/giphy.gif',
            'https://media.giphy.com/media/MDJ9IbxxvDUQM/giphy.gif',
            'https://media.giphy.com/media/eYilisUwipOEM/giphy.gif',
        ],
    },
    {
        key: 'sad',
        label: 'Buồn',
        items: [
            'https://media.giphy.com/media/9Y5BbDSkSTiY8/giphy.gif',
            'https://media.giphy.com/media/7SF5scGB2AFrgsXP63/giphy.gif',
            'https://media.giphy.com/media/OPU6wzx8JrHna/giphy.gif',
            'https://media.giphy.com/media/ISOckXUybVfQ4/giphy.gif',
        ],
    },
    {
        key: 'angry',
        label: 'Giận dữ',
        items: [
            'https://media.giphy.com/media/11tTNkNy1SdXGg/giphy.gif',
            'https://media.giphy.com/media/l2JhrYYxAD6N5gble/giphy.gif',
            'https://media.giphy.com/media/3oEduXsiOxVxONcmis/giphy.gif',
            'https://media.giphy.com/media/10UHehEC098kAE/giphy.gif',
        ],
    },
    {
        key: 'thanks',
        label: 'Cảm ơn',
        items: [
            'https://media.giphy.com/media/3oEdva9BUHPIs2SkGk/giphy.gif',
            'https://media.giphy.com/media/l4FGGafcOHmrlQxG0/giphy.gif',
            'https://media.giphy.com/media/QAsBwSjx9zVKoGp9nr/giphy.gif',
            'https://media.giphy.com/media/l0HlUJZE8Uo1cSlUI/giphy.gif',
        ],
    },
    {
        key: 'support',
        label: 'Ủng hộ',
        items: [
            'https://media.giphy.com/media/26gsjCZpPolPr3sBy/giphy.gif',
            'https://media.giphy.com/media/kiLq8SSDcewve/giphy.gif',
            'https://media.giphy.com/media/g9582DNuQppxC/giphy.gif',
            'https://media.giphy.com/media/3o7abB06u9bNzA8lu8/giphy.gif',
        ],
    },
];

export default function CommentForm({
    onSubmit,
    isSubmitting = false,
    userAvatar,
    userName = 'Người dùng',
}: CommentFormProps) {
    const [content, setContent] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const [selectedGifUrls, setSelectedGifUrls] = useState<string[]>([]);
    const [showEmojiPicker, setShowEmojiPicker] = useState(false);
    const [showGifPicker, setShowGifPicker] = useState(false);
    const [activeGifCategory, setActiveGifCategory] = useState(GIF_CATEGORIES[0].key);

    const appendEmoji = (emoji: string) => {
        setContent((prev) => `${prev}${prev ? ' ' : ''}${emoji}`);
    };

    const toggleGif = (url: string) => {
        setSelectedGifUrls((prev) => {
            if (prev.includes(url)) return prev.filter((item) => item !== url);
            if (prev.length >= MAX_ATTACHMENTS) return prev;
            return [...prev, url];
        });
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();

        if (!content.trim() && selectedGifUrls.length === 0) return;

        try {
            setIsLoading(true);
            await onSubmit(content.trim(), [], selectedGifUrls);
            setContent('');
            setSelectedGifUrls([]);
        } finally {
            setIsLoading(false);
        }
    };

    const isDisabled = isSubmitting || isLoading || (!content.trim() && selectedGifUrls.length === 0);
    const activeGifGroup = GIF_CATEGORIES.find((category) => category.key === activeGifCategory) || GIF_CATEGORIES[0];

    return (
        <form onSubmit={handleSubmit} className="space-y-3">
            <div className="flex gap-3">
                <div className="shrink-0">
                    {userAvatar ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                            src={userAvatar}
                            alt={userName}
                            className="h-8 w-8 rounded-full object-cover"
                            loading="lazy"
                        />
                    ) : (
                        <div className="flex h-8 w-8 items-center justify-center rounded-full bg-blue-100 text-xs font-semibold text-blue-700">
                            {userName.charAt(0).toUpperCase()}
                        </div>
                    )}
                </div>

                <div className="flex-1">
                    <textarea
                        value={content}
                        onChange={(e) => setContent(e.target.value)}
                        placeholder="Viết bình luận..."
                        className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-700 outline-none focus:border-blue-400 focus:ring-1 focus:ring-blue-400 resize-none"
                        rows={3}
                        disabled={isLoading}
                    />

                    <div className="mt-2 flex flex-wrap items-center gap-1">
                        <button
                            type="button"
                            onClick={() => {
                                setShowEmojiPicker((prev) => !prev);
                                setShowGifPicker(false);
                            }}
                            className="inline-flex h-7 w-7 items-center justify-center rounded-md border border-slate-200 text-slate-600 transition hover:bg-slate-100"
                            aria-label="Mở bảng icon"
                        >
                            <Smile size={13} />
                        </button>
                        <button
                            type="button"
                            onClick={() => {
                                setShowGifPicker((prev) => !prev);
                                setShowEmojiPicker(false);
                            }}
                            className="inline-flex items-center gap-1 rounded-md border border-slate-200 px-2 py-1 text-xs font-semibold text-slate-600 transition hover:bg-slate-100"
                        >
                            <Sticker size={13} />
                            GIF danh mục
                        </button>
                    </div>

                    {showEmojiPicker && (
                        <div className="mt-2 w-fit rounded-lg border border-slate-200 bg-white p-2 shadow-sm">
                            <p className="mb-2 text-xs font-semibold text-slate-600">Icon</p>
                            <div className="grid grid-cols-6 gap-1">
                                {QUICK_EMOJIS.map((emoji) => (
                                    <button
                                        key={emoji}
                                        type="button"
                                        onClick={() => appendEmoji(emoji)}
                                        className="rounded-md px-2 py-1 text-lg transition hover:bg-slate-100"
                                        aria-label={`Chọn ${emoji}`}
                                    >
                                        {emoji}
                                    </button>
                                ))}
                            </div>
                        </div>
                    )}

                    {showGifPicker && (
                        <div className="mt-2 rounded-lg border border-slate-200 bg-white p-2">
                            <div className="mb-2 flex flex-wrap gap-1">
                                {GIF_CATEGORIES.map((category) => (
                                    <button
                                        key={category.key}
                                        type="button"
                                        onClick={() => setActiveGifCategory(category.key)}
                                        className={`rounded-md px-2 py-1 text-xs font-semibold transition ${activeGifCategory === category.key
                                            ? 'bg-emerald-100 text-emerald-700'
                                            : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                                            }`}
                                    >
                                        {category.label}
                                    </button>
                                ))}
                            </div>
                            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                                {activeGifGroup.items.map((url, index) => {
                                    const isSelected = selectedGifUrls.includes(url);
                                    return (
                                        <button
                                            key={`${activeGifGroup.key}-${index}`}
                                            type="button"
                                            onClick={() => toggleGif(url)}
                                            className={`relative overflow-hidden rounded-md border ${isSelected ? 'border-emerald-400 ring-2 ring-emerald-200' : 'border-slate-200'}`}
                                        >
                                            {/* eslint-disable-next-line @next/next/no-img-element */}
                                            <img
                                                src={url}
                                                alt={`GIF ${index + 1}`}
                                                className="h-20 w-full object-cover"
                                                loading="lazy"
                                            />
                                        </button>
                                    );
                                })}
                            </div>
                        </div>
                    )}

                    {selectedGifUrls.length > 0 && (
                        <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-4">
                            {selectedGifUrls.map((url, index) => (
                                <div key={`${url}-${index}`} className="relative overflow-hidden rounded-lg border border-emerald-200">
                                    {/* eslint-disable-next-line @next/next/no-img-element */}
                                    <img
                                        src={url}
                                        alt={`Selected GIF ${index + 1}`}
                                        className="h-20 w-full object-cover"
                                        loading="lazy"
                                    />
                                    <button
                                        type="button"
                                        onClick={() => setSelectedGifUrls((prev) => prev.filter((item) => item !== url))}
                                        className="absolute right-1 top-1 rounded-full bg-black/60 p-1 text-white transition hover:bg-black/80"
                                        aria-label="Xóa GIF"
                                    >
                                        <X size={12} />
                                    </button>
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            </div>

            <div className="flex items-center justify-end">
                <button
                    type="submit"
                    disabled={isDisabled}
                    className="inline-flex items-center gap-2 rounded-lg bg-blue-500 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-blue-600 disabled:cursor-not-allowed disabled:opacity-50"
                >
                    <Send size={14} />
                    {isLoading ? 'Đang gửi...' : 'Gửi'}
                </button>
            </div>
        </form>
    );
}
