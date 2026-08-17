import React, { useState } from 'react';
import { 
  Copy, 
  Download, 
  Check, 
  ArrowLeft, 
  Sparkles, 
  CheckCircle2, 
  FileDown,
  Layers,
  Columns
} from 'lucide-react';
import type { AnalysisResult } from '../types';
import { exportToDocx, exportToTxt, copyToClipboard } from '../utils/documentExporter';

interface ComparisonViewProps {
  result: AnalysisResult;
  onBackToTable: () => void;
  onNewAnalysis: () => void;
}

export const ComparisonView: React.FC<ComparisonViewProps> = ({
  result,
  onBackToTable,
  onNewAnalysis
}) => {
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [isExportingDocx, setIsExportingDocx] = useState(false);
  const [viewMode, setViewMode] = useState<'split' | 'tabs'>('split');
  const [activeTab, setActiveTab] = useState<'corrected' | 'original'>('corrected');

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3000);
  };

  const handleCopyOriginal = async () => {
    const ok = await copyToClipboard(result.originalText);
    if (ok) showToast('मूल सामग्री प्रतिलिपि गरियो!');
  };

  const handleCopyCorrected = async () => {
    const textToCopy = result.correctedText || result.originalText;
    const ok = await copyToClipboard(textToCopy);
    if (ok) showToast('शुद्ध गरिएको सामग्री प्रतिलिपि गरियो!');
  };

  const handleCopyCorrectionsList = async () => {
    if (result.corrections.length === 0) {
      showToast('कुनै अशुद्धि फेला परेको छैन।');
      return;
    }
    const lines = result.corrections.map(
      (c) => `${c.sn}. ${c.original} → ${c.corrected} (${c.category}): ${c.explanation}`
    );
    const text = `नेपाली शुद्धाशुद्धि विवरण:\n\n` + lines.join('\n');
    const ok = await copyToClipboard(text);
    if (ok) showToast('शुद्धाशुद्धि सूची प्रतिलिपि गरियो!');
  };

  const handleDownloadDocx = async () => {
    setIsExportingDocx(true);
    try {
      await exportToDocx(result, true);
      showToast('Word (.docx) फाइल डाउनलोड भयो!');
    } catch (e) {
      console.error(e);
      showToast('Word फाइल डाउनलोड गर्दा समस्या आयो।');
    } finally {
      setIsExportingDocx(false);
    }
  };

  const handleDownloadTxt = () => {
    const textToDownload = result.correctedText || result.originalText;
    const rawFileName = result.fileName ? result.fileName.replace(/\.[^/.]+$/, '') : 'nepali_corrected';
    exportToTxt(textToDownload, `${rawFileName}_corrected.txt`);
    showToast('Text (.txt) फाइल डाउनलोड भयो!');
  };

  return (
    <div className="space-y-6">
      
      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-50 bg-slate-900 text-white text-xs font-semibold px-4 py-3 rounded-xl shadow-2xl flex items-center gap-2 border border-slate-800 animate-fade-in">
          <CheckCircle2 className="w-4 h-4 text-indigo-400" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Header & Action Bar */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 sm:p-6">
        
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-5 border-b border-slate-100">
          
          <div className="flex items-center gap-3">
            <button
              onClick={onBackToTable}
              className="p-2 text-slate-500 hover:text-slate-900 hover:bg-slate-100 rounded-xl transition cursor-pointer"
              title="तालिकामा फर्कनुहोस्"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
            <div>
              <h3 className="text-lg sm:text-xl font-bold text-slate-900">
                मूल र शुद्ध सामग्री तुलना (Comparison)
              </h3>
              <p className="text-xs text-slate-500">
                मूल संरचना, अनुच्छेद र शैली जस्ताको तस्तै राखेर अशुद्धि सुधार गरिएको रूप।
              </p>
            </div>
          </div>

          {/* View mode toggle */}
          <div className="flex items-center gap-2 self-start md:self-center">
            <div className="bg-slate-100 p-1 rounded-xl flex items-center gap-1 border border-slate-200">
              <button
                type="button"
                onClick={() => setViewMode('split')}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition cursor-pointer ${
                  viewMode === 'split'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Columns className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">दुवै छेउछाउ (Split View)</span>
              </button>
              <button
                type="button"
                onClick={() => setViewMode('tabs')}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition cursor-pointer ${
                  viewMode === 'tabs'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Layers className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">ट्याब (Tabs)</span>
              </button>
            </div>

            <button
              onClick={onNewAnalysis}
              className="px-3.5 py-1.5 text-xs font-semibold text-slate-700 hover:text-indigo-600 bg-slate-50 hover:bg-indigo-50 rounded-xl border border-slate-200 transition cursor-pointer"
            >
              नयाँ सामग्री जाँच्नुहोस्
            </button>
          </div>

        </div>

        {/* Action Toolbar: Copy & Download Buttons */}
        <div className="pt-4 flex flex-wrap items-center gap-2 sm:gap-3">
          
          <button
            type="button"
            onClick={handleCopyOriginal}
            className="px-3 py-1.5 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-xl transition flex items-center gap-1.5 cursor-pointer"
          >
            <Copy className="w-3.5 h-3.5 text-slate-500" />
            <span>Copy Original (मूल प्रतिलिपि)</span>
          </button>

          <button
            type="button"
            onClick={handleCopyCorrectionsList}
            className="px-3 py-1.5 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-xl transition flex items-center gap-1.5 cursor-pointer"
          >
            <Copy className="w-3.5 h-3.5 text-slate-500" />
            <span>Copy Corrections (त्रुटि सूची प्रतिलिपि)</span>
          </button>

          <button
            type="button"
            onClick={handleCopyCorrected}
            className="px-3 py-1.5 text-xs font-semibold text-indigo-700 bg-indigo-50 hover:bg-indigo-100 rounded-xl border border-indigo-100 transition flex items-center gap-1.5 cursor-pointer"
          >
            <Check className="w-3.5 h-3.5 text-indigo-600" />
            <span>Copy Corrected Text (शुद्ध पाठ प्रतिलिपि)</span>
          </button>

          <div className="h-4 w-px bg-slate-200 mx-1 hidden sm:block" />

          {/* Download as .docx */}
          <button
            type="button"
            onClick={handleDownloadDocx}
            disabled={isExportingDocx}
            className="px-3.5 py-1.5 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-xl shadow-xs transition flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
          >
            <FileDown className="w-3.5 h-3.5 text-indigo-200" />
            <span>{isExportingDocx ? 'डाउनलोड हुँदैछ...' : 'Download as .docx'}</span>
          </button>

          {/* Download as .txt */}
          <button
            type="button"
            onClick={handleDownloadTxt}
            className="px-3 py-1.5 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-xl transition flex items-center gap-1.5 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5 text-slate-500" />
            <span>Download as .txt</span>
          </button>

        </div>

      </div>

      {/* Comparison Content Container */}
      {viewMode === 'split' ? (
        
        /* 2-Column Split View */
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          
          {/* Left Column: Original Content */}
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm flex flex-col overflow-hidden">
            <div className="p-4 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-slate-400" />
                <h4 className="text-xs font-bold text-slate-600 uppercase tracking-wider">
                  मूल सामग्री (Original)
                </h4>
              </div>
              <span className="text-xs text-slate-500 font-medium">
                {result.originalText.length} अक्षर
              </span>
            </div>

            <div className="p-5 sm:p-6 flex-1 text-sm sm:text-base leading-relaxed text-slate-800 whitespace-pre-wrap font-['Mukta',sans-serif] bg-slate-50/20 max-h-[600px] overflow-y-auto">
              {result.originalText}
            </div>
          </div>

          {/* Right Column: Corrected Content */}
          <div className="bg-white rounded-2xl border border-indigo-200 shadow-sm flex flex-col overflow-hidden ring-2 ring-indigo-50/50">
            <div className="p-4 bg-indigo-50/40 border-b border-indigo-100 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-indigo-600 animate-pulse" />
                <h4 className="text-xs font-bold text-indigo-900 uppercase tracking-wider flex items-center gap-1.5">
                  शुद्ध गरिएको सामग्री (Corrected)
                  <Sparkles className="w-3.5 h-3.5 text-indigo-600" />
                </h4>
              </div>
              <span className="text-xs font-bold text-indigo-700">
                {result.totalErrors} सुधारहरू
              </span>
            </div>

            <div className="p-5 sm:p-6 flex-1 text-sm sm:text-base leading-relaxed text-slate-900 whitespace-pre-wrap font-['Mukta',sans-serif] bg-white max-h-[600px] overflow-y-auto">
              {result.correctedText || result.originalText}
            </div>
          </div>

        </div>

      ) : (

        /* Tabbed View */
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
          
          <div className="flex border-b border-slate-200 bg-slate-50 text-sm font-bold">
            <button
              onClick={() => setActiveTab('corrected')}
              className={`flex-1 py-3.5 text-center flex items-center justify-center gap-2 border-b-2 transition cursor-pointer ${
                activeTab === 'corrected'
                  ? 'bg-white text-indigo-700 border-indigo-600'
                  : 'text-slate-500 border-transparent hover:text-slate-800'
              }`}
            >
              <Sparkles className="w-4 h-4 text-indigo-600" />
              <span>शुद्ध गरिएको सामग्री (Corrected)</span>
              <span className="px-2 py-0.5 rounded-full text-xs bg-indigo-100 text-indigo-800 font-semibold">
                {result.totalErrors} अशुद्धि सच्याइयो
              </span>
            </button>

            <button
              onClick={() => setActiveTab('original')}
              className={`flex-1 py-3.5 text-center flex items-center justify-center gap-2 border-b-2 transition cursor-pointer ${
                activeTab === 'original'
                  ? 'bg-white text-slate-900 border-slate-700'
                  : 'text-slate-500 border-transparent hover:text-slate-800'
              }`}
            >
              <span>मूल सामग्री (Original)</span>
            </button>
          </div>

          <div className="p-6 sm:p-8 text-sm sm:text-base leading-relaxed text-slate-900 whitespace-pre-wrap font-['Mukta',sans-serif] min-h-[300px]">
            {activeTab === 'corrected'
              ? result.correctedText || result.originalText
              : result.originalText}
          </div>

        </div>

      )}

      {/* Disciplinary Notice */}
      <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-600 space-y-1">
        <p className="font-bold text-slate-800">
          शुद्ध रूप तयारीको मुख्य सिद्धान्त:
        </p>
        <p>
          AI ले केवल पहिचान भएका अशुद्धिहरू मात्र सच्याएको छ। मूल सामग्रीको अर्थ, वाक्य संरचना, अनुच्छेद क्रम र शैलीमा कुनै पनि अनावश्यक परिवर्तन गरिएको छैन।
        </p>
      </div>

    </div>
  );
};
