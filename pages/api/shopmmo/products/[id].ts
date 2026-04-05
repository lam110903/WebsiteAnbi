import type { NextApiRequest, NextApiResponse } from 'next';
import connectDB from '@/lib/mongodb';
import ProductMMO from '@/lib/models/productMMO';
import { convertVideoUrl } from '@/lib/youtubeHelper';

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  await connectDB();
  const { id } = req.query;
  if (!id || Array.isArray(id)) return res.status(400).json({ error: 'Missing id' });

  try {
    if (req.method === 'DELETE') {
      const { userId } = req.query;
      const prod = await ProductMMO.findById(String(id));
      if (!prod) return res.status(404).json({ error: 'Product not found' });
      if (userId && String(prod.userId) !== String(userId)) {
        return res.status(403).json({ error: 'Forbidden' });
      }
      // Use findByIdAndDelete to ensure deletion works whether `prod` is a document or a plain object
      await ProductMMO.findByIdAndDelete(String(id));
      return res.status(200).json({ success: true });
    }

    if (req.method === 'PUT' || req.method === 'PATCH') {
      const updates = req.body || {};
      // allow only specific fields
      const allowed: Record<string, unknown> = {};
      if (updates.name) allowed.name = updates.name;
      if (updates.description) allowed.description = updates.description;
      if (updates.category) allowed.category = updates.category;
      if (Array.isArray(updates.images)) allowed.images = updates.images.map(String);
      if (updates.videoUrl) allowed.videoUrl = convertVideoUrl(updates.videoUrl);
      if (updates.price || updates.sellingPrice) allowed.sellingPrice = Number(updates.price ?? updates.sellingPrice);
      if (typeof updates.isActive !== 'undefined') allowed.isActive = !!updates.isActive;

      const prod = await ProductMMO.findByIdAndUpdate(String(id), allowed, { new: true }).lean();
      if (!prod) return res.status(404).json({ error: 'Product not found' });
      return res.status(200).json({ success: true, data: prod });
    }

    if (req.method === 'GET') {
      const prod = await ProductMMO.findById(String(id)).lean();
      if (!prod) return res.status(404).json({ error: 'Product not found' });
      return res.status(200).json({ data: prod });
    }

    if (req.method === 'POST') {
      // Increment view count
      console.log('Incrementing views for product:', id);
      const prod = await ProductMMO.findByIdAndUpdate(
        String(id),
        { $inc: { views: 1 } },
        { new: true }
      ).lean();
      if (!prod) return res.status(404).json({ error: 'Product not found' });
      console.log('Views incremented. New count:', prod.views);
      return res.status(200).json({ data: prod });
    }

    return res.status(405).json({ error: 'Method not allowed' });
  } catch (e) {
    const detail = e instanceof Error ? { message: e.message, stack: e.stack } : String(e);
    console.error('products/[id] error:', detail);
    return res.status(500).json({ error: 'Server error', detail });
  }
}
