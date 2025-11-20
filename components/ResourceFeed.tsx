import React, { useState } from 'react';
import ReactMarkdown from 'react-markdown';
import { ExternalLink, BookOpen, Video, Sparkles, Book, FileText, Copy, Check } from 'lucide-react';
import { AnalysisResult, GlossaryItem } from '../types';

interface ResourceFeedProps {
  analysis: AnalysisResult | null;
  isLoading: boolean;
}

const GlossaryCard: React.FC<{ item: GlossaryItem }> = ({ item }) => {
  const [copied, setCopied] = useState(false);

  const handleCopy = () => {
    const textToCopy = `${item.term}: ${item.definition}`;
    navigator.clipboard.writeText(textToCopy).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  };

  return (
    <div className="group relative flex flex-col sm:flex-row sm:items-baseline gap-1 sm:gap-4 p-3 bg-white rounded-lg border border-amber-100/50 hover:border-amber-200 transition-colors pr-12">
      <span className="font-bold text-slate-700 min-w-[150px] shrink-0">{item.term}</span>
      <span className="text-sm text-slate-600 leading-relaxed">{item.definition}</span>
      
      <button
        onClick={handleCopy}
        className="absolute right-2 top-2 sm:top-1/2 sm:-translate-y-1/2 p-2 text-slate-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg opacity-0 group-hover:opacity-100 focus:opacity-100 transition-all"
        title="Copy to clipboard"
      >
        {copied ? (
          <Check className="w-4 h-4 text-green-600" />
        ) : (
          <Copy className="w-4 h-4" />
        )}
      </button>
    </div>
  );
};

export const ResourceFeed: React.FC<ResourceFeedProps> = ({ analysis, isLoading }) => {
  if (isLoading) {
    return (
      <div className="flex flex-col items-center justify-center h-full text-slate-400 animate-pulse space-y-4">
        <Sparkles className="w-12 h-12 text-amber-400" />
        <p className="text-lg font-medium text-slate-600">Analyzing document...</p>
        <p className="text-sm">Finding videos, references, and building glossary...</p>
      </div>
    );
  }

  if (!analysis) {
    return (
      <div className="flex flex-col items-center justify-center h-full text-slate-400">
        <BookOpen className="w-12 h-12 mb-2 opacity-20" />
        <p>No analysis generated yet.</p>
      </div>
    );
  }

  return (
    <div className="h-full overflow-y-auto p-6 space-y-8 scrollbar-hide">
      
      {/* 1. References & Videos (Top Priority) */}
      {analysis.groundingChunks && analysis.groundingChunks.length > 0 && (
        <section>
          <h3 className="text-lg font-semibold text-slate-800 mb-4 flex items-center gap-2">
            <Video className="w-5 h-5 text-red-500" />
            Recommended Videos & Resources
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {analysis.groundingChunks.map((chunk, idx) => {
              if (!chunk.web?.uri) return null;
              // Naive check for video-like URLs to show a specific icon
              const isVideo = chunk.web.uri.includes('youtube.com') || chunk.web.uri.includes('vimeo.com');
              
              return (
                <a 
                  key={idx} 
                  href={chunk.web.uri} 
                  target="_blank" 
                  rel="noopener noreferrer"
                  className="block p-4 bg-white border border-slate-200 rounded-xl hover:border-blue-400 hover:shadow-md transition-all group"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="p-2 bg-slate-50 rounded-lg text-slate-500 group-hover:text-blue-600 group-hover:bg-blue-50 transition-colors">
                        {isVideo ? <Video className="w-5 h-5" /> : <ExternalLink className="w-5 h-5" />}
                    </div>
                    <div className="flex-1 min-w-0">
                      <h4 className="font-medium text-slate-800 leading-tight line-clamp-2 group-hover:text-blue-600 transition-colors">
                        {chunk.web.title || "External Resource"}
                      </h4>
                      <p className="text-xs text-slate-400 mt-1 truncate">{chunk.web.uri}</p>
                    </div>
                  </div>
                </a>
              );
            })}
          </div>
        </section>
      )}

      {/* 2. Glossary (Secondary Priority) */}
      {analysis.glossary && analysis.glossary.length > 0 && (
        <section className="bg-amber-50/50 border border-amber-100 rounded-2xl p-6">
          <h3 className="text-lg font-semibold text-slate-800 mb-4 flex items-center gap-2">
            <Book className="w-5 h-5 text-amber-600" />
            Key Terms Glossary
          </h3>
          <div className="grid grid-cols-1 gap-3">
            {analysis.glossary.map((item, idx) => (
              <GlossaryCard key={idx} item={item} />
            ))}
          </div>
        </section>
      )}

      {/* 3. Detailed Study Guide */}
      <section>
        <h2 className="flex items-center gap-2 text-2xl font-bold text-slate-800 mb-6 pb-4 border-b border-slate-200">
          <FileText className="w-6 h-6 text-blue-600" />
          Detailed Study Guide
        </h2>
        <div className="prose prose-slate max-w-none prose-a:text-blue-600 hover:prose-a:text-blue-800 prose-headings:text-slate-800">
          <ReactMarkdown>{analysis.text}</ReactMarkdown>
        </div>
      </section>

    </div>
  );
};