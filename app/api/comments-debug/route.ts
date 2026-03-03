import { NextRequest, NextResponse } from 'next/server';
import connectDB from '@/lib/mongodb';
import AskQuestionModel from '@/lib/models/askQuestion';

export async function GET(req: NextRequest) {
  try {
    await connectDB();
    
    // Get first comment to check its structure
    const comment = await AskQuestionModel.findOne({}).exec();
    
    if (!comment) {
      return NextResponse.json({ 
        error: 'No comments found',
        message: 'Database is empty'
      });
    }
    
    // Log the full structure
    console.log('[DEBUG] First comment in DB:', JSON.stringify(comment, null, 2));
    
    return NextResponse.json({
      success: true,
      comment: comment,
      structure: {
        _id: comment._id,
        name: comment.name,
        adminReply: comment.adminReply,
        adminReplies: comment.adminReplies,
        adminRepliesType: typeof comment.adminReplies,
        adminRepliesIsArray: Array.isArray(comment.adminReplies),
        adminRepliesLength: comment.adminReplies?.length || 0
      }
    });
  } catch (err) {
    console.error('[DEBUG] Error:', err);
    return NextResponse.json({ 
      error: 'Debug error: ' + (err instanceof Error ? err.message : 'Unknown')
    }, { status: 500 });
  }
}
