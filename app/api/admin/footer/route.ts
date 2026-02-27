import { NextRequest, NextResponse } from 'next/server';
import fs from 'fs/promises';
import path from 'path';
import os from 'os';
import connectDB from '../../../../lib/mongodb';
import SettingModel from '../../../../lib/models/setting';

const FILE = path.join(process.cwd(), 'tmp_footer.json');
const FALLBACK_FILE = path.join(os.tmpdir(), 'tmp_footer.json');

async function logFooterError(message: string, meta?: Record<string, unknown>) {
  const timestamp = new Date().toISOString();
  const entry = { timestamp, message, meta };
  const logContent = JSON.stringify(entry) + '\n';
  const LOG_DIR = path.join(process.cwd(), 'logs');
  const LOG_FILE = path.join(LOG_DIR, 'footer-errors.log');
  const FALLBACK_LOG = path.join(os.tmpdir(), 'footer-errors.log');

  try {
    await fs.mkdir(LOG_DIR, { recursive: true });
    await fs.appendFile(LOG_FILE, logContent, 'utf-8');
  } catch (err) {
    // fallback to temp dir if project dir is read-only
    try {
      await fs.appendFile(FALLBACK_LOG, logContent, 'utf-8');
    } catch (e) {
      // as last resort, print to console and include both errors for debugging
      console.error('Failed to write footer log to disk', { inner: e, outer: err, entry });
    }
  }
}

async function readFooterFile(): Promise<string> {
  // Prefer the writable fallback file when present (matches writeFallback behavior)
  try {
    return await fs.readFile(FALLBACK_FILE, 'utf-8');
  } catch (err) {
    try {
      return await fs.readFile(FILE, 'utf-8');
    } catch {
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
    } catch {
      throw err;
    }
  }
}

export async function GET() {
  // Try DB first
  try {
    await connectDB();
    const doc = await SettingModel.findOne({ key: 'footer' }).lean();
    if (doc && doc.value) {
      return NextResponse.json({ ok: true, data: doc.value });
    }
  } catch (dbErr) {
    // ignore DB errors and fallback to file
    console.warn('Footer GET: DB read failed, falling back to file', dbErr);
  }

  try {
    const content = await readFooterFile();
    const data = JSON.parse(content);
    return NextResponse.json({ ok: true, data });
  } catch {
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
    // Try writing to MongoDB first (durable storage)
    try {
      await connectDB();
      const saved = await SettingModel.findOneAndUpdate(
        { key: 'footer' },
        { value: body },
        { upsert: true, new: true }
      );
      if (saved) {
        return NextResponse.json({ ok: true, wroteTo: 'mongodb', ephemeral: false });
      }
    } catch (dbErr) {
      // on DB error, log and continue to file fallback
      await logFooterError('Footer POST: DB write failed, falling back to file', { message: (dbErr as Error).message });
    }

    const result = await writeFooterFile(JSON.stringify(body, null, 2));
    // If persisted to fallback (not repo), log a warning so you're aware it's not durable
    const ephemeral = result.path === FALLBACK_FILE;
    if (ephemeral) {
      await logFooterError('Footer saved to fallback temp file (not persisted to repo).', { wroteTo: result.path });
    }
    return NextResponse.json({ ok: true, wroteTo: result.path, ephemeral });
  } catch (err) {
    const error = err as Error;
    // Log the error for diagnostics
    try {
      await logFooterError('Failed to save footer', { message: error.message, stack: error.stack });
    } catch (e) {
      console.error('Error while logging footer error', e);
    }
    return NextResponse.json({ ok: false, message: error.message }, { status: 500 });
  }
}
