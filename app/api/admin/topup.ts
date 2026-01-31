
import { NextResponse } from 'next/server';
import dbConnect from '../../../lib/mongodb';
import Topup from '../../../lib/models/topup';
 
 export async function GET() {
   try {
     await dbConnect();
     const topups = await Topup.find({ type: 'viettel-card' }).sort({ createdAt: -1 }).lean();
     console.log('API /api/admin/topup trả về:', topups);
     return NextResponse.json({ topups });
   } catch (error) {
     console.error('API /api/admin/topup lỗi:', error);
     return NextResponse.json({ error: 'Không thể lấy dữ liệu.' }, { status: 500 });
   }
 }
