import { randomUUID } from 'crypto';
import { Browser, BrowserContext, Page, chromium } from 'playwright';

type Viewport = {
    width: number;
    height: number;
};

type RemoteSession = {
    id: string;
    page: Page;
    context: BrowserContext;
    viewport: Viewport;
    lastActiveAt: number;
};

type RemoteBrowserStore = {
    browser: Browser | null;
    sessions: Map<string, RemoteSession>;
    cleanupInterval: NodeJS.Timeout | null;
};

const SESSION_TTL_MS = 30 * 60 * 1000;

const globalStore = globalThis as typeof globalThis & {
    __remoteBrowserStore?: RemoteBrowserStore;
};

const defaultViewport: Viewport = { width: 1280, height: 720 };

function getStore(): RemoteBrowserStore {
    if (!globalStore.__remoteBrowserStore) {
        globalStore.__remoteBrowserStore = {
            browser: null,
            sessions: new Map(),
            cleanupInterval: null,
        };
    }

    if (!globalStore.__remoteBrowserStore.cleanupInterval) {
        globalStore.__remoteBrowserStore.cleanupInterval = setInterval(() => {
            void cleanupExpiredSessions();
        }, 60_000);
    }

    return globalStore.__remoteBrowserStore;
}

async function ensureBrowser(): Promise<Browser> {
    const store = getStore();
    if (store.browser?.isConnected()) {
        return store.browser;
    }

    store.browser = await chromium.launch({
        headless: true,
        args: ['--no-sandbox', '--disable-dev-shm-usage'],
    });

    return store.browser;
}

function normalizeUrl(input: string): string {
    const value = input.trim();
    if (!value) {
        return '';
    }

    if (/^[a-zA-Z][a-zA-Z\d+.-]*:/.test(value)) {
        return value;
    }

    return `https://${value}`;
}

function touchSession(session: RemoteSession): void {
    session.lastActiveAt = Date.now();
}

function getSessionOrThrow(sessionId: string): RemoteSession {
    const session = getStore().sessions.get(sessionId);
    if (!session) {
        throw new Error('Remote tab không tồn tại hoặc đã hết hạn.');
    }

    touchSession(session);
    return session;
}

async function closeSession(session: RemoteSession): Promise<void> {
    try {
        await session.page.close();
    } catch {
        // Ignore close errors.
    }

    try {
        await session.context.close();
    } catch {
        // Ignore close errors.
    }
}

export async function cleanupExpiredSessions(): Promise<void> {
    const store = getStore();
    const now = Date.now();

    const expired = Array.from(store.sessions.values()).filter(
        (session) => now - session.lastActiveAt > SESSION_TTL_MS
    );

    await Promise.all(
        expired.map(async (session) => {
            store.sessions.delete(session.id);
            await closeSession(session);
        })
    );
}

export async function createRemoteSession(inputUrl: string, viewport?: Viewport): Promise<{ sessionId: string }> {
    const browser = await ensureBrowser();
    const targetUrl = normalizeUrl(inputUrl);

    if (!targetUrl) {
        throw new Error('URL không hợp lệ.');
    }

    const safeViewport = viewport && viewport.width > 0 && viewport.height > 0 ? viewport : defaultViewport;
    const context = await browser.newContext({ viewport: safeViewport });
    const page = await context.newPage();

    await page.goto(targetUrl, { waitUntil: 'domcontentloaded', timeout: 30_000 });

    const sessionId = randomUUID();
    getStore().sessions.set(sessionId, {
        id: sessionId,
        page,
        context,
        viewport: safeViewport,
        lastActiveAt: Date.now(),
    });

    return { sessionId };
}

export async function getRemoteScreenshot(sessionId: string): Promise<Buffer> {
    const session = getSessionOrThrow(sessionId);
    return session.page.screenshot({ type: 'png' });
}

export async function remoteClick(sessionId: string, x: number, y: number): Promise<void> {
    const session = getSessionOrThrow(sessionId);
    const nextX = Math.max(0, Math.min(session.viewport.width - 1, x));
    const nextY = Math.max(0, Math.min(session.viewport.height - 1, y));

    await session.page.mouse.click(nextX, nextY);
}

export async function remoteType(sessionId: string, text: string): Promise<void> {
    const session = getSessionOrThrow(sessionId);
    if (!text) {
        return;
    }

    await session.page.keyboard.type(text);
}

export async function remotePressKey(sessionId: string, key: string): Promise<void> {
    const session = getSessionOrThrow(sessionId);
    await session.page.keyboard.press(key);
}

export async function remoteNavigate(sessionId: string, inputUrl: string): Promise<void> {
    const session = getSessionOrThrow(sessionId);
    const targetUrl = normalizeUrl(inputUrl);
    if (!targetUrl) {
        throw new Error('URL không hợp lệ.');
    }

    await session.page.goto(targetUrl, { waitUntil: 'domcontentloaded', timeout: 30_000 });
}
