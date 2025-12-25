import { NextResponse } from 'next/server';
import OpenAI from 'openai';

export async function POST(request: Request) {
  const apiKey = process.env.ARK_API_KEY;
  
  if (!apiKey) {
    return NextResponse.json(
      { error: 'API Configuration Error: ARK_API_KEY is missing' },
      { status: 500 }
    );
  }

  // Initialize OpenAI client compatible with Volcengine Ark
  // We initialize it here to avoid build-time errors when env vars are missing
  const client = new OpenAI({
    apiKey: apiKey,
    baseURL: 'https://ark.cn-beijing.volces.com/api/v3',
  });

  try {
    const body = await request.json();
    const { images } = body;

    if (!images || !Array.isArray(images) || images.length === 0) {
      return NextResponse.json(
        { error: 'Invalid input: images are required' },
        { status: 400 }
      );
    }

    // Construct the message content with text and images
    const userContent: any[] = [
      {
        type: 'text',
        text: '这是我心仪对象的 5 张以上朋友圈截图。请根据这些图片的内容（包括文字、配图、时间点等），帮我分析 TA。',
      },
    ];

    // Add images to the content
    images.forEach((imageBase64: string) => {
      userContent.push({
        type: 'image_url',
        image_url: {
          url: imageBase64,
        },
      });
    });

    console.log('Sending request to Volcengine Ark...');
    
    const systemPrompt = `你是一位经验丰富的恋爱军师和心理学家。用户将发给你 5 张以上心仪对象的微信朋友圈截图。
请你根据这些图片的内容（包括文字、配图、时间点等），进行深度思考和分析，最终输出一份结构化的追求攻略。

请按照以下结构输出分析报告：

1. **人物画像** 👤
   - 性格特点（如 MBTI、情绪稳定性、内向/外向等）
   - 价值观与生活态度

2. **兴趣雷达** 🎯
   - 喜欢的活动、爱好
   - 饮食偏好、旅行倾向等

3. **情感状态判断** 🔍
   - 根据线索推测当前情感状态（单身/有伴/暧昧等）

4. **聊天破冰** 💬
   - 推荐的开场白（结合具体朋友圈内容）
   - 能够引起共鸣的话题

5. **追求策略 (重点)** 🚀
   - 具体的行动建议
   - 约会建议（地点、活动）
   - 避坑指南（千万不要做的事）

语气要求：鼓励、实用、幽默、真诚。请直接对用户说话，像朋友一样出谋划策。`;

    const completion = await client.chat.completions.create({
      model: process.env.ARK_MODEL_ID || 'doubao-seed-1.6-thinking', 
      messages: [
        {
          role: 'system',
          content: systemPrompt,
        },
        {
          role: 'user',
          content: userContent,
        },
      ],
      // Max tokens for the response
      max_tokens: 4096, 
    });

    console.log('Received response from Volcengine Ark');
    const result = completion.choices[0].message.content;

    return NextResponse.json({ result });
  } catch (error: any) {
    console.error('Error in analysis API:', error);
    // Return detailed error message for debugging
    return NextResponse.json(
      { error: error.message || 'Internal server error during analysis', details: error.response?.data || error },
      { status: 500 }
    );
  }
}
