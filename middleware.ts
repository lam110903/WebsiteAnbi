import { NextRequest, NextResponse } from 'next/server';

// Using proxy pattern for Next.js 16+ instead of middleware convention
export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  
  // Cho phép truy cập /admin/login mà không cần xác thực
  if (pathname === '/admin/login') {
    return NextResponse.next();
  }

  if (pathname === '/admin/box') {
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
  matcher: ['/admin/:path*'],
};

