import { promises as fs } from 'fs';
import path from 'path';

export type SiteSettings = Record<string, unknown>;

const FILE = path.resolve(process.cwd(), 'tmp_footer.json');

export async function readSettings(): Promise<SiteSettings | null> {
  try {
    const raw = await fs.readFile(FILE, 'utf8');
    return JSON.parse(raw) as SiteSettings;
  } catch (err: unknown) {
    console.error('readSettings error', err);
    return null;
  }
}

export async function writeSettings(data: SiteSettings): Promise<void> {
  const str = JSON.stringify(data, null, 2);
  await fs.writeFile(FILE, str, 'utf8');
}

const siteSettings = { readSettings, writeSettings };
export default siteSettings;
