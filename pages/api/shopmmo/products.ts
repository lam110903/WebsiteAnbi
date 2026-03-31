import type { NextApiRequest, NextApiResponse } from 'next';
import connectDB from '@/lib/mongodb';
import ProductMMO from '@/lib/models/productMMO';
import formidable, { File } from 'formidable';
import { v2 as cloudinary } from 'cloudinary';

export const config = {
  api: {
    bodyParser: false,
  },
};

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
});

async function uploadImage(file: File): Promise<string> {
  // Upload to Cloudinary
  return new Promise((resolve, reject) => {
    cloudinary.uploader.upload(
      file.filepath,
      { folder: 'shopmmo' },
      (error, result) => {
        if (error || !result) return reject(error || new Error('No result from Cloudinary'));
        resolve(result.secure_url);
      }
    );
  });
}

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  await connectDB();
  if (req.method === 'POST') {
    const form = formidable({
      multiples: true,
      keepExtensions: true,
      maxFileSize: 5 * 1024 * 1024,
    });

    form.parse(req, async (err: unknown, fields: formidable.Fields, files: formidable.Files) => {
      if (err) return res.status(400).json({ error: 'Lỗi upload file' });
      try {
        const { name, description, category, price, videoUrl } = fields;
        const images: string[] = [];
        if (files.images) {
          const fileArr = Array.isArray(files.images) ? files.images : [files.images];
          for (const file of fileArr) {
            images.push(await uploadImage(file as File));
          }
        }
        const product = await ProductMMO.create({
          name,
          description,
          category,
          sellingPrice: price,
          originalPrice: price,
          images,
          videoUrl,
          inventory: 1,
          sold: 0,
          isOutstanding: false,
          isDiscounted: false,
          isBestSelling: false,
        });
        return res.status(200).json({ success: true, product });
      } catch (e) {
        return res.status(500).json({ error: 'Lỗi lưu sản phẩm', detail: e });
      }
    });
  } else if (req.method === 'GET') {
    // Lấy danh sách sản phẩm
    const products = await ProductMMO.find().sort({ createdAt: -1 }).lean();
    return res.status(200).json({ data: products });
  } else {
    return res.status(405).json({ error: 'Method not allowed' });
  }
}
