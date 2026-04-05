import type { NextApiRequest, NextApiResponse } from 'next';
import connectDBManage from '@/lib/mongodbManageShop';
import { getManageProductModel } from '@/lib/models/manageProductMMO';
import formidable, { File } from 'formidable';
import { v2 as cloudinary } from 'cloudinary';

export const config = { api: { bodyParser: false } };

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
});

async function uploadImage(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    cloudinary.uploader.upload(file.filepath, { folder: 'manage-shop' }, (error, result) => {
      if (error || !result) return reject(error || new Error('No result from Cloudinary'));
      resolve(result.secure_url);
    });
  });
}

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  const mongoose = await connectDBManage();
  const ProductMMO = getManageProductModel(mongoose);

  if (req.method === 'POST') {
    const form = formidable({ multiples: true, keepExtensions: true, maxFileSize: 5 * 1024 * 1024 });
    form.parse(req, async (err: unknown, fields: formidable.Fields, files: formidable.Files) => {
      if (err) return res.status(400).json({ error: 'Lỗi upload file', detail: String(err) });
      try {
        const getField = (k: string) => {
          let v = fields[k] as string | string[] | undefined;
          if (Array.isArray(v)) v = v[0];
          if (typeof v !== 'string') return undefined;
          const s = v.trim();
          if (s.startsWith('[') && s.endsWith(']')) {
            try { const jsonSafe = s.replace(/'/g, '"'); const parsed = JSON.parse(jsonSafe); if (Array.isArray(parsed)) return parsed[0]; } catch {}
          }
          return s;
        };

        const name = getField('name') || '';
        const description = getField('description') || '';
        const category = getField('category') || '';
        const price = Number(getField('price') || '0') || 0;
        const videoUrl = getField('videoUrl') || '';
        const userId = getField('userId') || '';

        const images: string[] = [];
        if (files.images) {
          const fileArr = Array.isArray(files.images) ? files.images : [files.images];
          for (const file of fileArr) images.push(await uploadImage(file as File));
        }

        const product = await ProductMMO.create({
          name, description, category, sellingPrice: price, originalPrice: price, images, videoUrl,
          inventory: 1, sold: 0, isOutstanding: false, isDiscounted: false, isBestSelling: false, isActive: true, userId: userId || '',
        });
        return res.status(200).json({ success: true, product });
      } catch (e) {
        const detail = e instanceof Error ? { message: e.message, stack: e.stack } : String(e);
        console.error('manage-shop create error:', detail);
        return res.status(500).json({ error: 'Lỗi lưu sản phẩm', detail });
      }
    });
  } else if (req.method === 'GET') {
    const { userId } = req.query;
    const filter: Record<string, unknown> = {};
    if (userId) filter.userId = String(userId);
    const products = await ProductMMO.find(filter).sort({ createdAt: -1 }).lean();
    return res.status(200).json({ data: products });
  }

  return res.status(405).json({ error: 'Method not allowed' });
}
