import { NextRequest, NextResponse } from 'next/server';

// Using proxy pattern for Next.js 16+ instead of middleware convention
const blockedUserAgents = /\b(?:AhrefsBot|SemrushBot|MJ12bot|DotBot|PetalBot|Bytespider)\b/i;

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const userAgent = request.headers.get('user-agent') ?? '';

  if (blockedUserAgents.test(userAgent)) {
    return new NextResponse(null, { status: 403 });
  }

  if (pathname.startsWith('/api/admin/') && pathname !== '/api/admin/footer') {
    const response = NextResponse.next();
    response.headers.set('Cache-Control', 'private, no-store');
    return response;
  }
  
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
  matcher: ['/((?!_next/static|_next/image|favicon\\.ico|.*\\.[^/]+$).*)'],
};

