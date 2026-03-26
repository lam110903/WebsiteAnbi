'use client';

import { useRef, useState } from 'react';
import { ImagePlus, Send, Smile, Sticker, X } from 'lucide-react';

interface ReplyFormProps {
    onSubmit: (content: string, files?: File[], gifUrls?: string[]) => Promise<void>;
    isSubmitting?: boolean;
    userAvatar?: string | null;
    userName?: string;
    parentAuthorName?: string;
}

const MAX_ATTACHMENTS = 4;
const QUICK_EMOJIS = ['😀', '😂', '😍', '👍', '🔥', '🎉', '❤️', '😮'];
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
];

export default function ReplyForm({
    onSubmit,
    isSubmitting = false,
    userAvatar,
    userName = 'Người dùng',
    parentAuthorName,
}: ReplyFormProps) {
    const [content, setContent] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const [attachments, setAttachments] = useState<Array<{ file: File; previewUrl: string }>>([]);
    const [selectedGifUrls, setSelectedGifUrls] = useState<string[]>([]);
    const [showEmojiPicker, setShowEmojiPicker] = useState(false);
    const [showGifPicker, setShowGifPicker] = useState(false);
    const [activeGifCategory, setActiveGifCategory] = useState(GIF_CATEGORIES[0].key);
    const fileInputRef = useRef<HTMLInputElement | null>(null);

    const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
        const files = Array.from(event.target.files || []);
        if (files.length === 0) return;

        const remain = Math.max(0, MAX_ATTACHMENTS - attachments.length - selectedGifUrls.length);
        const selected = files.slice(0, remain).filter((file) => file.type.startsWith('image/'));
        const next = selected.map((file) => ({
            file,
            previewUrl: URL.createObjectURL(file),
        }));
        setAttachments((prev) => [...prev, ...next]);
        event.target.value = '';
    };

    const removeAttachment = (index: number) => {
        setAttachments((prev) => {
            const target = prev[index];
            if (target) URL.revokeObjectURL(target.previewUrl);
            return prev.filter((_, idx) => idx !== index);
        });
    };

    const appendEmoji = (emoji: string) => {
        setContent((prev) => `${prev}${prev ? ' ' : ''}${emoji}`);
    };

    const toggleGif = (url: string) => {
        setSelectedGifUrls((prev) => {
            if (prev.includes(url)) return prev.filter((item) => item !== url);
            if (prev.length + attachments.length >= MAX_ATTACHMENTS) return prev;
            return [...prev, url];
        });
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();

        if (!content.trim() && attachments.length === 0 && selectedGifUrls.length === 0) return;

        try {
            setIsLoading(true);
            await onSubmit(content.trim(), attachments.map((item) => item.file), selectedGifUrls);
            setContent('');
            attachments.forEach((item) => URL.revokeObjectURL(item.previewUrl));
            setAttachments([]);
            setSelectedGifUrls([]);
        } finally {
            setIsLoading(false);
        }
    };

    const isDisabled = isSubmitting || isLoading || (!content.trim() && attachments.length === 0 && selectedGifUrls.length === 0);
    const activeGifGroup = GIF_CATEGORIES.find((category) => category.key === activeGifCategory) || GIF_CATEGORIES[0];

    return (
        <form onSubmit={handleSubmit} className="mt-3 space-y-2">
            <div className="flex gap-2">
                <div className="shrink-0">
                    {userAvatar ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                            src={userAvatar}
                            alt={userName}
                            className="h-7 w-7 rounded-full object-cover"
                            loading="lazy"
                        />
                    ) : (
                        <div className="flex h-7 w-7 items-center justify-center rounded-full bg-blue-100 text-xs font-semibold text-blue-700">
                            {userName.charAt(0).toUpperCase()}
                        </div>
                    )}
                </div>

                <div className="flex-1">
                    <textarea
                        value={content}
                        onChange={(e) => setContent(e.target.value)}
                        placeholder={parentAuthorName ? `Trả lời @${parentAuthorName}...` : 'Viết trả lời...'}
                        className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-700 outline-none focus:border-blue-400 focus:ring-1 focus:ring-blue-400 resize-none"
                        rows={2}
                        disabled={isLoading}
                    />

                    <div className="mt-1.5 flex flex-wrap items-center gap-1">
                        <button
                            type="button"
                            onClick={() => {
                                setShowEmojiPicker((prev) => !prev);
                                setShowGifPicker(false);
                            }}
                            className="inline-flex h-6 w-6 items-center justify-center rounded-md border border-slate-200 text-slate-600 transition hover:bg-slate-100"
                            aria-label="Mở bảng icon"
                        >
                            <Smile size={11} />
                        </button>
                        <button
                            type="button"
                            onClick={() => {
                                setShowGifPicker((prev) => !prev);
                                setShowEmojiPicker(false);
                            }}
                            className="inline-flex items-center gap-1 rounded-md border border-slate-200 px-1.5 py-0.5 text-[11px] font-semibold text-slate-600 transition hover:bg-slate-100"
                        >
                            <Sticker size={11} />
                            GIF
                        </button>
                    </div>

                    {showEmojiPicker && (
                        <div className="mt-2 w-fit rounded-lg border border-slate-200 bg-white p-2 shadow-sm">
                            <p className="mb-2 text-[11px] font-semibold text-slate-600">Icon</p>
                            <div className="grid grid-cols-4 gap-1">
                                {QUICK_EMOJIS.map((emoji) => (
                                    <button
                                        key={emoji}
                                        type="button"
                                        onClick={() => appendEmoji(emoji)}
                                        className="rounded-md px-1 py-0.5 text-sm transition hover:bg-slate-100"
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
                                        className={`rounded-md px-1.5 py-0.5 text-[11px] font-semibold transition ${activeGifCategory === category.key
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
                                                className="h-16 w-full object-cover"
                                                loading="lazy"
                                            />
                                        </button>
                                    );
                                })}
                            </div>
                        </div>
                    )}

                    {attachments.length > 0 && (
                        <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-4">
                            {attachments.map((item, index) => (
                                <div key={`${item.file.name}-${index}`} className="relative overflow-hidden rounded-lg border border-slate-200">
                                    {/* eslint-disable-next-line @next/next/no-img-element */}
                                    <img
                                        src={item.previewUrl}
                                        alt={`Reply attachment ${index + 1}`}
                                        className="h-16 w-full object-cover"
                                        loading="lazy"
                                    />
                                    <button
                                        type="button"
                                        onClick={() => removeAttachment(index)}
                                        className="absolute right-1 top-1 rounded-full bg-black/60 p-1 text-white transition hover:bg-black/80"
                                        aria-label="Xóa ảnh"
                                    >
                                        <X size={10} />
                                    </button>
                                </div>
                            ))}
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
                                        className="h-16 w-full object-cover"
                                        loading="lazy"
                                    />
                                    <button
                                        type="button"
                                        onClick={() => setSelectedGifUrls((prev) => prev.filter((item) => item !== url))}
                                        className="absolute right-1 top-1 rounded-full bg-black/60 p-1 text-white transition hover:bg-black/80"
                                        aria-label="Xóa GIF"
                                    >
                                        <X size={10} />
                                    </button>
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            </div>

            <div className="flex items-center justify-between gap-2 pl-9">
                {/* <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    disabled={attachments.length + selectedGifUrls.length >= MAX_ATTACHMENTS || isLoading}
                    className="inline-flex items-center gap-1 rounded-md border border-slate-200 px-2 py-1 text-[11px] font-semibold text-slate-600 transition hover:bg-slate-50 disabled:opacity-50"
                >
                    <ImagePlus size={11} />
                    GIF/Ảnh
                </button> */}
                <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    multiple
                    onChange={handleFileChange}
                    className="hidden"
                />

                <button
                    type="submit"
                    disabled={isDisabled}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-blue-500 px-2.5 py-1 text-xs font-semibold text-white transition hover:bg-blue-600 disabled:cursor-not-allowed disabled:opacity-50"
                >
                    <Send size={12} />
                    {isLoading ? 'Đang gửi...' : 'Gửi'}
                </button>
            </div>
        </form>
    );
}
