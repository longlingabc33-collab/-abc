/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import express from 'express';
import dotenv from 'dotenv';
import path from 'path';
import fs from 'fs';
import { GoogleGenAI } from '@google/genai';

dotenv.config();

const app = express();
app.use(express.json());

/// Beautiful, personalized offline backup blessing generator so the app NEVER fails
function handleFallbackBlessing(body: any, res: any) {
  const { toName, relationship, tone, hobbies } = body;
  let fallbackText = '';
  
  const toneNormalized = tone || '温柔治愈';
  const relNormalized = relationship || '朋友';
  
  if (toneNormalized.includes('幽默') || toneNormalized.includes('搞怪') || toneNormalized.includes('沙雕') || toneNormalized.includes('轻松')) {
    fallbackText = `祝我们宇宙超级无敌美少女/帅哥 ${toName} 生日快乐！恭喜你，在变成成熟大人的路上又迈出了精彩的一小步，但别担心，你的童心依然可以继续“无法无天”。${hobbies ? `听说你平时超级热爱 ${hobbies}，今天可以名正言顺地给自己放个大假，尽情去玩！` : '今天你是绝对的第一主角，所有的快乐都必须听你指挥！'}愿你在新的一岁里，头发依然茂密，钱包迅速膨胀，卡路里自动退散，天天开心得像个孩子！`;
  } else if (toneNormalized.includes('浪漫') || toneNormalized.includes('诗意') || toneNormalized.includes('文艺')) {
    fallbackText = `致 ${toName}：愿岁月的温柔，不仅拂过你的发梢，更沉淀在你的眼眸。生日快乐。${hobbies ? `愿你心之所向的 ${hobbies} 能够陪伴你度过四季，化作日常生活里的诗和远方。` : '愿你未来的日子里，有歌声作伴，有星河引路。在喧嚣浮躁的世界里，永远拥有一块属于自己的梦幻乐园。'}愿你被时光温柔以待。新的一岁，愿你眼里有星辰大海，胸中有万丘山河，生日快乐，未来无限明朗！`;
  } else if (toneNormalized.includes('励志') || toneNormalized.includes('热血') || toneNormalized.includes('感动')) {
    fallbackText = `致 ${toName}，生日快乐！新的一岁，是全新的赛道，也是更广阔的星空。${hobbies ? `带着你对 ${hobbies} 的执着与赤诚热爱，继续勇敢无畏地奔跑吧，去闯出属于你自己的奇迹！` : '愿你无惧风雨坎坷，心怀滚烫的热血，勇敢去追寻属于你心中的梦想，所有的汗水都将化作闪耀的勋章！'}愿你眼里有光，脚下有路，永远年轻，永远热血沸腾。祝你生日快乐，前程似锦，我们在顶峰相见！`;
  } else if (toneNormalized.includes('闺蜜') || toneNormalized.includes('甜')) {
    fallbackText = `致我最最亲爱的宝藏女孩 ${toName} 🌸 生日快乐呀！非常幸运能在人海茫茫中遇见你，并一起度过那么多叽叽喳喳又闪闪发光的日子。${hobbies ? `听说你最爱的 ${hobbies} 今天已经安排上啦，那就尽情享受属于你的甜蜜时光吧！` : '今天你是最美的小公主，许下的所有愿望都要实现哦！'}新的一岁，愿你被满满的爱包围，想吃的美食永远不胖，每天醒来都有超级治愈的开心事，永远做那个快乐自在的元气少女！`;
  } else {
    // Warm heal / Warm and genuine (Default)
    fallbackText = `亲爱的 ${toName}，生日快乐！在这个极为特别的日子里，想把全世界最温柔的微风、最灿烂的晨光和最热烈的祝福，全都打包送给你。${hobbies ? `听说你平时特别喜欢 ${hobbies}，愿你能在热爱的世界里闪闪发光，找到属于自己的快乐与平静。` : '愿你未来的日子里，眼眸中永远闪烁着清澈的热爱，心房里永远怀抱着融融的温度。'}无论岁月如何交替，你永远都是那个最耀眼、最棒的自己。祝你生日快乐，岁岁常欢愉，万事皆胜意！`;
  }

  return res.json({ 
    success: true, 
    message: fallbackText.trim() + " 💖"
  });
}

// API Route for AI blessing generation
app.post('/api/generate-blessing', async (req, res) => {
  try {
    const { toName, relationship, tone, hobbies } = req.body;
    
    if (!toName) {
      return res.status(400).json({ success: false, message: '寿星姓名不能为空' });
    }

    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      console.warn('GEMINI_API_KEY is not configured. Falling back to robust template-based generator.');
      return handleFallbackBlessing(req.body, res);
    }

    const ai = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        }
      }
    });
    
    const prompt = `你是一个充满创意和温情的生日祝福写作大师。
请为寿星 "${toName}" 写一封诚挚的生日祝福。
基本信息如下：
- 与送祝福人的关系：${relationship || '朋友'}
- 祝福语气风格：${tone || '温馨'}
${hobbies ? `- 寿星的兴趣爱好/特色关键词：${hobbies}` : ''}

要求：
1. 字数控制在100-180字之间，真挚动人，情感饱满，避免陈词滥调。
2. 语言要契合所选的语气风格 (${tone})。如果是搞怪风格，可以风趣幽默；如果是温馨/真诚，可以文艺感人。
3. 如果提供了兴趣爱好/特色关键词，请自然、巧妙地融入祝福中，不要生硬堆砌。
4. 结尾要有一句极其精美、充满力量且令人心旷神怡的生日快乐祝愿。
5. 只输出祝福语正文，不要有任何其他多余的解释、Markdown标题标记、或者任何前言/后缀。`;

    const response = await ai.models.generateContent({
      model: 'gemini-3.5-flash',
      contents: [prompt]
    });

    const blessingText = response.text || '';
    res.json({ success: true, message: blessingText.trim() });
  } catch (error: any) {
    const errorStr = typeof error === 'string' ? error : (error?.message || '');
    if (errorStr.includes('RESOURCE_EXHAUSTED') || errorStr.includes('quota') || errorStr.includes('429')) {
      console.log('Gemini API rate limit or quota exceeded. Smoothly using beautiful local fallback blessing.');
    } else {
      console.log('Gemini API connection fallback used. Info:', errorStr || 'Unknown exception');
    }
    return handleFallbackBlessing(req.body, res);
  }
});

const isProd = process.env.NODE_ENV === 'production';
const PORT = 3000;

if (!isProd) {
  // Serve public directory in development
  app.use(express.static(path.resolve('.', 'public')));

  // Development: Vite dev server middleware
  const { createServer } = await import('vite');
  const vite = await createServer({
    server: { middlewareMode: true },
    appType: 'custom'
  });
  
  app.use(vite.middlewares);
  
  app.use('*', async (req, res, next) => {
    const url = req.originalUrl;
    try {
      let template = fs.readFileSync(path.resolve('.', 'index.html'), 'utf-8');
      template = await vite.transformIndexHtml(url, template);
      res.status(200).set({ 'Content-Type': 'text/html' }).end(template);
    } catch (e) {
      vite.ssrFixStacktrace(e as Error);
      next(e);
    }
  });
} else {
  // Production: serve built static files from dist
  app.use(express.static(path.resolve('.', 'dist')));
  app.get('*', (req, res) => {
    res.sendFile(path.resolve('.', 'dist', 'index.html'));
  });
}

app.listen(PORT, '0.0.0.0', () => {
  console.log(`Server is running on port ${PORT} in ${isProd ? 'production' : 'development'} mode`);
});
