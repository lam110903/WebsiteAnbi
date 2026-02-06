import { NextRequest, NextResponse } from 'next/server';
import connectDB from '@/lib/mongodb';
import { Video } from '@/lib/models/video';
import mongoose from 'mongoose';

// POST - Associar vídeo com produto
export async function POST(request: NextRequest) {
    try {
        await connectDB();
        const body = await request.json();

        const { productId, videoId } = body;

        if (!productId) {
            return NextResponse.json(
                { success: false, error: 'productId é obrigatório' },
                { status: 400 }
            );
        }

        // Se videoId é null, remover associação
        if (!videoId) {
            await Video.updateOne(
                { productIds: productId },
                { $pull: { productIds: productId } }
            );
            return NextResponse.json({
                success: true,
                message: 'Associação de vídeo removida com sucesso',
            });
        }

        // Remover vídeo de outros produtos
        await Video.updateMany(
            { productIds: productId, _id: { $ne: videoId } },
            { $pull: { productIds: productId } }
        );

        // Adicionar vídeo ao produto (apenas este produto)
        const updatedVideo = await Video.findByIdAndUpdate(
            videoId,
            {
                $set: { productIds: [productId] },
                updatedAt: new Date(),
            },
            { new: true }
        );

        if (!updatedVideo) {
            return NextResponse.json(
                { success: false, error: 'Vídeo não encontrado' },
                { status: 404 }
            );
        }

        return NextResponse.json({
            success: true,
            data: updatedVideo,
            message: 'Vídeo associado ao produto com sucesso',
        });
    } catch (error) {
        const errorMessage = error instanceof Error ? error.message : 'Unknown error';
        console.error('Erro ao associar vídeo:', error);
        return NextResponse.json(
            { success: false, error: `Erro ao associar vídeo: ${errorMessage}` },
            { status: 500 }
        );
    }
}
