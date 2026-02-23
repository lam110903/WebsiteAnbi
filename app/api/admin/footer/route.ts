import { NextRequest, NextResponse } from 'next/server';
import fs from 'fs/promises';
import path from 'path';

const FILE = path.join(process.cwd(), 'tmp_footer.json');

export async function GET() {
  try {
    const content = await fs.readFile(FILE, 'utf-8');
    const data = JSON.parse(content);
    return NextResponse.json({ ok: true, data });
  } catch (err) {
    return NextResponse.json({ ok: true, data: { sections: [] } });
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    // basic validation
    if (!body || !Array.isArray(body.sections)) {
      return NextResponse.json({ ok: false, message: 'Invalid payload' }, { status: 400 });
    }
    await fs.writeFile(FILE, JSON.stringify(body, null, 2), 'utf-8');
    return NextResponse.json({ ok: true });
  } catch (err) {
    return NextResponse.json({ ok: false, message: (err as Error).message }, { status: 500 });
  }
}
