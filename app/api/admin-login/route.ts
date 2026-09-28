import { NextResponse } from "next/server";
import { ADMIN_SESSION_MAX_AGE, createAdminSession } from '@/lib/adminSession'

export async function POST(req: Request) {
  const { username, password } = await req.json();
  const adminUser = process.env.ADMIN_USER || "";
  const adminPass = process.env.ADMIN_PASS || "";
  if (!adminUser || !adminPass) {
    return NextResponse.json({ success: false, error: "Thông tin đăng nhập admin chưa được cấu hình" }, { status: 500 });
  }

  if (username === adminUser && password === adminPass) {
    const response = NextResponse.json({ success: true });
    response.cookies.set('admin_session', createAdminSession(), {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      maxAge: ADMIN_SESSION_MAX_AGE,
      path: '/',
    });
    return response;
  }
  return NextResponse.json({ success: false, error: "Sai tài khoản hoặc mật khẩu" }, { status: 401 });
}
