import { NextRequest, NextResponse } from 'next/server';

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // Cho phép assets hoạt động
  const allowed =
    pathname.startsWith('/admin') ||
    pathname.startsWith('/_next') ||
    pathname.includes('.') ||
    pathname.startsWith('/api');

  if (!allowed) {
    const html = `
    <!DOCTYPE html>
    <html lang="vi">
    <head>
      <meta charset="UTF-8" />
      <meta name="viewport" content="width=device-width, initial-scale=1.0" />
      <title>Server Protection</title>

      <style>
        *{
          margin:0;
          padding:0;
          box-sizing:border-box;
          font-family:Arial, sans-serif;
        }

        body{
          background:#0f172a;
          color:white;
          height:100vh;
          display:flex;
          align-items:center;
          justify-content:center;
          overflow:hidden;
        }

        .bg{
          position:absolute;
          width:100%;
          height:100%;
          background:
            radial-gradient(circle at top left,#ef444422,transparent 40%),
            radial-gradient(circle at bottom right,#3b82f622,transparent 40%);
          filter:blur(40px);
        }

        .card{
          position:relative;
          z-index:2;
          width:90%;
          max-width:700px;
          background:rgba(255,255,255,0.05);
          border:1px solid rgba(255,255,255,0.1);
          backdrop-filter:blur(20px);
          border-radius:24px;
          padding:40px;
          text-align:center;
          box-shadow:0 0 40px rgba(0,0,0,0.4);
        }

        .icon{
          font-size:70px;
          margin-bottom:20px;
        }

        h1{
          font-size:38px;
          margin-bottom:15px;
        }

        p{
          color:#cbd5e1;
          line-height:1.7;
          font-size:17px;
        }

        .status{
          margin-top:30px;
          display:inline-block;
          background:#dc2626;
          color:white;
          padding:10px 18px;
          border-radius:999px;
          font-size:14px;
          font-weight:bold;
          animation:pulse 1.5s infinite;
        }

        @keyframes pulse{
          0%{
            box-shadow:0 0 0 0 rgba(220,38,38,0.7);
          }
          70%{
            box-shadow:0 0 0 20px rgba(220,38,38,0);
          }
          100%{
            box-shadow:0 0 0 0 rgba(220,38,38,0);
          }
        }

        .footer{
          margin-top:35px;
          color:#94a3b8;
          font-size:14px;
        }

        .code{
          margin-top:15px;
          color:#f87171;
          font-size:15px;
        }
      </style>
    </head>

    <body>
      <div class="bg"></div>

      <div class="card">
        <div class="icon">⚠️</div>

        <h1>Website Temporarily Unavailable</h1>

        <p>
          Hệ thống đang ghi nhận lưu lượng truy cập bất thường và một số cuộc tấn công vào máy chủ.
          Website hiện đang được bảo vệ và khắc phục sự cố.
        </p>

        <div class="status">
          SECURITY PROTECTION ENABLED
        </div>

        <div class="code">
          Error Code: 503 - Service Temporarily Unavailable
        </div>

        <div class="footer">
          Vui lòng thử lại sau vài phút.
        </div>
      </div>
    </body>
    </html>
    `;

    return new NextResponse(html, {
      status: 503,
      headers: {
        'Content-Type': 'text/html; charset=utf-8',
      },
    });
  }

  // LOGIN ADMIN
  if (pathname === '/admin/login') {
    return NextResponse.next();
  }

  // AUTH ADMIN
  if (pathname.startsWith('/admin')) {
    const adminLoginCookie =
      request.cookies.get('admin_logged_in')?.value;

    if (adminLoginCookie !== 'true') {
      const loginUrl = new URL('/admin/login', request.url);
      loginUrl.searchParams.set('callbackUrl', pathname);

      return NextResponse.redirect(loginUrl);
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: ['/((?!api|_next/static|_next/image|favicon.ico).*)'],
};