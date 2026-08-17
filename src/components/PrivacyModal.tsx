import React from 'react';
import { ShieldCheck, X, Lock, Trash2, UserCheck } from 'lucide-react';

interface PrivacyModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const PrivacyModal: React.FC<PrivacyModalProps> = ({ isOpen, onClose }) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-fade-in">
      <div className="bg-white rounded-2xl max-w-lg w-full border border-slate-200 shadow-2xl overflow-hidden">
        
        {/* Header */}
        <div className="px-6 py-4 bg-slate-900 text-white flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <ShieldCheck className="w-5 h-5 text-indigo-400" />
            <h3 className="text-sm sm:text-base font-bold">
              डेटा गोपनीयता तथा सुरक्षा नीति (Privacy Policy)
            </h3>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="p-6 space-y-5 text-xs sm:text-sm text-slate-700 leading-relaxed font-['Mukta',sans-serif]">
          
          {/* Main required quote highlight banner */}
          <div className="p-4 rounded-xl bg-indigo-50 border border-indigo-100 text-indigo-950 font-semibold space-y-1">
            <p className="text-indigo-800 font-bold text-xs">
              हाम्रो प्रतिबद्धता:
            </p>
            <p className="text-indigo-950 text-xs sm:text-sm leading-relaxed">
              “तपाईंले upload गर्नुभएको सामग्री शुद्धाशुद्धि जाँचका लागि मात्र process गरिन्छ। अनावश्यक रूपमा स्थायी रूपमा संग्रह नगर्ने गरी प्रणाली तयार गरिएको छ।”
            </p>
          </div>

          <div className="space-y-3">
            <div className="flex items-start gap-3">
              <div className="w-7 h-7 rounded-lg bg-slate-100 text-indigo-600 flex items-center justify-center shrink-0 mt-0.5">
                <Trash2 className="w-3.5 h-3.5" />
              </div>
              <div>
                <strong className="block text-slate-900 font-bold text-xs">अस्थायी मेमोरी प्रोसेसिङ (Temporary In-Memory):</strong>
                <span className="text-slate-600 text-xs">Pawan's AI Agent मा अपलोड गरिएका Word (.docx) कागजातहरू सर्भरको मेमोरीमा मात्र पढिन्छ र शुद्धाशुद्धि विश्लेषण सम्पन्न हुनासाथ स्वतः मेटाइन्छ। कुनै पनि कागजात सर्भरको डिस्कमा स्थायी भण्डारण गरिँदैन।</span>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <div className="w-7 h-7 rounded-lg bg-slate-100 text-indigo-600 flex items-center justify-center shrink-0 mt-0.5">
                <UserCheck className="w-3.5 h-3.5" />
              </div>
              <div>
                <strong className="block text-slate-900 font-bold text-xs">प्रयोगकर्ता अलगाव (User Isolation):</strong>
                <span className="text-slate-600 text-xs">प्रत्येक लगइन प्रयोगकर्ताको दैनिक कोटा तथा डेटा केवल उनीहरूकै लागि मात्र सीमित रहन्छ। अन्य प्रयोगकर्ताले तपाईंको कागजात वा नतिजा हेर्न सक्ने छैनन्।</span>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <div className="w-7 h-7 rounded-lg bg-slate-100 text-indigo-600 flex items-center justify-center shrink-0 mt-0.5">
                <Lock className="w-3.5 h-3.5" />
              </div>
              <div>
                <strong className="block text-slate-900 font-bold text-xs">सुरक्षित AI सञ्चार:</strong>
                <span className="text-slate-600 text-xs">AI सञ्चार केवल सुरक्षित ब्याकएन्डबाट मात्र हुन्छ। कुनै पनि गोप्य API Key ब्राउजरमा सार्वजनिक हुँदैन।</span>
              </div>
            </div>
          </div>

        </div>

        {/* Footer */}
        <div className="px-6 py-4 bg-slate-50 border-t border-slate-100 flex justify-end">
          <button
            onClick={onClose}
            className="px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-semibold text-xs transition cursor-pointer"
          >
            बुझेँ, बन्द गर्नुहोस्
          </button>
        </div>

      </div>
    </div>
  );
};
