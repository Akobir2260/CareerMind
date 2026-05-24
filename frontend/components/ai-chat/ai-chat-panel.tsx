'use client';

import { useState, useRef, useEffect } from 'react';
import { Send, Bot, X, Loader2, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '../../lib/api';
import type { AiMessage } from '../../types';

interface AiChatPanelProps {
  courseId: string;
  lessonTitle?: string;
  onClose?: () => void;
}

export default function AiChatPanel({ courseId, lessonTitle, onClose }: AiChatPanelProps) {
  const [input, setInput] = useState('');
  const [streaming, setStreaming] = useState(false);
  const [streamBuffer, setStreamBuffer] = useState('');
  const bottomRef = useRef<HTMLDivElement>(null);
  const qc = useQueryClient();

  const { data, isLoading } = useQuery({
    queryKey: ['ai-chat', courseId],
    queryFn: () => api.get(`/ai-chat/${courseId}`).then((r) => r.data.messages as AiMessage[]),
  });

  const messages = data ?? [];

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, streamBuffer]);

  const sendMutation = useMutation({
    mutationFn: async (content: string) => {
      setStreaming(true);
      setStreamBuffer('');

      const response = await fetch(
        `${process.env.NEXT_PUBLIC_API_URL}/ai-chat/${courseId}/stream`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${(() => { try { return JSON.parse(localStorage.getItem('careermind-auth') ?? '{}')?.state?.token ?? ''; } catch { return ''; } })()}`,
          },
          body: JSON.stringify({ content, lessonTitle }),
        },
      );

      const reader = response.body?.getReader();
      const decoder = new TextDecoder();
      let full = '';

      while (reader) {
        const { done, value } = await reader.read();
        if (done) break;
        const text = decoder.decode(value);
        const lines = text.split('\n').filter((l) => l.startsWith('data:'));
        for (const line of lines) {
          try {
            const parsed = JSON.parse(line.slice(5));
            if (parsed.chunk) {
              full += parsed.chunk;
              setStreamBuffer(full);
            }
            if (parsed.done) {
              setStreamBuffer('');
              setStreaming(false);
              qc.invalidateQueries({ queryKey: ['ai-chat', courseId] });
            }
            if (parsed.error) throw new Error(parsed.error);
          } catch {}
        }
      }
    },
    onError: (err: any) => {
      setStreaming(false);
      setStreamBuffer('');
      toast.error(err.message ?? 'AI xizmatida xato');
    },
  });

  const clearMutation = useMutation({
    mutationFn: () => api.delete(`/ai-chat/${courseId}`),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['ai-chat', courseId] }),
  });

  const handleSend = () => {
    const msg = input.trim();
    if (!msg || streaming) return;
    setInput('');
    sendMutation.mutate(msg);
  };

  return (
    <div className="flex flex-col h-full bg-[var(--surface)] border-l border-[var(--border)]">
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-3 border-b border-[var(--border)]">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-[#6C2BD9] to-[#2563EB] flex items-center justify-center">
            <Bot className="w-4 h-4 text-white" />
          </div>
          <div>
            <p className="text-sm font-semibold text-[var(--text-primary)]">AI Yordamchi</p>
            {lessonTitle && (
              <p className="text-xs text-[var(--text-muted)] truncate max-w-[160px]">{lessonTitle}</p>
            )}
          </div>
        </div>
        <div className="flex items-center gap-1">
          <button
            onClick={() => clearMutation.mutate()}
            className="p-1.5 rounded-lg text-[var(--text-muted)] hover:text-red-400 hover:bg-red-500/10 transition-colors"
            title="Suhbatni tozalash"
          >
            <Trash2 className="w-4 h-4" />
          </button>
          {onClose && (
            <button
              onClick={onClose}
              className="p-1.5 rounded-lg text-[var(--text-muted)] hover:bg-white/10 transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {isLoading ? (
          <div className="flex justify-center py-8">
            <Loader2 className="w-5 h-5 animate-spin text-[var(--text-muted)]" />
          </div>
        ) : messages.length === 0 && !streaming ? (
          <div className="text-center py-8">
            <Bot className="w-10 h-10 text-[#6C2BD9] mx-auto mb-3" />
            <p className="text-sm text-[var(--text-muted)]">
              Dars haqida savol bering!
            </p>
          </div>
        ) : (
          <>
            {messages.map((msg) => (
              <MessageBubble key={msg.id} msg={msg} />
            ))}
            {/* Streaming bubble */}
            {streaming && streamBuffer && (
              <div className="flex gap-3">
                <div className="w-7 h-7 rounded-full bg-gradient-to-br from-[#6C2BD9] to-[#2563EB] flex-shrink-0 flex items-center justify-center">
                  <Bot className="w-3.5 h-3.5 text-white" />
                </div>
                <div className="bg-[var(--bg)] rounded-2xl rounded-tl-sm px-4 py-2.5 text-sm text-[var(--text-primary)] max-w-[85%] whitespace-pre-wrap">
                  {streamBuffer}
                  <span className="inline-block w-1 h-4 bg-[#6C2BD9] animate-pulse ml-0.5 align-text-bottom" />
                </div>
              </div>
            )}
            {streaming && !streamBuffer && (
              <div className="flex gap-3">
                <div className="w-7 h-7 rounded-full bg-gradient-to-br from-[#6C2BD9] to-[#2563EB] flex-shrink-0 flex items-center justify-center">
                  <Bot className="w-3.5 h-3.5 text-white" />
                </div>
                <div className="bg-[var(--bg)] rounded-2xl rounded-tl-sm px-4 py-3">
                  <span className="flex gap-1">
                    {[0,1,2].map((i) => (
                      <span key={i} className="w-1.5 h-1.5 rounded-full bg-[#6C2BD9] animate-bounce" style={{ animationDelay: `${i * 150}ms` }} />
                    ))}
                  </span>
                </div>
              </div>
            )}
          </>
        )}
        <div ref={bottomRef} />
      </div>

      {/* Input */}
      <div className="p-3 border-t border-[var(--border)]">
        <div className="flex items-end gap-2">
          <textarea
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); handleSend(); }
            }}
            placeholder="Savol yozing..."
            rows={1}
            className="flex-1 resize-none rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2.5 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[#6C2BD9] focus:outline-none focus:ring-2 focus:ring-[#6C2BD9]/20 max-h-32"
          />
          <button
            onClick={handleSend}
            disabled={!input.trim() || streaming}
            className="w-9 h-9 rounded-xl bg-[#6C2BD9] flex items-center justify-center text-white hover:bg-[#5a22b8] disabled:opacity-40 disabled:cursor-not-allowed transition-colors flex-shrink-0"
          >
            {streaming ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Send className="w-4 h-4" />
            )}
          </button>
        </div>
      </div>
    </div>
  );
}

function MessageBubble({ msg }: { msg: AiMessage }) {
  const isUser = msg.role === 'user';
  return (
    <div className={`flex gap-3 ${isUser ? 'flex-row-reverse' : ''}`}>
      {!isUser && (
        <div className="w-7 h-7 rounded-full bg-gradient-to-br from-[#6C2BD9] to-[#2563EB] flex-shrink-0 flex items-center justify-center">
          <Bot className="w-3.5 h-3.5 text-white" />
        </div>
      )}
      <div
        className={`rounded-2xl px-4 py-2.5 text-sm max-w-[85%] whitespace-pre-wrap ${
          isUser
            ? 'bg-[#6C2BD9] text-white rounded-tr-sm ml-auto'
            : 'bg-[var(--bg)] text-[var(--text-primary)] rounded-tl-sm'
        }`}
      >
        {msg.content}
      </div>
    </div>
  );
}
