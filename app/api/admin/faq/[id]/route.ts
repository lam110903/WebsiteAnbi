function isErrorWithMessage(e: unknown): e is { message: string } {
    return typeof e === 'object' && e !== null && 'message' in e && typeof (e as { message: unknown }).message === 'string';
}
import { NextResponse, NextRequest } from 'next/server';
import connectDB from '@/app/lib/mongodb';
import FAQ from '@/lib/models/faq';
import mongoose from 'mongoose';

export async function DELETE(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
    await connectDB();
    const { id } = await params;
    const idStr = String(id ?? '').trim();
    if (!id || id === 'undefined') {
        return NextResponse.json({ error: 'ID không hợp lệ (undefined)' }, { status: 400 });
    }
    console.log('[api/admin/faq/[id] DELETE] requested id:', idStr);
    let result = null;
    try {
        if (mongoose.isValidObjectId(idStr)) {
            result = await FAQ.findByIdAndDelete(idStr);
        }
        if (!result) {
            // Try delete by string _id (for legacy or string _id docs)
            result = await FAQ.findOneAndDelete({ _id: idStr });
        }
        console.log('[api/admin/faq/[id] DELETE] result:', !!result);
        if (!result) {
            return NextResponse.json({ error: 'FAQ not found or already deleted' }, { status: 404 });
        }
        return NextResponse.json({ success: true });
    } catch (e) {
        console.error('[api/admin/faq/[id] DELETE] error:', e);
        return NextResponse.json({
            error: isErrorWithMessage(e) ? e.message : String(e) || 'Delete failed'
        }, { status: 400 });
    }
}

export async function PUT(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
    await connectDB();
    const { id } = await params;
    const idStr = String(id ?? '').trim();
    console.log('[api/admin/faq/[id] PUT] requested id:', idStr);
    const { question, answer } = await request.json();
    let result = null;
    try {
        if (mongoose.isValidObjectId(idStr)) {
            result = await FAQ.findByIdAndUpdate(idStr, { question, answer }, { new: true });
        }
        if (!result) {
            // Try update by string _id (for legacy or string _id docs)
            result = await FAQ.findOneAndUpdate({ _id: idStr }, { question, answer }, { new: true });
        }
        console.log('[api/admin/faq/[id] PUT] result:', !!result);
        if (!result) return NextResponse.json({ error: 'FAQ not found' }, { status: 404 });
        return NextResponse.json({ faq: result });
    } catch (e) {
        console.error('[api/admin/faq/[id] PUT] error:', e);
        let errorMsg = 'Update failed';
        if (typeof e === 'object' && e !== null && 'message' in e && typeof (e as { message: unknown }).message === 'string') {
            errorMsg = (e as { message: string }).message;
        } else if (typeof e === 'string') {
            errorMsg = e;
        }
        return NextResponse.json({ error: errorMsg }, { status: 400 });
    }
}
