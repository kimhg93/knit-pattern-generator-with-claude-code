import { useState, useRef, useEffect } from 'react';
import { useStore } from '../../stores/useStore';
import { createAiProvider } from '../../services/aiProvider';
import { validatePattern, suggestGridSize } from '../../utils/patternUtils';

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
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [chatMessages]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || isGenerating) return;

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
      // Suggest grid size based on prompt
      const suggestion = suggestGridSize(input);

      // Use suggested size if user hasn't manually changed it
      const useSize = { w: suggestion.w, h: suggestion.h };

      // Add system message about size
      addChatMessage({
        id: Date.now().toString() + '-system',
        role: 'system' as const,
        content: `Generating ${useSize.w}×${useSize.h} pattern... (${suggestion.reason})`,
        timestamp: Date.now(),
      });

      const aiProvider = createAiProvider();
      const pattern = await aiProvider.generate({
        prompt: input,
        width: useSize.w,
        height: useSize.h,
      });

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
          <label>
            W:
            <input
              type="number"
              value={customSize.w}
              onChange={(e) => setCustomSize({ ...customSize, w: parseInt(e.target.value) || 64 })}
              min="16"
              max="200"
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
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Describe your pattern (e.g., 'cute dog with shading')"
          disabled={isGenerating}
        />
        <button type="submit" disabled={isGenerating || !input.trim()}>
          Send
        </button>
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
