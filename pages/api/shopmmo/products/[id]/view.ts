import type { NextApiRequest, NextApiResponse } from 'next';
import connectDB from '@/lib/mongodb';
import ProductMMO from '@/lib/models/productMMO';

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  await connectDB();
  const { id } = req.query;

  if (!id || Array.isArray(id)) {
    return res.status(400).json({ error: 'Product ID is required' });
  }

  try {
    // Increment view count by 1
    const product = await ProductMMO.findByIdAndUpdate(
      String(id),
      { $inc: { views: 1 } },
      { new: true }
    ).lean();

    if (!product) {
      return res.status(404).json({ error: 'Product not found' });
    }

    return res.status(200).json({ data: product });
  } catch (error) {
    console.error('Error incrementing product views:', error);
    return res.status(500).json({ error: 'Internal server error' });
  }
}
