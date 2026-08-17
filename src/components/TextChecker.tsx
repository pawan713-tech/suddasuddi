import React, { useState } from 'react';
import { 
  FileText, 
  Sparkles, 
  Trash2, 
  ArrowRight, 
  AlertCircle,
  CheckCircle2
} from 'lucide-react';
import { SAMPLE_NEPALI_TEXTS, MAX_CHAR_LIMIT } from '../services/orthographyService';

interface TextCheckerProps {
  onAnalyze: (text: string) => void;
  isLoading: boolean;
  disabled?: boolean;
}

export const TextChecker: React.FC<TextCheckerProps> = ({
  onAnalyze,
  isLoading,
  disabled
}) => {
  const [text, setText] = useState('');
  const [validationError, setValidationError] = useState<string | null>(null);

  const characterCount = text.length;
  const wordCount = text.trim() ? text.trim().split(/\s+/).length : 0;
  const isOverLimit = characterCount > MAX_CHAR_LIMIT;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setValidationError(null);

    if (!text.trim()) {
      setValidationError('कृपया शुद्धाशुद्धि जाँच गर्नका लागि केही नेपाली शब्द वा वाक्यहरू प्रविष्ट गर्नुहोस्।');
      return;
    }

    if (characterCount > MAX_CHAR_LIMIT) {
      setValidationError('यो document निर्धारित Free Demo limit भन्दा ठूलो छ। कृपया document छोटो बनाएर पुनः प्रयास गर्नुहोस्। (अधिकतम ३०,००० characters)');
      return;
    }

    onAnalyze(text.trim());
  };

  const handleSelectSample = (sampleText: string) => {
    setText(sampleText);
    setValidationError(null);
  };

  const handleClear = () => {
    setText('');
    setValidationError(null);
  };

  return (
    <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 sm:p-6 font-['Mukta',sans-serif]">
      
      {/* Header with Title and Presets */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 mb-4 border-b border-slate-100">
        <div>
          <h3 className="text-sm sm:text-base font-bold text-slate-900 flex items-center gap-2">
            <FileText className="w-4 h-4 text-indigo-600" />
            नेपाली सामग्री सिधै यहाँ राख्नुहोस्
          </h3>
          <p className="text-xs text-slate-500 mt-0.5">
            नेपाली लेख, समाचार, प्रशासनिक सूचना वा टिप्पणी यहाँ paste गरी सम्पूर्ण रूपमा जाँच गर्न सक्नुहुन्छ।
          </p>
        </div>

        {/* Sample Presets Dropdown */}
        <div className="flex items-center gap-2">
          <span className="text-xs text-slate-400 font-bold uppercase tracking-wider hidden md:inline">
            द्रुत परीक्षण:
          </span>
          <div className="relative inline-block text-left">
            <select
              onChange={(e) => {
                if (e.target.value) {
                  const sample = SAMPLE_NEPALI_TEXTS.find((s) => s.title === e.target.value);
                  if (sample) handleSelectSample(sample.text);
                }
              }}
              value=""
              disabled={isLoading}
              className="text-xs bg-slate-50 border border-slate-200 rounded-xl px-3 py-1.5 text-slate-700 font-medium hover:bg-slate-100 transition cursor-pointer"
            >
              <option value="" disabled>
                नमूना पाठ छान्नुहोस्...
              </option>
              {SAMPLE_NEPALI_TEXTS.map((s, idx) => (
                <option key={idx} value={s.title}>
                  {s.title}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Validation Error Message */}
      {validationError && (
        <div className="mb-4 p-3.5 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs font-medium flex items-start gap-2.5">
          <AlertCircle className="w-4 h-4 text-red-500 shrink-0 mt-0.5" />
          <span>{validationError}</span>
        </div>
      )}

      {/* Form */}
      <form onSubmit={handleSubmit} className="space-y-4">
        
        {/* Main Textarea */}
        <div className="relative">
          <textarea
            value={text}
            onChange={(e) => {
              setText(e.target.value);
              if (validationError) setValidationError(null);
            }}
            disabled={isLoading || disabled}
            rows={10}
            placeholder="यहाँ नेपालीमा लेखिएको पाठ Type वा Paste गर्नुहोस्... (उदाहरण: नेपाल सरकारले नयाँ निती सार्वजनिक गरेकोछ। शिक्षा मन्त्रालयले सबै बिद्यालयहरुमा नयाँ पाठ्यपुस्तक लागु गरेको छ।)"
            className={`w-full p-4 sm:p-5 text-sm sm:text-base leading-relaxed text-slate-900 placeholder:text-slate-400 bg-slate-50/50 hover:bg-slate-50 focus:bg-white border rounded-xl focus:ring-2 focus:ring-indigo-500 transition font-['Mukta',sans-serif] resize-y ${
              isOverLimit ? 'border-red-400 focus:ring-red-500' : 'border-slate-200 focus:border-indigo-500'
            }`}
          />

          {/* Quick Clear Floating Button */}
          {text && !isLoading && (
            <button
              type="button"
              onClick={handleClear}
              className="absolute top-3 right-3 p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition cursor-pointer"
              title="सबै मेटाउनुहोस्"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          )}
        </div>

        {/* Stats & Action Toolbar */}
        <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-2">
          
          {/* Word & Character Count */}
          <div className="flex items-center gap-3 text-xs font-medium self-start sm:self-center">
            <span className="text-slate-600">
              कुल शब्द: <strong className="text-slate-800">{wordCount.toLocaleString('ne-NP')}</strong>
            </span>
            <span className="text-slate-300">•</span>
            <span className={isOverLimit ? 'text-red-600 font-bold' : 'text-slate-600'}>
              कुल अक्षर: <strong className={isOverLimit ? 'text-red-600' : 'text-slate-800'}>{characterCount.toLocaleString('ne-NP')}</strong> / ३०,०००
            </span>
          </div>

          {/* Submit Button */}
          <button
            type="submit"
            disabled={isLoading || disabled || !text.trim() || isOverLimit}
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
                <span>शुद्धाशुद्धि जाँच गर्नुहोस्</span>
                <ArrowRight className="w-4 h-4" />
              </>
            )}
          </button>

        </div>

      </form>

    </div>
  );
};

