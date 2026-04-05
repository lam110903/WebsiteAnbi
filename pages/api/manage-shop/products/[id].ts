import type { NextApiRequest, NextApiResponse } from 'next';
import connectDBManage from '@/lib/mongodbManageShop';
import { getManageProductModel } from '@/lib/models/manageProductMMO';

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  const mongoose = await connectDBManage();
  const ProductMMO = getManageProductModel(mongoose);
  const { id } = req.query;

  if (!id || Array.isArray(id)) return res.status(400).json({ error: 'Invalid id' });

  if (req.method === 'GET') {
    const doc = await ProductMMO.findById(id).lean();
    if (!doc) return res.status(404).json({ error: 'Not found' });
    return res.status(200).json({ data: doc });
  }
  async function handleUpdate() {
    try {
      const body = (req.body ?? {}) as Record<string, unknown>;
      const allowed: Record<string, unknown> = {};
      if (typeof body.name === 'string' && body.name.trim()) allowed.name = body.name as string;
      if (typeof body.description === 'string') allowed.description = body.description as string;
      if (body.sellingPrice !== undefined) {
        const sp = Number(body.sellingPrice as unknown) || 0;
        allowed.sellingPrice = sp;
      }
      if (typeof body.isActive !== 'undefined') allowed.isActive = Boolean(body.isActive);

      const updated = await ProductMMO.findByIdAndUpdate(String(id), { $set: allowed }, { new: true }).lean();
      return res.status(200).json({ data: updated });
    } catch (e) {
      return res.status(500).json({ error: 'Update failed', detail: e instanceof Error ? e.message : String(e) });
    }
  }

  if (req.method === 'PUT' || req.method === 'PATCH' || req.method === 'POST') {
    return await handleUpdate();
  }

  if (req.method === 'DELETE') {
    try {
      const { userId } = req.query;
      const doc = await ProductMMO.findById(id);
      if (!doc) return res.status(404).json({ error: 'Not found' });
      if (userId && String(doc.userId) !== String(userId)) return res.status(403).json({ error: 'Forbidden' });
      await ProductMMO.findByIdAndDelete(id);
      return res.status(200).json({ success: true });
    } catch (e) {
      return res.status(500).json({ error: 'Delete failed', detail: e instanceof Error ? e.message : String(e) });
    }
  }

  return res.status(405).json({ error: 'Method not allowed' });
}
