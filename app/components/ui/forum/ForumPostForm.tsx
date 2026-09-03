'use client';
import { useEffect, useRef, useState } from 'react';
import {
    Bold,
    Code2,
    ImagePlus,
    Italic,
    Link2,
    List,
    ListOrdered,
    Quote,
    Send,
    Strikethrough,
    Underline,
    X,
    AlertCircle,
    CheckCircle,
} from 'lucide-react';
import Image from 'next/image';
import useFirebaseAuth from '../../../hooks/useFirebaseAuth';
import LoginModal from '../LoginModal';
import { sanitizeDescriptionHTML } from '../../../../lib/htmlSanitizer';

interface ForumPostFormProps {
    onPostSubmit?: (content: string, title: string, meta?: { category: string; prefix: string; images: File[] }) => void;
    userAvatar?: string;
    userName?: string;
    isAuthenticated?: boolean;
    onPostCreated?: (post: Record<string, unknown>) => void;
}

interface AttachmentItem {
    file: File;
    previewUrl: string;
}

interface NotificationMessage {
    type: 'success' | 'error' | 'info';
    message: string;
}

const MAX_ATTACHMENTS = 4;

export default function ForumPostForm({
    onPostSubmit,
    userAvatar,
    userName = 'Người dùng',
    isAuthenticated = true,
    onPostCreated,
}: ForumPostFormProps) {
    const { signInWithGoogle, signInWithGoogleRedirect, user } = useFirebaseAuth();
    const [isExpanded, setIsExpanded] = useState(false);
    const [authNotice, setAuthNotice] = useState(false);
    const [showLoginModal, setShowLoginModal] = useState(false);
    const [category, setCategory] = useState('general');
    const [prefix, setPrefix] = useState('share');
    const [title, setTitle] = useState('');
    const [referenceLink, setReferenceLink] = useState('');
    const [isEditorEmpty, setIsEditorEmpty] = useState(true);
    const [attachments, setAttachments] = useState<AttachmentItem[]>([]);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [isUploadingImages, setIsUploadingImages] = useState(false);
    const [notification, setNotification] = useState<NotificationMessage | null>(null);
    const editorRef = useRef<HTMLDivElement | null>(null);

    useEffect(() => {
        return () => {
            attachments.forEach((item) => URL.revokeObjectURL(item.previewUrl));
        };
    }, [attachments]);

    useEffect(() => {
        if (!isAuthenticated) return;
        setAuthNotice(false);
        setShowLoginModal(false);
    }, [isAuthenticated]);

    const openLoginPrompt = () => {
        setAuthNotice(true);
        setShowLoginModal(true);
    };

    const resetForm = () => {
        setCategory('general');
        setPrefix('share');
        setTitle('');
        setReferenceLink('');
        if (editorRef.current) {
            editorRef.current.innerHTML = '';
        }
        setIsEditorEmpty(true);
        attachments.forEach((item) => URL.revokeObjectURL(item.previewUrl));
        setAttachments([]);
        setIsExpanded(false);
    };

    const getEditorRef = () => editorRef.current;

    const updateEditorState = () => {
        const editor = getEditorRef();
        const html = editor?.innerHTML || '';
        const text = (editor?.innerText || '').replace(/\u00A0/g, ' ').trim();
        setIsEditorEmpty(text.length === 0);
        return { html, text };
    };

    const normalizeReferenceLink = (value: string) => {
        const trimmedValue = value.trim();
        if (!trimmedValue) return null;

        try {
            const parsed = new URL(trimmedValue);
            if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') return null;
            return parsed.toString();
        } catch {
            return null;
        }
    };

    const escapeHtml = (value: string) => value
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#039;');

    const normalizeShopeeProductUrl = (value: string) => {
        if (!value) return null;

        try {
            const parsed = new URL(value);
            const host = parsed.hostname.toLowerCase();
            const isShopeeHost = host === 's.shopee.vn' || host === 'shopee.vn' || host === 'shopee.com' || host === 'shope.ee' || host.endsWith('.shopee.vn') || host.endsWith('.shopee.com') || host.endsWith('.shope.ee');
            return isShopeeHost ? parsed.toString() : null;
        } catch {
            return null;
        }
    };

    const buildShopeeProductCard = (product: { title: string; description: string; image: string; finalUrl: string }) => {
        const title = product.title.replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
        const description = product.description.replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
        const image = product.image || '/images/shopee.png';

        return `
            <div data-shopee-card="true" style="margin: 14px 0; border: 1px solid #fdba74; border-radius: 16px; background: #fff7ed; overflow: hidden; box-shadow: 0 2px 12px rgba(249, 115, 22, 0.08);">
                <a href="${product.finalUrl}" target="_blank" rel="noopener noreferrer" style="display: flex; gap: 12px; padding: 12px; color: #0f172a; text-decoration: none;">
                    <img src="${image}" alt="${title}" style="width: 96px; height: 96px; object-fit: cover; border-radius: 12px; border: 1px solid #fed7aa; background: #fff;" />
                    <div style="flex: 1; min-width: 0;">
                        <div style="font-size: 11px; font-weight: 700; letter-spacing: 0.08em; color: #f97316; text-transform: uppercase;">Shopee</div>
                        <div style="margin-top: 6px; font-weight: 700; line-height: 1.4; font-size: 14px; color: #1f2937;">${title}</div>
                        <div style="margin-top: 6px; font-size: 12px; line-height: 1.5; color: #475569;">${description}</div>
                        <div style="display: inline-block; margin-top: 8px; font-size: 12px; font-weight: 700; color: #f97316;">Xem sản phẩm →</div>
                    </div>
                </a>
            </div>
        `;
    };

    const handleShopeePaste = async (event: React.ClipboardEvent<HTMLDivElement>) => {
        const pastedText = event.clipboardData?.getData('text/plain')?.trim() || '';
        const productUrl = normalizeShopeeProductUrl(pastedText);

        if (!productUrl) return;

        event.preventDefault();

        try {
            const response = await fetch(`/api/shopee-preview?url=${encodeURIComponent(productUrl)}`);
            const payload = await response.json();

            if (!response.ok || !payload?.success || !payload?.data) {
                const editor = getEditorRef();
                if (editor) {
                    document.execCommand('insertHTML', false, `<a href="${productUrl}" target="_blank" rel="noopener noreferrer">${productUrl}</a>`);
                    updateEditorState();
                }
                return;
            }

            const cardHtml = buildShopeeProductCard({
                title: payload.data.title || 'Sản phẩm Shopee',
                description: payload.data.description || 'Xem chi tiết sản phẩm trên Shopee',
                image: payload.data.image || '/images/shopee.png',
                finalUrl: payload.data.finalUrl || productUrl,
            });

            const editor = getEditorRef();
            if (editor) {
                editor.focus();
                document.execCommand('insertHTML', false, cardHtml);
                updateEditorState();
            }
        } catch {
            const editor = getEditorRef();
            if (editor) {
                document.execCommand('insertHTML', false, `<a href="${productUrl}" target="_blank" rel="noopener noreferrer">${productUrl}</a>`);
                updateEditorState();
            }
        }
    };

    const applyCommand = (command: string, value?: string) => {
        const editor = getEditorRef();
        if (!editor) return;
        editor.focus();
        document.execCommand(command, false, value);
        updateEditorState();
    };

    const handleFontFamilyChange = (fontFamily: string) => {
        applyCommand('fontName', fontFamily);
    };

    const handleFontSizeChange = (size: string) => {
        applyCommand('fontSize', size);
    };

    const handlePrefixInsert = (blockType: string) => {
        if (blockType === 'p') {
            applyCommand('formatBlock', 'p');
            return;
        }
        if (blockType === 'h2') {
            applyCommand('formatBlock', 'h2');
            return;
        }
        if (blockType === 'h3') {
            applyCommand('formatBlock', 'h3');
            return;
        }
        if (blockType === 'blockquote') {
            applyCommand('formatBlock', 'blockquote');
            return;
        }
        if (blockType === 'pre') {
            applyCommand('formatBlock', 'pre');
        }
    };

    const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
        const files = Array.from(event.target.files || []);
        if (files.length === 0) return;

        const remain = Math.max(0, MAX_ATTACHMENTS - attachments.length);
        const next = files.slice(0, remain).map((file) => ({
            file,
            previewUrl: URL.createObjectURL(file),
        }));
        setAttachments((prev) => [...prev, ...next]);

        event.target.value = '';
    };

    const handleRemoveAttachment = (index: number) => {
        setAttachments((prev) => {
            const target = prev[index];
            if (target) URL.revokeObjectURL(target.previewUrl);
            return prev.filter((_, idx) => idx !== index);
        });
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!isAuthenticated || !user) {
            openLoginPrompt();
            return;
        }

        const { html, text } = updateEditorState();
        const normalizedReferenceLink = normalizeReferenceLink(referenceLink);
        if (referenceLink.trim() && !normalizedReferenceLink) {
            setNotification({
                type: 'error',
                message: 'Vui lòng nhập một đường dẫn hợp lệ bắt đầu bằng http:// hoặc https://.',
            });
            return;
        }
        if ((!text && !normalizedReferenceLink) || !title.trim()) return;

        const linkContent = normalizedReferenceLink
            ? `<p><strong>Link:</strong> <a href="${escapeHtml(normalizedReferenceLink)}" target="_blank" rel="noopener noreferrer" style="color: #f97316;">${escapeHtml(normalizedReferenceLink)}</a></p>`
            : '';
        const contentWithLink = `${linkContent}${html}`;

        setIsSubmitting(true);
        setNotification(null);

        try {
            // Get ID token for authentication
            const idToken = await user.getIdToken();
            if (!idToken) {
                throw new Error('Failed to get authentication token');
            }

            let imageUrls: string[] = [];

            // Step 1: Upload images if any
            if (attachments.length > 0) {
                setIsUploadingImages(true);
                const formData = new FormData();
                attachments.forEach((item) => {
                    formData.append('files', item.file);
                });

                try {
                    const uploadResponse = await fetch('/api/forum/upload-images', {
                        method: 'POST',
                        body: formData,
                    });

                    if (!uploadResponse.ok) {
                        const errorData = await uploadResponse.json();
                        const errorMessage = errorData.details || errorData.error || 'Failed to upload images';
                        throw new Error(errorMessage);
                    }

                    const uploadData = await uploadResponse.json();
                    imageUrls = uploadData.data.urls;
                } finally {
                    setIsUploadingImages(false);
                }
            }

            // Step 2: Create post
            const postResponse = await fetch('/api/forum/posts', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${idToken}`,
                },
                body: JSON.stringify({
                    title: title.trim(),
                    content: sanitizeDescriptionHTML(contentWithLink),
                    category,
                    prefix: prefix || 'share',
                    imageUrls,
                }),
            });

            if (!postResponse.ok) {
                const errorData = await postResponse.json();
                throw new Error(errorData.error || 'Failed to create post');
            }

            const postData = await postResponse.json();

            // Call the callback for backward compatibility
            if (onPostSubmit) {
                onPostSubmit(sanitizeDescriptionHTML(contentWithLink), `[${prefix.toUpperCase()}] ${title}`, {
                    category,
                    prefix,
                    images: attachments.map((item) => item.file),
                });
            }

            // Call the new callback with created post
            if (onPostCreated) {
                onPostCreated(postData.data);
            }

            setNotification({
                type: 'success',
                message: 'Bài viết đã được đăng thành công!',
            });

            resetForm();

            // Clear notification after 3 seconds
            setTimeout(() => setNotification(null), 3000);
        } catch (error) {
            console.error('[ForumPostForm] Submission error:', error);
            let errorMessage = error instanceof Error ? error.message : 'Có lỗi xảy ra khi đăng bài viết';

            // Provide helpful error messages
            if (errorMessage.includes('Cloudinary')) {
                errorMessage += ' (Xem docs/CLOUDINARY_SETUP.md để cấu hình)';
            }

            setNotification({
                type: 'error',
                message: errorMessage,
            });
        } finally {
            setIsSubmitting(false);
            setIsUploadingImages(false);
        }
    };

    return (
        <div className="mx-auto w-full max-w-3xl px-4 py-4">
            <div className="rounded-2xl border border-orange-200 bg-white p-4 shadow-sm transition-all duration-300 sm:p-6">
                <div className="flex items-start gap-3 sm:gap-4">
                    {/* Avatar */}
                    <div className="mt-1 shrink-0">
                        {userAvatar ? (
                            <Image
                                src={userAvatar}
                                alt={userName}
                                width={40}
                                height={40}
                                className="rounded-full object-cover"
                            />
                        ) : (
                            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-linear-to-br from-orange-400 to-amber-500 text-sm font-bold text-white">
                                {userName.charAt(0).toUpperCase()}
                            </div>
                        )}
                    </div>

                    {/* Form */}
                    <form onSubmit={handleSubmit} className="w-full">
                        {authNotice && !isAuthenticated && (
                            <div className="mb-3 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-800">
                                Bạn cần đăng nhập để đăng bài. Vui lòng bấm nút đăng nhập ở góc phải header.
                            </div>
                        )}

                        {notification && (
                            <div className={`mb-3 flex items-center gap-2 rounded-xl border px-3 py-2 text-sm transition ${notification.type === 'success'
                                ? 'border-green-200 bg-green-50 text-green-800'
                                : notification.type === 'error'
                                    ? 'border-red-200 bg-red-50 text-red-800'
                                    : 'border-blue-200 bg-blue-50 text-blue-800'
                                }`}>
                                {notification.type === 'success' ? (
                                    <CheckCircle size={16} className="shrink-0" />
                                ) : (
                                    <AlertCircle size={16} className="shrink-0" />
                                )}
                                <span>{notification.message}</span>
                            </div>
                        )}

                        {!isExpanded ? (
                            <input
                                type="text"
                                placeholder="Bạn muốn chia sẻ điều gì..."
                                onClick={() => {
                                    if (!isAuthenticated) {
                                        openLoginPrompt();
                                        return;
                                    }
                                    setAuthNotice(false);
                                    setIsExpanded(true);
                                    setTimeout(() => {
                                        const editor = getEditorRef();
                                        editor?.focus();
                                    }, 0);
                                }}
                                readOnly
                                className="w-full cursor-pointer rounded-full border border-gray-200 bg-gray-50 px-4 py-3 text-sm text-gray-700 outline-none transition hover:bg-gray-100"
                            />
                        ) : (
                            <div className="space-y-3">
                                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                                    <div>
                                        <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-600">
                                            Danh mục
                                        </label>
                                        <select
                                            value={category}
                                            onChange={(event) => setCategory(event.target.value)}
                                            className="w-full rounded-xl border border-orange-200 px-3 py-2.5 text-sm text-slate-700 outline-none transition focus:border-orange-400 focus:ring-2 focus:ring-orange-200"
                                        >
                                            <option value="general">Mạng Xã hội</option>
                                            <option value="marketing">Digital Marketing</option>
                                            <option value="adsense">Google AdSense</option>
                                            <option value="software">Software & Tool</option>
                                            <option value="database">Database</option>
                                            <option value="game">Game</option>
                                            <option value="webdev">Website</option>
                                            <option value="mobile">App Mobile</option>
                                            <option value="ai">AI & Chatbot</option>
                                            <option value="ecommerce">Thương mại điện tử</option>
                                            <option value="content">Tài khoản số</option>
                                            <option value="seo">SEO</option>
                                            <option value="design">UI/UX</option>
                                            <option value="hosting">Hosting & Server</option>
                                            <option value="security">Bảo mật</option>
                                            <option value="MMO">MMO</option>
                                            <option value="other">Khác...</option>

                                        </select>
                                    </div>

                                    <div>
                                        <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-600">
                                            Tiền tố
                                        </label>
                                        <select
                                            value={prefix}
                                            onChange={(event) => setPrefix(event.target.value)}
                                            className="w-full rounded-xl border border-orange-200 px-3 py-2.5 text-sm text-slate-700 outline-none transition focus:border-orange-400 focus:ring-2 focus:ring-orange-200"
                                        >
                                            <option value="guide">[Hướng dẫn]</option>
                                            <option value="news">[Tin tức]</option>
                                            <option value="knowledge">[Kiến thức]</option>
                                            <option value="trade">[Mua bán]</option>
                                            <option value="share">[Chia sẻ]</option>
                                            <option value="warning">[Cảnh báo]</option>
                                            <option value="question">[Hỏi đáp]</option>
                                        </select>
                                    </div>
                                </div>

                                <input
                                    type="text"
                                    value={title}
                                    onChange={(e) => setTitle(e.target.value)}
                                    placeholder="Tiêu đề bài viết..."
                                    autoFocus
                                    className="w-full rounded-xl border border-orange-200 px-4 py-2.5 text-sm font-semibold text-slate-800 outline-none transition placeholder:text-gray-400 focus:border-orange-400 focus:ring-2 focus:ring-orange-200"
                                />

                                <div className="relative">
                                    <Link2 className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-orange-400" />
                                    <input
                                        type="url"
                                        value={referenceLink}
                                        onChange={(event) => setReferenceLink(event.target.value)}
                                        placeholder="Dán Link (không bắt buộc)"
                                        aria-label="Link"
                                        className="w-full rounded-xl border border-orange-200 py-2.5 pl-10 pr-4 text-sm text-slate-700 outline-none transition placeholder:text-slate-400 focus:border-orange-400 focus:ring-2 focus:ring-orange-200"
                                    />
                                </div>

                                <div className="space-y-2">
                                    <label className="block text-xs font-semibold uppercase tracking-wide text-slate-600">
                                        Nội dung
                                    </label>
                                    <div className="rounded-xl border border-slate-700/30 bg-[#ebb95c] p-2">
                                        <div className="flex flex-wrap items-center gap-1 text-white">
                                            <select
                                                onChange={(event) => handleFontFamilyChange(event.target.value)}
                                                defaultValue="Arial"
                                                className="mr-2 rounded-md border border-slate-600 bg-[#e6b223] px-2 py-1 text-xs"
                                            >
                                                <option value="Arial">Arial</option>
                                                <option value="Tahoma">Tahoma</option>
                                                <option value="Verdana">Verdana</option>
                                                <option value="Georgia">Georgia</option>
                                                <option value="Courier New">Courier New</option>
                                            </select>
                                            <select
                                                onChange={(event) => handleFontSizeChange(event.target.value)}
                                                defaultValue="3"
                                                className="mr-2 rounded-md border border-slate-600 bg-[#e6b223] px-2 py-1 text-xs"
                                            >
                                                <option value="1">10px</option>
                                                <option value="2">12px</option>
                                                <option value="3">14px</option>
                                                <option value="4">16px</option>
                                                <option value="5">18px</option>
                                                <option value="6">24px</option>
                                                <option value="7">32px</option>
                                            </select>
                                            <select
                                                onChange={(event) => handlePrefixInsert(event.target.value)}
                                                defaultValue="p"
                                                className="mr-2 rounded-md border border-slate-600 bg-[#e6b223] px-2 py-1 text-xs"
                                            >
                                                <option value="p">Normal</option>
                                                <option value="h2">Heading 2</option>
                                                <option value="h3">Heading 3</option>
                                                <option value="blockquote">Quote</option>
                                                <option value="pre">Code Block</option>
                                            </select>
                                            <button type="button" onClick={() => applyCommand('bold')} className="rounded p-1.5 hover:bg-slate-700" aria-label="Bold"><Bold size={14} /></button>
                                            <button type="button" onClick={() => applyCommand('italic')} className="rounded p-1.5 hover:bg-slate-700" aria-label="Italic"><Italic size={14} /></button>
                                            <button type="button" onClick={() => applyCommand('underline')} className="rounded p-1.5 hover:bg-slate-700" aria-label="Underline"><Underline size={14} /></button>
                                            <button type="button" onClick={() => applyCommand('strikeThrough')} className="rounded p-1.5 hover:bg-slate-700" aria-label="Strike"><Strikethrough size={14} /></button>
                                            <button type="button" onClick={() => applyCommand('insertUnorderedList')} className="rounded p-1.5 hover:bg-slate-700" aria-label="Bullet list"><List size={14} /></button>
                                            <button type="button" onClick={() => applyCommand('insertOrderedList')} className="rounded p-1.5 hover:bg-slate-700" aria-label="Number list"><ListOrdered size={14} /></button>
                                            <button type="button" onClick={() => applyCommand('formatBlock', 'blockquote')} className="rounded p-1.5 hover:bg-slate-700" aria-label="Quote"><Quote size={14} /></button>
                                            <button type="button" onClick={() => applyCommand('formatBlock', 'pre')} className="rounded p-1.5 hover:bg-slate-700" aria-label="Code"><Code2 size={14} /></button>
                                            <button
                                                type="button"
                                                onClick={() => {
                                                    const url = window.prompt('Nhập link URL:');
                                                    if (url) applyCommand('createLink', url);
                                                }}
                                                className="rounded p-1.5 hover:bg-slate-700"
                                                aria-label="Link"
                                            >
                                                <Link2 size={14} />
                                            </button>
                                        </div>
                                    </div>
                                </div>

                                <div className="relative">
                                    {isEditorEmpty && (
                                        <span className="pointer-events-none absolute left-4 top-3 text-sm text-gray-400">
                                            Viết nội dung bài viết của bạn... (có thể sao chép và dán từ nơi khác)
                                        </span>
                                    )}
                                    <div
                                        ref={editorRef}
                                        contentEditable
                                        suppressContentEditableWarning
                                        onInput={updateEditorState}
                                        onPaste={handleShopeePaste}
                                        className="min-h-36 w-full rounded-xl border border-orange-200 px-4 py-3 text-sm text-slate-700 outline-none transition focus:border-orange-400 focus:ring-2 focus:ring-orange-200"
                                    />
                                </div>

                                <div className="space-y-2">
                                    <div className="flex items-center justify-between">
                                        <label className="text-xs font-semibold uppercase tracking-wide text-slate-600">
                                            Đính kèm ảnh (tối đa {MAX_ATTACHMENTS})
                                        </label>
                                        <label className={`inline-flex cursor-pointer items-center gap-2 rounded-lg border px-3 py-1.5 text-xs font-semibold transition ${attachments.length >= MAX_ATTACHMENTS
                                            ? 'cursor-not-allowed border-gray-200 text-gray-400'
                                            : 'border-orange-200 text-orange-700 hover:bg-orange-50'
                                            }`}>
                                            <ImagePlus size={14} />
                                            Thêm ảnh
                                            <input
                                                type="file"
                                                accept="image/*"
                                                multiple
                                                disabled={attachments.length >= MAX_ATTACHMENTS}
                                                onChange={handleFileChange}
                                                className="hidden"
                                            />
                                        </label>
                                    </div>

                                    {attachments.length > 0 && (
                                        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                                            {attachments.map((item, index) => (
                                                <div key={`${item.file.name}-${index}`} className="relative overflow-hidden rounded-xl border border-orange-200">
                                                    <Image
                                                        src={item.previewUrl}
                                                        alt={`Attachment ${index + 1}`}
                                                        width={180}
                                                        height={120}
                                                        className="h-24 w-full object-cover"
                                                    />
                                                    <button
                                                        type="button"
                                                        onClick={() => handleRemoveAttachment(index)}
                                                        className="absolute right-1 top-1 rounded-full bg-black/60 p-1 text-white transition hover:bg-black/80"
                                                        aria-label="Xóa ảnh"
                                                    >
                                                        <X size={12} />
                                                    </button>
                                                </div>
                                            ))}
                                        </div>
                                    )}
                                </div>

                                <div className="flex justify-end gap-2 sm:gap-3">
                                    <button
                                        type="button"
                                        onClick={resetForm}
                                        disabled={isSubmitting || isUploadingImages}
                                        className="inline-flex items-center gap-2 rounded-lg border border-gray-300 px-4 py-2 text-sm font-semibold text-gray-700 transition hover:bg-gray-50 disabled:opacity-60 disabled:cursor-not-allowed"
                                    >
                                        <X size={16} />
                                        Hủy
                                    </button>
                                    <button
                                        type="submit"
                                        disabled={isSubmitting || isUploadingImages || !title.trim() || isEditorEmpty}
                                        className="inline-flex items-center gap-2 rounded-lg bg-linear-to-r from-orange-500 to-amber-500 px-5 py-2 text-sm font-semibold text-white shadow-md transition hover:brightness-105 disabled:opacity-60 disabled:cursor-not-allowed"
                                    >
                                        <Send size={16} />
                                        {isUploadingImages ? 'Đang tải ảnh...' : isSubmitting ? 'Đang gửi...' : 'Chia sẻ'}
                                    </button>
                                </div>
                            </div>
                        )}
                    </form>
                </div>
            </div>

            <LoginModal
                open={showLoginModal}
                onClose={() => setShowLoginModal(false)}
                onGoogleSignIn={async () => {
                    await signInWithGoogle();
                }}
                onGoogleSignInRedirect={async () => {
                    await signInWithGoogleRedirect();
                }}
            />
        </div>
    );
}
