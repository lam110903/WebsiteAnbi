'use client';
import React, { useState, useEffect } from 'react';
import axios from 'axios';

interface Video {
    _id?: string;
    title: string;
    youtubeLink: string;
    channelName?: string;
    channelUrl?: string;
    productIds?: string[];
    createdAt?: string;
}

interface ApiResponse<T = Video> {
    success: boolean;
    data: T;
    error?: string;
}

interface VideoProductProps {
    productId?: string;
    onVideoSelected?: (videoId: string) => void;
}

function VideoProduct({ productId, onVideoSelected }: VideoProductProps) {
    const [videos, setVideos] = useState<Video[]>([]);
    const [videoUrl, setVideoUrl] = useState('');
    const [videoTitle, setVideoTitle] = useState('');
    const [loading, setLoading] = useState(false);
    const [message, setMessage] = useState('');
    const [selectedVideoId, setSelectedVideoId] = useState<string>('');

    // Lấy danh sách video khi component mount
    const fetchProductVideo = async () => {
        try {
            const response = await axios.get<ApiResponse<Video>>(`/api/admin/products/${productId}/video`);
            if (response.data?.data?._id) {
                setSelectedVideoId(response.data.data._id);
            }
        } catch (error) {
            console.error('Lỗi khi lấy video của sản phẩm:', error);
        }
    };

    useEffect(() => {
        // Chỉ fetch danh sách video khi không có productId
        if (!productId) {
            fetchVideos();
        } else {
            fetchProductVideo();
        }
    }, [productId]);

    const fetchVideos = async () => {
        try {
            const response = await axios.get<ApiResponse<Video[]>>('/api/admin/videos');
            setVideos(response.data?.data || []);
        } catch (error) {
            console.error('Lỗi khi lấy video:', error);
        }
    };

    const getYoutubeEmbedUrl = (url: string): string => {
        let videoId = '';
        if (url.includes('youtu.be/')) {
            videoId = url.split('youtu.be/')[1].split('?')[0];
        } else if (url.includes('youtube.com/watch?v=')) {
            videoId = url.split('v=')[1].split('&')[0];
        } else if (url.includes('youtube.com/embed/')) {
            videoId = url.split('embed/')[1];
        }
        return `https://www.youtube.com/embed/${videoId}`;
    };

    const handleAddVideo = async (e?: React.FormEvent | React.MouseEvent) => {
        if (e) {
            e.preventDefault();
            e.stopPropagation();
        }

        if (!videoUrl.trim()) {
            setMessage('Vui lòng nhập link YouTube');
            return;
        }

        setLoading(true);
        try {
            const response = await axios.post<ApiResponse<Video>>('/api/admin/videos', {
                youtubeLink: videoUrl.trim(),
                title: videoTitle.trim() || 'Video từ YouTube',
                channelName: '',
                channelUrl: '',
                productIds: productId ? [productId] : [],
            });

            if (response.data?.success) {
                const newVideo = response.data.data;
                setVideos([newVideo, ...videos]);
                setVideoUrl('');
                setVideoTitle('');
                setMessage('Thêm video YouTube thành công!');
                setTimeout(() => setMessage(''), 3000);

                // Nếu có productId, tự động chọn video mới thêm
                if (productId && newVideo._id) {
                    setSelectedVideoId(newVideo._id);
                    if (onVideoSelected) {
                        onVideoSelected(newVideo._id);
                    }
                }
            }
        } catch (error) {
            console.error('Lỗi khi thêm video:', error);
            setMessage('Lỗi khi thêm video. Vui lòng thử lại.');
        } finally {
            setLoading(false);
        }
    };

    const handleSelectVideo = async (videoId: string) => {
        if (!productId) {
            setMessage('Vui lòng chọn sản phẩm trước');
            return;
        }

        try {
            // Liên kết video với sản phẩm
            const response = await axios.post<ApiResponse<Video>>('/api/admin/products/assign-video', {
                productId,
                videoId,
            });

            if (response.data?.success) {
                setSelectedVideoId(videoId);
                setMessage('Gán video cho sản phẩm thành công!');
                setTimeout(() => setMessage(''), 3000);

                if (onVideoSelected) {
                    onVideoSelected(videoId);
                }
            }
        } catch (error) {
            console.error('Lỗi khi gán video:', error);
            setMessage('Lỗi khi gán video. Vui lòng thử lại.');
        }
    };

    const handleDeleteVideo = async (id: string) => {
        if (!confirm('Bạn có chắc muốn xóa video này?')) return;

        try {
            const response = await axios.delete<ApiResponse<Video>>(`/api/admin/videos/${id}`);
            if (response.data?.success) {
                setVideos(videos.filter(video => video._id !== id));
                // Se o vídeo deletado era o selecionado, limpar seleção
                if (selectedVideoId === id) {
                    setSelectedVideoId('');
                }
                setMessage('Xóa video thành công!');
                setTimeout(() => setMessage(''), 3000);
            }
        } catch (error) {
            console.error('Lỗi khi xóa video:', error);
            setMessage('Lỗi khi xóa video. Vui lòng thử lại.');
        }
    };

    const handleDeselectVideo = async () => {
        if (!productId) return;
        try {
            await axios.post('/api/admin/products/assign-video', {
                productId,
                videoId: null,
            });
            setSelectedVideoId('');
            setMessage('Bỏ chọn video thành công!');
            setTimeout(() => setMessage(''), 3000);
        } catch (error) {
            console.error('Lỗi khi bỏ chọn video:', error);
            setMessage('Lỗi khi bỏ chọn video. Vui lòng thử lại.');
        }
    };

    return (
        <div className="video-product-container p-6">
            <h1 className="text-2xl font-bold mb-6">Video sản phẩm ( Nếu có )</h1>

            {productId && (
                <div className="mb-6 p-4 bg-blue-50 border border-blue-300 rounded-lg">
                    <p className="text-sm text-blue-700 mb-2">
                        <span className="font-semibold">Mã sản phẩm:</span> {productId}
                    </p>
                    {selectedVideoId && (
                        <div className="space-y-3">
                            <p className="text-sm text-green-700">
                                <span className="font-semibold">✓ Video đã chọn:</span> {videos.find(v => v._id === selectedVideoId)?.title || 'Video'}
                            </p>
                            {/* Preview video đã chọn */}
                            <div className="aspect-video bg-black rounded-lg overflow-hidden">
                                <iframe
                                    width="100%"
                                    height="100%"
                                    src={getYoutubeEmbedUrl(videos.find(v => v._id === selectedVideoId)?.youtubeLink || '')}
                                    title={videos.find(v => v._id === selectedVideoId)?.title}
                                    frameBorder="0"
                                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                                    allowFullScreen
                                ></iframe>
                            </div>
                            <button
                                onClick={handleDeselectVideo}
                                className="text-sm bg-red-500 text-white px-3 py-1 rounded hover:bg-red-600 transition"
                            >
                                Bỏ chọn
                            </button>
                        </div>
                    )}
                    {!selectedVideoId && <p className="text-sm text-gray-600">Chưa chọn video. Hãy thêm video mới.</p>}
                </div>
            )}

            {!productId && (
                <div className="mb-6 p-4 bg-amber-50 border border-amber-300 rounded-lg">
                    <p className="text-sm text-amber-700">
                        💡 Bạn đang xem danh sách tất cả video. Để chỉnh sửa video cho sản phẩm cụ thể, hãy mở chế độ chỉnh sửa sản phẩm.
                    </p>
                </div>
            )}

            {/* Form thêm video - chỉ hiển thị khi có productId */}
            {productId && (
                <div className="mb-8 p-4 border border-gray-300 rounded-lg bg-gray-50">
                    <h2 className="text-lg font-semibold mb-1">Thêm video YouTube mới</h2>
                    <p className="text-sm text-blue-600 mb-4">
                        💡 Video mới sẽ được tự động gán cho sản phẩm này
                    </p>
                    <div className="space-y-4">
                        <div>
                            <label className="block text-sm font-medium mb-2">
                                Link YouTube <span className="text-red-500">*</span>
                            </label>
                            <input
                                type="url"
                                value={videoUrl}
                                onChange={(e) => setVideoUrl(e.target.value)}
                                placeholder="https://www.youtube.com/watch?v=... hoặc https://youtu.be/..."
                                className="w-full px-3 py-2 border border-gray-400 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                            />
                            <p className="text-xs text-gray-500 mt-1">Hỗ trợ: youtube.com/watch?v=... hoặc youtu.be/...</p>
                        </div>

                        <div>
                            <label className="block text-sm font-medium mb-2">
                                Tiêu đề Video (tùy chọn)
                            </label>
                            <input
                                type="text"
                                value={videoTitle}
                                onChange={(e) => setVideoTitle(e.target.value)}
                                placeholder="Nhập tiêu đề video, mặc định: Video từ YouTube"
                                className="w-full px-3 py-2 border border-gray-400 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                            />
                        </div>

                        <button
                            type="button"
                            onClick={handleAddVideo}
                            disabled={loading}
                            className="w-full bg-blue-500 text-white py-2 rounded-md hover:bg-blue-600 disabled:opacity-50 disabled:cursor-not-allowed font-medium transition"
                        >
                            {loading ? 'Đang thêm...' : 'Thêm Video YouTube'}
                        </button>

                        {message && (
                            <div className={`mt-2 p-3 rounded ${message.includes('Lỗi') ? 'bg-red-100 text-red-700' : 'bg-green-100 text-green-700'}`}>
                                {message}
                            </div>
                        )}
                    </div>
                </div>
            )}

            {/* Hiển thị danh sách video - chỉ khi không có productId */}
            {/* {!productId && (
                <div>
                    <h2 className="text-lg font-semibold mb-2">
                        Danh sách Video ({videos.length})
                    </h2>

                    {videos.length === 0 ? (
                        <p className="text-gray-500 text-center py-8">Chưa có video nào. Hãy thêm video YouTube!</p>
                    ) : (
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                            {videos.map((video) => (
                                <div key={video._id} className="border border-gray-300 rounded-lg overflow-hidden shadow-md hover:shadow-lg transition">
                                   
                                    <div className="aspect-video bg-black">
                                        <iframe
                                            width="100%"
                                            height="100%"
                                            src={getYoutubeEmbedUrl(video.youtubeLink)}
                                            title={video.title}
                                            frameBorder="0"
                                            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                                            allowFullScreen
                                        ></iframe>
                                    </div>

                                  
                                    <div className="p-4">
                                        <p className="font-medium mb-2 line-clamp-2">{video.title}</p>

                                        {video.channelName && (
                                            <p className="text-sm text-gray-600 mb-2">
                                                <span className="font-semibold">Kênh:</span> {video.channelName}
                                            </p>
                                        )}

                                        <p className="text-xs text-gray-500 mb-3 break-all line-clamp-2">
                                            {video.youtubeLink}
                                        </p>

                                        <div className="flex gap-2">
                                            <button
                                                onClick={() => window.open(video.youtubeLink, '_blank')}
                                                className="flex-1 bg-red-500 text-white py-2 rounded hover:bg-red-600 font-medium text-sm transition"
                                            >
                                                Xem
                                            </button>
                                            <button
                                                onClick={() => handleDeleteVideo(video._id!)}
                                                className="flex-1 bg-gray-400 text-white py-2 rounded hover:bg-gray-500 font-medium text-sm transition"
                                            >
                                                Xóa
                                            </button>
                                        </div>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            )} */}
        </div>
    );
}

export default VideoProduct;