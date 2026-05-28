import Link from 'next/link';
import { redirect } from 'next/navigation';
import connectDB from '@/lib/mongodb';
import ShortLink from '@/lib/models/shortLink';

type ShortLinkPageProps = {
    params: Promise<{
        code: string;
    }>;
};

export default async function ShortLinkRedirectPage({ params }: ShortLinkPageProps) {
    const { code } = await params;
    await connectDB();

    const shortLink = await ShortLink.findOneAndUpdate(
        { code },
        {
            $inc: { clicks: 1 },
            $set: { lastAccessedAt: new Date().toISOString(), updatedAt: new Date().toISOString() },
        },
        { new: true }
    ).lean();

    if (shortLink) {
        redirect(shortLink.longUrl);
    }

    return (
        <div className="flex min-h-screen items-center justify-center bg-linear-to-br from-orange-50 via-white to-amber-50 px-4">
            <div className="w-full max-w-md rounded-3xl border border-gray-200 bg-white p-6 text-center shadow-sm sm:p-8">
                <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-orange-100 text-xl font-bold text-orange-600">
                    !
                </div>
                <h1 className="text-xl font-semibold text-gray-900 sm:text-2xl">Link không tồn tại</h1>
                <p className="mt-2 text-sm text-gray-500">Mã rút gọn này không hợp lệ hoặc đã bị xóa.</p>
                <Link
                    href="/tien-ich/short-link"
                    className="mt-6 inline-flex items-center justify-center rounded-xl bg-orange-500 px-5 py-3 text-sm font-semibold text-white transition hover:bg-orange-600"
                >
                    Quay lại
                </Link>
            </div>
        </div>
    );
}