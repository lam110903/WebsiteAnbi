import connectDB from '@/lib/mongodb';
import Software from '@/lib/models/software';
import mongoose from 'mongoose';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import Header from '@/app/components/layout/Header';
import Footer from '@/app/components/layout/Footer';

type SoftwareDetail = {
    _id: string;
    slug?: string;
    name: string;
    description?: string;
    imageData?: string;
    field?: { _id: string; name?: string } | string | null;
    price?: number;
};

export default async function SoftwareDetailPage({ params }: { params: { id: string } }) {
    try {
        const paramsObj = (await Promise.resolve(params as unknown)) as { id: string };
        const id = paramsObj.id;
        await connectDB();
        // build query that safely handles possible ObjectId or slug string
        const isObjectId = mongoose.Types.ObjectId.isValid(id);
        const findQuery = isObjectId ? { $or: [{ _id: new mongoose.Types.ObjectId(id) }, { slug: id }] } : { slug: id };
        const doc = await Software.findOne(findQuery).populate('field').lean();
        if (!doc) {
            // redirect to listing when item not found
            redirect('/services/design-software');
        }

        // normalize field data without using `any`
        let itemField: { _id: string; name?: string } | string | null = null;
        if (doc.field) {
            if (typeof doc.field === 'object' && '_id' in doc.field) {
                const f = doc.field as { _id: unknown; name?: unknown };
                itemField = { _id: String(f._id), name: typeof f.name === 'string' ? f.name : undefined };
            } else {
                itemField = String(doc.field);
            }
        }

        const item: SoftwareDetail = {
            _id: String(doc._id),
            name: doc.name,
            description: doc.description,
            imageData: doc.imageData,
            field: itemField,
            price: ((): number => {
                const p = (doc as unknown) && (doc as unknown as { price?: unknown }).price;
                return typeof p === 'number' ? p : 0;
            })(),
        };

        const fieldFilter = item.field && typeof item.field === 'object' ? (item.field as { _id: string })._id : item.field;
        const query: Record<string, unknown> = {};
        // use ObjectId for _id comparison when valid
        if (mongoose.Types.ObjectId.isValid(item._id)) {
            query._id = { $ne: new mongoose.Types.ObjectId(item._id) } as unknown as Record<string, unknown>;
        } else {
            query._id = { $ne: item._id } as unknown as Record<string, unknown>;
        }
        if (fieldFilter) query.field = fieldFilter;

        const relatedDocs = await Software.find(query).limit(6).lean();
        const related: SoftwareDetail[] = relatedDocs.map(d => {
            let df: { _id: string; name?: string } | string | null = null;
            if (d.field) {
                if (typeof d.field === 'object' && '_id' in d.field) {
                    const f = d.field as { _id: unknown; name?: unknown };
                    df = { _id: String(f._id), name: typeof f.name === 'string' ? f.name : undefined };
                } else {
                    df = String(d.field);
                }
            }
            const raw = d as unknown as { slug?: unknown };
            const slug = typeof raw.slug === 'string' ? raw.slug : undefined;
            return { _id: String(d._id), slug, name: d.name, description: d.description, imageData: d.imageData, field: df };
        });

        const stripHtml = (html?: string) => {
            if (!html) return '';
            return html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
        };

        return (
            <div className="min-h-screen bg-white">
                <Header />
                <main className="max-w-5xl mx-auto p-6">
                    <div className="mb-4 text-sm text-slate-500">
                        <Link href="/">Trang chủ</Link>
                        <span className="mx-2">/</span>
                        <Link href="/services/design-software">Danh sách phần mềm</Link>
                        <span className="mx-2">/</span>
                        <span className="font-semibold">{item.name}</span>
                    </div>
                    <div className="rounded-xl overflow-hidden shadow">
                        {item.imageData ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img src={item.imageData} alt={item.name} className="w-full h-64 object-cover" />
                        ) : <div className="w-full h-64 bg-gray-100" />}
                        <div className="p-6 bg-white">
                            <div className="text-sm text-slate-500">Lĩnh vực: {typeof item.field === 'object' ? item.field?.name : item.field || 'N/A'}</div>
                            <div className="flex items-start gap-4 justify-between">
                                <div className="flex items-center gap-4">
                                    <h1 className="text-2xl font-bold mt-2 mb-4">{item.name}</h1>
                                    <div className="text-lg text-orange-400 font-semibold">{item.price ? `Giá: từ ${Number(item.price).toLocaleString('vi-VN')} ₫` : 'Liên hệ'}</div>
                                </div>
                                <div className="mt-2">
                                    <Link href={`/contact?product=${item.slug || item._id}`} className="inline-flex items-center gap-2 bg-orange-600 hover:bg-orange-700 text-white px-4 py-2 rounded-lg shadow">
                                        Đặt hàng
                                    </Link>
                                </div>
                            </div>
                            <div className="prose max-w-none" dangerouslySetInnerHTML={{ __html: item.description || '<i>Không có mô tả</i>' }} />
                        </div>
                    </div>

                    <section className="mt-8">
                        <h2 className="text-lg font-semibold mb-4">Dự án liên quan</h2>
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                            {related.length ? related.map(r => (
                                <Link key={r._id} href={`/services/design-software/${r.slug || r._id}`} className="group bg-white rounded-2xl overflow-hidden border border-slate-100 hover:shadow-xl transition-shadow flex flex-col h-full">
                                    <div className="relative w-full h-44 bg-gray-100 flex-shrink-0">
                                        {r.imageData ? (
                                            // eslint-disable-next-line @next/next/no-img-element
                                            <img src={r.imageData} alt={r.name} className="w-full h-full object-cover" />
                                        ) : (
                                            <div className="w-full h-full flex items-center justify-center text-slate-300">No image</div>
                                        )}
                                        <div className="absolute top-3 left-3 bg-white/80 text-xs text-slate-700 px-2 py-1 rounded-lg backdrop-blur">{typeof r.field === 'object' ? r.field?.name : r.field || 'N/A'}</div>
                                    </div>
                                    <div className="p-4 flex-1 flex flex-col">
                                        <h4 className="text-base font-semibold text-slate-900 mb-2 truncate">{r.name}</h4>
                                        <p className="text-sm text-slate-500 leading-snug mb-4 line-clamp-3 flex-1">{(stripHtml(r.description) || 'Chưa có mô tả').slice(0, 160)}</p>
                                        <div className="pt-2 flex items-center justify-between border-t border-slate-100 mt-2">
                                            <span className="text-xs text-slate-400">Xem chi tiết</span>
                                            <svg className="w-4 h-4 text-purple-600 group-hover:translate-x-1 transition-transform" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                                            </svg>
                                        </div>
                                    </div>
                                </Link>
                            )) : (
                                <div className="col-span-full text-slate-500">Không có dự án liên quan.</div>
                            )}
                        </div>
                    </section>
                </main>
                <Footer />
            </div>
        );
    } catch (err: unknown) {
        console.error('SoftwareDetailPage server error:', err);
        const message = err instanceof Error ? err.message : String(err);
        return (
            <div className="min-h-screen flex items-center justify-center p-6 bg-white">
                <div className="max-w-2xl w-full text-center">
                    <h1 className="text-2xl font-bold mb-4">Lỗi máy chủ</h1>
                    <p className="mb-4 text-slate-600">Đã xảy ra lỗi khi tải trang chi tiết. Vui lòng kiểm tra cấu hình server và logs.</p>
                    <pre className="text-xs text-left bg-gray-100 p-3 rounded mb-4">{message}</pre>
                    <div className="flex justify-center gap-2">
                        <Link href="/services/design-software" className="px-4 py-2 bg-indigo-600 text-white rounded">Quay về danh sách</Link>
                    </div>
                </div>
            </div>
        );
    }
}
