"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import HeaderMMO from "../../components/ui/forum/HeaderMMO";
import NotifiMMO from "../../components/ui/forum/NotifiMMO";
import LuckyWheelButton from '../../components/layout/Lucky';
import LoginModal from "../../components/ui/LoginModal";
import useFirebaseAuth from "../../hooks/useFirebaseAuth";
/**
 * CommentExtractor – dán link YouTube/TikTok → hiện thông tin video + TẤT CẢ bình luận và phản hồi.
 *
 *  - YouTube : mirror công cộng (Piped/Invidious), không cần key, tự đổi máy chủ khi lỗi.
 *  - TikTok  : API bình luận gốc của TikTok đòi đăng nhập nên đi qua dịch vụ công khai tikwm.com
 *              (giới hạn ~1 yêu cầu/giây nên video nhiều bình luận sẽ chậm).
 */

type Comment = {
    author: string;
    text: string;
    likeCount: number;
    publishedAt: string;
    isReply: boolean;
    /** Người mà phản hồi này đang trả lời (nếu nhận ra được) */
    replyTo?: string;
    /** 0 = bình luận gốc, 1 = phản hồi, 2 = trả lời một phản hồi khác */
    depth?: 0 | 1 | 2;
    /** Chủ video/kênh đã thả tim */
    hearted?: boolean;
    /** Tổng số phản hồi mà nền tảng công bố cho bình luận gốc */
    replyTotal?: number;
};
type Info = {
    platform: "youtube" | "tiktok";
    title: string;
    channel?: string;
    channelUrl?: string;
    thumbnail?: string;
    publishedAt?: string;
    duration?: string;
    views?: number;
    likes?: number;
    commentCount?: number;
    shares?: number;
    saves?: number;
    description?: string;
    tags?: string[];
    url: string;
};
type PipedVideo = {
    title: string;
    uploader?: string;
    uploaderUrl?: string;
    thumbnailUrl?: string;
    uploadDate?: string;
    duration?: number;
    views?: number;
    likes?: number;
    description?: string;
    tags?: string[];
};
type InvidiousVideo = {
    title: string;
    author?: string;
    authorUrl?: string;
    videoThumbnails?: { url: string }[];
    published?: number;
    lengthSeconds?: number;
    viewCount?: number | string;
    likeCount?: number | string;
    description?: string;
    keywords?: string[];
};
type PipedComment = {
    author: string;
    commentText: string;
    likeCount?: number;
    commentedTime?: string;
    replyCount?: number;
    repliesPage?: string | null;
    hearted?: boolean;
};
type PipedCommentResponse = { comments?: PipedComment[]; nextpage?: string | null };
type InvidiousComment = {
    author: string;
    content: string;
    likeCount?: number;
    published?: number;
    replies?: { replyCount?: number; continuation?: string };
    creatorHeart?: unknown;
};
type InvidiousCommentResponse = { comments?: InvidiousComment[]; continuation?: string };
type TikTokOEmbed = {
    embed_product_id?: string;
    html?: string;
    title: string;
    author_name?: string;
    author_url?: string;
    thumbnail_url?: string;
};

const URL_RE = /https?:\/\/(?:www\.|m\.|vm\.|vt\.|web\.)?(?:youtube\.com|youtu\.be|tiktok\.com)\/\S+/i;
const findUrl = (s: string) => s.match(URL_RE)?.[0] ?? null;
const platformOf = (u: string): Info["platform"] | null =>
    /youtube\.com|youtu\.be/i.test(u) ? "youtube" : /tiktok\.com/i.test(u) ? "tiktok" : null;
const youtubeId = (u: string) =>
    (u.match(/[?&]v=([\w-]{11})/) || u.match(/youtu\.be\/([\w-]{11})/) || u.match(/\/(?:shorts|embed|live)\/([\w-]{11})/))?.[1] ?? null;

const fmtNum = (n?: number) => (n === undefined ? "—" : n.toLocaleString("vi-VN"));
const toCount = (value?: number | string): number | undefined => {
    if (typeof value === "number") return Number.isFinite(value) ? value : undefined;
    if (typeof value !== "string") return undefined;
    const parsed = Number(value.replace(/,/g, ""));
    return Number.isFinite(parsed) ? parsed : undefined;
};

/** Chạy fn cho từng phần tử với tối đa `limit` tác vụ song song, giữ nguyên thứ tự kết quả. */
async function mapLimit<T, R>(items: T[], limit: number, fn: (item: T) => Promise<R>): Promise<R[]> {
    const res = new Array<R>(items.length);
    let next = 0;
    const workers = Array.from({ length: Math.min(limit, items.length) }, async () => {
        for (; ;) {
            const i = next++;
            if (i >= items.length) return;
            res[i] = await fn(items[i]);
        }
    });
    await Promise.all(workers);
    return res;
}

/* ---------------- YouTube (không cần key – dùng mirror công cộng Piped / Invidious) ---------------- */
const PIPED = ["https://pipedapi.kavin.rocks", "https://pipedapi.adminforge.de", "https://api.piped.private.coffee"];
const INVIDIOUS = ["https://yewtu.be", "https://inv.nadeko.net", "https://invidious.nerdvpn.de"];

async function getJson<T>(url: string, ms = 9000): Promise<T> {
    const c = new AbortController();
    const t = setTimeout(() => c.abort(), ms);
    try {
        const r = await fetch(url, { signal: c.signal });
        if (!r.ok) throw new Error(String(r.status));
        return (await r.json()) as T;
    } finally {
        clearTimeout(t);
    }
}
const stripHtml = (h: string) => new DOMParser().parseFromString(h ?? "", "text/html").body.textContent ?? "";
const fmtSeconds = (n?: number) => {
    if (!n) return "";
    const h = Math.floor(n / 3600), m = Math.floor((n % 3600) / 60), s = n % 60;
    const p = (x: number) => String(x).padStart(2, "0");
    return h ? `${h}:${p(m)}:${p(s)}` : `${m}:${p(s)}`;
};

async function ytInfo(id: string, url: string): Promise<Info | null> {
    let bestInfo: Info | null = null;
    for (const h of PIPED) {
        try {
            const v = await getJson<PipedVideo>(`${h}/streams/${id}`);
            const info: Info = {
                platform: "youtube", title: v.title, channel: v.uploader,
                channelUrl: v.uploaderUrl ? `https://www.youtube.com${v.uploaderUrl}` : undefined,
                thumbnail: v.thumbnailUrl, publishedAt: v.uploadDate, duration: fmtSeconds(v.duration),
                views: toCount(v.views), likes: toCount(v.likes), description: v.description, tags: v.tags, url,
            };
            if (!bestInfo || Number(info.views !== undefined) + Number(info.likes !== undefined) >
                Number(bestInfo.views !== undefined) + Number(bestInfo.likes !== undefined)) bestInfo = info;
            if (info.views !== undefined && info.likes !== undefined) return info;
        } catch { /* thử máy chủ tiếp theo */ }
    }
    for (const h of INVIDIOUS) {
        try {
            const v = await getJson<InvidiousVideo>(`${h}/api/v1/videos/${id}`);
            const info: Info = {
                platform: "youtube", title: v.title, channel: v.author,
                channelUrl: v.authorUrl ? `https://www.youtube.com${v.authorUrl}` : undefined,
                thumbnail: v.videoThumbnails?.[0]?.url, publishedAt: v.published ? new Date(v.published * 1000).toISOString() : undefined,
                duration: fmtSeconds(v.lengthSeconds), views: toCount(v.viewCount), likes: toCount(v.likeCount),
                description: v.description, tags: v.keywords, url,
            };
            if (!bestInfo || Number(info.views !== undefined) + Number(info.likes !== undefined) >
                Number(bestInfo.views !== undefined) + Number(bestInfo.likes !== undefined)) bestInfo = info;
            if (info.views !== undefined && info.likes !== undefined) return info;
        } catch { /* thử máy chủ tiếp theo */ }
    }
    if (bestInfo) return bestInfo;
    try { // phương án cuối: oEmbed (luôn cho phép CORS)
        const o = await getJson<{ title?: string; author_name?: string; author_url?: string; thumbnail_url?: string }>(
            `https://noembed.com/embed?url=${encodeURIComponent(url)}`
        );
        if (o.title) return { platform: "youtube", title: o.title, channel: o.author_name, channelUrl: o.author_url, thumbnail: o.thumbnail_url, url };
    } catch { /* bỏ qua */ }
    return null;
}

/* --- Piped: bình luận + phản hồi --- */
const fromPiped = (c: PipedComment, isReply: boolean): Comment => ({
    author: c.author, text: stripHtml(c.commentText), likeCount: c.likeCount ?? 0, publishedAt: c.commentedTime ?? "", isReply,
    hearted: !!c.hearted, replyTotal: isReply ? undefined : c.replyCount,
});

async function pipedComments(h: string, id: string, onProgress: (n: number) => void): Promise<Comment[]> {
    const out: Comment[] = [];

    const fetchReplies = async (token: string): Promise<Comment[]> => {
        const rs: Comment[] = [];
        let t: string | undefined = token;
        try {
            for (let i = 0; i < 100 && t; i++) {
                const j: PipedCommentResponse = await getJson<PipedCommentResponse>(
                    `${h}/nextpage/comments/${id}?nextpage=${encodeURIComponent(t)}`, 15000
                );
                for (const c of j.comments ?? []) rs.push(fromPiped(c, true));
                t = j.nextpage ?? undefined;
            }
        } catch { /* giữ phần phản hồi đã lấy */ }
        return rs;
    };

    let page: string | undefined;
    try {
        for (let i = 0; i < 500; i++) {
            const j: PipedCommentResponse = await getJson<PipedCommentResponse>(
                page ? `${h}/nextpage/comments/${id}?nextpage=${encodeURIComponent(page)}` : `${h}/comments/${id}`, 15000
            );
            const tops = j.comments ?? [];
            const replies = await mapLimit(tops, 4, (c) => (c.repliesPage ? fetchReplies(c.repliesPage) : Promise.resolve([] as Comment[])));
            tops.forEach((c, k) => {
                out.push(fromPiped(c, false));
                out.push(...replies[k]);
            });
            onProgress(out.length);
            page = j.nextpage ?? undefined;
            if (!page) break;
        }
    } catch { /* giữ phần đã lấy */ }
    return out;
}

/* --- Invidious: bình luận + phản hồi --- */
const fromInv = (c: InvidiousComment, isReply: boolean): Comment => ({
    author: c.author, text: c.content, likeCount: c.likeCount ?? 0,
    publishedAt: c.published ? new Date(c.published * 1000).toISOString() : "", isReply,
    hearted: !!c.creatorHeart, replyTotal: isReply ? undefined : c.replies?.replyCount,
});

async function invidiousComments(h: string, id: string, onProgress: (n: number) => void): Promise<Comment[]> {
    const out: Comment[] = [];
    const url = (cont?: string) => `${h}/api/v1/comments/${id}${cont ? `?continuation=${encodeURIComponent(cont)}` : ""}`;

    const fetchReplies = async (token: string): Promise<Comment[]> => {
        const rs: Comment[] = [];
        let t: string | undefined = token;
        try {
            for (let i = 0; i < 100 && t; i++) {
                const j: InvidiousCommentResponse = await getJson<InvidiousCommentResponse>(url(t), 15000);
                for (const c of j.comments ?? []) rs.push(fromInv(c, true));
                t = j.continuation;
            }
        } catch { /* giữ phần phản hồi đã lấy */ }
        return rs;
    };

    let cont: string | undefined;
    try {
        for (let i = 0; i < 500; i++) {
            const j: InvidiousCommentResponse = await getJson<InvidiousCommentResponse>(url(cont), 15000);
            const tops = j.comments ?? [];
            const replies = await mapLimit(tops, 4, (c) => (c.replies?.continuation ? fetchReplies(c.replies.continuation) : Promise.resolve([] as Comment[])));
            tops.forEach((c, k) => {
                out.push(fromInv(c, false));
                out.push(...replies[k]);
            });
            onProgress(out.length);
            cont = j.continuation;
            if (!cont) break;
        }
    } catch { /* giữ phần đã lấy */ }
    return out;
}

async function ytComments(id: string, onProgress: (n: number) => void): Promise<Comment[]> {
    for (const h of PIPED) {
        const out = await pipedComments(h, id, onProgress);
        if (out.length) return out;
    }
    for (const h of INVIDIOUS) {
        const out = await invidiousComments(h, id, onProgress);
        if (out.length) return out;
    }
    return [];
}

async function loadYoutube(url: string, onProgress: (n: number) => void) {
    const id = youtubeId(url);
    if (!id) throw new Error("Không tìm thấy ID video YouTube trong link.");
    const [info, comments] = await Promise.all([ytInfo(id, url), ytComments(id, onProgress)]);
    if (!info && !comments.length)
        throw new Error("Các máy chủ mirror công cộng đều đang không phản hồi hoặc đã tắt API. Hãy thử lại sau ít phút.");
    const finalInfo: Info = info ?? { platform: "youtube", title: "(không lấy được thông tin)", url };
    finalInfo.commentCount = finalInfo.commentCount ?? (comments.length || undefined);
    return { info: finalInfo, comments, note: undefined as string | undefined };
}

/* ---------------- TikTok (qua dịch vụ công khai tikwm.com) ---------------- */
/* API bình luận gốc của TikTok đòi phiên đăng nhập nên trình duyệt không gọi trực tiếp được. */
const RELAYS = [
    (u: string) => `https://corsproxy.io/?url=${encodeURIComponent(u)}`,
    (u: string) => `https://api.allorigins.win/raw?url=${encodeURIComponent(u)}`,
];
async function relayJson<T>(target: string): Promise<T> {
    let lastError: unknown;
    for (const mk of RELAYS) {
        try {
            const r = await fetch(mk(target));
            if (r.ok) return (await r.json()) as T;
        } catch (e) {
            lastError = e;
        }
    }
    throw lastError ?? new Error("Cổng chuyển tiếp không phản hồi.");
}

type TikwmEnvelope<T> = { code: number; msg?: string; data?: T };
type TikwmVideo = {
    title?: string;
    cover?: string;
    origin_cover?: string;
    duration?: number;
    create_time?: number;
    play_count?: number | string;
    digg_count?: number | string;
    comment_count?: number | string;
    share_count?: number | string;
    collect_count?: number | string;
    author?: { unique_id?: string; nickname?: string };
};
type TikwmComment = {
    id?: string;
    text?: string;
    create_time?: number;
    digg_count?: number;
    reply_total?: number;
    is_author_digged?: boolean;
    user?: { nickname?: string; unique_id?: string };
};
type TikwmCommentList = { comments?: TikwmComment[]; cursor?: number; hasMore?: boolean };

const sleep = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));
let lastTikwm = 0;

/** Gọi tikwm.com, tự giãn cách ≥1,2 giây/lần (giới hạn của bản miễn phí) và thử lại khi bị giới hạn tốc độ. */
async function tikwmCall<T>(path: string): Promise<TikwmEnvelope<T>> {
    for (let attempt = 0; attempt < 3; attempt++) {
        const wait = lastTikwm + 1200 - Date.now();
        if (wait > 0) await sleep(wait);
        lastTikwm = Date.now();
        const url = `https://www.tikwm.com/api${path}`;
        let res: TikwmEnvelope<T> | null = null;
        try {
            const r = await fetch(url);
            if (r.ok) res = (await r.json()) as TikwmEnvelope<T>;
        } catch { /* thử qua cổng chuyển tiếp */ }
        if (!res || (res.code !== 0 && !/limit/i.test(res.msg ?? ""))) {
            const relayed = await relayJson<TikwmEnvelope<T>>(url);
            if (relayed.code === 0 || !res) res = relayed;
        }
        if (res.code === 0 || !/limit/i.test(res.msg ?? "")) return res;
        await sleep(1500);
    }
    throw new Error("Dịch vụ trung gian đang giới hạn tốc độ, hãy thử lại sau ít phút.");
}

const fromTikwm = (c: TikwmComment, isReply: boolean): Comment => ({
    author: c.user?.nickname ?? c.user?.unique_id ?? "",
    text: c.text ?? "",
    likeCount: c.digg_count ?? 0,
    publishedAt: c.create_time ? new Date(c.create_time * 1000).toISOString() : "",
    isReply,
    hearted: !!c.is_author_digged,
    replyTotal: isReply ? undefined : c.reply_total,
});

async function loadTiktok(url: string, onProgress: (n: number) => void, shouldStop: () => boolean) {
    const q = encodeURIComponent(url);
    let info: Info = { platform: "tiktok", title: "", url };
    let note: string | undefined;

    // 1) Thông tin video
    try {
        const v = await tikwmCall<TikwmVideo>(`/?url=${q}&hd=0`);
        if (v.code === 0 && v.data) {
            const d = v.data;
            info = {
                platform: "tiktok",
                title: d.title || "Video TikTok",
                channel: d.author?.nickname ?? d.author?.unique_id,
                channelUrl: d.author?.unique_id ? `https://www.tiktok.com/@${d.author.unique_id}` : undefined,
                thumbnail: d.cover ?? d.origin_cover,
                duration: fmtSeconds(d.duration),
                publishedAt: d.create_time ? new Date(d.create_time * 1000).toISOString() : undefined,
                views: toCount(d.play_count),
                likes: toCount(d.digg_count),
                commentCount: toCount(d.comment_count),
                shares: toCount(d.share_count),
                saves: toCount(d.collect_count),
                url,
            };
        }
    } catch { /* thử oEmbed */ }
    if (!info.title) {
        try {
            const o = await relayJson<TikTokOEmbed>(`https://www.tiktok.com/oembed?url=${q}`);
            info = { platform: "tiktok", title: o.title, channel: o.author_name, channelUrl: o.author_url, thumbnail: o.thumbnail_url, url };
        } catch {
            info.title = "Video TikTok";
        }
    }

    // 2) Bình luận + phản hồi
    const out: Comment[] = [];
    try {
        let cursor = 0;
        for (let i = 0; i < 400 && !shouldStop(); i++) {
            const res = await tikwmCall<TikwmCommentList>(`/comment/list/?url=${q}&count=50&cursor=${cursor}`);
            if (res.code !== 0 || !res.data) {
                if (!out.length) note = res.msg || "Dịch vụ trung gian không trả về bình luận.";
                break;
            }
            for (const c of res.data.comments ?? []) {
                out.push(fromTikwm(c, false));
                if ((c.reply_total ?? 0) > 0 && c.id) {
                    let rc = 0;
                    for (let k = 0; k < 50 && !shouldStop(); k++) {
                        const rr = await tikwmCall<TikwmCommentList>(`/comment/reply/?url=${q}&comment_id=${c.id}&count=50&cursor=${rc}`);
                        if (rr.code !== 0 || !rr.data) break;
                        for (const r of rr.data.comments ?? []) out.push(fromTikwm(r, true));
                        onProgress(out.length);
                        if (!rr.data.hasMore) break;
                        rc = rr.data.cursor ?? rc + 50;
                    }
                }
            }
            onProgress(out.length);
            if (!res.data.hasMore) break;
            cursor = res.data.cursor ?? cursor + 50;
        }
    } catch (e) {
        if (!out.length) note = e instanceof Error ? e.message : "Không kết nối được dịch vụ lấy bình luận TikTok.";
    }
    if (!out.length && !note)
        note = "Không lấy được bình luận TikTok: video tắt bình luận, hoặc dịch vụ trung gian đang chặn/giới hạn. TikTok yêu cầu đăng nhập nên trình duyệt không tự lấy trực tiếp được.";
    if (shouldStop() && out.length) note = "Đã dừng theo yêu cầu – kết quả có thể chưa đầy đủ.";
    return { info, comments: out, note };
}

/* ---------------- phân tầng: nhận ra phản hồi nào đang trả lời phản hồi khác ---------------- */
function annotate(cs: Comment[]): Comment[] {
    let topAuthor = "";
    let authors = new Set<string>();
    return cs.map((c): Comment => {
        if (!c.isReply) {
            topAuthor = c.author;
            authors = new Set([c.author]);
            return { ...c, depth: 0 };
        }
        let target = c.replyTo;
        if (!target && c.text.startsWith("@")) {
            // YouTube: phản hồi trả lời ai thì mở đầu bằng @tên người đó
            const hit = [...authors]
                .filter((n) => c.text.startsWith(n.startsWith("@") ? n : "@" + n))
                .sort((a, b) => b.length - a.length)[0];
            target = hit;
        }
        authors.add(c.author);
        const nested = !!target && target !== topAuthor && target !== "@" + topAuthor;
        return { ...c, replyTo: target, depth: nested ? 2 : 1 };
    });
}

/* ---------------- xuất dữ liệu ---------------- */
const toText = (cs: Comment[]) =>
    cs.map((c) => `${c.depth ? "    ".repeat(c.depth) + "↳ " : ""}${c.author}${c.replyTo && c.depth === 2 ? ` (trả lời ${c.replyTo})` : ""}: ${c.text.replace(/\n/g, " ")}`).join("\n");
const toCsv = (cs: Comment[]) => {
    const e = (v: string | number) => `"${String(v).replace(/"/g, '""')}"`;
    const rows = [["Tác giả", "Nội dung", "Lượt thích", "Thời gian", "Tầng", "Trả lời ai"], ...cs.map((c) => [c.author, c.text, String(c.likeCount), c.publishedAt, c.depth === 2 ? "Trả lời phản hồi" : c.isReply ? "Phản hồi" : "Bình luận gốc", c.replyTo ?? ""])];
    return "\uFEFF" + rows.map((r) => r.map(e).join(",")).join("\n");
};

/* ---------------- giao diện ---------------- */
type Thread = { top: Comment; replies: Comment[] };
function groupThreads(cs: Comment[]): Thread[] {
    const out: Thread[] = [];
    for (const c of cs) {
        if (!c.isReply || out.length === 0) out.push({ top: c, replies: [] });
        else out[out.length - 1].replies.push(c);
    }
    return out;
}

const PALETTE = ["bg-orange-500", "bg-amber-600", "bg-stone-500", "bg-orange-700", "bg-yellow-600", "bg-stone-700", "bg-red-500", "bg-amber-500"];
const colorOf = (s: string) => PALETTE[[...s].reduce((a, ch) => a + ch.charCodeAt(0), 0) % PALETTE.length];
const fmtTime = (s: string) => (/^\d{4}-\d{2}-\d{2}/.test(s) ? s.slice(0, 10) : s);

function Avatar({ name, size = "h-9 w-9" }: { name: string; size?: string }) {
    return (
        <div className={`${size} flex shrink-0 items-center justify-center rounded-full text-sm font-semibold text-white ${colorOf(name)}`}>
            {(name.replace(/^@/, "").trim()[0] ?? "?").toUpperCase()}
        </div>
    );
}

const ICON = {
    eye: "M1 12s4-7 11-7 11 7 11 7-4 7-11 7S1 12 1 12zM12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6z",
    thumb: "M7 10v11H3V10h4zm0 0l4-8a2 2 0 0 1 2 2v4h6a2 2 0 0 1 2 2l-1.5 7a2 2 0 0 1-2 1.5H7",
    heart: "M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1-1.1a5.5 5.5 0 0 0-7.8 7.8l1 1L12 21l7.8-7.6 1-1a5.5 5.5 0 0 0 0-7.8z",
    chat: "M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z",
    share: "M4 12v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8M16 6l-4-4-4 4M12 2v13",
    save: "M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z",
};

function Icon({ d, filled = false, className = "h-4 w-4" }: { d: string; filled?: boolean; className?: string }) {
    return (
        <svg viewBox="0 0 24 24" className={className} fill={filled ? "currentColor" : "none"} stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d={d} />
        </svg>
    );
}

function CommentRow({ c }: { c: Comment }) {
    return (
        <div className="flex gap-3">
            <Avatar name={c.author} size={c.isReply ? "h-7 w-7" : "h-9 w-9"} />
            <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm">
                    <span className="font-semibold text-gray-900">{c.author}</span>
                    {c.depth === 2 && c.replyTo && (
                        <span className="rounded bg-amber-50 px-1.5 py-0.5 text-xs text-amber-700">↳ trả lời {c.replyTo}</span>
                    )}
                    {c.publishedAt && <span className="text-xs text-gray-400">{fmtTime(c.publishedAt)}</span>}
                </div>
                <p className="mt-0.5 whitespace-pre-wrap wrap-break-word text-sm text-gray-800">{c.text}</p>
                <div className="mt-1.5 flex flex-wrap items-center gap-3 text-xs text-gray-500">
                    <span className="inline-flex items-center gap-1" title="Lượt thích">
                        <Icon d={ICON.thumb} className="h-3.5 w-3.5" />
                        {fmtNum(c.likeCount)}
                    </span>
                    {c.hearted && (
                        <span className="inline-flex items-center gap-1 rounded bg-orange-50 px-1.5 py-0.5 font-medium text-orange-600">
                            <Icon d={ICON.heart} filled className="h-3.5 w-3.5" />
                            Chủ video đã thả tim
                        </span>
                    )}
                    {!c.isReply && (c.replyTotal ?? 0) > 0 && (
                        <span className="inline-flex items-center gap-1" title="Số phản hồi">
                            <Icon d={ICON.chat} className="h-3.5 w-3.5" />
                            {fmtNum(c.replyTotal)} phản hồi
                        </span>
                    )}
                </div>
            </div>
        </div>
    );
}

function Stat({ icon, label, value, unit }: { icon: React.ReactNode; label: string; value?: number; unit: string }) {
    return (
        <div className="rounded-lg bg-orange-50 px-3 py-2.5">
            <div className="flex items-center gap-1.5 text-xs text-gray-600">
                <span className="text-orange-500">{icon}</span>
                {label}
            </div>
            <div className="mt-0.5 text-lg font-semibold text-orange-700">
                {value === undefined ? "Chưa có dữ liệu" : `${fmtNum(value)} ${unit}`}
            </div>
        </div>
    );
}

export default function CommentExtractor() {
    const router = useRouter();
    const { user, loading: authLoading, signInWithGoogle, signInWithGoogleRedirect } = useFirebaseAuth();
    const [input, setInput] = useState("");
    const [autoWatch, setAutoWatch] = useState(false);
    const [loading, setLoading] = useState(false);
    const [progress, setProgress] = useState(0);
    const [platform, setPlatform] = useState<Info["platform"] | null>(null);
    const [error, setError] = useState("");
    const [notice, setNotice] = useState("");
    const [info, setInfo] = useState<Info | null>(null);
    const [comments, setComments] = useState<Comment[]>([]);
    const [toast, setToast] = useState("");
    const [query, setQuery] = useState("");
    const [view, setView] = useState<"all" | "top">("all");
    const [sort, setSort] = useState<"default" | "likes">("default");
    const [collapsed, setCollapsed] = useState<Set<number>>(new Set());
    const [showLoginModal, setShowLoginModal] = useState(false);
    const lastClip = useRef("");
    const cancelRef = useRef(false);

    useEffect(() => {
        if (user) setShowLoginModal(false);
    }, [user]);

    const flash = useCallback((m: string) => {
        setToast(m);
        setTimeout(() => setToast(""), 1800);
    }, []);

    const replyCount = comments.filter((c) => c.isReply).length;
    const nestedCount = comments.filter((c) => c.depth === 2).length;
    const topCount = comments.length - replyCount;

    const threads = useMemo(() => groupThreads(comments), [comments]);
    const shown = useMemo(() => {
        const needle = query.trim().toLowerCase();
        const match = (c: Comment) => !needle || c.text.toLowerCase().includes(needle) || c.author.toLowerCase().includes(needle);
        let list = threads
            .map((t, idx) => ({ t, idx, replies: view === "top" ? [] : needle ? t.replies.filter(match) : t.replies }))
            .filter((x) => match(x.t.top) || x.replies.length > 0);
        if (sort === "likes") list = [...list].sort((a, b) => b.t.top.likeCount - a.t.top.likeCount);
        return list;
    }, [threads, query, view, sort]);

    const run = useCallback(async (raw: string) => {
        if (authLoading || !user) {
            setShowLoginModal(true);
            return;
        }
        const url = findUrl(raw);
        if (!url) return setError("Link không hợp lệ. Hãy dán link video YouTube hoặc TikTok.");
        const p = platformOf(url)!;
        cancelRef.current = false;
        setPlatform(p);
        setError(""); setNotice(""); setInfo(null); setComments([]); setProgress(0);
        setQuery(""); setView("all"); setSort("default"); setCollapsed(new Set());
        setLoading(true);
        try {
            const r = p === "youtube" ? await loadYoutube(url, setProgress) : await loadTiktok(url, setProgress, () => cancelRef.current);
            setInfo(r.info);
            setComments(annotate(r.comments));
            if (r.note) setNotice(r.note);
            else if (r.info.commentCount && r.comments.length > 0 && r.comments.length < r.info.commentCount * 0.9)
                setNotice(`Đã lấy ${fmtNum(r.comments.length)}/${fmtNum(r.info.commentCount)} mục. Nguồn công cộng có thể thiếu một phần bình luận hoặc phản hồi.`);
            else if (!r.comments.length) setNotice("Video không có bình luận hoặc đã tắt bình luận.");
        } catch (e: unknown) {
            setError(e instanceof Error ? e.message : "Có lỗi xảy ra.");
        } finally {
            setLoading(false);
        }
    }, [authLoading, user]);

    const onPaste = (e: React.ClipboardEvent) => {
        if (authLoading || !user) {
            e.preventDefault();
            setShowLoginModal(true);
            return;
        }
        const t = e.clipboardData.getData("text");
        if (findUrl(t)) { e.preventDefault(); setInput(t); run(t); }
    };

    const pasteAndRun = async () => {
        if (authLoading || !user) {
            setShowLoginModal(true);
            return;
        }
        try {
            const t = await navigator.clipboard.readText();
            setInput(t);
            run(t);
        } catch {
            flash("Trình duyệt chưa cho đọc clipboard – hãy nhấn Ctrl+V vào ô nhập.");
        }
    };

    useEffect(() => {
        if (!autoWatch) return;
        const check = async () => {
            try {
                const t = await navigator.clipboard.readText();
                if (t !== lastClip.current && findUrl(t)) { lastClip.current = t; setInput(t); run(t); }
            } catch { /* chưa có quyền clipboard */ }
        };
        window.addEventListener("focus", check);
        check();
        return () => window.removeEventListener("focus", check);
    }, [autoWatch, run]);

    const copy = async (what: "cmt" | "info") => {
        const text = what === "cmt" ? toText(comments)
            : [info?.title, `Kênh: ${info?.channel ?? ""}`, `Ngày đăng: ${info?.publishedAt ?? ""}`, `Lượt xem: ${info?.views ?? ""}`, `Lượt thích: ${info?.likes ?? ""}`, `Link: ${info?.url}`, "", info?.description ?? ""].join("\n");
        await navigator.clipboard.writeText(text);
        flash(what === "cmt" ? `Đã sao chép ${comments.length} bình luận ✓` : "Đã sao chép thông tin video ✓");
    };

    const downloadCsv = () => {
        const a = document.createElement("a");
        a.href = URL.createObjectURL(new Blob([toCsv(comments)], { type: "text/csv;charset=utf-8" }));
        a.download = `binhluan_${(info?.title ?? "video").replace(/[^\w]+/g, "_").slice(0, 40)}.csv`;
        a.click();
        URL.revokeObjectURL(a.href);
    };

    const withReplies = threads.map((t, i) => (t.replies.length ? i : -1)).filter((i) => i >= 0);
    const allCollapsed = withReplies.length > 0 && withReplies.every((i) => collapsed.has(i));
    const toggleThread = (i: number) =>
        setCollapsed((prev) => {
            const n = new Set(prev);
            if (n.has(i)) n.delete(i); else n.add(i);
            return n;
        });
    const toggleAll = () => setCollapsed(allCollapsed ? new Set() : new Set(withReplies));
    const handleGoogleSignIn = async () => {
        await signInWithGoogle();
        setShowLoginModal(false);
    };

    return (
        <div className="min-h-screen bg-stone-50">
            <NotifiMMO />
            <HeaderMMO />
            <LuckyWheelButton bottomOffset="3rem" />
            <main className="mx-auto max-w-4xl space-y-5 px-4 py-6">
                <button
                    type="button"
                    onClick={() => router.back()}
                    className="inline-flex items-center gap-2 rounded-lg border border-gray-200 bg-white px-4 py-2 text-sm font-medium text-gray-700 shadow-sm transition hover:border-orange-300 hover:bg-orange-50 hover:text-orange-700"
                >
                    <ArrowLeft size={18} />
                    Quay lại
                </button>

                {/* Khu nhập link */}
                <section className="rounded-xl border border-orange-200 border-t-4 border-t-orange-500 bg-white p-5 shadow-sm sm:p-6">
                    <h1 className="text-xl font-bold text-gray-900 sm:text-2xl">Lấy bình luận video</h1>
                    <p className="mt-1 text-sm text-gray-600">
                        Dán link YouTube hoặc TikTok để xem thông tin video và toàn bộ bình luận, kể cả các bình luận trả lời nhau.
                    </p>

                    <div className="mt-4 flex flex-col gap-2 sm:flex-row">
                        <input
                            className={`min-w-0 flex-1 rounded-lg border border-gray-300 bg-white px-4 py-3 text-sm text-gray-900 outline-none placeholder:text-gray-400 focus:border-orange-500 focus:ring-2 focus:ring-orange-200 ${!user || authLoading ? "cursor-pointer" : ""}`}
                            placeholder={user && !authLoading ? "Dán link video vào đây…" : "Đăng nhập để dán link video"}
                            value={input}
                            readOnly={!user || authLoading}
                            onClick={() => {
                                if (!user || authLoading) setShowLoginModal(true);
                            }}
                            onChange={(e) => setInput(e.target.value)}
                            onPaste={onPaste}
                            onKeyDown={(e) => e.key === "Enter" && run(input)}
                        />
                        <div className="flex gap-2">
                            <button
                                onClick={pasteAndRun}
                                disabled={loading}
                                className="flex-1 rounded-lg border border-orange-500 px-4 py-3 text-sm font-semibold text-orange-600 hover:bg-orange-50 disabled:opacity-50 sm:flex-none"
                            >
                                Dán & lấy
                            </button>
                            <button
                                onClick={() => run(input)}
                                disabled={loading || !input.trim()}
                                className="flex-1 rounded-lg bg-orange-500 px-5 py-3 text-sm font-semibold text-white hover:bg-orange-600 disabled:opacity-50 sm:flex-none"
                            >
                                Lấy bình luận
                            </button>
                        </div>
                    </div>

                    <div className="mt-3 flex flex-wrap items-center justify-between gap-3 text-xs text-gray-500">
                        <span>Hỗ trợ: YouTube, TikTok</span>
                        <label className="flex cursor-pointer items-center gap-2">
                            <input type="checkbox" className="accent-orange-500" checked={autoWatch} onChange={(e) => setAutoWatch(e.target.checked)} />
                            Tự lấy khi tôi sao chép link rồi quay lại tab
                        </label>
                    </div>
                </section>

                {/* Đang tải */}
                {loading && (
                    <div className="flex items-center justify-between gap-3 rounded-xl bg-white p-4 shadow-sm">
                        <div className="flex items-center gap-3 text-sm text-gray-700">
                            <span className="h-5 w-5 animate-spin rounded-full border-2 border-orange-200 border-t-orange-600" />
                            <span>
                                Đang lấy bình luận và phản hồi…{" "}
                                <b className="text-orange-600">{progress > 0 ? `${fmtNum(progress)} mục` : ""}</b>
                                <span className="block text-xs text-gray-400">Video nhiều bình luận có thể mất vài phút.</span>
                            </span>
                        </div>
                        {platform === "tiktok" && (
                            <button
                                onClick={() => { cancelRef.current = true; }}
                                className="shrink-0 rounded-lg border px-3 py-1.5 text-xs font-medium text-gray-700 hover:bg-gray-50"
                            >
                                Dừng & giữ kết quả
                            </button>
                        )}
                    </div>
                )}

                {error && <p className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">{error}</p>}
                {notice && <p className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm text-amber-800">{notice}</p>}

                {/* Thông tin video */}
                {info && (
                    <section className="overflow-hidden rounded-xl bg-white shadow-sm">
                        <div className="flex flex-col gap-4 p-4 sm:flex-row sm:p-5">
                            {info.thumbnail && (
                                <Image
                                    src={info.thumbnail}
                                    alt=""
                                    width={256}
                                    height={144}
                                    unoptimized
                                    loader={({ src }) => src}
                                    className="aspect-video w-full rounded-xl bg-gray-200 object-cover sm:w-64"
                                />
                            )}
                            <div className="min-w-0 flex-1 space-y-2">
                                <span className="inline-block rounded-full bg-orange-50 px-2.5 py-0.5 text-xs font-medium text-orange-700">
                                    {info.platform === "youtube" ? "YouTube" : "TikTok"}
                                </span>
                                <h2 className="text-lg font-semibold leading-snug text-gray-900">{info.title}</h2>
                                <p className="text-sm text-gray-600">
                                    {info.channel && (
                                        info.channelUrl
                                            ? <a className="font-medium text-orange-600 hover:underline" href={info.channelUrl} target="_blank" rel="noreferrer">{info.channel}</a>
                                            : <span className="font-medium">{info.channel}</span>
                                    )}
                                    {info.publishedAt && <span className="text-gray-400"> · {new Date(info.publishedAt).toLocaleDateString("vi-VN")}</span>}
                                    {info.duration && <span className="text-gray-400"> · {info.duration}</span>}
                                </p>
                                {info.description && <p className="line-clamp-2 whitespace-pre-wrap text-sm text-gray-500">{info.description}</p>}
                                {info.tags && info.tags.length > 0 && (
                                    <p className="line-clamp-1 text-xs text-gray-400">#{info.tags.slice(0, 8).join("  #")}</p>
                                )}
                                <button onClick={() => copy("info")} className="rounded-lg border px-3 py-1.5 text-xs font-medium text-gray-700 hover:bg-gray-50">
                                    Sao chép thông tin
                                </button>
                            </div>
                        </div>
                        <div className="border-t bg-white p-3 sm:p-4">
                            <h3 className="mb-3 text-sm font-semibold text-gray-800">Số liệu chi tiết video</h3>
                            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-5">
                                <Stat icon={<Icon d={ICON.eye} />} label="Lượt xem" value={info.views} unit="lượt xem" />
                                <Stat
                                    icon={<Icon d={info.platform === "tiktok" ? ICON.heart : ICON.thumb} filled={info.platform === "tiktok"} />}
                                    label={info.platform === "tiktok" ? "Lượt tim (thích)" : "Lượt thích"}
                                    value={info.likes}
                                    unit={info.platform === "tiktok" ? "lượt tim" : "lượt thích"}
                                />
                                <Stat
                                    icon={<Icon d={ICON.chat} />}
                                    label={comments.length ? `Bình luận · đã lấy ${fmtNum(comments.length)}` : "Bình luận"}
                                    value={info.commentCount}
                                    unit="bình luận"
                                />
                                {info.shares !== undefined && <Stat icon={<Icon d={ICON.share} />} label="Lượt chia sẻ" value={info.shares} unit="lượt chia sẻ" />}
                                {info.saves !== undefined && <Stat icon={<Icon d={ICON.save} />} label="Lượt lưu" value={info.saves} unit="lượt lưu" />}
                            </div>
                            {(info.views === undefined || info.likes === undefined) && (
                                <p className="mt-3 text-xs text-amber-700">
                                    {info.platform === "tiktok"
                                        ? "TikTok không trả số liệu này qua dịch vụ trung gian hiện tại. Hãy thử tải lại sau; lượt tim có thể bị ẩn hoặc không được API công khai cung cấp."
                                        : "Máy chủ YouTube công khai không trả đủ số liệu này. Lượt thích cũng có thể bị ẩn nếu chủ video tắt hiển thị."}
                                </p>
                            )}
                        </div>
                    </section>
                )}

                {/* Bình luận */}
                {comments.length > 0 && (
                    <section className="overflow-hidden rounded-xl bg-white shadow-sm">
                        <div className="space-y-3 border-b p-4 sm:p-5">
                            <div className="flex flex-wrap items-center justify-between gap-3">
                                <div>
                                    <h3 className="text-base font-semibold text-gray-900">Tổng {fmtNum(comments.length)} bình luận</h3>
                                    <p className="text-xs text-gray-500">
                                        {fmtNum(topCount)} bình luận gốc · {fmtNum(replyCount - nestedCount)} phản hồi · {fmtNum(nestedCount)} trả lời phản hồi khác
                                    </p>
                                </div>
                                <div className="flex gap-2">
                                    <button onClick={() => copy("cmt")} className="rounded-lg bg-orange-500 px-3 py-2 text-xs font-semibold text-white hover:bg-orange-600">
                                        Sao chép tất cả
                                    </button>
                                    <button onClick={downloadCsv} className="rounded-lg border px-3 py-2 text-xs font-semibold text-gray-700 hover:bg-gray-50">
                                        Tải CSV
                                    </button>
                                </div>
                            </div>

                            <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                                <input
                                    className="min-w-0 flex-1 rounded-lg border border-gray-200 bg-gray-50 px-3 py-2 text-sm outline-none focus:border-orange-400 focus:bg-white"
                                    placeholder="Tìm trong bình luận hoặc tên người dùng…"
                                    value={query}
                                    onChange={(e) => setQuery(e.target.value)}
                                />
                                <div className="flex rounded-lg bg-stone-50 p-1 text-xs font-medium">
                                    {([["all", "Tất cả"], ["top", "Chỉ bình luận gốc"]] as const).map(([k, label]) => (
                                        <button
                                            key={k}
                                            onClick={() => setView(k)}
                                            className={`rounded-md px-3 py-1.5 ${view === k ? "bg-white text-orange-700 shadow-sm" : "text-gray-600"}`}
                                        >
                                            {label}
                                        </button>
                                    ))}
                                </div>
                                <select
                                    value={sort}
                                    onChange={(e) => setSort(e.target.value as "default" | "likes")}
                                    className="rounded-lg border border-gray-200 bg-white px-2 py-2 text-xs text-gray-700"
                                >
                                    <option value="default">Thứ tự gốc</option>
                                    <option value="likes">Nhiều lượt thích</option>
                                </select>
                                {replyCount > 0 && view === "all" && (
                                    <button onClick={toggleAll} className="rounded-lg border px-3 py-2 text-xs font-medium text-gray-700 hover:bg-gray-50">
                                        {allCollapsed ? "Mở tất cả phản hồi" : "Thu gọn phản hồi"}
                                    </button>
                                )}
                            </div>
                        </div>

                        <div className="max-h-[70vh] divide-y overflow-y-auto">
                            {shown.length === 0 && <p className="p-6 text-center text-sm text-gray-400">Không có kết quả phù hợp.</p>}
                            {shown.map(({ t, idx, replies }) => {
                                const isCollapsed = collapsed.has(idx);
                                const total = t.top.replyTotal ?? 0;
                                const partial = view === "all" && !query.trim() && total > replies.length;
                                const label = `${replies.length}${partial ? `/${fmtNum(total)}` : ""} phản hồi`;
                                return (
                                    <div key={idx} className="px-4 py-4 sm:px-5">
                                        <CommentRow c={t.top} />
                                        {partial && replies.length === 0 && (
                                            <p className="ml-12 mt-2 text-xs text-amber-700">Có {fmtNum(total)} phản hồi nhưng nguồn dữ liệu không trả về.</p>
                                        )}
                                        {replies.length > 0 && (
                                            <div className="ml-12 mt-3">
                                                <button onClick={() => toggleThread(idx)} className="text-xs font-medium text-orange-600 hover:underline">
                                                    {isCollapsed ? `▸ Xem ${label}` : `▾ Ẩn ${label}`}
                                                </button>
                                                {!isCollapsed && (
                                                    <div className="mt-3 space-y-3 border-l-2 border-orange-100 pl-4">
                                                        {replies.map((r, k) => (
                                                            <div key={k} className={r.depth === 2 ? "ml-5 border-l-2 border-amber-100 pl-3" : ""}>
                                                                <CommentRow c={r} />
                                                            </div>
                                                        ))}
                                                    </div>
                                                )}
                                            </div>
                                        )}
                                    </div>
                                );
                            })}
                        </div>
                    </section>
                )}
            </main>

            {toast && (
                <div className="fixed bottom-6 left-1/2 z-50 -translate-x-1/2 rounded-full bg-stone-800 px-4 py-2 text-sm text-white shadow-lg">
                    {toast}
                </div>
            )}
            <LoginModal
                open={showLoginModal}
                onClose={() => setShowLoginModal(false)}
                onGoogleSignIn={handleGoogleSignIn}
                onGoogleSignInRedirect={signInWithGoogleRedirect}
            />
        </div>
    );
}