import React, { useState } from 'react';
import { 
  CheckCircle2, 
  Search, 
  Sparkles, 
  ArrowRight, 
  Check, 
  Copy,
  BookOpen,
  PieChart
} from 'lucide-react';
import type { AnalysisResult, CorrectionItem } from '../types';
import { copyToClipboard } from '../utils/documentExporter';

interface AnalysisTableProps {
  result: AnalysisResult;
  onGenerateCorrectedView: () => void;
}

export const AnalysisTable: React.FC<AnalysisTableProps> = ({
  result,
  onGenerateCorrectedView
}) => {
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const categories = Object.keys(result.categoriesCount || {});

  const filteredCorrections = result.corrections.filter((item) => {
    const matchesCategory = selectedCategory === 'all' || item.category === selectedCategory;
    const matchesSearch =
      !searchQuery ||
      item.original.toLowerCase().includes(searchQuery.toLowerCase()) ||
      item.corrected.toLowerCase().includes(searchQuery.toLowerCase()) ||
      item.explanation.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesCategory && matchesSearch;
  });

  const handleCopyCorrectionRow = async (item: CorrectionItem) => {
    const text = `${item.original} → ${item.corrected} (${item.category}): ${item.explanation}`;
    await copyToClipboard(text);
    setCopiedId(`row-${item.sn}`);
    setTimeout(() => setCopiedId(null), 1500);
  };

  return (
    <div className="space-y-6">
      
      {/* Summary Statistics Card */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 sm:p-6">
        
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6 pb-5 border-b border-slate-100">
          
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <span className="inline-flex items-center px-2 py-0.5 rounded text-[11px] font-bold bg-indigo-50 text-indigo-700 border border-indigo-100">
                <CheckCircle2 className="w-3 h-3 mr-1" /> विश्लेषण सम्पन्न
              </span>
              {result.fileName && (
                <span className="text-xs text-slate-500 font-medium truncate max-w-xs">
                  फाइल: {result.fileName}
                </span>
              )}
            </div>
            <h3 className="text-lg sm:text-xl font-bold text-slate-900">
              शुद्धाशुद्धि विश्लेषण प्रतिवेदन
            </h3>
            <p className="text-xs text-slate-500">
              नेपाल प्रज्ञा-प्रतिष्ठान एवं मानक नेपाली वर्णविन्यास नियमअनुसार पहिचान गरिएका अशुद्धिहरू।
            </p>
          </div>

          {/* Quick Metrics & CTA */}
          <div className="flex flex-wrap items-center gap-4">
            
            {/* Errors Count */}
            <div className="px-4 py-2 rounded-xl bg-red-50 border border-red-100">
              <span className="block text-[10px] font-bold uppercase tracking-wider text-red-600">कुल अशुद्धि</span>
              <span className="text-2xl font-bold text-red-700">{result.totalErrors}</span>
            </div>

            {/* Estimated Score */}
            <div className="px-4 py-2 rounded-xl bg-green-50 border border-green-100">
              <span className="block text-[10px] font-bold uppercase tracking-wider text-green-700">शुद्धता स्तर</span>
              <span className="text-2xl font-bold text-green-800">{result.accuracyScore}%</span>
            </div>

            {/* CTA Button to jump to Corrected Text view */}
            <button
              onClick={onGenerateCorrectedView}
              className="px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-xs sm:text-sm shadow-md shadow-indigo-100 active:scale-[0.99] transition-all flex items-center gap-2 cursor-pointer ml-auto sm:ml-0"
            >
              <Sparkles className="w-4 h-4 text-indigo-200" />
              <span>शुद्ध रूप तयार गर्नुहोस्</span>
              <ArrowRight className="w-4 h-4" />
            </button>

          </div>

        </div>

        {/* Category Breakdown Chips */}
        {categories.length > 0 && (
          <div className="pt-4">
            <div className="flex items-center gap-1.5 mb-2.5">
              <PieChart className="w-3.5 h-3.5 text-slate-400" />
              <span className="text-xs font-bold text-slate-700">अशुद्धिको प्रकारअनुसार वर्गीकरण:</span>
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => setSelectedCategory('all')}
                className={`px-3 py-1 rounded-lg text-xs font-semibold transition cursor-pointer ${
                  selectedCategory === 'all'
                    ? 'bg-slate-900 text-white shadow-xs'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                सबै ({result.totalErrors})
              </button>
              {categories.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setSelectedCategory(cat)}
                  className={`px-3 py-1 rounded-lg text-xs font-semibold transition cursor-pointer flex items-center gap-1.5 ${
                    selectedCategory === cat
                      ? 'bg-indigo-700 text-white shadow-xs'
                      : 'bg-indigo-50 text-indigo-800 hover:bg-indigo-100 border border-indigo-100'
                  }`}
                >
                  <span>{cat}</span>
                  <span className="text-[10px] px-1.5 py-0.2 rounded-full bg-white/30 text-current font-bold">
                    {result.categoriesCount[cat]}
                  </span>
                </button>
              ))}
            </div>
          </div>
        )}

      </div>

      {/* Main Correction Table Section */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        
        {/* Table Search & Filter Header */}
        <div className="p-4 sm:p-5 border-b border-slate-200 bg-slate-50/50 flex flex-col sm:flex-row items-center justify-between gap-3">
          
          <div className="flex items-center gap-2">
            <BookOpen className="w-4 h-4 text-indigo-600" />
            <h4 className="text-xs font-bold text-slate-600 uppercase tracking-wider">
              पहिचान भएका शुद्धाशुद्धि विवरण तालिका
            </h4>
            <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-indigo-100 text-indigo-700">
              {filteredCorrections.length} फेला परेको
            </span>
          </div>

          {/* Search bar inside table */}
          <div className="relative w-full sm:w-64">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="शब्द वा नियम खोज्नुहोस्..."
              className="w-full pl-8 pr-3 py-1.5 text-xs bg-white border border-slate-200 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 text-slate-800"
            />
          </div>

        </div>

        {/* Table View */}
        {result.corrections.length === 0 ? (
          <div className="p-12 text-center space-y-3">
            <div className="w-12 h-12 rounded-full bg-green-100 text-green-700 flex items-center justify-center mx-auto">
              <CheckCircle2 className="w-6 h-6" />
            </div>
            <p className="text-base font-bold text-slate-800">
              बधाई छ! दिइएको सामग्रीमा कुनै स्पष्ट अशुद्धि भेटिएन।
            </p>
            <p className="text-xs text-slate-500 max-w-md mx-auto">
              तपाईंको सामग्री मानक नेपाली व्याकरण तथा वर्णविन्यासका दृष्टिले शुद्ध देखिएको छ।
            </p>
          </div>
        ) : filteredCorrections.length === 0 ? (
          <div className="p-8 text-center text-xs text-slate-500">
            खोजिएको फिल्टर अनुसार कुनै त्रुटि फेला परेन।
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                  <th className="py-3 px-4 w-14 text-center">क्र.सं.</th>
                  <th className="py-3 px-4 w-40">मूलमा भएको (अशुद्ध)</th>
                  <th className="py-3 px-4 w-40">शुद्ध रूप</th>
                  <th className="py-3 px-4 w-36">प्रकार</th>
                  <th className="py-3 px-4">व्याकरणिक टिप्पणी एवं कारण</th>
                  <th className="py-3 px-3 w-16 text-center">कार्य</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs text-slate-800">
                {filteredCorrections.map((item) => (
                  <tr 
                    key={item.sn} 
                    className="hover:bg-slate-50/80 transition-colors group"
                  >
                    <td className="py-3 px-4 font-bold text-slate-400 text-center">
                      {item.sn}
                    </td>

                    {/* Original Word in Red Strike */}
                    <td className="py-3 px-4 font-medium text-red-500 font-['Mukta',sans-serif] text-sm">
                      <span className="line-through bg-red-50 px-2 py-0.5 rounded border border-red-100">
                        {item.original}
                      </span>
                    </td>

                    {/* Corrected Word in Green */}
                    <td className="py-3 px-4 font-bold text-green-700 font-['Mukta',sans-serif] text-sm">
                      <span className="bg-green-50 px-2 py-0.5 rounded border border-green-200">
                        {item.corrected}
                      </span>
                    </td>

                    {/* Category badge */}
                    <td className="py-3 px-4">
                      <span className="inline-block px-2.5 py-1 rounded-md text-[11px] font-semibold bg-slate-100 text-slate-700 border border-slate-200">
                        {item.category}
                      </span>
                    </td>

                    {/* Grammatical explanation */}
                    <td className="py-3 px-4 text-slate-600 leading-relaxed">
                      <span>{item.explanation}</span>
                      {item.context && (
                        <div className="mt-1 text-[11px] text-slate-400 italic">
                          सन्दर्भ: "{item.context}"
                        </div>
                      )}
                    </td>

                    {/* Copy single correction button */}
                    <td className="py-3 px-3 text-center">
                      <button
                        type="button"
                        onClick={() => handleCopyCorrectionRow(item)}
                        className="p-1.5 text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition cursor-pointer"
                        title="यो शुद्धाशुद्धि प्रतिलिपि गर्नुहोस्"
                      >
                        {copiedId === `row-${item.sn}` ? (
                          <Check className="w-4 h-4 text-green-600" />
                        ) : (
                          <Copy className="w-3.5 h-3.5" />
                        )}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

      </div>

    </div>
  );
};
