import type { Metadata } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import connectDB from '@/lib/mongodb';
import ShortLink from '@/lib/models/shortLink';

type ShortLinkPageProps = {
    params: Promise<{
        code: string;
    }>;
};

export async function generateMetadata({ params }: ShortLinkPageProps): Promise<Metadata> {
    const { code } = await params;

    const previewTitle = `Anbi - Link rút gọn ${code}`;
    const previewDescription = 'Bấm vào để mở đường dẫn gốc được rút gọn bởi Anbi.';

    return {
        title: previewTitle,
        description: previewDescription,
        robots: {
            index: false,
            follow: true,
            nocache: true,
        },
        openGraph: {
            title: previewTitle,
            description: previewDescription,
            type: 'website',
            siteName: 'Anbi',
        },
        twitter: {
            card: 'summary',
            title: previewTitle,
            description: previewDescription,
            site: '@anbi',
        },
    };
}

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
        <div className="flex min-h-screen items-center justify-center bg-white px-4">
            <div className="max-w-lg rounded-3xl border border-gray-200 bg-white p-8 text-center shadow-sm">
                <h1 className="text-2xl font-bold text-gray-900">Link không tồn tại</h1>
                <p className="mt-3 text-sm leading-6 text-gray-600">
                    Mã rút gọn này chưa được tạo hoặc đã bị xóa.
                </p>
                <Link
                    href="/tien-ich/short-link"
                    className="mt-6 inline-flex rounded-xl bg-orange-500 px-5 py-3 text-sm font-semibold text-white transition hover:bg-orange-600"
                >
                    Quay lại trang rút gọn link
                </Link>
            </div>
        </div>
    );
}