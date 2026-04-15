import { NextRequest, NextResponse } from 'next/server';

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // 1. CHẶN TRUY CẬP CÔNG KHAI (Mọi thứ không bắt đầu bằng /admin)
  // Bạn có thể lọc thêm để không chặn các file tĩnh như favicon, images, v.v.
  if (!pathname.startsWith('/admin') && !pathname.startsWith('/_next') && !pathname.includes('.')) {
    // Trả về một trang trống với mã trạng thái 503 (Bảo trì) hoặc 200 tùy bạn
    return new NextResponse('Site under maintenance', { status: 503 });
    
    // Hoặc nếu muốn trắng tinh hoàn toàn, dùng:
    // return new NextResponse(null, { status: 200 });
  }

  // 2. LOGIC ADMIN HIỆN TẠI CỦA BẠN
  // Cho phép truy cập /admin/login mà không cần xác thực
  if (pathname === '/admin/login') {
    return NextResponse.next();
  }

  // Kiểm tra nếu là đường dẫn admin khác
  if (pathname.startsWith('/admin')) {
    const adminLoginCookie = request.cookies.get('admin_logged_in')?.value;

    // Nếu không có cookie đăng nhập, chuyển hướng tới trang đăng nhập
    if (adminLoginCookie !== 'true') {
      const loginUrl = new URL('/admin/login', request.url);
      loginUrl.searchParams.set('callbackUrl', pathname);
      return NextResponse.redirect(loginUrl);
    }
  }

  return NextResponse.next();
}

export const config = {
  // Cập nhật matcher để middleware chạy trên TOÀN BỘ trang web
  matcher: ['/((?!api|_next/static|_next/image|favicon.ico).*)'],
};