import type { NextApiRequest, NextApiResponse } from 'next';
import connectDB from '@/lib/mongodb';
import ProductMMO from '@/lib/models/productMMO';
import formidable, { File } from 'formidable';
import { v2 as cloudinary } from 'cloudinary';
import { convertVideoUrl } from '@/lib/youtubeHelper';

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
      if (err) {
        console.error('Form parse error:', err);
        return res.status(400).json({ error: 'Lỗi upload file', detail: String(err) });
      }
      try {
        // Normalize fields: formidable may return arrays for fields, take first value when needed
        const getField = (k: string) => {
          let v = fields[k] as string | string[] | undefined;
          if (Array.isArray(v)) v = v[0];
          if (typeof v !== 'string') return undefined;
          const s = v as string;
          // If the field is serialized as an array-like string "['a']" or "["a"]", normalize it
          const trimmed = s.trim();
          if (trimmed.startsWith('[') && trimmed.endsWith(']')) {
            try {
              // Try JSON parse after replacing single quotes with double quotes
              const jsonSafe = trimmed.replace(/'/g, '"');
              const parsed = JSON.parse(jsonSafe);
              if (Array.isArray(parsed)) return parsed[0];
            } catch {
              // fallback: extract first quoted token
              const m = trimmed.match(/['"]?([^'",\]]+)['"]?/);
              if (m && m[1]) return m[1];
            }
          }
          return s;
        };

        const name = getField('name') || '';
        const description = getField('description') || '';
        const category = getField('category') || '';
        const priceStr = getField('price') || '0';
        const price = Number(priceStr) || 0;
        const videoUrl = convertVideoUrl(getField('videoUrl') || '');
        const userId = getField('userId') || '';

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
          isActive: true,
          userId: userId || '',
        });
        return res.status(200).json({ success: true, product });
      } catch (e) {
        console.error('Product create error:', e);
        // Ensure error is serializable
        const detail = e instanceof Error ? { message: e.message, stack: e.stack } : String(e);
        return res.status(500).json({ error: 'Lỗi lưu sản phẩm', detail });
      }
    });
  } else if (req.method === 'GET') {
    // Lấy danh sách sản phẩm
    const { userId } = req.query;
    const filter: { userId?: string } = {};
    if (userId) filter.userId = String(userId);
    const products = await ProductMMO.find(filter).sort({ createdAt: -1 }).lean();
    return res.status(200).json({ data: products });
  } else {
    return res.status(405).json({ error: 'Method not allowed' });
  }
}
