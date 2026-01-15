import type { FontKey } from './textPatternRenderer';
import { KOREAN_FONTS } from './textPatternRenderer';

export interface AnalyzedPrompt {
  type: 'text' | 'image';
  // For text patterns
  text?: string;
  fontKey?: FontKey;
  fontStyle?: string;
  // For image patterns
  imagePrompt?: string;
}

// Function schema for AI to analyze the prompt
const analyzePromptFunction = {
  name: 'analyze_pattern_request',
  description: 'Analyzes user input to determine if they want a text pattern or an image pattern',
  parameters: {
    type: 'object',
    required: ['request_type'],
    properties: {
      request_type: {
        type: 'string',
        enum: ['text_pattern', 'image_pattern'],
        description: 'Whether user wants text/characters rendered as a pattern, or an image/illustration pattern'
      },
      // For text patterns
      text_to_render: {
        type: 'string',
        description: 'The exact text/characters to render (Korean, English, numbers, symbols). Extract only the text itself, not descriptions.'
      },
      font_style: {
        type: 'string',
        enum: ['cute', 'handwriting', 'bold', 'clean', 'classic', 'pixel', 'artistic', 'fun', 'soft', 'default'],
        description: 'The font style based on user description: cute(귀여운), handwriting(손글씨,감성), bold(굵은,강렬), clean(깔끔,심플), classic(우아,명조), pixel(도트,레트로), artistic(독특,예술), fun(재밌,발랄), soft(따뜻,부드러운)'
      },
      specific_font: {
        type: 'string',
        description: 'If user requests a specific font by name (e.g., 감자꽃, 나눔펜, 블랙한산스), specify it here'
      },
      // For image patterns
      image_description: {
        type: 'string',
        description: 'For image patterns, the full description of what to draw'
      }
    }
  }
};

// Map font style to random font from category
function getRandomFontFromStyle(style: string): FontKey {
  const styleToFonts: Record<string, FontKey[]> = {
    cute: ['cuteFont', 'gamjaFlower', 'hiMelody', 'jua', 'singleDay'],
    handwriting: ['nanumPen', 'gaegu', 'nanumBrush', 'poorStory', 'yeonSung'],
    bold: ['blackHanSans', 'doHyeon', 'gugi'],
    clean: ['gothic', 'gothicA1', 'ibmPlexSans', 'gowunDodum'],
    classic: ['serif', 'nanumMyeongjo', 'gowunBatang', 'songMyung', 'hahmlet'],
    pixel: ['dottGothic'],
    artistic: ['eastSeaDokdo', 'dokdo', 'kirangHaerang', 'stylish', 'orbit'],
    fun: ['doHyeon', 'gaegu', 'singleDay', 'hiMelody'],
    soft: ['sunflower', 'gowunDodum', 'gowunBatang', 'poorStory'],
    default: ['gothic'],
  };

  const fonts = styleToFonts[style] || styleToFonts.default;
  return fonts[Math.floor(Math.random() * fonts.length)];
}

// Map specific font name to FontKey
function getSpecificFont(fontName: string): FontKey | null {
  const lower = fontName.toLowerCase();

  // Check each font
  for (const [key, config] of Object.entries(KOREAN_FONTS)) {
    if (config.displayName.includes(fontName) ||
        config.name.toLowerCase().includes(lower) ||
        fontName.includes(config.displayName)) {
      return key as FontKey;
    }
  }

  return null;
}

export class PromptAnalyzer {
  private apiKey: string;
  private apiUrl = 'https://api.openai.com/v1/chat/completions';

  constructor(apiKey: string) {
    this.apiKey = apiKey;
  }

  async analyze(prompt: string): Promise<AnalyzedPrompt> {
    const systemPrompt = `You are an expert at understanding user requests for knitting pattern generation.

Your job is to determine:
1. Does the user want TEXT rendered as a pattern? (letters, words, characters, numbers)
2. Does the user want an IMAGE/ILLUSTRATION pattern? (animals, objects, shapes, scenes)

TEXT PATTERN examples:
- "가나다라 만들어줘" → text_pattern, text="가나다라"
- "HELLO 귀여운 느낌으로" → text_pattern, text="HELLO", style=cute
- "사랑 글자 도안" → text_pattern, text="사랑"
- "감자꽃 폰트로 안녕" → text_pattern, text="안녕", specific_font="감자꽃"
- "ABC 손글씨 느낌" → text_pattern, text="ABC", style=handwriting

IMAGE PATTERN examples:
- "귀여운 강아지" → image_pattern (drawing of a dog)
- "하트 모양 도안" → image_pattern (heart shape illustration)
- "고양이 얼굴" → image_pattern (cat face drawing)
- "크리스마스 트리" → image_pattern (tree illustration)

IMPORTANT:
- If user mentions specific text/characters to display, it's TEXT pattern
- If user describes something to draw/illustrate, it's IMAGE pattern
- Extract ONLY the text to render, not descriptions like "도안", "폰트", "느낌"`;

    const userPrompt = `Analyze this request: "${prompt}"

Determine if this is a text pattern or image pattern request, and extract relevant details.`;

    try {
      const response = await fetch(this.apiUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${this.apiKey}`,
        },
        body: JSON.stringify({
          model: 'gpt-4o-mini', // Fast and cheap for classification
          messages: [
            { role: 'system', content: systemPrompt },
            { role: 'user', content: userPrompt }
          ],
          tools: [{
            type: 'function',
            function: analyzePromptFunction
          }],
          tool_choice: { type: 'function', function: { name: 'analyze_pattern_request' } },
          temperature: 0.1,
        }),
      });

      if (!response.ok) {
        console.warn('Prompt analysis failed, falling back to local detection');
        return this.fallbackAnalysis(prompt);
      }

      const data = await response.json();
      const toolCall = data.choices[0].message.tool_calls?.[0];

      if (!toolCall || toolCall.function.name !== 'analyze_pattern_request') {
        return this.fallbackAnalysis(prompt);
      }

      const result = JSON.parse(toolCall.function.arguments);
      console.log('🔍 AI Prompt Analysis:', result);

      if (result.request_type === 'text_pattern' && result.text_to_render) {
        // Determine font
        let fontKey: FontKey = 'gothic';

        if (result.specific_font) {
          const specific = getSpecificFont(result.specific_font);
          if (specific) fontKey = specific;
        } else if (result.font_style && result.font_style !== 'default') {
          fontKey = getRandomFontFromStyle(result.font_style);
        }

        return {
          type: 'text',
          text: result.text_to_render,
          fontKey,
          fontStyle: result.font_style || 'default',
        };
      } else {
        return {
          type: 'image',
          imagePrompt: result.image_description || prompt,
        };
      }
    } catch (error) {
      console.warn('Prompt analysis error, falling back to local detection:', error);
      return this.fallbackAnalysis(prompt);
    }
  }

  // Fallback to local regex-based detection if AI fails
  private fallbackAnalysis(prompt: string): AnalyzedPrompt {
    // Simple heuristic: if prompt contains quoted text or looks like pure text
    const quotedMatch = prompt.match(/["']([^"']+)["']/);
    if (quotedMatch) {
      return {
        type: 'text',
        text: quotedMatch[1],
        fontKey: 'gothic',
      };
    }

    // Check for Korean-only short strings (likely text requests)
    const koreanMatch = prompt.match(/^([가-힣]{1,10})\s*(도안|패턴|만들|글자|폰트|느낌|체)/);
    if (koreanMatch) {
      return {
        type: 'text',
        text: koreanMatch[1],
        fontKey: 'gothic',
      };
    }

    // Default to image pattern
    return {
      type: 'image',
      imagePrompt: prompt,
    };
  }
}

// Singleton
let analyzerInstance: PromptAnalyzer | null = null;

export function getPromptAnalyzer(apiKey: string): PromptAnalyzer {
  if (!analyzerInstance) {
    analyzerInstance = new PromptAnalyzer(apiKey);
  }
  return analyzerInstance;
}
