import type { AiProvider, AiGenerateRequest, KnitPattern } from '../types';
import { createEmptyPattern } from '../utils/patternUtils';
import { AdvancedOpenAiProvider } from './aiProviderAdvanced';

// OpenAI ChatGPT Provider
class OpenAiProvider implements AiProvider {
  private apiKey: string;
  private apiUrl = 'https://api.openai.com/v1/chat/completions';

  constructor(apiKey: string) {
    this.apiKey = apiKey;
  }

  private getFeatureHints(prompt: string): string {
    const lower = prompt.toLowerCase();
    if (lower.includes('dog') || lower.includes('puppy')) {
      return '2 floppy ears (top), 2 round eyes, black nose, tongue (optional)';
    }
    if (lower.includes('cat') || lower.includes('kitten')) {
      return '2 pointed ears (triangle), 2 oval eyes, small nose, whiskers';
    }
    if (lower.includes('heart')) {
      return '2 rounded bumps at top, pointed bottom, symmetrical';
    }
    if (lower.includes('star')) {
      return '5 points radiating from center, symmetrical';
    }
    if (lower.includes('flower')) {
      return '5-6 petals around center circle, symmetrical';
    }
    return 'Key recognizable features, symmetrical design';
  }

  private getColorHint(prompt: string): string {
    const lower = prompt.toLowerCase();
    if (lower.includes('dog') || lower.includes('puppy')) return 'brown/tan/golden';
    if (lower.includes('cat') || lower.includes('kitten')) return 'gray/orange/black';
    if (lower.includes('heart')) return 'red/pink';
    if (lower.includes('star')) return 'yellow/gold';
    if (lower.includes('flower')) return 'pink/red/yellow';
    return 'appropriate';
  }

  async generate(request: AiGenerateRequest): Promise<KnitPattern> {
    const width = request.width || 64;
    const height = request.height || 64;

    const systemPrompt = `You are a pixel art expert. Create a ${width}×${height} pattern following these examples EXACTLY.

=== EXAMPLE 1: 16×16 Heart ===
{
  "type": "knit_color_chart",
  "version": 1,
  "size": { "w": 16, "h": 16 },
  "palette": [
    { "id": 0, "name": "bg", "hex": "#FFFFFF" },
    { "id": 1, "name": "dark_red", "hex": "#8B0000" },
    { "id": 2, "name": "red", "hex": "#FF0000" },
    { "id": 3, "name": "light_red", "hex": "#FF6B6B" }
  ],
  "rows": [
    "0000000000000000",
    "0000000000000000",
    "0001100000110000",
    "0012210001221000",
    "0122222012222100",
    "1223333122333210",
    "1233333123333210",
    "1233333333333210",
    "0123333333333100",
    "0012333333321000",
    "0001233333210000",
    "0000123332100000",
    "0000012321000000",
    "0000001210000000",
    "0000000100000000",
    "0000000000000000"
  ],
  "meta": { "title": "Heart", "style": "cute", "notes": "" }
}

=== EXAMPLE 2: 16×16 Simple Dog Face ===
{
  "type": "knit_color_chart",
  "version": 1,
  "size": { "w": 16, "h": 16 },
  "palette": [
    { "id": 0, "name": "bg", "hex": "#FFFFFF" },
    { "id": 1, "name": "dark_brown", "hex": "#3D2817" },
    { "id": 2, "name": "brown", "hex": "#8B6F47" },
    { "id": 3, "name": "light_brown", "hex": "#C8A882" },
    { "id": 4, "name": "pink", "hex": "#FFB6C1" }
  ],
  "rows": [
    "0000000000000000",
    "0001100000110000",
    "0012210001221000",
    "0012210001221000",
    "0001100000110000",
    "0000111111100000",
    "0001233333210000",
    "0012333333321000",
    "0123311001332100",
    "0123311001332100",
    "0123333333332100",
    "0123334443332100",
    "0012333333321000",
    "0001233332100000",
    "0000112211000000",
    "0000000000000000"
  ],
  "meta": { "title": "Dog Face", "style": "cute", "notes": "ears at top, eyes, nose, tongue" }
}

=== CRITICAL RULES ===
1. OUTPUT EXACTLY ${height} rows, each EXACTLY ${width} chars
2. Use SYMMETRY (mirror left/right)
3. Key features MUST be visible:
   - Dog: 2 ears (top), 2 eyes, 1 nose, face outline
   - Cat: 2 pointed ears, 2 eyes, whiskers
   - Heart: curved top, pointed bottom
4. Use color 0 for background (empty space)
5. Use color 1 for outlines/darkest
6. Use colors 2-4 for fills and shading
7. Leave 2-3 pixel margin around edges

SCALING GUIDE: The 16×16 examples above scale to your ${width}×${height} size by multiplying by ${Math.round(width / 16)}.
For ${width}×${height} grid:
- Each pixel in the 16×16 example = ${Math.round(width / 16)}×${Math.round(height / 16)} pixels in your output
- Scale the pattern proportionally
- Keep the same structure: margins, ears, eyes, nose, etc.
- Use more detail at larger sizes

LAYOUT FOR ${width}×${height}:
- Top ${Math.floor(height * 0.1)} rows: Margin
- Next ${Math.floor(height * 0.15)} rows: Ears (if animal)
- Next ${Math.floor(height * 0.25)} rows: Top of head
- Next ${Math.floor(height * 0.2)} rows: Eyes area
- Next ${Math.floor(height * 0.2)} rows: Nose/mouth area
- Bottom ${Math.floor(height * 0.1)} rows: Margin`;

    const userPrompt = `Create: "${request.prompt}" as ${width}×${height} pixel art

FOLLOW THE EXAMPLES ABOVE! Study how the dog example has:
- Ears at rows 1-4 (symmetrical)
- Eyes at rows 8-9 (2 pixels each, symmetrical)
- Nose at rows 11
- Face outline connecting everything

YOUR TASK FOR "${request.prompt}":
1. IDENTIFY FEATURES (what makes it recognizable):
   ${this.getFeatureHints(request.prompt)}

2. PLAN LAYOUT ON ${width}×${height} GRID:
   - Scale the 16×16 examples by ${Math.round(width / 16)}× (${width}÷16 = ${Math.round(width / 16)})
   - Keep proportions: if ears are 2 rows in 16×16, make them ${2 * Math.round(height / 16)} rows
   - Rows 0-${Math.floor(height * 0.1)}: Top margin
   - Rows ${Math.floor(height * 0.1)}-${Math.floor(height * 0.25)}: Ears (if animal)
   - Rows ${Math.floor(height * 0.25)}-${Math.floor(height * 0.5)}: Eyes and upper features
   - Rows ${Math.floor(height * 0.5)}-${Math.floor(height * 0.7)}: Nose/mouth
   - Rows ${Math.floor(height * 0.7)}-${height - 1}: Bottom + margin

3. USE SYMMETRY: Mirror left and right halves

4. COLOR SCHEME:
   - 0 = background (white)
   - 1 = outline (dark ${this.getColorHint(request.prompt)})
   - 2-3 = main body (${this.getColorHint(request.prompt)})
   - 4 = accent/highlight

5. OUTPUT:
   - EXACTLY ${height} rows
   - Each row EXACTLY ${width} characters (use "0" for background)
   - All colors in palette
   - JSON format like examples

Create a RECOGNIZABLE "${request.prompt}" following the examples!`;

    try {
      const response = await fetch(this.apiUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${this.apiKey}`,
        },
        body: JSON.stringify({
          model: 'gpt-5.2',
          messages: [
            { role: 'system', content: systemPrompt },
            { role: 'user', content: userPrompt },
          ],
          temperature: 0.4, // Balanced for 64×64 pixel art with creativity
          response_format: { type: 'json_object' },
        }),
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(`OpenAI API error: ${response.status} ${response.statusText} - ${JSON.stringify(errorData)}`);
      }

      const data = await response.json();
      const content = data.choices[0].message.content;

      // Extract JSON from response (o1 might include reasoning before JSON)
      let jsonContent = content;
      const jsonMatch = content.match(/\{[\s\S]*"type"\s*:\s*"knit_color_chart"[\s\S]*\}/);
      if (jsonMatch) {
        jsonContent = jsonMatch[0];
      }

      // Parse JSON response
      const pattern: KnitPattern = JSON.parse(jsonContent);

      // Validate and fix common issues
      if (pattern.rows && pattern.rows.length !== height) {
        console.warn(`OpenAI returned ${pattern.rows.length} rows, expected ${height}. Fixing...`);
        if (pattern.rows.length > height) {
          pattern.rows = pattern.rows.slice(0, height);
        } else {
          while (pattern.rows.length < height) {
            pattern.rows.push('0'.repeat(width));
          }
        }
      }

      // Fix row lengths
      pattern.rows = pattern.rows.map(row => {
        if (row.length > width) return row.slice(0, width);
        if (row.length < width) return row + '0'.repeat(width - row.length);
        return row;
      });

      // Find all color IDs used in rows
      const usedColorIds = new Set<number>();
      pattern.rows.forEach(row => {
        for (let i = 0; i < row.length; i++) {
          const char = row[i];
          const colorId = parseInt(char, 10); // Only parse 0-9
          if (!isNaN(colorId)) {
            usedColorIds.add(colorId);
          }
        }
      });

      // Ensure all used colors exist in palette
      const paletteIds = new Set(pattern.palette.map(c => c.id));
      const missingIds = Array.from(usedColorIds).filter(id => !paletteIds.has(id));

      if (missingIds.length > 0) {
        console.warn(`Missing palette colors: ${missingIds.join(', ')}. Adding them...`);

        // Default color scheme
        const defaultColors = [
          '#FFFFFF', '#E0E0E0', '#C0C0C0', '#A0A0A0', '#808080',
          '#606060', '#404040', '#202020', '#101010', '#000000'
        ];

        missingIds.forEach(id => {
          pattern.palette.push({
            id,
            name: `color${id}`,
            hex: defaultColors[id] || '#' + Math.floor(Math.random() * 16777215).toString(16).padStart(6, '0')
          });
        });

        // Sort palette by ID
        pattern.palette.sort((a, b) => a.id - b.id);
      }

      return pattern;
    } catch (error) {
      console.error('AI generation failed:', error);
      throw error;
    }
  }

  async generateVariations(request: AiGenerateRequest, count: number): Promise<KnitPattern[]> {
    const variations: KnitPattern[] = [];
    for (let i = 0; i < count; i++) {
      const pattern = await this.generate({
        ...request,
        prompt: `${request.prompt} (variation ${i + 1}, different style)`,
      });
      variations.push(pattern);
    }
    return variations;
  }
}

// Mock AI Provider for testing (generates simple patterns)
class MockAiProvider implements AiProvider {
  async generate(request: AiGenerateRequest): Promise<KnitPattern> {
    // Simulate API delay
    await new Promise((resolve) => setTimeout(resolve, 1500));

    const width = request.width || 64;
    const height = request.height || 64;

    // Create a simple pattern with a centered shape
    const pattern = createEmptyPattern(width, height);

    // Add more colors to palette
    pattern.palette = [
      { id: 0, name: 'background', hex: '#FFFFFF' },
      { id: 1, name: 'outline', hex: '#1A1A1A' },
      { id: 2, name: 'fill', hex: '#FF6B6B' },
      { id: 3, name: 'shade', hex: '#C92A2A' },
    ];

    // Generate a simple centered shape (heart-like)
    const rows: string[] = [];
    const centerX = Math.floor(width / 2);
    const centerY = Math.floor(height / 2);

    for (let y = 0; y < height; y++) {
      let row = '';
      for (let x = 0; x < width; x++) {
        const dx = x - centerX;
        const dy = y - centerY;
        const dist = Math.sqrt(dx * dx + dy * dy);

        if (dist < 10) {
          row += '1'; // outline
        } else if (dist < 15) {
          row += '2'; // fill
        } else if (dist < 18) {
          row += '3'; // shade
        } else {
          row += '0'; // background
        }
      }
      rows.push(row);
    }

    pattern.rows = rows;
    pattern.meta = {
      title: `Generated: ${request.prompt}`,
      style: request.stylePreset || 'default',
      notes: `Mock pattern based on prompt: "${request.prompt}"`,
    };

    return pattern;
  }

  async generateVariations(request: AiGenerateRequest, count: number): Promise<KnitPattern[]> {
    const variations: KnitPattern[] = [];
    for (let i = 0; i < count; i++) {
      const pattern = await this.generate({
        ...request,
        prompt: `${request.prompt} (variation ${i + 1})`,
      });
      variations.push(pattern);
    }
    return variations;
  }
}

// Claude AI Provider (uses Anthropic API)
class ClaudeAiProvider implements AiProvider {
  private apiKey: string;
  private apiUrl = 'https://api.anthropic.com/v1/messages';

  constructor(apiKey: string) {
    this.apiKey = apiKey;
  }

  async generate(request: AiGenerateRequest): Promise<KnitPattern> {
    const width = request.width || 64;
    const height = request.height || 64;

    const systemPrompt = `You are an expert knitting pattern designer. Generate high-quality pixel art patterns for knitting.

CRITICAL RULES:
1. Output ONLY valid JSON in the exact schema below - no explanations, no markdown
2. Use the "rows" format with base36 encoding (0-9a-z for color IDs)
3. Include shading, depth, and harmonious colors
4. Each row MUST be exactly ${width} characters
5. Total rows MUST be exactly ${height}

Required JSON Schema:
{
  "type": "knit_color_chart",
  "version": 1,
  "size": { "w": ${width}, "h": ${height} },
  "palette": [
    { "id": 0, "name": "bg", "hex": "#FFFFFF" },
    { "id": 1, "name": "outline", "hex": "#1A1A1A" }
  ],
  "rows": ["row1_${width}_chars", "row2_${width}_chars"],
  "meta": {
    "title": "Pattern Title",
    "style": "${request.stylePreset || 'default'}",
    "notes": "Design notes"
  }
}`;

    const userPrompt = `Create a ${width}×${height} knitting pattern: ${request.prompt}

Style: ${request.stylePreset || 'balanced'}
Shading: ${request.shadingLevel || 'medium'}
${request.colorLimit ? `Color limit: ${request.colorLimit} colors max` : ''}

Output valid JSON only.`;

    try {
      const response = await fetch(this.apiUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-api-key': this.apiKey,
          'anthropic-version': '2023-06-01',
        },
        body: JSON.stringify({
          model: 'claude-3-5-sonnet-20241022',
          max_tokens: 4096,
          messages: [
            {
              role: 'user',
              content: userPrompt,
            },
          ],
          system: systemPrompt,
        }),
      });

      if (!response.ok) {
        throw new Error(`API error: ${response.status} ${response.statusText}`);
      }

      const data = await response.json();
      const content = data.content[0].text;

      // Try to extract JSON from response
      const jsonMatch = content.match(/\{[\s\S]*\}/);
      if (!jsonMatch) {
        throw new Error('No JSON found in AI response');
      }

      const pattern: KnitPattern = JSON.parse(jsonMatch[0]);
      return pattern;
    } catch (error) {
      console.error('AI generation failed:', error);
      throw error;
    }
  }

  async generateVariations(request: AiGenerateRequest, count: number): Promise<KnitPattern[]> {
    const variations: KnitPattern[] = [];
    for (let i = 0; i < count; i++) {
      const pattern = await this.generate({
        ...request,
        prompt: `${request.prompt} (variation ${i + 1}, different style)`,
      });
      variations.push(pattern);
    }
    return variations;
  }
}

// Factory function
export function createAiProvider(): AiProvider {
  // Try to get API key from environment variable first
  const openaiKey = import.meta.env.VITE_OPENAI_API_KEY;
  const claudeKey = import.meta.env.VITE_ANTHROPIC_API_KEY;

  if (openaiKey && openaiKey.trim()) {
    console.log('🚀 Using ADVANCED OpenAI Provider (2-step generation with design planning)');
    return new AdvancedOpenAiProvider(openaiKey);
  }

  if (claudeKey && claudeKey.trim()) {
    console.log('Using Claude AI Provider (from env)');
    return new ClaudeAiProvider(claudeKey);
  }

  // Fallback to localStorage
  const storedOpenaiKey = localStorage.getItem('openai-api-key');
  if (storedOpenaiKey && storedOpenaiKey.trim()) {
    console.log('🚀 Using ADVANCED OpenAI Provider (from localStorage)');
    return new AdvancedOpenAiProvider(storedOpenaiKey);
  }

  const storedClaudeKey = localStorage.getItem('anthropic-api-key');
  if (storedClaudeKey && storedClaudeKey.trim()) {
    console.log('Using Claude AI Provider (from localStorage)');
    return new ClaudeAiProvider(storedClaudeKey);
  }

  console.log('Using Mock AI Provider (set VITE_OPENAI_API_KEY in .env for real AI)');
  return new MockAiProvider();
}

// Helper to set API key
export function setOpenAiApiKey(key: string) {
  localStorage.setItem('openai-api-key', key);
}

export function setClaudeApiKey(key: string) {
  localStorage.setItem('anthropic-api-key', key);
}

export function getOpenAiApiKey(): string | null {
  return import.meta.env.VITE_OPENAI_API_KEY || localStorage.getItem('openai-api-key');
}

export function getClaudeApiKey(): string | null {
  return import.meta.env.VITE_ANTHROPIC_API_KEY || localStorage.getItem('anthropic-api-key');
}

export function clearApiKeys() {
  localStorage.removeItem('openai-api-key');
  localStorage.removeItem('anthropic-api-key');
}
