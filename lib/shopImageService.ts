/**
 * Utility functions for managing shop images
 */

export interface ShopImage {
  _id?: string;
  name: string;
  description?: string;
  imageUrl: string;
  cloudinaryPublicId: string;
  category?: string;
  displayOrder?: number;
  isActive?: boolean;
  createdAt?: Date;
  updatedAt?: Date;
}

export interface UploadImageResponse {
  success: boolean;
  message?: string;
  data?: ShopImage;
  error?: string;
  details?: string;
}

/**
 * Tải ảnh lên shop
 */
export async function uploadShopImage(
  file: File,
  name: string,
  description?: string,
  category?: string,
  displayOrder?: number
): Promise<UploadImageResponse> {
  try {
    const formData = new FormData();
    formData.append('file', file);
    formData.append('name', name);
    if (description) formData.append('description', description);
    if (category) formData.append('category', category);
    if (displayOrder !== undefined) formData.append('displayOrder', displayOrder.toString());

    const response = await fetch('/api/shop-images', {
      method: 'POST',
      body: formData,
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.error || 'Lỗi khi tải ảnh lên');
    }

    return {
      success: true,
      message: data.message,
      data: data.data,
    };
  } catch (error) {
    return {
      success: false,
      error: 'Lỗi khi tải ảnh lên',
      details: error instanceof Error ? error.message : String(error),
    };
  }
}

/**
 * Cập nhật ảnh
 */
export async function updateShopImage(
  imageId: string,
  updates: {
    file?: File;
    name: string;
    description?: string;
    category?: string;
    displayOrder?: number;
  }
): Promise<UploadImageResponse> {
  try {
    const formData = new FormData();
    formData.append('imageId', imageId);
    formData.append('name', updates.name);
    if (updates.file) formData.append('file', updates.file);
    if (updates.description) formData.append('description', updates.description);
    if (updates.category) formData.append('category', updates.category);
    if (updates.displayOrder !== undefined) formData.append('displayOrder', updates.displayOrder.toString());

    const response = await fetch('/api/shop-images', {
      method: 'PUT',
      body: formData,
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.error || 'Lỗi khi cập nhật ảnh');
    }

    return {
      success: true,
      message: data.message,
      data: data.data,
    };
  } catch (error) {
    return {
      success: false,
      error: 'Lỗi khi cập nhật ảnh',
      details: error instanceof Error ? error.message : String(error),
    };
  }
}

/**
 * Xóa ảnh
 */
export async function deleteShopImage(imageId: string): Promise<{ success: boolean; message?: string; error?: string }> {
  try {
    const response = await fetch(`/api/shop-images?id=${imageId}`, {
      method: 'DELETE',
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.error || 'Lỗi khi xóa ảnh');
    }

    return {
      success: true,
      message: data.message,
    };
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Lỗi khi xóa ảnh',
    };
  }
}

/**
 * Lấy danh sách ảnh shop
 */
export async function getShopImages(): Promise<{ success: boolean; data?: ShopImage[]; error?: string }> {
  try {
    const response = await fetch('/api/shop-images', {
      method: 'GET',
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.error || 'Lỗi khi lấy danh sách ảnh');
    }

    return {
      success: true,
      data: data.data,
    };
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Lỗi khi lấy danh sách ảnh',
    };
  }
}
