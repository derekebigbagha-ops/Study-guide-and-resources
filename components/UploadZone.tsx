import React, { useCallback } from 'react';
import { Upload, FileText, Image as ImageIcon, FileType } from 'lucide-react';
import { UploadedFile } from '../types';

interface UploadZoneProps {
  onFileSelected: (file: UploadedFile) => void;
  isProcessing: boolean;
}

export const UploadZone: React.FC<UploadZoneProps> = ({ onFileSelected, isProcessing }) => {
  
  const handleFileChange = useCallback((event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (e) => {
      const base64String = (e.target?.result as string).split(',')[1];
      const uploadedFile: UploadedFile = {
        name: file.name,
        mimeType: file.type,
        data: base64String,
      };
      onFileSelected(uploadedFile);
    };
    reader.readAsDataURL(file);
  }, [onFileSelected]);

  return (
    <div className="flex flex-col items-center justify-center h-full p-8 bg-white border-2 border-dashed border-slate-300 rounded-xl hover:border-blue-500 transition-colors shadow-sm">
      <div className="bg-blue-50 p-4 rounded-full mb-4">
        <Upload className="w-10 h-10 text-blue-600" />
      </div>
      <h3 className="text-xl font-semibold text-slate-800 mb-2">Upload Study Material</h3>
      <p className="text-slate-500 text-center mb-6 max-w-md">
        Drag and drop or click to upload PDF, Text, or Images to generate a study guide and start chatting.
      </p>
      
      <label className={`
        flex items-center gap-2 px-6 py-3 bg-blue-600 text-white rounded-lg font-medium 
        hover:bg-blue-700 cursor-pointer transition-transform active:scale-95
        ${isProcessing ? 'opacity-50 cursor-not-allowed' : ''}
      `}>
        {isProcessing ? (
          <span>Processing...</span>
        ) : (
          <>
            <FileType className="w-5 h-5" />
            <span>Select Document</span>
          </>
        )}
        <input 
          type="file" 
          className="hidden" 
          accept="application/pdf,image/png,image/jpeg,text/plain"
          onChange={handleFileChange}
          disabled={isProcessing}
        />
      </label>

      <div className="mt-8 flex gap-6 text-slate-400 text-sm">
        <div className="flex items-center gap-2">
          <FileText className="w-4 h-4" /> PDF / Text
        </div>
        <div className="flex items-center gap-2">
          <ImageIcon className="w-4 h-4" /> Images
        </div>
      </div>
    </div>
  );
};
