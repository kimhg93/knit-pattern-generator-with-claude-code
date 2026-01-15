// @ts-nocheck - Suppressing unused class warnings for reference code
/* eslint-disable @typescript-eslint/no-unused-vars */
import type { AiProvider, AiGenerateRequest, KnitPattern } from '../types';
import { createEmptyPattern } from '../utils/patternUtils';
import { AdvancedOpenAiProvider } from './aiProviderAdvanced';

// OpenAI ChatGPT Provider (kept for reference, currently using AdvancedOpenAiProvider)
// Uses AI self-analysis for any subject without hardcoded hints
class OpenAiProvider implements AiProvider {
  private apiKey: string;
  private apiUrl = 'https://api.openai.com/v1/chat/completions';

  constructor(apiKey: string) {
    this.apiKey = apiKey;
  }

  async generate(request: AiGenerateRequest): Promise<KnitPattern> {
    const width = request.width || 64;
    const height = request.height || 64;

    const systemPrompt = `You are a pixel art expert. Create a ${width}×${height} pattern.

CRITICAL: You must SELF-ANALYZE the subject to identify its key features. Do NOT rely on external hints.

=== STEP 1: SUBJECT ANALYSIS ===
Before designing ANY subject, you MUST analyze it:
1. What type of subject is this? (animal, object, symbol, character, vehicle, etc.)
2. What are its 3-5 KEY RECOGNIZABLE FEATURES that make it immediately identifiable?
3. What colors are typically associated with this subject?
4. What is the best orientation? (front view, side view, top-down, etc.)

=== STEP 2: DESIGN PRINCIPLES ===
1. RECOGNIZABLE - the subject must be immediately identifiable at a glance
2. PROPER PROPORTIONS - scale features correctly for ${width}×${height} grid
3. SYMMETRY - use appropriate symmetry (bilateral for faces, radial for flowers/stars, none for side views)
4. CLEAR OUTLINES - always include distinct edges (color 1) for readability
5. LAYERING - color 0=background, 1=outline, 2-3=fill, 4+=accents
6. LEAVE MARGINS - 2-4 pixel margin around edges

=== STEP 3: LAYOUT GUIDELINES ===
For ${width}×${height} grid:
- Top ~10%: margin/background
- Row 10-25%: top features (ears, crown, roof, etc. if applicable)
- Row 25-50%: upper main body (head, eyes, windows, etc.)
- Row 50-75%: middle features (nose, mouth, door, wheels, etc.)
- Row 75-90%: lower features (chin, base, ground)
- Bottom ~10%: margin/background

=== OUTPUT FORMAT ===
{
  "type": "knit_color_chart",
  "version": 1,
  "size": { "w": ${width}, "h": ${height} },
  "palette": [
    { "id": 0, "name": "bg", "hex": "#FFFFFF" },
    { "id": 1, "name": "outline", "hex": "#..." },
    ...
  ],
  "rows": ["row1...", "row2...", ...],
  "meta": { "title": "...", "style": "...", "notes": "..." }
}`;

    const userPrompt = `Create: "${request.prompt}" as ${width}×${height} pixel art

=== YOUR TASK ===

FIRST, analyze "${request.prompt}":
- What type of subject is this?
- What are its KEY RECOGNIZABLE FEATURES? (List 3-5 essential features that make it identifiable)
- What makes it visually distinct from similar subjects?
- What colors should be used?

THEN, design the pattern:
1. Include ALL key features that make "${request.prompt}" recognizable
2. Scale appropriately to ${width}×${height} grid
3. Use appropriate symmetry for the subject type
4. Choose colors that match the subject naturally

LAYOUT FOR ${width}×${height}:
- Rows 0-${Math.floor(height * 0.1)}: Top margin
- Rows ${Math.floor(height * 0.1)}-${Math.floor(height * 0.25)}: Top features (if applicable)
- Rows ${Math.floor(height * 0.25)}-${Math.floor(height * 0.5)}: Upper main features
- Rows ${Math.floor(height * 0.5)}-${Math.floor(height * 0.75)}: Lower main features
- Rows ${Math.floor(height * 0.75)}-${height - 1}: Bottom + margin

OUTPUT REQUIREMENTS:
- EXACTLY ${height} rows
- Each row EXACTLY ${width} characters
- Use "0" for background
- JSON format as shown above

Create a RECOGNIZABLE "${request.prompt}"!`;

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
  // @ts-ignore - Vite env variables
  const openaiKey = import.meta.env.VITE_OPENAI_API_KEY;
  // @ts-ignore - Vite env variables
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
  // @ts-ignore - Vite env variables
  return import.meta.env.VITE_OPENAI_API_KEY || localStorage.getItem('openai-api-key');
}

export function getClaudeApiKey(): string | null {
  // @ts-ignore - Vite env variables
  return import.meta.env.VITE_ANTHROPIC_API_KEY || localStorage.getItem('anthropic-api-key');
}

export function clearApiKeys() {
  localStorage.removeItem('openai-api-key');
  localStorage.removeItem('anthropic-api-key');
}
