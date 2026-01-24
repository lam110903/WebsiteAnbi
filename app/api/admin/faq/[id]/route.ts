function isErrorWithMessage(e: unknown): e is { message: string } {
    return typeof e === 'object' && e !== null && 'message' in e && typeof (e as { message: unknown }).message === 'string';
}
import { NextResponse } from 'next/server';
import connectDB from '@/app/lib/mongodb';
import FAQ from '@/lib/models/faq';
import mongoose from 'mongoose';

export async function DELETE(request: Request, { params }: { params: { id: string } }) {
    await connectDB();
    const paramsResolved = await Promise.resolve(params as unknown);
    const id = String((paramsResolved as { id?: unknown }).id ?? '').trim();
    if (!id || id === 'undefined') {
        return NextResponse.json({ error: 'ID không hợp lệ (undefined)' }, { status: 400 });
    }
    console.log('[api/admin/faq/[id] DELETE] requested id:', id);
    let result = null;
    try {
        if (mongoose.isValidObjectId(id)) {
            result = await FAQ.findByIdAndDelete(id);
        }
        if (!result) {
            // Try delete by string _id (for legacy or string _id docs)
            result = await FAQ.findOneAndDelete({ _id: id });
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

export async function PUT(request: Request, { params }: { params: { id: string } }) {
    await connectDB();
    const paramsResolved = await Promise.resolve(params as unknown);
    const idRaw = (paramsResolved as { id?: unknown }).id;
    const id = String(idRaw ?? '').trim();
    console.log('[api/admin/faq/[id] PUT] requested id:', id);
    const { question, answer } = await request.json();
    let result = null;
    try {
        if (mongoose.isValidObjectId(id)) {
            result = await FAQ.findByIdAndUpdate(id, { question, answer }, { new: true });
        }
        if (!result) {
            // Try update by string _id (for legacy or string _id docs)
            result = await FAQ.findOneAndUpdate({ _id: id }, { question, answer }, { new: true });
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
