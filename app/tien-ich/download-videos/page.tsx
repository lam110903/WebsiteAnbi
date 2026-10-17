'use client';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import HeaderMMO from '@/app/components/ui/forum/HeaderMMO';
import NotifiMMO from '@/app/components/ui/forum/NotifiMMO';
import { useEffect, useState } from 'react';
import { Download, AlertCircle, CheckCircle, Loader, ArrowLeft } from 'lucide-react';
import LoginModal from '@/app/components/ui/LoginModal';
import useFirebaseAuth from '@/app/hooks/useFirebaseAuth';
import LuckyWheelButton from '@/app/components/layout/Lucky';

type DownloadApiSuccess = {
    success?: boolean;
    mode?: 'direct' | 'proxy';
    downloadUrl?: string;
    fileName?: string;
};

function DownloadVideos() {
    const router = useRouter();
    const { user, signInWithGoogle, signInWithGoogleRedirect } = useFirebaseAuth();
    const [videoUrl, setVideoUrl] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const [showLoginModal, setShowLoginModal] = useState(false);
    const [message, setMessage] = useState<{ type: 'success' | 'error' | 'info'; text: string } | null>(null);

    useEffect(() => {
        if (user) {
            setShowLoginModal(false);
        }
    }, [user]);

    const supportedPlatforms = [
        { name: 'Facebook', icon: '/images/facebook_gif.gif', pattern: 'facebook.com|fb.watch' },
        { name: 'TikTok', icon: '/images/tiktok_gif.gif', pattern: 'tiktok.com|vm.tiktok' },
        { name: 'Instagram', icon: '/images/ig_gif.gif', pattern: 'instagram.com' },
        { name: 'YouTube', icon: '/images/youtube_gif.gif', pattern: 'youtube.com|youtu.be' },
        { name: 'Bilibili', icon: null, pattern: 'bilibili.com|bilibili.tv|b23.tv' },
    ];

    const detectPlatform = (url: string) => {
        let hostname: string;
        try {
            hostname = new URL(url).hostname.toLowerCase();
        } catch {
            return null;
        }

        if (
            hostname === 'bilibili.com'
            || hostname.endsWith('.bilibili.com')
            || hostname === 'bilibili.tv'
            || hostname.endsWith('.bilibili.tv')
            || hostname === 'b23.tv'
            || hostname.endsWith('.b23.tv')
        ) {
            return 'Bilibili';
        }

        for (const platform of supportedPlatforms) {
            if (platform.pattern && new RegExp(platform.pattern, 'i').test(hostname)) {
                return platform.name;
            }
        }
        return null;
    };

    const handleDownload = async () => {
        if (!user) {
            setShowLoginModal(true);
            setMessage({ type: 'info', text: 'Vui lòng đăng nhập để tải video.' });
            return;
        }

        if (!videoUrl.trim()) {
            setMessage({ type: 'error', text: 'Vui lòng nhập link video' });
            return;
        }

        const platform = detectPlatform(videoUrl);
        if (!platform) {
            setMessage({ type: 'error', text: 'Link không được hỗ trợ. Vui lòng sử dụng link từ Facebook, TikTok, Instagram, YouTube hoặc Bilibili' });
            return;
        }

        setIsLoading(true);
        setMessage({ type: 'info', text: 'Đang xử lý, vui lòng chờ trong ít phút...' });

        try {
            const timestamp = new Date().toISOString().slice(0, 10);
            const fallbackFileName = `video_${platform.toLowerCase()}_${timestamp}.mp4`;

            // Prefer direct mode on production to avoid proxy stream interruptions (ERR_FAILED 200).
            if (platform !== 'Bilibili') {
                const directResponse = await fetch('/api/download-video', {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                    },
                    body: JSON.stringify({
                        url: videoUrl,
                        platform: platform,
                        mode: 'direct',
                    }),
                });

                if (directResponse.ok) {
                    const directPayload = (await directResponse.json()) as DownloadApiSuccess;
                    if (directPayload.downloadUrl) {
                        const a = document.createElement('a');
                        a.href = directPayload.downloadUrl;
                        a.target = '_blank';
                        a.rel = 'noopener noreferrer';
                        a.download = directPayload.fileName || fallbackFileName;
                        document.body.appendChild(a);
                        a.click();
                        document.body.removeChild(a);

                        setMessage({ type: 'success', text: 'Đã lấy link tải thành công!' });
                        setVideoUrl('');
                        return;
                    }
                }
            }

            // Fallback to proxy mode if direct link is unavailable.
            const proxyResponse = await fetch('/api/download-video', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    url: videoUrl,
                    platform: platform,
                    mode: 'proxy',
                }),
            });

            if (!proxyResponse.ok) {
                let errorMessage = 'Lỗi khi tải video';
                try {
                    const error = (await proxyResponse.json()) as { message?: string };
                    if (error?.message) errorMessage = error.message;
                } catch {
                    // Keep default message if response body is not JSON.
                }
                throw new Error(errorMessage);
            }

            // Proxy mode returns the real video file from our server, so the browser saves it correctly.
            const blob = await proxyResponse.blob();
            const downloadUrl = window.URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = downloadUrl;
            a.download = fallbackFileName;

            document.body.appendChild(a);
            a.click();
            window.URL.revokeObjectURL(downloadUrl);
            document.body.removeChild(a);

            setMessage({ type: 'success', text: 'Tải video thành công!' });
            setVideoUrl('');
        } catch (error) {
            const errorText = error instanceof Error ? error.message : String(error);
            const isNetworkError = errorText.toLowerCase().includes('failed to fetch') || errorText.toLowerCase().includes('networkerror');
            setMessage({
                type: 'error',
                text: isNetworkError
                    ? 'Kết nối tải video bị gián đoạn (ERR_FAILED). Vui lòng thử lại, tắt VPN/extension chặn quảng cáo, hoặc tải lại trang.'
                    : errorText || 'Lỗi khi tải video. Vui lòng thử lại.'
            });
        } finally {
            setIsLoading(false);
        }
    };

    const handlePaste = async () => {
        try {
            const text = await navigator.clipboard.readText();
            setVideoUrl(text);
            setMessage(null);
        } catch {
            setMessage({ type: 'error', text: 'Không thể truy cập clipboard' });
        }
    };

    const handleGoogleSignIn = async () => {
        try {
            await signInWithGoogle();
            setShowLoginModal(false);
        } catch (err) {
            console.error('Google sign-in failed', err);
            throw err;
        }
    };

    return (
        <div className="min-h-screen bg-gray-100">
            <NotifiMMO />
            <HeaderMMO />
            <LuckyWheelButton bottomOffset="3rem" />
            <div className="px-4 pt-4">
                <button
                    onClick={() => router.back()}
                    className="flex items-center gap-2 px-4 py-2 text-gray-700 hover:text-gray-900 bg-white rounded-lg shadow-md hover:shadow-lg transition-all duration-300 hover:-translate-y-0.5"
                >
                    <ArrowLeft size={20} />
                    <span className="font-semibold">Quay lại</span>
                </button>
            </div>
            <div className="container mx-auto px-4 py-8">
                <div className="max-w-2xl mx-auto">
                    <h1 className="text-3xl font-bold text-gray-900 mb-2">Tải Video Từ Link</h1>
                    <p className="text-lg text-gray-700 mb-8">Công cụ tải video nhanh chóng và dễ dàng từ các nền tảng phổ biến</p>

                    {/* Supported Platforms */}
                    <div className="bg-white rounded-lg shadow-md p-6 mb-6">
                        <h2 className="text-lg font-semibold text-gray-900 mb-4">Nền tảng được hỗ trợ</h2>
                        <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
                            {supportedPlatforms.map((platform) => (
                                <div key={platform.name} className="bg-linear-to-br from-orange-50 to-orange-100 rounded-lg p-4 text-center border-2 border-orange-200 flex flex-col items-center justify-center">
                                    <div className="w-12 h-12 mb-2 relative">
                                        {platform.icon ? (
                                            <Image src={platform.icon} alt={platform.name} fill className="object-contain" />
                                        ) : (
                                            <span className="flex h-full w-full items-center justify-center rounded-lg bg-[#00a1d6] text-sm font-bold text-white">B站</span>
                                        )}
                                    </div>
                                    <p className="font-semibold text-gray-900">{platform.name}</p>
                                </div>
                            ))}
                        </div>
                    </div>

                    {/* Input Form */}
                    <div className="bg-white rounded-lg shadow-md p-6 mb-6">
                        <label className="block text-sm font-semibold text-gray-900 mb-3">Dán link video của bạn</label>
                        <div className="flex flex-col sm:flex-row gap-2 mb-4">
                            <input
                                type="text"
                                value={videoUrl}
                                onChange={(e) => {
                                    setVideoUrl(e.target.value);
                                    setMessage(null);
                                }}
                                placeholder="Ví dụ: https://www.facebook.com/video/... hoặc https://www.bilibili.com/video/..."
                                className="flex-1 px-4 py-3 border-2 border-gray-300 rounded-lg focus:outline-none focus:border-orange-500 transition"
                                onKeyPress={(e) => e.key === 'Enter' && handleDownload()}
                            />
                            <button
                                onClick={handlePaste}
                                className="px-4 py-3 bg-gray-500 hover:bg-gray-600 text-white font-semibold rounded-lg transition whitespace-nowrap"
                            >
                                Dán link
                            </button>
                        </div>

                        {/* Messages */}
                        {message && (
                            <div className={`flex items-center gap-2 p-3 rounded-lg mb-4 ${message.type === 'success' ? 'bg-green-50 border-l-4 border-green-500 text-green-800' :
                                message.type === 'error' ? 'bg-red-50 border-l-4 border-red-500 text-red-800' :
                                    'bg-blue-50 border-l-4 border-blue-500 text-blue-800'
                                }`}>
                                {message.type === 'success' && <CheckCircle size={20} />}
                                {message.type === 'error' && <AlertCircle size={20} />}
                                {message.type === 'info' && <Loader size={20} className="animate-spin" />}
                                <span>{message.text}</span>
                            </div>
                        )}

                        {/* Download Button */}
                        <button
                            onClick={handleDownload}
                            disabled={isLoading || !videoUrl.trim()}
                            className={`w-full py-3 px-4 rounded-lg font-semibold flex items-center justify-center gap-2 transition ${isLoading || !videoUrl.trim()
                                ? 'bg-gray-300 text-gray-600 cursor-not-allowed'
                                : 'bg-linear-to-r from-orange-500 to-orange-600 text-white hover:from-orange-600 hover:to-orange-700 shadow-lg'
                                }`}
                        >
                            {isLoading ? (
                                <>
                                    <Loader size={20} className="animate-spin" />
                                    Đang tải...
                                </>
                            ) : (
                                <>
                                    <Download size={20} />
                                    Tải Video
                                </>
                            )}
                        </button>
                    </div>

                    {/* Instructions */}
                    <div className="bg-blue-50 border-l-4 border-blue-500 rounded-lg p-6">
                        <h3 className="font-semibold text-blue-900 mb-3">📌 Hướng dẫn sử dụng</h3>
                        <ul className="space-y-2 text-blue-800 text-sm">
                            <li>1. Sao chép link video từ Facebook, TikTok, Instagram, YouTube hoặc Bilibili</li>
                            <li>2. Trước khi dán link vui lòng tùy chỉnh âm lượng của video sẽ tải xuống</li>
                            <li>3. Dán link vào ô nhập liệu phía trên hoặc click nút &quot;Dán link&quot;</li>
                            <li>4. Click nút &quot;Tải Video&quot; để bắt đầu tải</li>
                            <li>5. Video sẽ được tải về máy của bạn</li>
                        </ul>
                    </div>

                    {/* Disclaimer */}
                    <div className="bg-yellow-50 border-l-4 border-yellow-500 rounded-lg p-6 mt-6">
                        <p className="text-yellow-800 text-sm">
                            <strong>⚠️ Lưu ý:</strong> Công cụ này chỉ dành cho mục đích cá nhân. Vui lòng tôn trọng bản quyền và quyền sở hữu trí tuệ của các nhà sáng tạo.
                        </p>
                    </div>
                </div>
            </div>
            <LoginModal
                open={showLoginModal}
                onClose={() => setShowLoginModal(false)}
                onGoogleSignIn={handleGoogleSignIn}
                onGoogleSignInRedirect={signInWithGoogleRedirect}
            />
        </div>
    );
}

export default DownloadVideos;