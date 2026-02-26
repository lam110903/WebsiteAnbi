import { NextRequest, NextResponse } from 'next/server';

export async function GET(
  req: NextRequest,
  context: { params: { id: string } | Promise<{ id: string }> }
) {
  const params = await Promise.resolve(context.params as { id: string } | Promise<{ id: string }>);
  return NextResponse.json({ params });
}
