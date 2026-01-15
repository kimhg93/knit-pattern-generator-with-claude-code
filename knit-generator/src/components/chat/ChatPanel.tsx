import { useState, useRef, useEffect } from 'react';
import { useStore } from '../../stores/useStore';
import { createAiProvider, getOpenAiApiKey } from '../../services/aiProvider';
import { validatePattern, suggestGridSize } from '../../utils/patternUtils';
import { getTextPatternRenderer, KOREAN_FONTS } from '../../services/textPatternRenderer';
import { getPromptAnalyzer } from '../../services/promptAnalyzer';

export function ChatPanel() {
  const {
    chatMessages,
    addChatMessage,
    setIsGenerating,
    isGenerating,
    setPreviewPattern,
    setShowPreview,
  } = useStore();

  const [input, setInput] = useState('');
  const [customSize, setCustomSize] = useState({ w: 64, h: 64 });
  const [autoSize, setAutoSize] = useState(true); // Auto size by default
  const [uploadedImage, setUploadedImage] = useState<string | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [chatMessages]);

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Check file type
    if (!file.type.startsWith('image/')) {
      addChatMessage({
        id: Date.now().toString(),
        role: 'system' as const,
        content: 'Please upload an image file (JPG, PNG, etc.)',
        timestamp: Date.now(),
      });
      return;
    }

    // Convert to base64
    const reader = new FileReader();
    reader.onload = (event) => {
      const base64 = event.target?.result as string;
      setUploadedImage(base64);
      addChatMessage({
        id: Date.now().toString(),
        role: 'system' as const,
        content: '✅ Image uploaded! Now describe what you want to generate or just click Send to convert this image to pixel art.',
        timestamp: Date.now(),
      });
    };
    reader.readAsDataURL(file);
  };

  const handleRemoveImage = () => {
    setUploadedImage(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if ((!input.trim() && !uploadedImage) || isGenerating) return;

    const userMessage = {
      id: Date.now().toString(),
      role: 'user' as const,
      content: input,
      timestamp: Date.now(),
    };

    addChatMessage(userMessage);
    setInput('');
    setIsGenerating(true);

    try {
      // Determine size: Auto or Manual
      let useSize: { w: number; h: number };
      let sizeMessage: string;

      if (autoSize) {
        // Auto mode: AI suggests size based on prompt
        const suggestion = suggestGridSize(input || 'pixel art');
        useSize = { w: suggestion.w, h: suggestion.h };
        sizeMessage = `Generating ${useSize.w}×${useSize.h} pattern... (Auto: ${suggestion.reason})`;
      } else {
        // Manual mode: Use user-specified size
        useSize = { w: customSize.w, h: customSize.h };
        sizeMessage = `Generating ${useSize.w}×${useSize.h} pattern... (Manual size)`;
      }

      let pattern;

      // If image is uploaded, skip text analysis and go straight to AI
      if (uploadedImage) {
        addChatMessage({
          id: Date.now().toString() + '-system',
          role: 'system' as const,
          content: sizeMessage,
          timestamp: Date.now(),
        });

        const aiProvider = createAiProvider();
        pattern = await aiProvider.generate({
          prompt: input || 'Convert this image to pixel art',
          width: useSize.w,
          height: useSize.h,
          imageUrl: uploadedImage,
        });
      } else {
        // Use AI to analyze if this is a text or image pattern request
        const apiKey = getOpenAiApiKey();

        if (apiKey) {
          addChatMessage({
            id: Date.now().toString() + '-analyzing',
            role: 'system' as const,
            content: '🔍 요청 분석 중...',
            timestamp: Date.now(),
          });

          const analyzer = getPromptAnalyzer(apiKey);
          const analysis = await analyzer.analyze(input);

          if (analysis.type === 'text' && analysis.text) {
            // TEXT PATTERN: Use Canvas-based font rendering
            const fontKey = analysis.fontKey || 'gothic';
            const fontConfig = KOREAN_FONTS[fontKey];

            addChatMessage({
              id: Date.now().toString() + '-system',
              role: 'system' as const,
              content: `📝 텍스트 도안 생성 중... "${analysis.text}" (폰트: ${fontConfig.displayName}, ${useSize.w}×${useSize.h})`,
              timestamp: Date.now(),
            });

            const textRenderer = getTextPatternRenderer();
            pattern = await textRenderer.render({
              text: analysis.text,
              width: useSize.w,
              height: useSize.h,
              fontKey,
            });
          } else {
            // IMAGE PATTERN: Use AI provider
            addChatMessage({
              id: Date.now().toString() + '-system',
              role: 'system' as const,
              content: sizeMessage,
              timestamp: Date.now(),
            });

            const aiProvider = createAiProvider();
            pattern = await aiProvider.generate({
              prompt: analysis.imagePrompt || input,
              width: useSize.w,
              height: useSize.h,
            });
          }
        } else {
          // No API key, use local detection fallback
          addChatMessage({
            id: Date.now().toString() + '-system',
            role: 'system' as const,
            content: sizeMessage,
            timestamp: Date.now(),
          });

          const aiProvider = createAiProvider();
          pattern = await aiProvider.generate({
            prompt: input,
            width: useSize.w,
            height: useSize.h,
          });
        }
      }

      // Clear uploaded image after generation
      if (uploadedImage) {
        setUploadedImage(null);
        if (fileInputRef.current) {
          fileInputRef.current.value = '';
        }
      }

      // Validate pattern
      const validation = validatePattern(pattern);
      if (!validation.valid) {
        throw new Error('Invalid pattern: ' + validation.errors.join(', '));
      }

      // Add AI response with pattern
      addChatMessage({
        id: Date.now().toString() + '-ai',
        role: 'assistant' as const,
        content: `Pattern generated! Preview it below.`,
        timestamp: Date.now(),
        pattern,
      });

      // Show preview modal
      setPreviewPattern(pattern);
      setShowPreview(true);
    } catch (error) {
      addChatMessage({
        id: Date.now().toString() + '-error',
        role: 'system' as const,
        content: `Error: ${(error as Error).message}`,
        timestamp: Date.now(),
      });
    } finally {
      setIsGenerating(false);
    }
  };

  return (
    <div className="chat-panel">
      <div className="chat-header">
        <h3>AI Pattern Generator</h3>
        <div className="size-controls">
          <label className="auto-size-toggle">
            <input
              type="checkbox"
              checked={autoSize}
              onChange={(e) => setAutoSize(e.target.checked)}
            />
            Auto size
          </label>
          <label>
            W:
            <input
              type="number"
              value={customSize.w}
              onChange={(e) => setCustomSize({ ...customSize, w: parseInt(e.target.value) || 64 })}
              min="16"
              max="200"
              disabled={autoSize}
            />
          </label>
          <label>
            H:
            <input
              type="number"
              value={customSize.h}
              onChange={(e) => setCustomSize({ ...customSize, h: parseInt(e.target.value) || 64 })}
              min="16"
              max="200"
              disabled={autoSize}
            />
          </label>
        </div>
      </div>

      <div className="chat-messages">
        {chatMessages.map((msg) => (
          <div key={msg.id} className={`chat-message ${msg.role}`}>
            <div className="message-role">{msg.role === 'user' ? '👤' : msg.role === 'assistant' ? '🤖' : 'ℹ️'}</div>
            <div className="message-content">{msg.content}</div>
          </div>
        ))}
        {isGenerating && (
          <div className="chat-message system">
            <div className="message-content">Generating pattern...</div>
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      <form className="chat-input" onSubmit={handleSubmit}>
        <div className="input-row">
          {uploadedImage && (
            <div className="uploaded-image-preview">
              <img src={uploadedImage} alt="Uploaded" />
              <button type="button" onClick={handleRemoveImage} className="remove-image">
                ✕
              </button>
            </div>
          )}
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder={uploadedImage ? "Describe what to generate (optional)" : "Describe your pattern or upload an image"}
            disabled={isGenerating}
          />
        </div>
        <div className="button-row">
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            onChange={handleImageUpload}
            style={{ display: 'none' }}
            disabled={isGenerating}
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            disabled={isGenerating}
            className="upload-btn"
          >
            📎 Upload Image
          </button>
          <button type="submit" disabled={isGenerating || (!input.trim() && !uploadedImage)}>
            Send
          </button>
        </div>
      </form>

      <div className="chat-info">
        <small>
          💡 <strong>Setup:</strong> Add your OpenAI API key to <code>.env</code> file:
          <code>VITE_OPENAI_API_KEY=sk-...</code>
          Then restart the dev server. Get your key from <a href="https://platform.openai.com/api-keys" target="_blank" rel="noopener">OpenAI</a>
        </small>
      </div>
    </div>
  );
}
