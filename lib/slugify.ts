// Simple slugify helper used by multiple components
export default function slugify(s?: string) {
    if (!s) return '';
    return s
        .toString()
        .normalize('NFD')
        .replace(/\p{Diacritic}/gu, '')
        .replace(/[^a-zA-Z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '')
        .toLowerCase();
}
