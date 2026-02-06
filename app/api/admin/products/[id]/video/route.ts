import { NextRequest, NextResponse } from 'next/server';
import connectDB from '@/lib/mongodb';
import { Video } from '@/lib/models/video';

// GET - Obter vídeo associado a um produto
export async function GET(
    request: NextRequest,
    { params }: { params: Promise<{ id: string }> }
) {
    try {
        const { id: productId } = await params;
        await connectDB();

        if (!productId) {
            return NextResponse.json(
                { success: false, error: 'ID do produto é obrigatório' },
                { status: 400 }
            );
        }

        const video = await Video.findOne({ productIds: productId });

        if (!video) {
            return NextResponse.json({
                success: true,
                data: null,
                message: 'Nenhum vídeo associado a este produto',
            });
        }

        return NextResponse.json({
            success: true,
            data: video,
        });
    } catch (error) {
        const errorMessage = error instanceof Error ? error.message : 'Unknown error';
        console.error('Erro ao obter vídeo do produto:', error);
        return NextResponse.json(
            { success: false, error: `Erro ao obter vídeo: ${errorMessage}` },
            { status: 500 }
        );
    }
}
