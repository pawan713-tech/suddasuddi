import React, { useState } from 'react';
import { 
  FileText, 
  UploadCloud, 
  Sparkles, 
  AlertCircle, 
  BookCheck, 
  ShieldCheck, 
  ArrowLeft,
  Flame
} from 'lucide-react';
import { TextChecker } from './TextChecker';
import { FileUploader } from './FileUploader';
import { AnalysisTable } from './AnalysisTable';
import { ComparisonView } from './ComparisonView';
import type { UserProfile, AnalysisResult, UsageStats } from '../types';
import { checkNepaliOrthography } from '../services/orthographyService';

interface DashboardProps {
  user: UserProfile;
  usage: UsageStats;
  onUsageUpdate: () => void;
  onOpenPrivacy: () => void;
}

export const Dashboard: React.FC<DashboardProps> = ({
  user,
  usage,
  onUsageUpdate,
  onOpenPrivacy
}) => {
  const [activeTab, setActiveTab] = useState<'text' | 'file'>('file');
  const [isLoading, setIsLoading] = useState(false);
  const [currentStep, setCurrentStep] = useState<string>('तपाईंको सम्पूर्ण document पढेर शुद्धाशुद्धि जाँच हुँदैछ...');
  const [analysisResult, setAnalysisResult] = useState<AnalysisResult | null>(null);
  const [viewState, setViewState] = useState<'input' | 'table' | 'comparison'>('input');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const isLimitReached = usage.remaining <= 0;

  const handleStartAnalysis = async (
    text: string, 
    fileName?: string, 
    fileType?: 'text' | 'docx'
  ) => {
    setErrorMessage(null);
    setIsLoading(true);
    setCurrentStep('तपाईंको सम्पूर्ण document पढेर शुद्धाशुद्धि जाँच हुँदैछ...');

    try {
      const stepTimer1 = setTimeout(() => setCurrentStep('मानक नेपाली व्याकरण र प्रज्ञा-प्रतिष्ठान नियमहरूसँग मिलान गरिँदैछ...'), 1500);
      const stepTimer2 = setTimeout(() => setCurrentStep('ह्रस्व-दीर्घ, वर्णविन्यास तथा शुद्ध रूप विश्लेषण गरिँदैछ...'), 3500);

      const result = await checkNepaliOrthography(text, user.uid, fileName, fileType);
      
      clearTimeout(stepTimer1);
      clearTimeout(stepTimer2);

      setAnalysisResult(result);
      setViewState('table');
      onUsageUpdate();
    } catch (err: any) {
      setErrorMessage(err.message || 'सामग्री जाँच्दा समस्या आयो। कृपया पुनः प्रयास गर्नुहोस्।');
    } finally {
      setIsLoading(false);
    }
  };

  const handleReset = () => {
    setAnalysisResult(null);
    setViewState('input');
    setErrorMessage(null);
  };

  return (
    <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6 font-['Mukta',sans-serif]">
      
      {/* Usage Limit Exceeded Warning */}
      {isLimitReached && (
        <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 text-amber-900 flex items-start gap-3 shadow-xs">
          <AlertCircle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
          <div className="space-y-1">
            <h4 className="font-bold text-sm">
              आजको Free usage limit सकिएको छ। भोलि पुनः प्रयास गर्नुहोस्।
            </h4>
            <p className="text-xs text-amber-800">
              यस प्रोटोटाइप संस्करणमा दैनिक {usage.maxDailyLimit} पटकसम्म निःशुल्क जाँच गर्न सकिन्छ। तपाईंको आजको कोटा पूरा भएको छ।
            </p>
          </div>
        </div>
      )}

      {/* Global Error Banner */}
      {errorMessage && (
        <div className="p-4 rounded-2xl bg-red-50 border border-red-200 text-red-900 flex items-start gap-3 shadow-xs">
          <AlertCircle className="w-5 h-5 text-red-600 shrink-0 mt-0.5" />
          <div className="space-y-1">
            <h4 className="font-bold text-sm">त्रुटि सन्देश:</h4>
            <p className="text-xs text-red-800">{errorMessage}</p>
          </div>
        </div>
      )}

      {/* VIEW STATE 1: INPUT MODE (Text or File) */}
      {viewState === 'input' && (
        <div className="space-y-6">
          
          {/* Hero Banner / Instructions */}
          <div className="bg-slate-900 text-white rounded-2xl p-6 sm:p-8 shadow-sm relative overflow-hidden border border-slate-800">
            <div className="relative z-10 max-w-3xl space-y-3">
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-indigo-500/20 border border-indigo-400/30 text-indigo-200 text-xs font-semibold">
                <BookCheck className="w-3.5 h-3.5" />
                <span>नेपाल प्रज्ञा-प्रतिष्ठान एवं बृहत् नेपाली शब्दकोशका मानक नियममा आधारित</span>
              </div>
              <h2 className="text-xl sm:text-2xl lg:text-3xl font-extrabold tracking-tight text-white leading-tight">
                नेपाली भाषाको शुद्ध लेखन, वर्णविन्यास तथा व्याकरण जाँच
              </h2>
              <p className="text-xs sm:text-sm text-slate-300 leading-relaxed max-w-2xl">
                ह्रस्व-दीर्घ, श/ष/स, ब/व, पदयोग-पदवियोग तथा व्याकरणिक त्रुटिहरू पहिचान गर्नुहोस्। AI ले मूल सामग्रीको अर्थ वा शैली परिवर्तन नगरी केवल अशुद्धि पहिचान र शुद्ध रूप तयार गर्दछ।
              </p>
            </div>
            
            {/* Subtle background glow */}
            <div className="absolute -right-10 -bottom-10 w-72 h-72 bg-indigo-500/15 rounded-full blur-3xl pointer-events-none" />
          </div>

          {/* Mode Switcher Tabs */}
          <div className="flex flex-wrap items-center gap-2 border-b border-slate-200 pb-3">
            <button
              onClick={() => setActiveTab('file')}
              disabled={isLoading}
              className={`px-4 py-2.5 rounded-xl font-bold text-xs sm:text-sm flex items-center gap-2 transition cursor-pointer ${
                activeTab === 'file'
                  ? 'bg-indigo-600 text-white shadow-sm shadow-indigo-200'
                  : 'bg-white text-slate-600 hover:text-slate-900 border border-slate-200 hover:bg-slate-50'
              }`}
            >
              <UploadCloud className="w-4 h-4" />
              <span>Word (.docx) कागजात अपलोड</span>
            </button>

            <button
              onClick={() => setActiveTab('text')}
              disabled={isLoading}
              className={`px-4 py-2.5 rounded-xl font-bold text-xs sm:text-sm flex items-center gap-2 transition cursor-pointer ${
                activeTab === 'text'
                  ? 'bg-indigo-600 text-white shadow-sm shadow-indigo-200'
                  : 'bg-white text-slate-600 hover:text-slate-900 border border-slate-200 hover:bg-slate-50'
              }`}
            >
              <FileText className="w-4 h-4" />
              <span>सिधै सामग्री लेख्नुहोस् वा टाँस्नुहोस्</span>
            </button>
          </div>

          {/* Active Input Panel */}
          {activeTab === 'file' ? (
            <FileUploader
              onAnalyze={(text, name, type) => handleStartAnalysis(text, name, type)}
              isLoading={isLoading}
              disabled={isLimitReached}
            />
          ) : (
            <TextChecker
              onAnalyze={(text) => handleStartAnalysis(text, undefined, 'text')}
              isLoading={isLoading}
              disabled={isLimitReached}
            />
          )}

          {/* Privacy Footnote banner */}
          <div className="p-4 rounded-xl bg-amber-50/80 border border-amber-200/80 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs text-amber-900">
            <div className="flex items-center gap-2.5">
              <ShieldCheck className="w-4 h-4 text-amber-700 shrink-0" />
              <span className="leading-relaxed">
                “तपाईंले upload गर्नुभएको सामग्री शुद्धाशुद्धि जाँचका लागि मात्र process गरिन्छ। अनावश्यक रूपमा स्थायी रूपमा संग्रह नगर्ने गरी प्रणाली तयार गरिएको छ।”
              </span>
            </div>
            <button
              onClick={onOpenPrivacy}
              className="text-amber-950 hover:underline font-bold shrink-0 self-end sm:self-center cursor-pointer"
            >
              थप विवरण
            </button>
          </div>

        </div>
      )}

      {/* LOADING STATE MODAL OVERLAY */}
      {isLoading && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl p-8 max-w-md w-full shadow-2xl border border-slate-100 text-center space-y-5">
            <div className="relative w-16 h-16 mx-auto">
              <div className="w-16 h-16 border-4 border-indigo-100 border-t-indigo-600 rounded-full animate-spin" />
              <Sparkles className="w-6 h-6 text-indigo-600 absolute inset-0 m-auto animate-pulse" />
            </div>

            <div className="space-y-2">
              <h3 className="text-base sm:text-lg font-bold text-slate-900">
                सामग्री जाँच हुँदैछ...
              </h3>
              <p className="text-xs sm:text-sm text-slate-600 leading-relaxed px-2 font-medium">
                {currentStep}
              </p>
            </div>

            <div className="w-full bg-slate-100 h-2 rounded-full overflow-hidden">
              <div className="bg-gradient-to-r from-indigo-500 to-indigo-700 h-full rounded-full animate-pulse w-4/5" />
            </div>

            <p className="text-[11px] text-slate-400">
              कृपया यो विन्डो बन्द नगर्नुहोस्
            </p>
          </div>
        </div>
      )}

      {/* VIEW STATE 2: ANALYSIS TABLE */}
      {viewState === 'table' && analysisResult && (
        <div className="space-y-6">
          <div className="flex justify-between items-center">
            <button
              onClick={handleReset}
              className="text-xs font-bold text-slate-700 hover:text-indigo-600 bg-white border border-slate-200 hover:border-indigo-200 px-4 py-2 rounded-xl transition cursor-pointer flex items-center gap-1.5 shadow-xs"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>अर्को सामग्री जाँच्नुहोस्</span>
            </button>
          </div>

          <AnalysisTable
            result={analysisResult}
            onGenerateCorrectedView={() => setViewState('comparison')}
          />
        </div>
      )}

      {/* VIEW STATE 3: COMPARISON VIEW */}
      {viewState === 'comparison' && analysisResult && (
        <ComparisonView
          result={analysisResult}
          onBackToTable={() => setViewState('table')}
          onNewAnalysis={handleReset}
        />
      )}

    </main>
  );
};

