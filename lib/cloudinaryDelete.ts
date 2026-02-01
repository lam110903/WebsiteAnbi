import { v2 as cloudinary } from 'cloudinary';

cloudinary.config({
    cloud_name: process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME,
    api_key: process.env.CLOUDINARY_API_KEY,
    api_secret: process.env.CLOUDINARY_API_SECRET,
});

/**
 * Xóa ảnh khỏi Cloudinary dựa trên URL
 * @param imageUrl - URL của ảnh trên Cloudinary
 * @returns Promise<boolean> - true nếu xóa thành công
 */
export async function deleteFromCloudinary(imageUrl: string): Promise<boolean> {
    try {
        if (!imageUrl) return false;

        // Trích xuất public_id từ URL Cloudinary
        // URL format: https://res.cloudinary.com/[cloud_name]/image/upload/[public_id].ext
        const urlParts = imageUrl.split('/');
        const fileName = urlParts[urlParts.length - 1]; // Lấy tên file cuối cùng
        const publicId = fileName.split('.')[0]; // Loại bỏ extension

        if (!publicId) {
            console.warn('Không thể trích xuất public_id từ URL:', imageUrl);
            return false;
        }

        // Gọi Cloudinary API để xóa
        const result = await cloudinary.uploader.destroy(publicId);

        if (result.result === 'ok') {
            console.log(`✅ Đã xóa ảnh khỏi Cloudinary: ${publicId}`);
            return true;
        } else {
            console.warn(`⚠️ Cloudinary trả về: ${result.result} cho ${publicId}`);
            return false;
        }
    } catch (error) {
        console.error('❌ Lỗi xóa ảnh từ Cloudinary:', error);
        return false;
    }
}
