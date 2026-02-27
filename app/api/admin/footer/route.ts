import { NextRequest, NextResponse } from 'next/server';
import fs from 'fs/promises';
import path from 'path';
import os from 'os';

const FILE = path.join(process.cwd(), 'tmp_footer.json');
const FALLBACK_FILE = path.join(os.tmpdir(), 'tmp_footer.json');

async function readFooterFile(): Promise<string> {
  try {
    return await fs.readFile(FILE, 'utf-8');
  } catch (err) {
    // try fallback (e.g., serverless /var/task is read-only)
    try {
      return await fs.readFile(FALLBACK_FILE, 'utf-8');
    } catch (e) {
      throw err;
    }
  }
}

async function writeFooterFile(content: string) {
  try {
    await fs.writeFile(FILE, content, 'utf-8');
    return { path: FILE };
  } catch (err) {
    // If filesystem is read-only (EROFS), fallback to OS temp directory
    try {
      await fs.writeFile(FALLBACK_FILE, content, 'utf-8');
      return { path: FALLBACK_FILE };
    } catch (e) {
      throw err;
    }
  }
}

export async function GET() {
  try {
    const content = await readFooterFile();
    const data = JSON.parse(content);
    return NextResponse.json({ ok: true, data });
  } catch (err) {
    // return sensible defaults when file not found or unreadable
    return NextResponse.json({ ok: true, data: { sections: [], socials: {}, certs: [{ src: '/cert/bo-cong-thuong.png', href: '' }], support: [ { label: 'Hotline', value: '19001903', href: 'tel:19001903' }, { label: 'Email', value: 'support@anbishop.vn', href: 'mailto:support@anbishop.vn' } ], legal: { address: 'TP. Hồ Chí Minh, Việt Nam', show: true } } });
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    // basic validation
    if (!body || !Array.isArray(body.sections)) {
      return NextResponse.json({ ok: false, message: 'Invalid payload' }, { status: 400 });
    }
    const result = await writeFooterFile(JSON.stringify(body, null, 2));
    return NextResponse.json({ ok: true, wroteTo: result.path });
  } catch (err) {
    return NextResponse.json({ ok: false, message: (err as Error).message }, { status: 500 });
  }
}
