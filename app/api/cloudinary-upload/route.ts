import { NextRequest, NextResponse } from 'next/server';
import crypto from 'crypto';

export const runtime = 'nodejs';

export async function POST(req: NextRequest) {
  const data = await req.formData();
  const file = data.get('file');
  if (!file || typeof file === 'string') {
    return NextResponse.json({ error: 'No file uploaded' }, { status: 400 });
  }

  const cloudName = process.env.CLOUDINARY_CLOUD_NAME;
  const apiKey = process.env.CLOUDINARY_API_KEY;
  const apiSecret = process.env.CLOUDINARY_API_SECRET;
  const url = `https://api.cloudinary.com/v1_1/${cloudName}/image/upload`;

  // Tạo signature cho upload (bảo mật)
  const timestamp = Math.floor(Date.now() / 1000);
  const paramsToSign = `timestamp=${timestamp}${apiSecret}`;
  const signature = crypto.createHash('sha1').update(paramsToSign).digest('hex');

  const formData = new FormData();
  formData.append('file', file);
  formData.append('api_key', apiKey!);
  formData.append('timestamp', timestamp.toString());
  formData.append('signature', signature);

  const res = await fetch(url, {
    method: 'POST',
    body: formData,
  });
  const result = await res.json();
  if (result.secure_url) {
    return NextResponse.json({ url: result.secure_url });
  }
  return NextResponse.json({ error: result.error?.message || 'Upload failed' }, { status: 500 });
}
