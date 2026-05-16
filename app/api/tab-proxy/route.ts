import { NextRequest, NextResponse } from 'next/server';

const INTERCEPT_SCRIPT = `
<script>
(() => {
  const proxyBase = '/api/tab-proxy?url=';

  const toProxyUrl = (value) => {
    try {
      const nextUrl = new URL(value, window.location.href);
      return proxyBase + encodeURIComponent(nextUrl.toString());
    } catch {
      return value;
    }
  };

  const intercept = (event) => {
    const anchor = event.target.closest('a[href]');
    if (!anchor) return;

    const href = anchor.getAttribute('href');
    if (!href || href.startsWith('javascript:') || href.startsWith('mailto:') || href.startsWith('tel:')) {
      return;
    }

    event.preventDefault();
    event.stopPropagation();
    window.location.href = toProxyUrl(href);
  };

  document.addEventListener('click', intercept, true);

  document.addEventListener('submit', (event) => {
    const form = event.target;
    if (!form || !form.action) return;

    event.preventDefault();
    window.location.href = toProxyUrl(form.action);
  }, true);

  window.open = (url) => {
    if (!url) return null;
    window.location.href = toProxyUrl(url);
    return null;
  };
})();
</script>`;

const injectShell = (html: string, baseHref: string) => {
  const baseTag = `<base href="${baseHref}">`;
  const metaTag = '<meta name="referrer" content="no-referrer">';

  if (/<head[^>]*>/i.test(html)) {
    return html.replace(/<head([^>]*)>/i, `<head$1>${metaTag}${baseTag}${INTERCEPT_SCRIPT}`);
  }

  return `<!doctype html><html><head>${metaTag}${baseTag}${INTERCEPT_SCRIPT}</head><body>${html}</body></html>`;
};

export async function GET(request: NextRequest) {
  const targetUrl = request.nextUrl.searchParams.get('url');

  if (!targetUrl) {
    return NextResponse.json({ success: false, message: 'Thiếu tham số url' }, { status: 400 });
  }

  let parsedUrl: URL;

  try {
    parsedUrl = new URL(targetUrl);
  } catch {
    return NextResponse.json({ success: false, message: 'URL không hợp lệ' }, { status: 400 });
  }

  if (!['http:', 'https:'].includes(parsedUrl.protocol)) {
    return NextResponse.json({ success: false, message: 'Chỉ hỗ trợ http/https' }, { status: 400 });
  }

  try {
    const response = await fetch(parsedUrl.toString(), {
      headers: {
        'user-agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36',
        accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
      },
      redirect: 'follow',
      cache: 'no-store',
    });

    const contentType = response.headers.get('content-type') || '';
    const text = await response.text();

    if (!contentType.includes('text/html')) {
      const fallback = `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${parsedUrl.hostname}</title></head><body style="font-family:Arial,sans-serif;padding:24px"><h1>${parsedUrl.hostname}</h1><p>Loại nội dung này không phải HTML nên chỉ hiển thị đường dẫn gốc.</p><p><a href="${parsedUrl.toString()}" target="_blank" rel="noreferrer">Mở link gốc</a></p></body></html>`;
      return new NextResponse(fallback, {
        headers: { 'content-type': 'text/html; charset=utf-8' },
      });
    }

    const proxiedHtml = injectShell(text, parsedUrl.toString());

    return new NextResponse(proxiedHtml, {
      headers: {
        'content-type': 'text/html; charset=utf-8',
        'cache-control': 'no-store',
      },
    });
  } catch (error) {
    console.error('tab proxy fetch error:', error);

    return NextResponse.json(
      { success: false, message: 'Không thể tải nội dung của link này' },
      { status: 502 }
    );
  }
}