import React, { useState, useRef, useEffect } from 'react';
import { Send, Bot, Loader2, X, MessageCircle, Minimize2, Maximize2 } from 'lucide-react';
import ReactMarkdown from 'react-markdown';
import { Chat } from '@google/genai';
import { sendChatMessage } from '../services/gemini';
import { ChatMessage } from '../types';

interface ChatWidgetProps {
  chatSession: Chat | null;
  isProcessing: boolean;
}

export const ChatWidget: React.FC<ChatWidgetProps> = ({ chatSession, isProcessing }) => {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [inputValue, setInputValue] = useState('');
  const [isSending, setIsSending] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Auto-open chat when processing finishes and session is ready
  useEffect(() => {
    if (chatSession && !isProcessing && messages.length === 0) {
      setMessages([
        { role: 'model', text: 'I have memorized the document! Ask me anything.', timestamp: Date.now() }
      ]);
      setIsOpen(true);
    }
  }, [chatSession, isProcessing, messages.length]);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    if (isOpen) {
      scrollToBottom();
    }
  }, [messages, isProcessing, isOpen]);

  const handleSend = async () => {
    if (!inputValue.trim() || !chatSession || isSending) return;

    const userMsg: ChatMessage = { role: 'user', text: inputValue, timestamp: Date.now() };
    setMessages(prev => [...prev, userMsg]);
    setInputValue('');
    setIsSending(true);

    try {
      const responseText = await sendChatMessage(chatSession, userMsg.text);
      const aiMsg: ChatMessage = { role: 'model', text: responseText, timestamp: Date.now() };
      setMessages(prev => [...prev, aiMsg]);
    } catch (error) {
      console.error("Chat error:", error);
      setMessages(prev => [...prev, { role: 'model', text: "Sorry, I encountered an error responding to that.", timestamp: Date.now() }]);
    } finally {
      setIsSending(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  if (!chatSession && !isProcessing) return null;

  return (
    <div className="fixed bottom-6 right-6 z-50 flex flex-col items-end pointer-events-none">
      
      {/* Chat Window */}
      <div 
        className={`
          pointer-events-auto
          bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden flex flex-col
          transition-all duration-300 ease-in-out origin-bottom-right mb-4
          ${isOpen ? 'w-[90vw] sm:w-[400px] h-[600px] opacity-100 scale-100' : 'w-0 h-0 opacity-0 scale-95'}
        `}
      >
        {/* Header */}
        <div className="p-4 bg-blue-600 text-white flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2">
            <div className="bg-white/20 p-1.5 rounded-lg">
              <Bot className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-semibold text-sm leading-tight">AI Tutor</h3>
              <p className="text-xs text-blue-100 opacity-90">Ask questions about your doc</p>
            </div>
          </div>
          <button 
            onClick={() => setIsOpen(false)}
            className="p-1.5 hover:bg-white/20 rounded-lg transition-colors text-white/90 hover:text-white"
          >
            <Minimize2 className="w-5 h-5" />
          </button>
        </div>

        {/* Messages Area */}
        <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-slate-50">
          {messages.map((msg, idx) => (
            <div key={idx} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
              <div className={`
                max-w-[85%] rounded-2xl p-3 text-sm leading-relaxed shadow-sm
                ${msg.role === 'user' 
                  ? 'bg-blue-600 text-white rounded-br-none' 
                  : 'bg-white text-slate-800 rounded-bl-none border border-slate-200'}
              `}>
                 <ReactMarkdown 
                    className="prose prose-sm max-w-none dark:prose-invert prose-p:my-1 prose-pre:bg-black/10"
                    components={{
                      p: ({node, ...props}) => <p className={msg.role === 'user' ? 'text-white' : 'text-slate-800'} {...props} />
                    }}
                 >
                   {msg.text}
                 </ReactMarkdown>
              </div>
            </div>
          ))}
          {isSending && (
             <div className="flex justify-start">
               <div className="bg-white rounded-2xl rounded-bl-none p-3 border border-slate-200 shadow-sm">
                 <Loader2 className="w-4 h-4 text-slate-400 animate-spin" />
               </div>
             </div>
          )}
          <div ref={messagesEndRef} />
        </div>

        {/* Input Area */}
        <div className="p-3 bg-white border-t border-slate-200">
          <div className="relative flex items-center">
            <input
              type="text"
              value={inputValue}
              onChange={(e) => setInputValue(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="Type your question..."
              className="w-full pl-4 pr-12 py-3 bg-slate-100 border border-transparent rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:bg-white transition-all text-sm"
              disabled={isSending}
              autoFocus={isOpen}
            />
            <button
              onClick={handleSend}
              disabled={!inputValue.trim() || isSending}
              className="absolute right-2 p-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:hover:bg-blue-600 transition-colors"
            >
              <Send className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Toggle Button (FAB) */}
      <button
        onClick={() => setIsOpen(!isOpen)}
        disabled={isProcessing}
        className={`
          pointer-events-auto
          group flex items-center gap-2 px-4 py-3 rounded-full shadow-xl transition-all duration-300
          ${isOpen 
            ? 'bg-slate-800 text-white hover:bg-slate-900 translate-y-2 opacity-0' 
            : 'bg-blue-600 text-white hover:bg-blue-700 translate-y-0 opacity-100 hover:scale-105'}
          ${isProcessing ? 'cursor-wait opacity-90' : 'cursor-pointer'}
        `}
      >
        {isProcessing ? (
          <>
            <Loader2 className="w-5 h-5 animate-spin" />
            <span className="font-medium pr-1">Analyzing...</span>
          </>
        ) : (
          <>
            <div className="relative">
              <MessageCircle className="w-6 h-6" />
              {messages.length > 0 && (
                <span className="absolute -top-1 -right-1 w-3 h-3 bg-red-500 border-2 border-blue-600 rounded-full"></span>
              )}
            </div>
            <span className="font-semibold pr-1">AI Tutor</span>
          </>
        )}
      </button>
    </div>
  );
};