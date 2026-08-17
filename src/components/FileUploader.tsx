import React, { useState, useRef } from 'react';
import { 
  UploadCloud, 
  FileText, 
  X, 
  ArrowRight, 
  AlertCircle,
  Sparkles,
  FileCheck,
  Info
} from 'lucide-react';
import { uploadAndParseDocument, MAX_CHAR_LIMIT } from '../services/orthographyService';
import type { DocumentUploadState } from '../types';

interface FileUploaderProps {
  onAnalyze: (text: string, fileName: string, fileType: 'docx') => void;
  isLoading: boolean;
  disabled?: boolean;
}

export const FileUploader: React.FC<FileUploaderProps> = ({
  onAnalyze,
  isLoading,
  disabled
}) => {
  const [docState, setDocState] = useState<DocumentUploadState | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [isExtracting, setIsExtracting] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  
  const fileInputRef = useRef<HTMLInputElement>(null);

  const formatFileSize = (bytes: number): string => {
    if (bytes < 1024) return bytes + ' B';
    else if (bytes < 1048576) return (bytes / 1024).toFixed(1) + ' KB';
    else return (bytes / 1048576).toFixed(2) + ' MB';
  };

  const processFile = async (file: File) => {
    setUploadError(null);
    const fileName = file.name.toLowerCase();
    const isDocx = fileName.endsWith('.docx') || file.type.includes('wordprocessingml');

    if (!isDocx) {
      setUploadError('कृपया केवल Microsoft Word (.docx) फाइल मात्र छान्नुहोस्।');
      return;
    }

    if (file.size > 25 * 1024 * 1024) {
      setUploadError('फाइलको आकार २५ MB भन्दा कम हुनुपर्छ।');
      return;
    }

    setIsExtracting(true);
    try {
      const res = await uploadAndParseDocument(file);
      const textLength = res.extractedText ? res.extractedText.length : 0;

      if (textLength > MAX_CHAR_LIMIT) {
        setUploadError('यो document निर्धारित Free Demo limit भन्दा ठूलो छ। कृपया document छोटो बनाएर पुनः upload गर्नुहोस्।');
        setDocState(null);
        return;
      }

      setDocState({
        file,
        name: res.fileName,
        size: res.fileSize,
        type: 'docx',
        extractedText: res.extractedText || '',
        characterCount: textLength
      });
    } catch (err: any) {
      setUploadError(err.message || 'यो Word file बाट Unicode text निकाल्न सकिएन। कृपया सामान्य `.docx` file upload गर्नुहोस्।');
      setDocState(null);
    } finally {
      setIsExtracting(false);
    }
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      processFile(e.dataTransfer.files[0]);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      processFile(e.target.files[0]);
    }
  };

  const handleRemove = () => {
    setDocState(null);
    setUploadError(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleStartAnalysis = () => {
    if (!docState || !docState.extractedText) return;
    onAnalyze(docState.extractedText, docState.name, 'docx');
  };

  return (
    <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 sm:p-6 font-['Mukta',sans-serif]">
      
      {/* Header */}
      <div className="pb-4 mb-4 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div>
          <h3 className="text-sm sm:text-base font-bold text-slate-900 flex items-center gap-2">
            <UploadCloud className="w-4 h-4 text-indigo-600" />
            Word (.docx) upload गर्नुहोस्
          </h3>
          <p className="text-xs text-slate-500 mt-0.5">
            कागजातबाट स्वचालित रूपमा सम्पूर्ण युनिकोड नेपाली पाठ पढेर पूर्ण शुद्धाशुद्धि जाँच गरिन्छ।
          </p>
        </div>
        <span className="inline-flex items-center gap-1 text-[11px] font-bold px-2.5 py-1 bg-indigo-50 text-indigo-700 rounded-lg border border-indigo-100/70 shrink-0 self-start sm:self-auto">
          <Info className="w-3.5 h-3.5" />
          अधिकतम ३०,००० characters सम्म
        </span>
      </div>

      {/* Upload Error Banner */}
      {uploadError && (
        <div className="mb-4 p-3.5 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs font-medium flex items-start gap-2.5">
          <AlertCircle className="w-4 h-4 text-red-500 shrink-0 mt-0.5" />
          <div className="space-y-0.5">
            <span className="font-bold block">सूचना:</span>
            <span>{uploadError}</span>
          </div>
        </div>
      )}

      {/* No file selected state: Drag & Drop Dropzone */}
      {!docState && (
        <div
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
          onClick={() => fileInputRef.current?.click()}
          className={`border-2 border-dashed rounded-2xl p-8 sm:p-12 text-center transition-all cursor-pointer ${
            isDragging
              ? 'border-indigo-500 bg-indigo-50/50 scale-[1.005]'
              : 'border-slate-300 hover:border-indigo-400 bg-slate-50/50 hover:bg-slate-50'
          }`}
        >
          <input
            ref={fileInputRef}
            type="file"
            accept=".docx,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
            onChange={handleFileChange}
            className="hidden"
          />

          <div className="flex flex-col items-center justify-center space-y-3">
            <div className="w-14 h-14 rounded-2xl bg-indigo-50 text-indigo-600 flex items-center justify-center shadow-xs border border-indigo-100">
              <UploadCloud className="w-7 h-7" />
            </div>

            <div className="space-y-1">
              <p className="text-sm sm:text-base font-bold text-slate-800">
                यहाँ Word (.docx) फाइल तान्नुहोस् (Drag & Drop) वा क्लिक गर्नुहोस्
              </p>
              <p className="text-xs text-slate-500 max-w-sm mx-auto">
                माइक्रोसफ्ट वर्ड (.docx) फाइल अपलोड गर्नुहोस्। सम्पूर्ण अनुच्छेदहरूको वर्णविन्यास जाँच हुनेछ।
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Extraction in progress */}
      {isExtracting && (
        <div className="p-8 text-center bg-slate-50 rounded-2xl border border-slate-200 space-y-3">
          <div className="w-8 h-8 border-3 border-indigo-200 border-t-indigo-600 rounded-full animate-spin mx-auto" />
          <p className="text-sm font-bold text-slate-800">Word कागजातबाट पूर्ण पाठ निकालिँदैछ...</p>
          <p className="text-xs text-slate-500">कृपया केही क्षण पर्खनुहोस्।</p>
        </div>
      )}

      {/* Selected File Card */}
      {docState && !isExtracting && (
        <div className="space-y-4">
          
          <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-10 h-10 rounded-xl bg-blue-600 text-white flex items-center justify-center shrink-0 shadow-xs">
                <FileCheck className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <p className="text-sm font-bold text-slate-900 truncate">
                  {docState.name}
                </p>
                <div className="flex items-center gap-2 text-xs text-slate-500 mt-0.5">
                  <span>{formatFileSize(docState.size)}</span>
                  <span>•</span>
                  <span className="font-semibold text-indigo-700">
                    {docState.extractedText.length.toLocaleString('ne-NP')} / ३०,००० अक्षर
                  </span>
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={handleRemove}
              disabled={isLoading}
              className="p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition cursor-pointer"
              title="फाइल हटाउनुहोस्"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Full Extracted Text Preview */}
          <div className="rounded-xl border border-slate-200 overflow-hidden">
            <div className="bg-slate-100/80 px-4 py-2 border-b border-slate-200 text-xs font-bold text-slate-700 flex justify-between items-center">
              <span>कागजातबाट निकालिएको सम्पूर्ण पाठ पूर्वावलोकन:</span>
              <span className="text-green-700 bg-green-50 px-2 py-0.5 rounded border border-green-200 text-[11px]">
                ✓ १००% सामग्री निकालियो
              </span>
            </div>
            <div className="p-4 max-h-52 overflow-y-auto text-xs sm:text-sm text-slate-800 bg-white font-['Mukta',sans-serif] whitespace-pre-wrap leading-relaxed">
              {docState.extractedText}
            </div>
          </div>

          {/* Action Button */}
          <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-2">
            <p className="text-xs text-slate-500">
              AI ले तपाईंको पूरा document पढेर शुद्धाशुद्धि विवरण र शुद्ध रूप तयार गर्नेछ।
            </p>

            <button
              type="button"
              onClick={handleStartAnalysis}
              disabled={isLoading || disabled || !docState.extractedText}
              className="w-full sm:w-auto px-6 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs sm:text-sm shadow-md shadow-indigo-100 active:scale-[0.99] transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2 cursor-pointer"
            >
              {isLoading ? (
                <>
                  <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  <span>तपाईंको सम्पूर्ण document पढेर शुद्धाशुद्धि जाँच हुँदैछ...</span>
                </>
              ) : (
                <>
                  <Sparkles className="w-4 h-4 text-indigo-200" />
                  <span>Document जाँच गर्नुहोस्</span>
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </div>

        </div>
      )}

    </div>
  );
};

