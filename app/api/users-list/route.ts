import { NextResponse } from 'next/server';
import connectDB from '@/lib/mongodb';
import WebUser, { IWebUser } from '@/lib/models/webUser';

export async function GET() {
  try {
    await connectDB();

    const users = await WebUser.find()
      .select('uid email displayName nickname')
      .sort({ createdAt: -1 })
      .lean();

    const formattedUsers = users.map((user: IWebUser) => ({
      uid: user.uid,
      email: user.email,
      displayName: user.displayName || user.nickname || user.email || user.uid,
      label: `${user.displayName || user.nickname || user.email || 'Unknown'} (${user.uid})`,
    }));

    return NextResponse.json(
      {
        success: true,
        data: formattedUsers,
      },
      { status: 200 }
    );
  } catch (error) {
    console.error('Error fetching users list:', error);
    return NextResponse.json(
      { error: 'Lỗi khi tải danh sách tài khoản' },
      { status: 500 }
    );
  }
}
