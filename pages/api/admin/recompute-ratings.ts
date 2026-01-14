import type { NextApiRequest, NextApiResponse } from 'next';
import connectDB from '../../../lib/mongodb';
import Review from '../../../lib/models/review';
import Product from '../../../lib/models/product';

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ message: 'Method not allowed' });
  }

  const secret = req.headers['x-admin-secret'] || req.query.secret;
  if (secret !== process.env.ADMIN_SECRET) {
    return res.status(401).json({ message: 'Unauthorized' });
  }

  try {
    await connectDB();

    const reviews: Array<{ productId?: string; productName?: string; rating?: number }> = await Review.find({}).lean();
    const map: Record<string, { count: number; sum: number }> = {};

    for (const r of reviews) {
      const key = r.productId || r.productName;
      if (!key) continue;
      if (!map[key]) map[key] = { count: 0, sum: 0 };
      map[key].count += 1;
      map[key].sum += (r.rating || 0);
    }

    const updates: Array<Promise<unknown>> = [];
    for (const k of Object.keys(map)) {
      const avg = map[k].sum / map[k].count;
      // if k looks like an ObjectId (24 hex) try updating by _id, otherwise update by name
      if (/^[a-fA-F0-9]{24}$/.test(k)) {
        updates.push(Product.updateOne({ _id: k }, { $set: { rating: avg } }));
      } else {
        updates.push(Product.updateMany({ name: k }, { $set: { rating: avg } }));
      }
    }

    await Promise.all(updates);

    return res.status(200).json({ ok: true, updated: Object.keys(map).length });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ message: 'Internal error' });
  }
}
