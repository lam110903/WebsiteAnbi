import { NextRequest, NextResponse } from 'next/server';
import { MongoClient } from 'mongodb';

const uri = process.env.MONGODB_URI!;
const openaiApiKey = process.env.OPENAI_API_KEY!;

export async function POST(req: NextRequest) {
  try {
    const { message } = await req.json();
    if (!message) return NextResponse.json({ error: 'Missing message' }, { status: 400 });

    // 1. Kết nối MongoDB và lấy danh sách dịch vụ
    const client = new MongoClient(uri);
    await client.connect();
    const db = client.db();
    // Giả sử collection tên là 'services' (bạn đổi lại nếu khác)
    type Service = { name: string; description?: string };
    const rawServices = await db.collection('products').find({}).toArray();
    const services: Service[] = rawServices.map(doc => ({
      name: doc.name || '',
      description: doc.description || '',
    }));
    await client.close();

    // 2. Tạo prompt cho OpenAI
    const productList = services.map((s: { name: string; description?: string }) => `- ${s.name}: ${s.description || ''}`).join('\n');
    const prompt = `Bạn là chatbot hỗ trợ khách hàng. Dưới đây là danh sách các sản phẩm shop đang bán:\n${productList}\n\nNếu khách hỏi về sản phẩm nào, hãy trả lời dựa trên thông tin sản phẩm đó. Nếu khách hỏi chung về các sản phẩm, hãy liệt kê tên các sản phẩm nổi bật.\n\nKhách hỏi: ${message}\nBạn hãy trả lời ngắn gọn, thân thiện, ưu tiên thông tin sản phẩm nếu liên quan.`;

    // 3. Gọi OpenAI API
    console.log('PROMPT CHATBOT:', prompt);
    const openaiRes = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${openaiApiKey}`,
      },
      body: JSON.stringify({
        model: 'gpt-3.5-turbo',
        messages: [
          { role: 'system', content: 'Bạn là chatbot hỗ trợ khách hàng.' },
          { role: 'user', content: prompt },
        ],
        max_tokens: 300,
        temperature: 0.7,
      }),
    });
    const openaiData = await openaiRes.json();
    console.log('OPENAI DATA:', JSON.stringify(openaiData));
    const reply = openaiData.choices?.[0]?.message?.content || 'Xin lỗi, tôi chưa có thông tin phù hợp.';

    return NextResponse.json({ reply });
  } catch (err) {
    return NextResponse.json({ error: 'Chatbot error', detail: String(err) }, { status: 500 });
  }
}
