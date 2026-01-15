import type { KnitPattern } from '../types';

// Available Korean fonts from Google Fonts
export const KOREAN_FONTS = {
  // ========== Gothic (고딕) ==========
  gothic: {
    name: 'Noto Sans KR',
    displayName: '고딕 (Noto Sans)',
    weight: 700,
    category: 'gothic',
  },
  nanumGothic: {
    name: 'Nanum Gothic',
    displayName: '나눔고딕',
    weight: 700,
    category: 'gothic',
  },
  gothicA1: {
    name: 'Gothic A1',
    displayName: '고딕 A1',
    weight: 700,
    category: 'gothic',
  },
  ibmPlexSans: {
    name: 'IBM Plex Sans KR',
    displayName: 'IBM 플렉스',
    weight: 600,
    category: 'gothic',
  },
  gowunDodum: {
    name: 'Gowun Dodum',
    displayName: '고운돋움',
    weight: 400,
    category: 'gothic',
  },

  // ========== Serif/Myeongjo (명조) ==========
  serif: {
    name: 'Noto Serif KR',
    displayName: '명조 (Noto Serif)',
    weight: 700,
    category: 'serif',
  },
  nanumMyeongjo: {
    name: 'Nanum Myeongjo',
    displayName: '나눔명조',
    weight: 700,
    category: 'serif',
  },
  gowunBatang: {
    name: 'Gowun Batang',
    displayName: '고운바탕',
    weight: 700,
    category: 'serif',
  },
  songMyung: {
    name: 'Song Myung',
    displayName: '송명',
    weight: 400,
    category: 'serif',
  },
  hahmlet: {
    name: 'Hahmlet',
    displayName: '함렛',
    weight: 700,
    category: 'serif',
  },

  // ========== Display/Decorative (디자인) ==========
  doHyeon: {
    name: 'Do Hyeon',
    displayName: '도현',
    weight: 400,
    category: 'display',
  },
  jua: {
    name: 'Jua',
    displayName: '주아',
    weight: 400,
    category: 'display',
  },
  blackHanSans: {
    name: 'Black Han Sans',
    displayName: '블랙한산스',
    weight: 400,
    category: 'display',
  },
  gugi: {
    name: 'Gugi',
    displayName: '구기',
    weight: 400,
    category: 'display',
  },
  stylish: {
    name: 'Stylish',
    displayName: '스타일리쉬',
    weight: 400,
    category: 'display',
  },
  sunflower: {
    name: 'Sunflower',
    displayName: '해바라기',
    weight: 500,
    category: 'display',
  },
  orbit: {
    name: 'Orbit',
    displayName: '오르빗',
    weight: 400,
    category: 'display',
  },

  // ========== Cute/Round (귀여운) ==========
  cuteFont: {
    name: 'Cute Font',
    displayName: '큐트폰트',
    weight: 400,
    category: 'cute',
  },
  gamjaFlower: {
    name: 'Gamja Flower',
    displayName: '감자꽃',
    weight: 400,
    category: 'cute',
  },
  hiMelody: {
    name: 'Hi Melody',
    displayName: '하이멜로디',
    weight: 400,
    category: 'cute',
  },
  singleDay: {
    name: 'Single Day',
    displayName: '싱글데이',
    weight: 400,
    category: 'cute',
  },

  // ========== Handwriting (손글씨) ==========
  nanumPen: {
    name: 'Nanum Pen Script',
    displayName: '나눔펜',
    weight: 400,
    category: 'handwriting',
  },
  gaegu: {
    name: 'Gaegu',
    displayName: '개구',
    weight: 700,
    category: 'handwriting',
  },
  nanumBrush: {
    name: 'Nanum Brush Script',
    displayName: '나눔붓',
    weight: 400,
    category: 'handwriting',
  },
  poorStory: {
    name: 'Poor Story',
    displayName: '푸어스토리',
    weight: 400,
    category: 'handwriting',
  },
  yeonSung: {
    name: 'Yeon Sung',
    displayName: '연성',
    weight: 400,
    category: 'handwriting',
  },

  // ========== Artistic/Unique (독특한) ==========
  eastSeaDokdo: {
    name: 'East Sea Dokdo',
    displayName: '동해독도',
    weight: 400,
    category: 'artistic',
  },
  dokdo: {
    name: 'Dokdo',
    displayName: '독도',
    weight: 400,
    category: 'artistic',
  },
  kirangHaerang: {
    name: 'Kirang Haerang',
    displayName: '기랑해랑',
    weight: 400,
    category: 'artistic',
  },

  // ========== Pixel/Retro (픽셀) ==========
  dottGothic: {
    name: 'DotGothic16',
    displayName: '도트고딕',
    weight: 400,
    category: 'pixel',
  },
} as const;

export type FontKey = keyof typeof KOREAN_FONTS;

export interface TextRenderOptions {
  text: string;
  width: number;
  height: number;
  fontKey?: FontKey;
  foregroundColor?: string;
  backgroundColor?: string;
  strokeColor?: string;
  strokeWidth?: number;
}

// Detect font from Korean prompt (supports style keywords)
export function detectFontFromPrompt(prompt: string): FontKey {
  const lower = prompt.toLowerCase();

  // === 1. Exact font name detection (highest priority) ===

  // Gothic variants
  if (prompt.includes('고운돋움') || lower.includes('gowun dodum')) return 'gowunDodum';
  if (prompt.includes('고딕A1') || prompt.includes('고딕 A1') || lower.includes('gothic a1')) return 'gothicA1';
  if (lower.includes('ibm') || lower.includes('플렉스')) return 'ibmPlexSans';
  if (prompt.includes('나눔고딕')) return 'nanumGothic';

  // Serif variants
  if (prompt.includes('고운바탕') || lower.includes('gowun batang')) return 'gowunBatang';
  if (prompt.includes('송명') || lower.includes('song myung')) return 'songMyung';
  if (prompt.includes('함렛') || lower.includes('hahmlet')) return 'hahmlet';
  if (prompt.includes('나눔명조')) return 'nanumMyeongjo';

  // Display fonts
  if (prompt.includes('구기') || lower.includes('gugi')) return 'gugi';
  if (prompt.includes('스타일리쉬') || lower.includes('stylish')) return 'stylish';
  if (prompt.includes('해바라기') || lower.includes('sunflower')) return 'sunflower';
  if (prompt.includes('오르빗') || lower.includes('orbit')) return 'orbit';
  if (prompt.includes('도현') || lower.includes('dohyeon')) return 'doHyeon';
  if (prompt.includes('주아') || lower.includes('jua')) return 'jua';
  if (prompt.includes('블랙한') || lower.includes('black han')) return 'blackHanSans';

  // Cute fonts
  if (prompt.includes('큐트') || lower.includes('cute font')) return 'cuteFont';
  if (prompt.includes('감자꽃') || lower.includes('gamja')) return 'gamjaFlower';
  if (prompt.includes('하이멜로디') || lower.includes('hi melody')) return 'hiMelody';
  if (prompt.includes('싱글데이') || lower.includes('single day')) return 'singleDay';

  // Handwriting fonts
  if (prompt.includes('나눔붓') || lower.includes('brush')) return 'nanumBrush';
  if (prompt.includes('푸어스토리') || lower.includes('poor story')) return 'poorStory';
  if (prompt.includes('연성') || lower.includes('yeon sung')) return 'yeonSung';
  if (prompt.includes('나눔펜') || prompt.includes('펜') || lower.includes('pen')) return 'nanumPen';
  if (prompt.includes('개구') || lower.includes('gaegu')) return 'gaegu';

  // Artistic fonts
  if (prompt.includes('동해독도') || lower.includes('east sea')) return 'eastSeaDokdo';
  if (prompt.includes('독도') || lower.includes('dokdo')) return 'dokdo';
  if (prompt.includes('기랑해랑') || lower.includes('kirang')) return 'kirangHaerang';

  // Pixel fonts
  if (prompt.includes('도트고딕') || lower.includes('dotgothic')) return 'dottGothic';

  // Generic category matches
  if (prompt.includes('명조') || prompt.includes('세리프') || lower.includes('serif') || lower.includes('myeongjo')) {
    return 'serif';
  }
  if (prompt.includes('고딕') || lower.includes('gothic') || lower.includes('sans')) {
    return 'gothic';
  }

  // === 2. Style keyword detection ===

  // Cute/Playful style → 큐트폰트, 감자꽃, 하이멜로디
  const cuteKeywords = ['귀여운', '귀여워', '귀엽', '아기자기', '동글동글', '깜찍', '사랑스러운', '사랑스럽',
    'cute', 'lovely', 'adorable', '둥근', '부드러운', '부드럽', '포근', '말랑', '앙증'];
  if (cuteKeywords.some(kw => prompt.includes(kw) || lower.includes(kw))) {
    // Randomly pick from cute fonts for variety
    const cuteFonts: FontKey[] = ['cuteFont', 'gamjaFlower', 'hiMelody', 'jua', 'singleDay'];
    return cuteFonts[Math.floor(Math.random() * cuteFonts.length)];
  }

  // Handwriting style → 나눔펜, 개구, 나눔붓, 푸어스토리
  const handwriteKeywords = ['손글씨', '손으로 쓴', '필기', '캐주얼', '편안', '붓글씨', '붓펜',
    'handwrit', 'casual', '감성', '감성적', '자필'];
  if (handwriteKeywords.some(kw => prompt.includes(kw) || lower.includes(kw))) {
    const handwriteFonts: FontKey[] = ['nanumPen', 'gaegu', 'nanumBrush', 'poorStory', 'yeonSung'];
    return handwriteFonts[Math.floor(Math.random() * handwriteFonts.length)];
  }

  // Bold/Impact style → 블랙한산스, 도현
  const boldKeywords = ['굵은', '두꺼운', '강렬', '임팩트', '힘있는', '힘있', '강한', '진한', '묵직',
    'bold', 'strong', 'impact', 'heavy', '포스터', '타이틀', '헤드라인'];
  if (boldKeywords.some(kw => prompt.includes(kw) || lower.includes(kw))) {
    const boldFonts: FontKey[] = ['blackHanSans', 'doHyeon', 'gugi'];
    return boldFonts[Math.floor(Math.random() * boldFonts.length)];
  }

  // Clean/Modern style → 고딕 계열
  const cleanKeywords = ['깔끔', '심플', '모던', '현대적', '단정', '정돈', '미니멀', '군더더기',
    'clean', 'simple', 'modern', 'minimal', '기본', '정갈'];
  if (cleanKeywords.some(kw => prompt.includes(kw) || lower.includes(kw))) {
    const cleanFonts: FontKey[] = ['gothic', 'gothicA1', 'ibmPlexSans', 'gowunDodum'];
    return cleanFonts[Math.floor(Math.random() * cleanFonts.length)];
  }

  // Classic/Traditional/Elegant style → 명조 계열
  const classicKeywords = ['클래식', '전통', '고전', '우아', '격식', '정중', '품격', '고급', '세련',
    'classic', 'traditional', 'elegant', 'formal', '책', '문학', '소설', '시적'];
  if (classicKeywords.some(kw => prompt.includes(kw) || lower.includes(kw))) {
    const classicFonts: FontKey[] = ['serif', 'nanumMyeongjo', 'gowunBatang', 'songMyung', 'hahmlet'];
    return classicFonts[Math.floor(Math.random() * classicFonts.length)];
  }

  // Pixel/Retro style → 도트고딕
  const pixelKeywords = ['픽셀', '도트', '레트로', '복고', '8비트', '게임', '옛날',
    'pixel', 'retro', 'vintage', '8bit', 'game', 'dot', '비트'];
  if (pixelKeywords.some(kw => prompt.includes(kw) || lower.includes(kw))) {
    return 'dottGothic';
  }

  // Artistic/Unique style → 독특한 폰트들
  const artisticKeywords = ['예술', '아트', '독특', '특이', '개성', '유니크', '창의',
    'artistic', 'art', 'unique', 'creative', '멋진', '쿨한', 'cool'];
  if (artisticKeywords.some(kw => prompt.includes(kw) || lower.includes(kw))) {
    const artisticFonts: FontKey[] = ['eastSeaDokdo', 'dokdo', 'kirangHaerang', 'stylish', 'orbit'];
    return artisticFonts[Math.floor(Math.random() * artisticFonts.length)];
  }

  // Childlike/Fun style → 도현, 개구, 싱글데이
  const funKeywords = ['재밌', '재미있', '유쾌', '발랄', '활발', '장난', '키즈', '아이', '어린이',
    'fun', 'playful', 'kids', 'child', '유치원', '초등'];
  if (funKeywords.some(kw => prompt.includes(kw) || lower.includes(kw))) {
    const funFonts: FontKey[] = ['doHyeon', 'gaegu', 'singleDay', 'hiMelody'];
    return funFonts[Math.floor(Math.random() * funFonts.length)];
  }

  // Soft/Warm style → 해바라기, 고운돋움
  const softKeywords = ['따뜻', '온화', '따스', '부드러운', '소프트', '자연스러운', '자연스럽',
    'warm', 'soft', 'gentle', 'natural'];
  if (softKeywords.some(kw => prompt.includes(kw) || lower.includes(kw))) {
    const softFonts: FontKey[] = ['sunflower', 'gowunDodum', 'gowunBatang', 'poorStory'];
    return softFonts[Math.floor(Math.random() * softFonts.length)];
  }

  // Default to gothic (most readable)
  return 'gothic';
}

// Detect if prompt is requesting text/character pattern
export function isTextPatternRequest(prompt: string): { isText: boolean; extractedText: string | null } {
  const lower = prompt.toLowerCase();

  // Patterns that indicate text request
  const textPatterns = [
    /["']([^"']+)["']\s*(텍스트|글자|문자|도안|패턴)/,
    /(텍스트|글자|문자|글씨)\s*["']([^"']+)["']/,
    /["']([^"']+)["']\s*(text|pattern|font)/i,
    /(한글|영문|숫자|문자)\s+["']?([가-힣a-zA-Z0-9\s]+)["']?/,
    /^["']?([가-힣]{1,10})["']?\s*(도안|패턴|만들|생성|그려)/,
    /(도안|패턴)\s*["']?([가-힣a-zA-Z0-9\s]{1,20})["']?/,
  ];

  for (const pattern of textPatterns) {
    const match = prompt.match(pattern);
    if (match) {
      // Extract the text (could be in group 1 or 2)
      const text = match[1]?.match(/[가-힣a-zA-Z0-9\s]+/) ? match[1] : match[2];
      if (text && text.trim()) {
        return { isText: true, extractedText: text.trim() };
      }
    }
  }

  // Check for pure Korean/alphanumeric strings that look like text requests
  const pureTextMatch = prompt.match(/^["']?([가-힣a-zA-Z0-9]{1,10})["']?\s*($|도안|패턴|만들|으로|체|폰트)/);
  if (pureTextMatch) {
    return { isText: true, extractedText: pureTextMatch[1] };
  }

  // Keywords that suggest text rendering
  const textKeywords = ['글자', '텍스트', '문자', '폰트', '서체', '글씨', '명조', '고딕', 'font', 'text'];
  if (textKeywords.some(kw => lower.includes(kw))) {
    // Try to extract any quoted or Korean text
    const quotedMatch = prompt.match(/["']([^"']+)["']/);
    if (quotedMatch) {
      return { isText: true, extractedText: quotedMatch[1] };
    }

    // Extract Korean characters sequence
    const koreanMatch = prompt.match(/([가-힣]{2,10})/);
    if (koreanMatch && !['도안', '패턴', '만들어', '글자', '텍스트', '문자', '폰트', '서체', '글씨', '명조', '고딕'].includes(koreanMatch[1])) {
      return { isText: true, extractedText: koreanMatch[1] };
    }
  }

  return { isText: false, extractedText: null };
}

// Load Google Font dynamically
async function loadGoogleFont(fontName: string): Promise<void> {
  // Check if already loaded
  const existingLink = document.querySelector(`link[href*="${fontName.replace(/ /g, '+')}"]`);
  if (existingLink) return;

  const link = document.createElement('link');
  link.rel = 'stylesheet';
  link.href = `https://fonts.googleapis.com/css2?family=${fontName.replace(/ /g, '+')}:wght@400;700&display=swap`;
  document.head.appendChild(link);

  // Wait for font to load
  await document.fonts.ready;

  // Additional wait for font to be fully available
  await new Promise(resolve => setTimeout(resolve, 100));
}

export class TextPatternRenderer {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;

  constructor() {
    this.canvas = document.createElement('canvas');
    const ctx = this.canvas.getContext('2d');
    if (!ctx) throw new Error('Failed to get canvas context');
    this.ctx = ctx;
  }

  async render(options: TextRenderOptions): Promise<KnitPattern> {
    const {
      text,
      width,
      height,
      fontKey = 'gothic',
      foregroundColor = '#1A1A1A',
      backgroundColor = '#FFFFFF',
      strokeColor = '#000000',
      strokeWidth = 0,
    } = options;

    const fontConfig = KOREAN_FONTS[fontKey];

    // Load the font
    await loadGoogleFont(fontConfig.name);

    // Set canvas size
    this.canvas.width = width;
    this.canvas.height = height;

    // Clear with background
    this.ctx.fillStyle = backgroundColor;
    this.ctx.fillRect(0, 0, width, height);

    // Calculate optimal font size
    const fontSize = this.calculateFontSize(text, width, height, fontConfig.name, fontConfig.weight);

    // Set font
    this.ctx.font = `${fontConfig.weight} ${fontSize}px "${fontConfig.name}", sans-serif`;
    this.ctx.textAlign = 'center';
    this.ctx.textBaseline = 'middle';

    // Draw stroke if specified
    if (strokeWidth > 0) {
      this.ctx.strokeStyle = strokeColor;
      this.ctx.lineWidth = strokeWidth;
      this.ctx.strokeText(text, width / 2, height / 2);
    }

    // Draw text
    this.ctx.fillStyle = foregroundColor;
    this.ctx.fillText(text, width / 2, height / 2);

    // Convert to pattern
    return this.canvasToPattern(width, height, foregroundColor, backgroundColor, text, fontConfig.displayName);
  }

  private calculateFontSize(text: string, width: number, height: number, fontName: string, fontWeight: number): number {
    // Start with a reasonable size and adjust
    const maxWidth = width * 0.9; // 90% of canvas width
    const maxHeight = height * 0.7; // 70% of canvas height

    let fontSize = Math.min(width, height) * 0.8;

    this.ctx.font = `${fontWeight} ${fontSize}px "${fontName}", sans-serif`;
    let metrics = this.ctx.measureText(text);

    // Reduce until it fits width
    while (metrics.width > maxWidth && fontSize > 8) {
      fontSize -= 2;
      this.ctx.font = `${fontWeight} ${fontSize}px "${fontName}", sans-serif`;
      metrics = this.ctx.measureText(text);
    }

    // Also check height (approximate)
    const estimatedHeight = fontSize * 1.2;
    if (estimatedHeight > maxHeight) {
      fontSize = maxHeight / 1.2;
    }

    return Math.max(fontSize, 8);
  }

  private canvasToPattern(
    width: number,
    height: number,
    foregroundColor: string,
    backgroundColor: string,
    text: string,
    fontDisplayName: string
  ): KnitPattern {
    const imageData = this.ctx.getImageData(0, 0, width, height);
    const pixels = imageData.data;

    const rows: string[] = [];

    // Convert RGBA to grayscale thresholds
    for (let y = 0; y < height; y++) {
      let row = '';
      for (let x = 0; x < width; x++) {
        const idx = (y * width + x) * 4;
        const r = pixels[idx];
        const g = pixels[idx + 1];
        const b = pixels[idx + 2];

        // Calculate luminance
        const luminance = 0.299 * r + 0.587 * g + 0.114 * b;

        // Threshold to determine color
        if (luminance < 64) {
          row += '1'; // Darkest - outline/text
        } else if (luminance < 128) {
          row += '2'; // Dark gray
        } else if (luminance < 192) {
          row += '3'; // Light gray
        } else {
          row += '0'; // Background
        }
      }
      rows.push(row);
    }

    return {
      type: 'knit_color_chart',
      version: 1,
      size: { w: width, h: height },
      palette: [
        { id: 0, name: 'background', hex: backgroundColor },
        { id: 1, name: 'text', hex: foregroundColor },
        { id: 2, name: 'dark_gray', hex: '#404040' },
        { id: 3, name: 'light_gray', hex: '#C0C0C0' },
      ],
      rows,
      meta: {
        title: `텍스트: ${text}`,
        style: 'text',
        notes: `폰트: ${fontDisplayName}`,
      },
    };
  }
}

// Singleton instance
let textRendererInstance: TextPatternRenderer | null = null;

export function getTextPatternRenderer(): TextPatternRenderer {
  if (!textRendererInstance) {
    textRendererInstance = new TextPatternRenderer();
  }
  return textRendererInstance;
}
