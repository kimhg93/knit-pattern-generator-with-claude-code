import type { AiProvider, AiGenerateRequest, KnitPattern } from '../types';
import { PatternRenderer } from './patternRenderer';

// Advanced OpenAI Provider with Function Calling + JavaScript Rendering
export class AdvancedOpenAiProvider implements AiProvider {
  private apiKey: string;
  private apiUrl = 'https://api.openai.com/v1/chat/completions';

  constructor(apiKey: string) {
    this.apiKey = apiKey;
  }

  private getFeatureHints(prompt: string): string {
    const lower = prompt.toLowerCase();
    if (lower.includes('dog') || lower.includes('강아지') || lower.includes('puppy')) {
      return 'DOG: 2 floppy ears (top corners), 2 round eyes (middle), 1 black nose (center-bottom), tongue/mouth (optional). Face should be round/oval.';
    }
    if (lower.includes('cat') || lower.includes('고양이') || lower.includes('kitten')) {
      return 'CAT: 2 pointed triangle ears (top), 2 oval eyes (middle), small nose (center), whiskers (thin lines from cheeks).';
    }
    if (lower.includes('heart') || lower.includes('하트')) {
      return 'HEART: 2 rounded bumps at top (symmetrical), curves down to pointed bottom center. Smooth curves.';
    }
    if (lower.includes('star') || lower.includes('별')) {
      return 'STAR: 5 points radiating from center, symmetrical, evenly spaced.';
    }
    return 'Key recognizable features with clear shapes and symmetry.';
  }

  private getDetailedExamples(subject: string): string {
    const lower = subject.toLowerCase();
    if (lower.includes('dog') || lower.includes('강아지')) {
      return `
REFERENCE PATTERN FOR DOG (scale this to your grid size):
- Top 15%: Two ears (floppy ovals), symmetrical on left/right
- Middle 40%: Round face outline
  - Eyes: Two circles at 1/3 from top, 1/4 and 3/4 horizontally
  - Each eye is 3-5 pixels wide with white highlight
- Lower 30%: Nose (triangle or rounded), mouth/tongue
- Color layers: Dark outline (1), base color (2), highlights (3), accents (4)

CRITICAL: Dogs have ROUND faces, FLOPPY ears, ROUND eyes. Not angular!`;
    }
    return '';
  }

  // STEP 1: Generate design plan with Function Calling
  private async generateDesignPlan(request: AiGenerateRequest): Promise<any> {
    const width = request.width || 64;
    const height = request.height || 64;

    const systemPrompt = `You are an expert pixel art designer. Create detailed, accurate design plans for ${width}×${height} pixel art.

KEY PRINCIPLES:
1. RECOGNIZABLE shapes - the subject must be immediately identifiable
2. PROPER PROPORTIONS - scale features correctly for the grid size
3. SYMMETRY - mirror left/right for balanced designs
4. CLEAR OUTLINES - always include distinct edges
5. LAYERING - use priority to layer features (background=0, outline=1, fill=2, details=3)

${this.getFeatureHints(request.prompt)}
${this.getDetailedExamples(request.prompt)}`;

    const userPrompt = `Create a design plan for: "${request.prompt}"

Grid: ${width}×${height} (rows 0-${height-1}, cols 0-${width-1})

Requirements:
1. List ALL major features (e.g., for dog: left_ear, right_ear, face_outline, left_eye, right_eye, nose, mouth/tongue)
2. Each feature needs EXACT bounds that fit within the grid
3. Use realistic proportions (e.g., eyes should be ~1/3 from top, nose at center-bottom)
4. Apply symmetry for left/right features
5. Choose appropriate colors for the subject

Calculate coordinates precisely!`;

    // Function schema for design plan
    const designPlanFunction = {
      name: 'create_design_plan',
      description: 'Creates a detailed design plan with exact coordinates for each feature',
      parameters: {
        type: 'object',
        required: ['subject', 'gridSize', 'features', 'palette'],
        properties: {
          subject: {
            type: 'string',
            description: 'The subject being designed'
          },
          gridSize: {
            type: 'object',
            required: ['w', 'h'],
            properties: {
              w: { type: 'number', description: 'Grid width' },
              h: { type: 'number', description: 'Grid height' }
            }
          },
          features: {
            type: 'array',
            description: 'List of all features with exact coordinates',
            items: {
              type: 'object',
              required: ['name', 'shape', 'bounds', 'fillColorId', 'outlineColorId', 'priority'],
              properties: {
                name: { type: 'string', description: 'Feature name (e.g., left_ear, nose)' },
                shape: {
                  type: 'string',
                  enum: ['circle', 'oval', 'rectangle', 'triangle', 'line', 'custom'],
                  description: 'Shape type to draw'
                },
                bounds: {
                  type: 'object',
                  required: ['rowStart', 'rowEnd', 'colStart', 'colEnd'],
                  properties: {
                    rowStart: { type: 'number', description: 'Starting row (0-based)' },
                    rowEnd: { type: 'number', description: 'Ending row (inclusive)' },
                    colStart: { type: 'number', description: 'Starting column (0-based)' },
                    colEnd: { type: 'number', description: 'Ending column (inclusive)' }
                  }
                },
                fillColorId: { type: 'number', description: 'Color ID for fill (0-9)' },
                outlineColorId: { type: 'number', description: 'Color ID for outline (0-9)' },
                priority: { type: 'number', description: 'Draw order: 0=background, 1=outline, 2=fill, 3=details' },
                symmetric: { type: 'boolean', description: 'Whether this has a mirrored counterpart' },
                notes: { type: 'string', description: 'Design notes for this feature' }
              }
            }
          },
          palette: {
            type: 'array',
            description: 'Color palette (must include all colorIds used in features)',
            items: {
              type: 'object',
              required: ['id', 'name', 'hex'],
              properties: {
                id: { type: 'number', description: 'Color ID (0-9)' },
                name: { type: 'string', description: 'Color name' },
                hex: { type: 'string', description: 'Hex color code (e.g., #FF0000)' }
              }
            }
          }
        }
      }
    };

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
            { role: 'user', content: userPrompt }
          ],
          tools: [{
            type: 'function',
            function: designPlanFunction
          }],
          tool_choice: { type: 'function', function: { name: 'create_design_plan' } },
          temperature: 0.1, // Very low for precision
        }),
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(`Plan generation failed: ${response.status} - ${JSON.stringify(errorData)}`);
      }

      const data = await response.json();
      const toolCall = data.choices[0].message.tool_calls?.[0];

      if (!toolCall || toolCall.function.name !== 'create_design_plan') {
        throw new Error('No design plan function call received');
      }

      const plan = JSON.parse(toolCall.function.arguments);
      console.log('✓ Design plan generated via Function Calling:', plan);
      return plan;
    } catch (error) {
      console.error('Design plan generation failed:', error);
      throw error;
    }
  }

  // STEP 2: Convert design plan to pixel grid with Function Calling
  private async generatePixelsFromPlan(plan: any, request: AiGenerateRequest): Promise<KnitPattern> {
    const width = plan.gridSize.w;
    const height = plan.gridSize.h;

    const systemPrompt = `You are a pixel art renderer. You convert design plans into exact pixel grids.

ALGORITHM FOR RENDERING:
1. Initialize grid: all pixels = '0' (background)
2. Sort features by priority (0=first, higher numbers = later)
3. For each feature:
   a. Calculate center from bounds
   b. For each pixel in bounds, determine if it's inside the shape
   c. Apply outlineColorId for edges, fillColorId for interior

SHAPE FORMULAS:
- Circle/Oval: ((row-centerRow)/radiusRow)² + ((col-centerCol)/radiusCol)² < 1
- Rectangle: Fill all pixels within bounds
- Triangle: Use barycentric coordinates or line equations
- Line: Bresenham's algorithm

CRITICAL:
- EXACTLY ${height} rows
- Each row EXACTLY ${width} characters
- Use only color IDs from palette (0-9)
- NO spaces, NO newlines within rows`;

    const userPrompt = `Render this design plan to a pixel grid:

DESIGN:
${JSON.stringify(plan, null, 2)}

Grid: ${width}×${height}

Draw each feature precisely within its bounds using the specified colors.`;

    // Function schema for pixel grid
    const pixelGridFunction = {
      name: 'create_pixel_grid',
      description: 'Creates the exact pixel grid from the design plan',
      parameters: {
        type: 'object',
        required: ['type', 'version', 'size', 'palette', 'rows', 'meta'],
        properties: {
          type: {
            type: 'string',
            enum: ['knit_color_chart'],
            description: 'Must be "knit_color_chart"'
          },
          version: {
            type: 'number',
            enum: [1],
            description: 'Version number, must be 1'
          },
          size: {
            type: 'object',
            required: ['w', 'h'],
            properties: {
              w: { type: 'number', description: `Width, must be ${width}` },
              h: { type: 'number', description: `Height, must be ${height}` }
            }
          },
          palette: {
            type: 'array',
            description: 'Color palette from design plan',
            items: {
              type: 'object',
              required: ['id', 'name', 'hex'],
              properties: {
                id: { type: 'number' },
                name: { type: 'string' },
                hex: { type: 'string' }
              }
            }
          },
          rows: {
            type: 'array',
            description: `Array of ${height} strings, each ${width} characters long. Each character is a color ID (0-9).`,
            items: {
              type: 'string',
              minLength: width,
              maxLength: width
            },
            minItems: height,
            maxItems: height
          },
          meta: {
            type: 'object',
            properties: {
              title: { type: 'string' },
              style: { type: 'string' },
              notes: { type: 'string' }
            }
          }
        }
      }
    };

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
            { role: 'user', content: userPrompt }
          ],
          tools: [{
            type: 'function',
            function: pixelGridFunction
          }],
          tool_choice: { type: 'function', function: { name: 'create_pixel_grid' } },
          temperature: 0.05, // Extremely low - we need exact precision
        }),
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(`Pixel generation failed: ${response.status} - ${JSON.stringify(errorData)}`);
      }

      const data = await response.json();
      const toolCall = data.choices[0].message.tool_calls?.[0];

      if (!toolCall || toolCall.function.name !== 'create_pixel_grid') {
        throw new Error('No pixel grid function call received');
      }

      const pattern: KnitPattern = JSON.parse(toolCall.function.arguments);
      console.log('✓ Pixel grid generated via Function Calling');

      return pattern;
    } catch (error) {
      console.error('Pixel generation failed:', error);
      throw error;
    }
  }

  // STEP 3: Critique and refine the pattern
  private async critiqueAndRefine(currentPattern: KnitPattern, designPlan: any, request: AiGenerateRequest, iteration: number): Promise<{ newPlan: any; feedback: string }> {
    const systemPrompt = `You are an expert pixel art critic. Analyze the generated pattern and provide constructive feedback to improve it.

Focus on:
1. RECOGNIZABILITY - Is the subject immediately identifiable?
2. PROPORTIONS - Are features correctly sized and positioned?
3. SYMMETRY - Is the design balanced?
4. DETAILS - Are key features (eyes, nose, ears, etc.) clearly visible?
5. COLORS - Are colors used effectively for depth and clarity?`;

    const userPrompt = `Critique this ${currentPattern.size.w}×${currentPattern.size.h} pixel art of "${request.prompt}":

CURRENT DESIGN PLAN:
${JSON.stringify(designPlan, null, 2)}

CURRENT PATTERN (first 10 rows):
${currentPattern.rows.slice(0, 10).join('\n')}
... (${currentPattern.rows.length} total rows)

PALETTE:
${JSON.stringify(currentPattern.palette, null, 2)}

Iteration: ${iteration}/5

TASK:
1. Identify what's WRONG or UNCLEAR about this pattern
2. Suggest SPECIFIC improvements (e.g., "eyes should be 2 pixels wider", "ears need to be moved up 5 rows")
3. Provide an IMPROVED design plan with better coordinates

Respond with your critique and improved plan.`;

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
            { role: 'user', content: userPrompt }
          ],
          tools: [{
            type: 'function',
            function: {
              name: 'provide_critique_and_improved_plan',
              description: 'Critiques the current pattern and provides an improved design plan',
              parameters: {
                type: 'object',
                required: ['feedback', 'improvedPlan'],
                properties: {
                  feedback: {
                    type: 'string',
                    description: 'Detailed critique of what needs improvement'
                  },
                  improvedPlan: {
                    type: 'object',
                    required: ['subject', 'gridSize', 'features', 'palette'],
                    properties: {
                      subject: { type: 'string' },
                      gridSize: {
                        type: 'object',
                        required: ['w', 'h'],
                        properties: {
                          w: { type: 'number' },
                          h: { type: 'number' }
                        }
                      },
                      features: {
                        type: 'array',
                        items: {
                          type: 'object',
                          required: ['name', 'shape', 'bounds', 'fillColorId', 'outlineColorId', 'priority'],
                          properties: {
                            name: { type: 'string' },
                            shape: { type: 'string', enum: ['circle', 'oval', 'rectangle', 'triangle', 'line', 'custom'] },
                            bounds: {
                              type: 'object',
                              required: ['rowStart', 'rowEnd', 'colStart', 'colEnd'],
                              properties: {
                                rowStart: { type: 'number' },
                                rowEnd: { type: 'number' },
                                colStart: { type: 'number' },
                                colEnd: { type: 'number' }
                              }
                            },
                            fillColorId: { type: 'number' },
                            outlineColorId: { type: 'number' },
                            priority: { type: 'number' },
                            symmetric: { type: 'boolean' },
                            notes: { type: 'string' }
                          }
                        }
                      },
                      palette: {
                        type: 'array',
                        items: {
                          type: 'object',
                          required: ['id', 'name', 'hex'],
                          properties: {
                            id: { type: 'number' },
                            name: { type: 'string' },
                            hex: { type: 'string' }
                          }
                        }
                      }
                    }
                  }
                }
              }
            }
          }],
          tool_choice: { type: 'function', function: { name: 'provide_critique_and_improved_plan' } },
          temperature: 0.2,
        }),
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(`Critique failed: ${response.status} - ${JSON.stringify(errorData)}`);
      }

      const data = await response.json();
      const toolCall = data.choices[0].message.tool_calls?.[0];

      if (!toolCall || toolCall.function.name !== 'provide_critique_and_improved_plan') {
        throw new Error('No critique function call received');
      }

      const result = JSON.parse(toolCall.function.arguments);
      console.log(`🔍 Iteration ${iteration} critique:`, result.feedback);
      return { newPlan: result.improvedPlan, feedback: result.feedback };
    } catch (error) {
      console.error('Critique failed:', error);
      // Return original plan if critique fails
      return { newPlan: designPlan, feedback: 'Critique failed, using original plan' };
    }
  }

  // Main generate method - Design Plan + JS Rendering + 5x Refinement
  async generate(request: AiGenerateRequest): Promise<KnitPattern> {
    console.log('🎨 Starting ADVANCED generation with Function Calling + JS Rendering + 5 Refinements...');

    const width = request.width || 64;
    const height = request.height || 64;

    // STEP 1: Initial design plan (Function Calling)
    let designPlan = await this.generateDesignPlan(request);

    // STEP 2: Render pixels from plan using JavaScript
    let renderer = new PatternRenderer(width, height);
    let rows = renderer.render(designPlan);
    let pattern: KnitPattern = {
      type: 'knit_color_chart',
      version: 1,
      size: { w: width, h: height },
      palette: designPlan.palette,
      rows,
      meta: {
        title: designPlan.subject,
        style: 'advanced_function_calling',
        notes: 'Initial generation'
      }
    };

    // STEP 3: Iterative Refinement Loop (5 iterations)
    const REFINEMENT_ITERATIONS = 5;
    for (let i = 1; i <= REFINEMENT_ITERATIONS; i++) {
      console.log(`\n🔄 Refinement iteration ${i}/${REFINEMENT_ITERATIONS}...`);

      // Get critique and improved design plan from AI
      const { newPlan } = await this.critiqueAndRefine(pattern, designPlan, request, i);

      // Re-render with improved plan using JavaScript
      designPlan = newPlan;
      renderer = new PatternRenderer(width, height);
      rows = renderer.render(designPlan);
      pattern = {
        type: 'knit_color_chart',
        version: 1,
        size: { w: width, h: height },
        palette: designPlan.palette,
        rows,
        meta: {
          title: designPlan.subject,
          style: 'advanced_function_calling',
          notes: `Refinement iteration ${i}`
        }
      };

      console.log(`✓ Iteration ${i} complete - re-rendered with improved plan`);
    }

    // Final validation
    const validatedPattern = this.validateAndFixPattern(pattern);

    console.log('✅ ADVANCED generation complete with 5 refinement iterations!');
    return validatedPattern;
  }

  // Helper method to validate and fix pattern
  private validateAndFixPattern(pattern: KnitPattern): KnitPattern {
    const width = pattern.size.w;
    const height = pattern.size.h;

    if (pattern.rows && pattern.rows.length !== height) {
      console.warn(`Fixing row count: ${pattern.rows.length} → ${height}`);
      if (pattern.rows.length > height) {
        pattern.rows = pattern.rows.slice(0, height);
      } else {
        while (pattern.rows.length < height) {
          pattern.rows.push('0'.repeat(width));
        }
      }
    }

    pattern.rows = pattern.rows.map(row => {
      if (row.length > width) return row.slice(0, width);
      if (row.length < width) return row + '0'.repeat(width - row.length);
      return row;
    });

    // Ensure all used colors exist in palette
    const usedColorIds = new Set<number>();
    pattern.rows.forEach(row => {
      for (let i = 0; i < row.length; i++) {
        const colorId = parseInt(row[i], 10);
        if (!isNaN(colorId)) {
          usedColorIds.add(colorId);
        }
      }
    });

    const paletteIds = new Set(pattern.palette.map(c => c.id));
    const missingIds = Array.from(usedColorIds).filter(id => !paletteIds.has(id));

    if (missingIds.length > 0) {
      console.warn(`Adding missing colors: ${missingIds.join(', ')}`);
      const defaultColors = [
        '#FFFFFF', '#E0E0E0', '#C0C0C0', '#A0A0A0', '#808080',
        '#606060', '#404040', '#202020', '#101010', '#000000'
      ];

      missingIds.forEach(id => {
        pattern.palette.push({
          id,
          name: `color${id}`,
          hex: defaultColors[id] || '#808080'
        });
      });

      pattern.palette.sort((a, b) => a.id - b.id);
    }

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
