import React, { useState } from 'react';
import { 
  Lock, 
  Mail, 
  Eye, 
  EyeOff, 
  ArrowRight, 
  AlertCircle, 
  ShieldCheck,
  BookOpen,
  UserPlus,
  LogIn,
  Sparkles
} from 'lucide-react';
import { 
  loginWithEmailPassword, 
  registerWithEmailPassword,
  isFirebaseConfigured 
} from '../firebase/config';
import type { UserProfile } from '../types';

interface LoginProps {
  onLoginSuccess: (user: UserProfile) => void;
}

// Nepali dictionary vocabulary items with distinct positioning, font sizes, rotations, and clean readability
const DICTIONARY_SCATTERED_WORDS = [
  { text: 'शुद्ध', top: '7%', left: '4%', size: 'text-2xl sm:text-3xl font-extrabold', rotate: '-rotate-12', opacity: 'opacity-70' },
  { text: 'अशुद्ध', top: '15%', left: '16%', size: 'text-lg sm:text-xl font-bold', rotate: 'rotate-6', opacity: 'opacity-65' },
  { text: 'शब्द', top: '26%', left: '6%', size: 'text-3xl sm:text-4xl font-black', rotate: '-rotate-6', opacity: 'opacity-75' },
  { text: 'वाक्य', top: '40%', left: '12%', size: 'text-xl sm:text-2xl font-bold', rotate: 'rotate-12', opacity: 'opacity-70' },
  { text: 'भाषा', top: '54%', left: '5%', size: 'text-3xl sm:text-4xl font-extrabold', rotate: '-rotate-12', opacity: 'opacity-75' },
  { text: 'व्याकरण', top: '68%', left: '14%', size: 'text-2xl sm:text-3xl font-bold', rotate: 'rotate-6', opacity: 'opacity-70' },
  { text: 'वर्णविन्यास', top: '82%', left: '7%', size: 'text-xl sm:text-2xl font-black', rotate: '-rotate-3', opacity: 'opacity-75' },
  
  { text: 'नेपाली', top: '6%', right: '8%', size: 'text-3xl sm:text-4xl font-black', rotate: 'rotate-12', opacity: 'opacity-75' },
  { text: 'शब्दकोश', top: '18%', right: '18%', size: 'text-2xl sm:text-3xl font-bold', rotate: '-rotate-6', opacity: 'opacity-70' },
  { text: 'लेखन', top: '30%', right: '6%', size: 'text-xl sm:text-2xl font-bold', rotate: 'rotate-6', opacity: 'opacity-70' },
  { text: 'साहित्य', top: '44%', right: '15%', size: 'text-2xl sm:text-3xl font-extrabold', rotate: '-rotate-12', opacity: 'opacity-75' },
  { text: 'अक्षर', top: '58%', right: '8%', size: 'text-3xl sm:text-4xl font-black', rotate: 'rotate-12', opacity: 'opacity-75' },
  { text: 'अर्थ', top: '72%', right: '18%', size: 'text-xl sm:text-2xl font-bold', rotate: '-rotate-6', opacity: 'opacity-65' },
  { text: 'सही', top: '85%', right: '10%', size: 'text-2xl sm:text-3xl font-extrabold', rotate: 'rotate-6', opacity: 'opacity-70' },

  { text: 'शुद्धता', top: '5%', left: '42%', size: 'text-xl sm:text-2xl font-bold', rotate: '-rotate-3', opacity: 'opacity-65' },
  { text: 'मात्रा', top: '92%', left: '30%', size: 'text-lg sm:text-xl font-medium', rotate: 'rotate-12', opacity: 'opacity-60' },
  { text: 'हिज्जे', top: '91%', right: '34%', size: 'text-xl sm:text-2xl font-bold', rotate: '-rotate-6', opacity: 'opacity-65' },
  { text: 'वर्ण', top: '48%', left: '26%', size: 'text-lg sm:text-xl font-bold', rotate: 'rotate-6', opacity: 'opacity-55' },
  { text: 'अनुच्छेद', top: '52%', right: '28%', size: 'text-lg sm:text-xl font-bold', rotate: '-rotate-12', opacity: 'opacity-55' },
  { text: 'प्रयोग', top: '34%', right: '38%', size: 'text-base sm:text-lg font-medium', rotate: 'rotate-3', opacity: 'opacity-50' },

  // Subtle background Devanagari dictionary definitions
  { text: 'तत्सम • तद्भव • आगन्तुक', top: '2%', right: '28%', size: 'text-xs sm:text-sm font-semibold tracking-wider', rotate: 'rotate-0', opacity: 'opacity-60' },
  { text: 'ह्रस्व-दीर्घ • पदयोग • पदवियोग', top: '96%', left: '38%', size: 'text-xs sm:text-sm font-semibold tracking-wider', rotate: 'rotate-0', opacity: 'opacity-60' }
];

export const Login: React.FC<LoginProps> = ({ onLoginSuccess }) => {
  const [authMode, setAuthMode] = useState<'login' | 'register'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const isConfigured = isFirebaseConfigured();

  const handleGuestLogin = () => {
    const guestUser: UserProfile = {
      uid: 'guest_' + Math.random().toString(36).substring(2, 9),
      email: 'guest.demo@suddhasuddi.com'
    };
    onLoginSuccess(guestUser);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!isConfigured) {
      setError('Firebase configuration उपलब्ध छैन। तपाईं सिधै "अतिथि लगइन" प्रयोग गर्न सक्नुहुन्छ।');
      return;
    }

    if (!email.trim()) {
      setError('कृपया आफ्नो इमेल ठेगाना प्रविष्ट गर्नुहोस्।');
      return;
    }
    if (!password.trim()) {
      setError('कृपया पासवर्ड प्रविष्ट गर्नुहोस्।');
      return;
    }
    if (authMode === 'register' && password.length < 6) {
      setError('पासवर्ड कम्तीमा ६ अक्षरको हुनुपर्छ।');
      return;
    }

    setLoading(true);
    try {
      if (authMode === 'login') {
        const loggedUser = await loginWithEmailPassword(email, password);
        onLoginSuccess(loggedUser);
      } else {
        const registeredUser = await registerWithEmailPassword(email, password);
        onLoginSuccess(registeredUser);
      }
    } catch (err: any) {
      const errMsg = err?.message || '';
      if (errMsg.includes('user-not-found') || errMsg.includes('wrong-password') || errMsg.includes('invalid-credential')) {
        setError('इमेल वा पासवर्ड मिलेन। यदि तपाईं नयाँ हुनुहुन्छ भने "नयाँ खाता दर्ता" रोज्नुहोस् वा सिधै "अतिथि लगइन" गर्नुहोस्।');
      } else if (errMsg.includes('too-many-requests')) {
        setError('धेरै पटक गलत प्रयास गरियो। कृपया केही समयपछि पुनः प्रयास गर्नुहोस्।');
      } else {
        setError(errMsg || 'प्रमाणीकरण गर्दा समस्या आयो।');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="relative min-h-screen w-full flex flex-col justify-between items-center py-8 px-4 sm:px-6 lg:px-8 bg-slate-950 overflow-hidden font-['Kalimati','Mukta',sans-serif] selection:bg-indigo-500 selection:text-white">
      
      {/* ========================================================
          NEPALI DICTIONARY / DEVANAGARI SCATTERED BACKGROUND CANVAS
          ======================================================== */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none select-none z-0">
        
        {/* Soft Ambient Radial Lights */}
        <div className="absolute -top-40 -left-40 w-[600px] h-[600px] bg-indigo-600/20 rounded-full blur-[140px]" />
        <div className="absolute -bottom-40 -right-40 w-[600px] h-[600px] bg-blue-600/20 rounded-full blur-[150px]" />
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[850px] h-[850px] bg-indigo-950/50 rounded-full blur-[180px]" />

        {/* Dictionary Column Grid Lines & Ruling */}
        <div className="absolute inset-0 bg-[linear-gradient(to_right,#33415518_1px,transparent_1px),linear-gradient(to_bottom,#33415518_1px,transparent_1px)] bg-[size:4rem_4rem] [mask-image:radial-gradient(ellipse_75%_65%_at_50%_50%,#000_80%,transparent_100%)]" />

        {/* Giant Watermark Devanagari Glyphs in the far corners */}
        <div className="absolute -top-10 -left-10 text-indigo-400/[0.05] font-black text-[22vw] leading-none select-none pointer-events-none">
          शब्द
        </div>
        <div className="absolute -bottom-10 -right-10 text-indigo-400/[0.05] font-black text-[22vw] leading-none select-none pointer-events-none">
          शुद्धि
        </div>

        {/* Scattered Dynamic Nepali Dictionary Words with Crisp Soft/Light Colors & Enhanced Visibility */}
        {DICTIONARY_SCATTERED_WORDS.map((item, idx) => (
          <div
            key={idx}
            style={{
              position: 'absolute',
              top: item.top,
              left: (item as any).left,
              right: (item as any).right,
            }}
            className={`${item.size} ${item.rotate} ${item.opacity} text-indigo-100/90 tracking-wide transition-transform filter drop-shadow-[0_1px_2px_rgba(0,0,0,0.4)] select-none`}
          >
            {item.text}
          </div>
        ))}

        {/* Atmospheric Nepali Lexicon Dictionary Snippets */}
        <div className="absolute top-16 left-8 hidden 2xl:block max-w-xs p-4 rounded-2xl bg-white/[0.03] border border-white/[0.08] backdrop-blur-xs text-slate-400/60 text-xs space-y-1.5 shadow-2xl">
          <div className="flex items-center gap-2 text-indigo-300/80 font-bold">
            <BookOpen className="w-4 h-4 text-indigo-400" />
            <span>वर्णविन्यास [वि.]</span>
          </div>
          <p className="text-[11px] leading-relaxed text-slate-300/60">
            अक्षर, मात्रा, ह्रस्व-दीर्घ र शुद्ध वर्तनी मिलाएर लेख्ने नियम तथा मानक पद्धति।
          </p>
        </div>

        <div className="absolute bottom-20 left-10 hidden 2xl:block max-w-xs p-4 rounded-2xl bg-white/[0.03] border border-white/[0.08] backdrop-blur-xs text-slate-400/60 text-xs space-y-1.5 shadow-2xl">
          <div className="flex items-center gap-2 text-indigo-300/80 font-bold">
            <BookOpen className="w-4 h-4 text-indigo-400" />
            <span>ह्रस्व-दीर्घ नियम</span>
          </div>
          <p className="text-[11px] leading-relaxed text-slate-300/60">
            तत्सम, तद्भव र आगन्तुक शब्दहरूमा इकार र उकारको मानक शब्दकोशीय प्रयोग।
          </p>
        </div>

        <div className="absolute top-20 right-10 hidden 2xl:block max-w-xs p-4 rounded-2xl bg-white/[0.03] border border-white/[0.08] backdrop-blur-xs text-slate-400/60 text-xs space-y-1.5 shadow-2xl">
          <div className="flex items-center gap-2 text-indigo-300/80 font-bold">
            <BookOpen className="w-4 h-4 text-indigo-400" />
            <span>पदयोग र पदवियोग</span>
          </div>
          <p className="text-[11px] leading-relaxed text-slate-300/60">
            विभक्ति, प्रत्यय जोड्ने तथा नामयोगी र समस्त शब्दहरूको मानक संरचना।
          </p>
        </div>

        <div className="absolute bottom-20 right-10 hidden 2xl:block max-w-xs p-4 rounded-2xl bg-white/[0.03] border border-white/[0.08] backdrop-blur-xs text-slate-400/60 text-xs space-y-1.5 shadow-2xl">
          <div className="flex items-center gap-2 text-indigo-300/80 font-bold">
            <BookOpen className="w-4 h-4 text-indigo-400" />
            <span>ब/व तथा श/ष/स भेद</span>
          </div>
          <p className="text-[11px] leading-relaxed text-slate-300/60">
            उच्चारण र व्युत्पत्तिका आधारमा मानक नेपाली शब्दकोश अनुरूप शुद्ध रूप।
          </p>
        </div>

        {/* Scattered Subtle Devanagari Letters Grid */}
        <div className="absolute inset-0 flex flex-wrap justify-between items-center opacity-[0.04] text-white text-3xl sm:text-4xl font-extrabold p-8 pointer-events-none leading-loose tracking-widest">
          <span>अ</span> <span>आ</span> <span>इ</span> <span>ई</span> <span>उ</span> <span>ऊ</span> <span>ऋ</span> <span>ए</span>
          <span>ऐ</span> <span>ओ</span> <span>औ</span> <span>क</span> <span>ख</span> <span>ग</span> <span>घ</span> <span>ङ</span>
          <span>च</span> <span>छ</span> <span>ज</span> <span>झ</span> <span>ञ</span> <span>ट</span> <span>ठ</span> <span>ड</span>
          <span>ढ</span> <span>ण</span> <span>त</span> <span>थ</span> <span>द</span> <span>ध</span> <span>न</span> <span>प</span>
          <span>फ</span> <span>ब</span> <span>भ</span> <span>म</span> <span>य</span> <span>र</span> <span>ल</span> <span>व</span>
          <span>श</span> <span>ष</span> <span>स</span> <span>ह</span> <span>क्ष</span> <span>त्र</span> <span>ज्ञ</span>
        </div>

        {/* Subtle translucent dark vignette over background so card stands out crisp */}
        <div className="absolute inset-0 bg-slate-950/40 backdrop-blur-[1.5px]" />

      </div>

      {/* Top Branding Section */}
      <div className="relative z-10 text-center max-w-xl mt-2 sm:mt-6 mb-3">
        
        {/* Namaste Icon Badge */}
        <div className="inline-flex items-center justify-center p-3.5 rounded-2xl bg-gradient-to-b from-indigo-500/25 to-indigo-700/35 border border-indigo-400/40 shadow-2xl backdrop-blur-md mb-3.5 hover:scale-105 transition-transform">
          <span className="text-3xl filter drop-shadow-md select-none">🙏</span>
        </div>

        <h1 className="text-3xl sm:text-4xl font-extrabold text-white tracking-tight drop-shadow-md">
          Pawan's AI Agent
        </h1>
        <p className="mt-2 text-sm sm:text-base text-indigo-200/90 font-medium">
          नेपाली लेखनको शुद्धाशुद्धि जाँच गर्ने AI Portal
        </p>
      </div>

      {/* Main Premium Login Card Container */}
      <div className="relative w-full max-w-md z-10 my-auto">
        
        {/* Missing Firebase Alert */}
        {!isConfigured && (
          <div className="mb-4 p-4 rounded-2xl bg-amber-500/15 border border-amber-400/30 text-amber-200 text-xs backdrop-blur-md space-y-1">
            <div className="flex items-center gap-2 font-bold text-amber-100">
              <AlertCircle className="w-4 h-4 text-amber-400 shrink-0" />
              <span>Firebase configuration उपलब्ध छैन।</span>
            </div>
            <p className="text-amber-200/80 text-[11px] leading-relaxed">
              कृपया Firebase Environment variables मिलाउनुहोस्।
            </p>
          </div>
        )}

        <div className="bg-white/95 backdrop-blur-2xl rounded-3xl shadow-2xl border border-white/30 overflow-hidden ring-1 ring-black/5">
          
          <div className="p-6 sm:p-8">

            {/* Mode Switcher Tabs */}
            <div className="flex rounded-xl bg-slate-100 p-1 mb-5">
              <button
                type="button"
                onClick={() => { setAuthMode('login'); setError(null); }}
                className={`flex-1 py-2 text-xs font-bold rounded-lg transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
                  authMode === 'login'
                    ? 'bg-white text-indigo-700 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <LogIn className="w-3.5 h-3.5" />
                <span>लगइन (Sign In)</span>
              </button>
              <button
                type="button"
                onClick={() => { setAuthMode('register'); setError(null); }}
                className={`flex-1 py-2 text-xs font-bold rounded-lg transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
                  authMode === 'register'
                    ? 'bg-white text-indigo-700 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <UserPlus className="w-3.5 h-3.5" />
                <span>नयाँ दर्ता (Sign Up)</span>
              </button>
            </div>

            {/* Welcome Heading inside Card */}
            <div className="mb-5 text-center sm:text-left">
              <h2 className="text-base sm:text-lg font-bold text-slate-900">
                {authMode === 'login' ? 'आफ्नो खातामा लगइन गर्नुहोस्' : 'नयाँ प्रयोगकर्ता खाता दर्ता गर्नुहोस्'}
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                {authMode === 'login' 
                  ? 'नेपाली शुद्धाशुद्धि पोर्टल प्रयोग गर्न विवरण प्रविष्ट गर्नुहोस्।' 
                  : 'निःशुल्क खाता खोली दैनिक ५० पटकसम्म सेवा प्रयोग गर्नुहोस्।'}
              </p>
            </div>

            {/* Error Banner */}
            {error && (
              <div className="mb-5 p-3.5 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs flex flex-col gap-2">
                <div className="flex items-start gap-2.5">
                  <AlertCircle className="w-4 h-4 text-red-500 shrink-0 mt-0.5" />
                  <span className="leading-relaxed font-medium">{error}</span>
                </div>
                <button
                  type="button"
                  onClick={handleGuestLogin}
                  className="self-start text-[11px] font-bold text-indigo-600 hover:text-indigo-800 underline cursor-pointer pl-6"
                >
                  👉 वा सिधै अतिथि (Guest) रूपमा प्रवेश गर्नुहोस्
                </button>
              </div>
            )}

            {/* Login / Register Form */}
            <form onSubmit={handleSubmit} className="space-y-4">
              
              {/* Email Field */}
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                  इमेल ठेगाना (Email)
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                    <Mail className="w-4 h-4" />
                  </div>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="user@example.com"
                    className="block w-full pl-10 pr-3 py-2.5 text-sm border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 bg-white text-slate-900 placeholder:text-slate-400 transition shadow-xs"
                  />
                </div>
              </div>

              {/* Password Field */}
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                  पासवर्ड (Password)
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                    <Lock className="w-4 h-4" />
                  </div>
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder={authMode === 'register' ? 'कम्तीमा ६ अक्षर' : '••••••••'}
                    className="block w-full pl-10 pr-10 py-2.5 text-sm border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 bg-white text-slate-900 placeholder:text-slate-400 transition shadow-xs"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-slate-400 hover:text-slate-600 focus:outline-hidden cursor-pointer"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              {/* Submit Button */}
              <button
                type="submit"
                disabled={loading}
                className="w-full mt-2 py-2.5 px-4 rounded-xl text-white font-bold text-sm bg-gradient-to-r from-indigo-600 to-indigo-700 hover:from-indigo-500 hover:to-indigo-600 active:scale-[0.99] shadow-lg shadow-indigo-500/25 transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2 cursor-pointer"
              >
                {loading ? (
                  <>
                    <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                    <span>प्रमाणीकरण हुँदैछ...</span>
                  </>
                ) : (
                  <>
                    <span>{authMode === 'login' ? 'लगइन गर्नुहोस्' : 'नयाँ खाता खोल्नुहोस्'}</span>
                    <ArrowRight className="w-4 h-4" />
                  </>
                )}
              </button>

            </form>

            {/* Divider */}
            <div className="relative my-4">
              <div className="absolute inset-0 flex items-center">
                <div className="w-full border-t border-slate-200" />
              </div>
              <div className="relative flex justify-center text-xs">
                <span className="bg-white px-3 text-slate-400 font-medium">वा सिधै</span>
              </div>
            </div>

            {/* Instant Demo / Guest Button */}
            <button
              type="button"
              onClick={handleGuestLogin}
              className="w-full py-2.5 px-4 rounded-xl bg-slate-50 hover:bg-slate-100 border border-slate-200 text-slate-800 font-bold text-xs flex items-center justify-center gap-2 transition active:scale-[0.99] cursor-pointer shadow-2xs"
            >
              <Sparkles className="w-4 h-4 text-indigo-600" />
              <span>अतिथि / डेमो प्रयोगकर्ताको रूपमा तुरुन्त सुरु गर्नुहोस्</span>
            </button>

          </div>
        </div>

        {/* Security Tag */}
        <div className="mt-4 text-center">
          <p className="inline-flex items-center gap-1.5 text-indigo-300/80 text-xs font-medium">
            <ShieldCheck className="w-3.5 h-3.5 text-indigo-400" />
            <span>सुरक्षित Firebase Authentication प्रणाली</span>
          </p>
        </div>

      </div>

      {/* Footer */}
      <footer className="relative z-10 mt-6 text-center text-xs text-slate-400 space-y-1">
        <p className="font-semibold text-slate-300">
          Pawan's AI Agent • © 2026 सबै अधिकार सुरक्षित।
        </p>
        <p className="text-[11px] text-slate-500">
          नेपाल प्रज्ञा-प्रतिष्ठान एवं बृहत् नेपाली शब्दकोशका मानक नियममा आधारित
        </p>
      </footer>

    </div>
  );
};




