import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  Loader2,
  MessageCircle,
  RotateCcw,
  Send,
  Sparkles,
  X,
} from 'lucide-react';
import { apiClient } from '../../api/client';
import type { ChatMessage } from '../../shared/types/rms';
import type { CustomerSearchCriteria } from './customerUtils';

interface CustomerChatWidgetProps {
  activeHotelId?: string;
  search: CustomerSearchCriteria;
}

function renderFormattedText(text: string) {
  return text.split('\n').map((line, lineIdx) => {
    const parts = line.split(/(\*\*.*?\*\*)/g);
    return (
      <p key={lineIdx} className={lineIdx > 0 ? 'mt-1.5' : ''}>
        {parts.map((part, idx) =>
          part.startsWith('**') && part.endsWith('**') ? (
            <strong key={idx} className="font-semibold">
              {part.slice(2, -2)}
            </strong>
          ) : (
            <span key={idx}>{part}</span>
          ),
        )}
      </p>
    );
  });
}

export function CustomerChatWidget({ activeHotelId, search }: CustomerChatWidgetProps) {
  const navigate = useNavigate();
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [loadingHistory, setLoadingHistory] = useState(false);
  const [hasLoaded, setHasLoaded] = useState(false);
  const [sending, setSending] = useState(false);
  const [input, setInput] = useState('');
  const [error, setError] = useState('');

  const bottomRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!isOpen || hasLoaded) return;
    let cancelled = false;
    setLoadingHistory(true);
    apiClient
      .getChatHistory()
      .then((list) => {
        if (!cancelled) {
          setMessages(list);
          setHasLoaded(true);
        }
      })
      .catch(() => {
        if (!cancelled) setError('Không tải được lịch sử chat.');
      })
      .finally(() => {
        if (!cancelled) setLoadingHistory(false);
      });
    return () => {
      cancelled = true;
    };
  }, [isOpen, hasLoaded]);

  useEffect(() => {
    if (isOpen) {
      bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
      inputRef.current?.focus();
    }
  }, [isOpen, messages, sending]);

  const sendMessage = async (textToSend: string) => {
    const trimmed = textToSend.trim();
    if (!trimmed || sending) return;

    const tempId = `temp_${Date.now()}`;
    const optimisticUser: ChatMessage = {
      id: tempId,
      role: 'user',
      text: trimmed,
      timestamp: 'Đang gửi',
      actions: [],
      suggestions: [],
    };

    setInput('');
    setError('');
    setMessages((prev) => [...prev, optimisticUser]);
    setSending(true);

    try {
      const res = await apiClient.sendChatMessage({
        message: trimmed,
        active_hotel_id: activeHotelId,
        check_in: search.checkIn,
        check_out: search.checkOut,
        adults: search.adults,
        children: search.children,
        rooms: search.rooms,
        is_business_trip: search.isBusinessTrip,
      });
      setMessages((prev) => [
        ...prev.filter((m) => m.id !== tempId),
        res.user_message,
        res.reply,
      ]);
    } catch (err) {
      setMessages((prev) => prev.filter((m) => m.id !== tempId));
      setError(err instanceof Error ? err.message : 'Gửi tin nhắn thất bại.');
    } finally {
      setSending(false);
    }
  };

  const handleReset = async () => {
    if (sending) return;
    setError('');
    try {
      const fresh = await apiClient.clearChatHistory();
      setMessages(fresh);
    } catch {
      setError('Không thể làm mới hội thoại.');
    }
  };

  const handleActionClick = (path: string) => {
    navigate(path);
    if (window.innerWidth < 640) {
      setIsOpen(false);
    }
  };

  const latestAssistantId = [...messages]
    .reverse()
    .find((m) => m.role === 'assistant')?.id;

  return (
    <div className="fixed bottom-5 right-5 z-50 flex flex-col items-end">
      {isOpen && (
        <div className="mb-3 flex h-[540px] max-h-[82vh] w-[calc(100vw-2rem)] flex-col overflow-hidden rounded-2xl border border-[#E7DFD5] bg-[#FAF6F0] shadow-2xl sm:w-[400px]">
          {/* Header */}
          <div className="flex items-center justify-between bg-[#6A1D1D] px-4 py-3 text-white">
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-full bg-white/15">
                <Sparkles className="h-4 w-4 text-[#F1D58B]" />
              </div>
              <div>
                <div className="text-sm font-bold tracking-wide">Trợ lý Tư vấn StayYield</div>
                <div className="flex items-center gap-1.5 text-[11px] text-white/85">
                  <span className="h-2 w-2 rounded-full bg-emerald-400" />
                  <span>Trực tuyến · Báo giá thực tế VNĐ</span>
                </div>
              </div>
            </div>

            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => void handleReset()}
                title="Làm mới cuộc trò chuyện"
                className="rounded-lg p-1.5 text-white/80 transition hover:bg-white/15 hover:text-white"
              >
                <RotateCcw className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                title="Thu gọn"
                className="rounded-lg p-1.5 text-white/80 transition hover:bg-white/15 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* Messages */}
          <div className="flex-1 space-y-3 overflow-y-auto p-4">
            {loadingHistory ? (
              <div className="flex h-full items-center justify-center text-xs text-[#7D6D61]">
                <Loader2 className="mr-2 h-4 w-4 animate-spin text-[#6A1D1D]" />
                Đang kết nối trợ lý tư vấn...
              </div>
            ) : (
              messages.map((msg) => {
                const isUser = msg.role === 'user';
                const showSuggestions =
                  !isUser && msg.id === latestAssistantId && msg.suggestions.length > 0;

                return (
                  <div
                    key={msg.id}
                    className={`flex flex-col ${isUser ? 'items-end' : 'items-start'}`}
                  >
                    <div
                      className={`max-w-[88%] rounded-2xl px-3.5 py-2.5 text-xs leading-relaxed shadow-xs ${
                        isUser
                          ? 'rounded-br-sm bg-[#6A1D1D] text-white'
                          : 'rounded-bl-sm border border-[#E7DFD5] bg-white text-[#1C1714]'
                      }`}
                    >
                      {renderFormattedText(msg.text)}

                      {msg.actions.length > 0 && (
                        <div className="mt-2.5 flex flex-wrap gap-1.5 border-t border-[#F1EAE0] pt-2">
                          {msg.actions.map((act) => (
                            <button
                              key={`${msg.id}-${act.path}-${act.label}`}
                              type="button"
                              onClick={() => handleActionClick(act.path)}
                              className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-[11px] font-semibold transition ${
                                act.variant === 'primary'
                                  ? 'bg-[#6A1D1D] text-white hover:bg-[#521515]'
                                  : 'border border-[#DCD2C4] bg-[#FAF6F0] text-[#4B4138] hover:border-[#6A1D1D] hover:text-[#6A1D1D]'
                              }`}
                            >
                              {act.label}
                              <ArrowRight className="h-3 w-3" />
                            </button>
                          ))}
                        </div>
                      )}
                    </div>

                    <span className="mt-1 px-1 text-[10px] text-[#8E7F73]">{msg.timestamp}</span>

                    {showSuggestions && (
                      <div className="mt-2 flex flex-wrap gap-1.5">
                        {msg.suggestions.map((sug) => (
                          <button
                            key={sug}
                            type="button"
                            onClick={() => void sendMessage(sug)}
                            className="rounded-full border border-[#DFD4C6] bg-white px-2.5 py-1 text-[11px] font-medium text-[#5A4C41] transition hover:border-[#6A1D1D] hover:bg-[#FAF4EE] hover:text-[#6A1D1D]"
                          >
                            {sug}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })
            )}

            {sending && (
              <div className="flex items-start">
                <div className="inline-flex items-center gap-2 rounded-2xl rounded-bl-sm border border-[#E7DFD5] bg-white px-3.5 py-2.5 text-xs text-[#7D6D61] shadow-xs">
                  <Loader2 className="h-3.5 w-3.5 animate-spin text-[#6A1D1D]" />
                  Đang tra cứu giá phòng trực tiếp...
                </div>
              </div>
            )}

            {error && (
              <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-[11px] text-rose-700">
                {error}
              </div>
            )}

            <div ref={bottomRef} />
          </div>

          {/* Input Bar */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void sendMessage(input);
            }}
            className="flex items-center gap-2 border-t border-[#E7DFD5] bg-white p-3"
          >
            <input
              ref={inputRef}
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Hỏi giá phòng, điểm đến, ngân sách..."
              className="flex-1 rounded-xl border border-[#DCD2C4] bg-[#FCF9F5] px-3 py-2 text-xs text-[#1C1714] placeholder:text-[#9C8D82] focus:border-[#6A1D1D] focus:bg-white focus:outline-none"
            />
            <button
              type="submit"
              disabled={!input.trim() || sending}
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#6A1D1D] text-white transition hover:bg-[#521515] disabled:cursor-not-allowed disabled:opacity-45"
              title="Gửi tin nhắn"
            >
              <Send className="h-4 w-4" />
            </button>
          </form>
        </div>
      )}

      {/* Floating Toggle Button */}
      <button
        type="button"
        onClick={() => setIsOpen((v) => !v)}
        className="inline-flex items-center gap-2.5 rounded-full bg-[#6A1D1D] px-5 py-3 text-xs font-bold tracking-wide text-white shadow-xl transition hover:bg-[#521515]"
      >
        <span className="relative flex h-2.5 w-2.5">
          <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
          <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-emerald-400" />
        </span>
        {isOpen ? <X className="h-4 w-4" /> : <MessageCircle className="h-4 w-4" />}
        <span>{isOpen ? 'Đóng tư vấn' : 'Tư vấn đặt phòng'}</span>
      </button>
    </div>
  );
}
