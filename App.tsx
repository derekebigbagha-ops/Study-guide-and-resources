import React, { useState } from 'react';
import { UploadedFile, AnalysisResult } from './types';
import { UploadZone } from './components/UploadZone';
import { ChatWidget } from './components/ChatWidget';
import { ResourceFeed } from './components/ResourceFeed';
import { analyzeMaterial, createChatSession } from './services/gemini';
import { Chat } from '@google/genai';
import { Layout, FileText, ArrowLeft, Sparkles, Key, AlertCircle, Eye, X } from 'lucide-react';

export default function App() {
  const [file, setFile] = useState<UploadedFile | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [analysis, setAnalysis] = useState<AnalysisResult | null>(null);
  const [chatSession, setChatSession] = useState<Chat | null>(null);
  const [permissionError, setPermissionError] = useState(false);
  const [showDocModal, setShowDocModal] = useState(false);

  const handleFileSelected = async (uploadedFile: UploadedFile) => {
    setFile(uploadedFile);
    setIsProcessing(true);
    setAnalysis(null);
    setChatSession(null);
    setPermissionError(false);
    setShowDocModal(false);

    try {
      // Parallel execution: Analyze for Study Guide AND Init Chat
      const [analysisResult, chatSetup] = await Promise.all([
        analyzeMaterial(uploadedFile),
        createChatSession(uploadedFile)
      ]);

      setAnalysis(analysisResult);
      setChatSession(chatSetup.chat);
    } catch (error: any) {
      console.error("Processing failed", error);
      
      // Specific handling for Permission/API Key errors
      if (error.toString().includes('403') || error.toString().includes('PERMISSION_DENIED')) {
        setPermissionError(true);
        setFile(null); // Reset file so they can see the error state clearly in main view
      } else {
        alert("Failed to process document. Please check your file or try again.");
        setFile(null);
      }
    } finally {
      setIsProcessing(false);
    }
  };

  const handleReset = () => {
    setFile(null);
    setAnalysis(null);
    setChatSession(null);
    setPermissionError(false);
    setShowDocModal(false);
  };

  const handleSelectKey = async () => {
    if (window.aistudio) {
      try {
        await window.aistudio.openSelectKey();
        setPermissionError(false);
      } catch (e) {
        console.error("Key selection cancelled or failed", e);
      }
    }
  };

  return (
    <div className="flex flex-col h-screen bg-slate-50 text-slate-900 font-sans">
      {/* Header */}
      <header className="bg-white border-b border-slate-200 px-4 sm:px-6 py-3 flex items-center justify-between shrink-0 z-20 shadow-sm h-16">
        <div className="flex items-center gap-3">
          <div className="p-2 bg-blue-600 rounded-lg shadow-blue-200 shadow-lg">
            <Layout className="w-5 h-5 text-white" />
          </div>
          <h1 className="text-xl font-bold text-slate-800 tracking-tight hidden sm:block">StudySync AI</h1>
          <h1 className="text-xl font-bold text-slate-800 tracking-tight sm:hidden">StudySync</h1>
        </div>
        <div className="flex items-center gap-3 sm:gap-4">
          {file && (
             <>
               <div className="hidden lg:flex items-center gap-2 px-3 py-1.5 bg-slate-100 rounded-full border border-slate-200">
                 <FileText className="w-4 h-4 text-slate-500" />
                 <span className="text-sm font-medium text-slate-600 truncate max-w-[200px]">{file.name}</span>
               </div>

               {/* View Original Button */}
               <button 
                 onClick={() => setShowDocModal(true)}
                 className="flex items-center gap-2 px-3 py-1.5 bg-white text-blue-600 border border-blue-200 rounded-lg hover:bg-blue-50 hover:border-blue-300 transition-colors shadow-sm"
               >
                 <Eye className="w-4 h-4" />
                 <span className="font-medium text-sm hidden sm:inline">View Original</span>
               </button>

               <button 
                 onClick={handleReset}
                 className="flex items-center gap-1 text-sm font-medium text-slate-500 hover:text-red-600 transition-colors px-2"
                 title="Start Over"
               >
                 <ArrowLeft className="w-4 h-4" />
                 <span className="hidden sm:inline">Start Over</span>
               </button>
             </>
          )}
          
          {/* API Key Button - Always visible if aistudio is present */}
          {window.aistudio && (
            <button 
              onClick={handleSelectKey}
              className="p-2 text-slate-400 hover:text-blue-600 hover:bg-blue-50 rounded-full transition-colors"
              title="Select API Key"
            >
              <Key className="w-5 h-5" />
            </button>
          )}
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 overflow-hidden relative bg-white">
        {!file ? (
          <div className="h-full overflow-y-auto p-4 sm:p-8 flex flex-col items-center justify-center bg-slate-50/50">
            
            {permissionError && (
              <div className="mb-8 p-4 max-w-md w-full bg-red-50 border border-red-200 rounded-xl flex flex-col items-center text-center animate-in fade-in slide-in-from-top-4 duration-500">
                <div className="p-2 bg-red-100 rounded-full mb-3">
                  <AlertCircle className="w-8 h-8 text-red-600" />
                </div>
                <h3 className="text-lg font-bold text-red-800 mb-1">Access Denied</h3>
                <p className="text-sm text-red-600 mb-4">
                  The current API key does not have permission to use the required Gemini models (Pro/Flash).
                </p>
                <button 
                  onClick={handleSelectKey}
                  className="px-6 py-2 bg-red-600 hover:bg-red-700 text-white rounded-lg font-medium transition-colors shadow-sm"
                >
                  Select Valid API Key
                </button>
              </div>
            )}

            <div className="max-w-3xl w-full">
              <UploadZone onFileSelected={handleFileSelected} isProcessing={isProcessing} />
            </div>
          </div>
        ) : (
          // Full Screen Resources View
          <div className="h-full flex flex-col max-w-6xl mx-auto w-full">
            <div className="px-6 py-4 bg-white border-b border-slate-100/50 sticky top-0 z-10">
               <h2 className="text-2xl font-bold text-slate-800 flex items-center gap-2">
                 <Sparkles className="w-6 h-6 text-purple-600" />
                 Study Guide & Resources
               </h2>
               <p className="text-slate-500 mt-1">AI-generated notes, glossary, and video recommendations based on your document.</p>
            </div>
            <div className="flex-1 overflow-hidden relative bg-white">
               <ResourceFeed analysis={analysis} isLoading={isProcessing} />
            </div>
          </div>
        )}

        {/* Document Modal Overlay */}
        {showDocModal && file && (
          <div className="fixed inset-0 z-[60] bg-slate-900/75 backdrop-blur-sm flex items-center justify-center p-2 sm:p-6 animate-in fade-in duration-200">
            <div className="bg-white w-full h-full max-w-6xl rounded-xl shadow-2xl flex flex-col overflow-hidden animate-in zoom-in-95 duration-200">
               {/* Modal Header */}
               <div className="px-4 py-3 border-b border-slate-200 flex justify-between items-center bg-slate-50 shrink-0">
                  <h3 className="font-semibold text-slate-700 flex items-center gap-2 truncate max-w-[80%]">
                     <FileText className="w-5 h-5 text-blue-600" /> 
                     <span className="truncate">{file.name}</span>
                  </h3>
                  <button 
                    onClick={() => setShowDocModal(false)} 
                    className="p-2 hover:bg-slate-200 rounded-full transition-colors text-slate-500 hover:text-slate-700"
                  >
                     <X className="w-6 h-6" />
                  </button>
               </div>
               {/* Modal Body */}
               <div className="flex-1 bg-slate-200 p-4 overflow-auto flex justify-center">
                   {file.mimeType === 'application/pdf' ? (
                      <iframe 
                         src={`data:application/pdf;base64,${file.data}`} 
                         className="w-full h-full bg-white rounded shadow-lg min-h-[500px]" 
                         title="PDF Viewer"
                      />
                   ) : (
                     <div className="h-fit bg-white p-4 rounded-lg shadow-lg">
                       <img 
                         src={`data:${file.mimeType};base64,${file.data}`} 
                         className="max-w-full h-auto rounded" 
                         alt="Uploaded content"
                       />
                     </div>
                   )}
               </div>
            </div>
          </div>
        )}

        {/* Floating Chat Widget */}
        <ChatWidget chatSession={chatSession} isProcessing={isProcessing} />

      </main>
    </div>
  );
}
