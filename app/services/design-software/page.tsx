import type { ReactElement } from 'react';
import ClientDesignSoftware from './ClientDesignSoftware';

type ApiField = { _id: string; name: string; description?: string };
type ApiSoftware = { _id: string; slug?: string; name?: string; description?: string; field?: { _id: string } | string | null; imageData?: string | null; price?: number };
type Software = { id: string; slug?: string; name?: string; description?: string; fieldId?: string | null; imageData?: string | null; price?: number };

async function fetchBase(path: string) {
    const vercel = process.env.VERCEL_URL;
    const base = process.env.NEXT_PUBLIC_BASE_URL || (vercel ? `https://${vercel}` : 'http://localhost:3000');
    const res = await fetch(`${base}${path}`);
    if (!res.ok) throw new Error(`Fetch failed: ${res.status}`);
    return res.json();
}

export default async function DesignSoftware(): Promise<ReactElement> {
    let fields: ApiField[] = [];
    let softwares: Software[] = [];

    try {
        const f = await fetchBase('/api/admin/software/fields');
        fields = Array.isArray(f) ? f : [];
    } catch (err) {
        console.error('Failed to fetch fields', err);
    }

    try {
        const s = await fetchBase('/api/admin/software');
        const list: ApiSoftware[] = Array.isArray(s) ? s : [];
        softwares = list.map((it: ApiSoftware) => ({
            id: it.slug || it._id,
            slug: it.slug,
            name: it.name || '',
            description: it.description || '',
            fieldId: (it.field && typeof it.field === 'object') ? (it.field as { _id: string })._id : (it.field as string) || null,
            imageData: it.imageData || null,
            price: typeof it.price === 'number' ? it.price : 0
        }));
    } catch (err) {
        console.error('Failed to fetch softwares', err);
    }

    return <ClientDesignSoftware initialFields={fields} initialSoftwares={softwares} />;
}