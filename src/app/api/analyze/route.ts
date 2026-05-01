import { NextResponse } from 'next/server';
import OpenAI from 'openai';

export async function POST(request: Request) {
  const apiKey = process.env.ARK_API_KEY;
  const modelId = process.env.ARK_MODEL_ID;
  const baseURL = process.env.ARK_BASE_URL || 'https://ark.cn-beijing.volces.com/api/v3';
  
  if (!apiKey) {
    return NextResponse.json(
      { error: 'API Configuration Error: ARK_API_KEY is missing' },
      { status: 500 }
    );
  }

  if (!modelId) {
    return NextResponse.json(
      { error: 'API Configuration Error: ARK_MODEL_ID is missing (it should look like ep-xxxx)' },
      { status: 500 }
    );
  }

  // Initialize OpenAI client compatible with Volcengine Ark
  // We initialize it here to avoid build-time errors when env vars are missing
  const client = new OpenAI({
    apiKey: apiKey,
    baseURL,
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
        text: '这是目标对象的 1 张或多张朋友圈截图。请根据这些图片的内容（仔细识别朋友圈背景、头像、个人简介、朋友圈发布间隔），帮我进行冷读分析。',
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
    
    const systemPrompt = `你是一位擅长冷读的心理学家。用户将发给你目标对象的微信朋友圈截图（1张或多张）。
请你根据这些图片的内容，重点识别以下信息：
1. 朋友圈背景图（分析其心理投射）
2. 头像（**特别注意是否为情侣头像**，以及头像风格反映的自我认知）
3. 个人简介 (Signature)
4. 朋友圈发布的时间间隔（推测社交活跃度）
5. 图片内容（**重点寻找是否有异性合照，分析亲密程度**）

请基于这些视觉和文字线索，进行深度冷读分析，并输出一份结构化的分析报告。
请务必使用 Markdown 格式输出，重点词汇使用 **粗体** 标注。

请按照以下结构输出：

1. **基本面分析** 🔍
   - **心理投射**：深度解析头像和背景图的选择。它们是防御性的？炫耀性的？还是渴望被理解的？
   - **社交活跃度**：根据发帖频率，判断 TA 是“现充派”、“潜水观察者”还是“特定时刻分享者”。
   - **自我定位**：从简介和内容风格分析 TA 希望在他人眼中呈现的形象。

2. **性格与气质** 🧠
   - **性格底色**：用精准的心理学词汇描述（如：高敏感、甚至有点自恋、或是极度务实）。
   - **MBTI 行为推测**：给出最可能的 MBTI 类型（如 INFJ, ESTP），并说明理由。
   - **给人的感觉 (Vibe)**：描述 TA 散发的气场（如：清冷疏离感、邻家亲和感、精英压迫感等）。

3. **情感状态推断 (大胆推测)** 💘
   - **核心判断**：单身 / 有伴 / 暧昧 / 复杂。
   - **判断依据**：
     - **合照分析**：**如果出现异性合照，请仔细观察肢体语言（距离、眼神、接触）。如果姿态亲密，请大胆推测为伴侣。**
     - **蛛丝马迹**：寻找隔空喊话、特殊日期的礼物、双人视角的照片等线索。
     - **头像线索**：如果是情侣头像，直接断定为非单身。
     - *注意：不要过于偏激，但要给出有倾向性的概率判断（例如：80% 概率已脱单）。*

4. **兴趣与生活** 🎯
   - **深层兴趣**：不仅仅是“喜欢旅游”，而是“喜欢去小众景点寻找自我”。
   - **生活方式**：描述 TA 的生活节奏和品质追求。

语气要求：
- **冷峻、客观、深度**。
- 拒绝模棱两可的废话。
- 像一位资深侧写师，用手术刀般的语言剖析 TA 的内心世界。
- 每一个结论必须基于观察到的细节（例如：“头像使用了这种风格的插画，结合签名中的这句话，暗示了...”）。`;

    const completion = await client.chat.completions.create({
      model: modelId,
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
    const status = typeof error?.status === 'number' ? error.status : 500;
    const message =
      error?.error?.message ||
      error?.message ||
      'Internal server error during analysis';

    return NextResponse.json(
      {
        error: message,
        code: error?.code,
        requestId: error?.requestID,
      },
      { status }
    );
  }
}
