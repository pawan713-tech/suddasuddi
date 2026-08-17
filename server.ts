import express from 'express';
import path from 'path';
import multer from 'multer';
import mammoth from 'mammoth';
import { GoogleGenAI, Type } from '@google/genai';
import { createServer as createViteServer } from 'vite';

// Initialize Express
const app = express();
const PORT = Number(process.env.PORT || 3000);
const MAX_DOCUMENT_CHARS = 30000;

// Enable CORS for all incoming requests (crucial for Live multi-domain hosting)
app.use((req, res, next) => {
  res.header('Access-Control-Allow-Origin', '*');
  res.header('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
  res.header('Access-Control-Allow-Headers', 'Origin, X-Requested-With, Content-Type, Accept, Authorization');
  if (req.method === 'OPTIONS') {
    return res.sendStatus(200);
  }
  next();
});

// Body parsers with generous limits for text
app.use(express.json({ limit: '25mb' }));
app.use(express.urlencoded({ extended: true, limit: '25mb' }));

// Health check endpoint (always returns JSON for Live readiness & monitoring)
app.get('/api/health', (req, res) => {
  res.json({
    status: 'ok',
    version: '1.0.0',
    geminiConfigured: Boolean(process.env.GEMINI_API_KEY),
    timestamp: Date.now()
  });
});

// Multer in-memory upload (no permanent file storage on disk for privacy)
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 25 * 1024 * 1024 } // 25MB limit
});

// Lazy-initialized Gemini AI Client
let aiClient: GoogleGenAI | null = null;

function getGeminiClient(): GoogleGenAI | null {
  try {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      return null;
    }
    if (!aiClient) {
      aiClient = new GoogleGenAI({
        apiKey,
        httpOptions: {
          headers: {
            'User-Agent': 'aistudio-build',
          }
        }
      });
    }
    return aiClient;
  } catch (err) {
    console.error('Error initializing Gemini client:', err);
    return null;
  }
}

/**
 * Standard Nepal Academy & Brihat Nepali Shabdakosh Rule-Based Fallback Engine
 * Used as an instant backup whenever models are temporarily under high demand or offline.
 */
interface RuleCorrection {
  original: string;
  replacement: string;
  category: string;
  explanation: string;
}

const NEPALI_STANDARD_RULES: RuleCorrection[] = [
  // ह्रस्व-दीर्घ नियमहरू
  { original: 'निती', replacement: 'नीति', category: 'ह्रस्व-दीर्घ', explanation: 'संस्कृत तत्सम शब्द भएकाले पहिलो ‘नी’ दीर्घ र अन्तिम ‘ति’ ह्रस्व हुनुपर्छ।' },
  { original: 'इत्यादी', replacement: 'इत्यादि', category: 'ह्रस्व-दीर्घ', explanation: 'मानक नेपाली नियमअनुसार ‘इत्यादि’ को अन्त्यको ‘दि’ ह्रस्व लेखिन्छ।' },
  { original: 'आदी', replacement: 'आदि', category: 'ह्रस्व-दीर्घ', explanation: 'संस्कृत तत्सम शब्द भएकाले ‘आदि’ को अन्तिम ‘दि’ ह्रस्व हुन्छ।' },
  { original: 'कानुन', replacement: 'कानून', category: 'ह्रस्व-दीर्घ', explanation: 'मानक शब्दकोशमा ‘कानून’ (दीर्घ नू) मानक रूप हो।' },
  { original: 'लागु', replacement: 'लागू', category: 'ह्रस्व-दीर्घ', explanation: 'मानक शब्दकोशअनुसार ‘लागू’ (दीर्घ गू) मानक हो।' },
  { original: 'लागी', replacement: 'लागि', category: 'ह्रस्व-दीर्घ', explanation: 'नामयोगी ‘लागि’ मा ह्रस्व इकार (गि) लेखिन्छ।' },
  { original: 'मुल्यांकन', replacement: 'मूल्याङ्कन', category: 'ह्रस्व-दीर्घ', explanation: 'तत्सम शब्द ‘मूल्य’ बाट बनेकाले ‘मू’ दीर्घ र ङ/क पञ्चम वर्ण हुन्छ।' },
  { original: 'मुल्याङ्कन', replacement: 'मूल्याङ्कन', category: 'ह्रस्व-दीर्घ', explanation: 'तत्सम शब्द ‘मूल्य’ बाट बनेकाले ‘मू’ दीर्घ हुन्छ।' },
  { original: 'भुमिका', replacement: 'भूमिका', category: 'ह्रस्व-दीर्घ', explanation: 'संस्कृत तत्सम शब्द भएकाले पहिलो ‘भू’ दीर्घ (भूमिका) हुन्छ।' },
  { original: 'प्राचिन', replacement: 'प्राचीन', category: 'ह्रस्व-दीर्घ', explanation: 'तत्सम शब्द भएकाले ‘ची’ दीर्घ (प्राचीन) लेखिन्छ।' },
  { original: 'दिप', replacement: 'दीप', category: 'ह्रस्व-दीर्घ', explanation: 'तत्सम शब्द ‘दीप’ (दीर्घ दी) मानक हो।' },
  { original: 'यध्यपी', replacement: 'यद्यपि', category: 'ह्रस्व-दीर्घ', explanation: 'मानक तत्सम शब्द ‘यद्यपि’ (ह्रस्व पि) हुन्छ।' },
  { original: 'शहिद', replacement: 'सहिद', category: 'ह्रस्व-दीर्घ', explanation: 'मानक नेपाली वर्णविन्यास नियमअनुसार ‘सहिद’ (पातलो स, ह्रस्व हि) लेखिन्छ।' },
  { original: 'शहीद', replacement: 'सहिद', category: 'ह्रस्व-दीर्घ', explanation: 'नेपाल प्रज्ञा-प्रतिष्ठानको नियमअनुसार ‘सहिद’ लेख्नु मानक हो।' },
  { original: 'अधिकारि', replacement: 'अधिकारी', category: 'ह्रस्व-दीर्घ', explanation: 'पुल्लिंगी नामपदको अन्त्यमा दीर्घ ‘री’ हुन्छ।' },
  { original: 'कर्मचारि', replacement: 'कर्मचारी', category: 'ह्रस्व-दीर्घ', explanation: 'नामपदको अन्त्यमा दीर्घ ‘री’ हुनुपर्छ।' },
  { original: 'बिद्यार्थि', replacement: 'विद्यार्थी', category: 'ह्रस्व-दीर्घ', explanation: 'तत्सम शब्दमा ‘वि’ र अन्त्यमा दीर्घ ‘र्थी’ लेखिन्छ।' },
  { original: 'विद्यार्थि', replacement: 'विद्यार्थी', category: 'ह्रस्व-दीर्घ', explanation: 'नामपदको अन्त्यमा दीर्घ ‘र्थी’ हुन्छ।' },
  { original: 'रास्ट्रिय', replacement: 'राष्ट्रिय', category: 'ह्रस्व-दीर्घ', explanation: 'संस्कृत तत्सम शब्दमा मूर्धन्य ‘ष्ट्रि’ (राष्ट्रिय) हुन्छ।' },
  { original: 'रास्ट्रीय', replacement: 'राष्ट्रिय', category: 'ह्रस्व-दीर्घ', explanation: 'तत्सम शब्दमा ‘राष्ट्रिय’ (ह्रस्व य) मानक हो।' },
  { original: 'सिमा', replacement: 'सीमा', category: 'ह्रस्व-दीर्घ', explanation: 'तत्सम शब्द भएकाले ‘सी’ दीर्घ (सीमा) हुन्छ।' },

  // ब र व भेद नियमहरू
  { original: 'बिद्यालय', replacement: 'विद्यालय', category: 'ब-व', explanation: 'संस्कृत तत्सम शब्द भएकाले पेट नकाटिएको ‘वि’ (विद्यालय) लेख्नुपर्छ।' },
  { original: 'बिद्यार्थी', replacement: 'विद्यार्थी', category: 'ब-व', explanation: 'तत्सम शब्द ‘विद्यार्थी’ (पेट नकाटिएको वि) लेखिन्छ।' },
  { original: 'बिकाश', replacement: 'विकास', category: 'ब-व', explanation: 'संस्कृत तत्सम शब्द भएकाले ‘वि’ र अन्त्यमा पातलो ‘स’ (विकास) लेखिन्छ।' },
  { original: 'बिकास', replacement: 'विकास', category: 'ब-व', explanation: 'तत्सम शब्द भएकाले पेट नकाटिएको ‘वि’ (विकास) लेख्नुपर्छ।' },
  { original: 'बिस्तृत', replacement: 'विस्तृत', category: 'ब-व', explanation: 'तत्सम शब्द भएकाले ‘विस्तृत’ (पेट नकाटिएको वि) हुन्छ।' },
  { original: 'प्रबिधि', replacement: 'प्रविधि', category: 'ब-व', explanation: 'तत्सम शब्दमा ‘वि’ (प्रविधि) लेख्नुपर्छ।' },
  { original: 'प्राविधिकि', replacement: 'प्राविधिक', category: 'ब-व', explanation: 'मानक रूप ‘प्राविधिक’ हो।' },
  { original: 'वातावरणिय', replacement: 'वातावरणीय', category: 'ह्रस्व-दीर्घ', explanation: 'प्रत्यय ‘ईय’ दीर्घ हुने हुनाले ‘वातावरणीय’ हुन्छ।' },
  { original: 'ब्यवस्था', replacement: 'व्यवस्था', category: 'ब-व', explanation: 'तत्सम शब्द भएकाले ‘व्य’ (व्यवस्था) लेखिन्छ।' },
  { original: 'ब्यक्ति', replacement: 'व्यक्ति', category: 'ब-व', explanation: 'तत्सम शब्द भएकाले पेट नकाटिएको ‘व्य’ (व्यक्ति) हुन्छ।' },
  { original: 'ब्यवहार', replacement: 'व्यवहार', category: 'ब-व', explanation: 'तत्सम शब्द भएकाले ‘व्यवहार’ लेखिन्छ।' },
  { original: 'ब्यापार', replacement: 'व्यापार', category: 'ब-व', explanation: 'तत्सम शब्दमा ‘व्यापार’ (पेट नकाटिएको व) हुन्छ।' },
  { original: 'बिवरण', replacement: 'विवरण', category: 'ब-व', explanation: 'तत्सम शब्द भएकाले दुवै ‘व’ (विवरण) लेखिन्छ।' },
  { original: 'वन्द', replacement: 'बन्द', category: 'ब-व', explanation: 'तद्भव/आगन्तुक शब्दमा पेट काटिएको ‘ब’ (बन्द) लेखिन्छ।' },
  { original: 'वाटो', replacement: 'बाटो', category: 'ब-व', explanation: 'तद्भव शब्द भएकाले पेट काटिएको ‘ब’ (बाटो) लेखिन्छ।' },
  { original: 'वावु', replacement: 'बाबु', category: 'ब-व', explanation: 'तद्भव शब्दमा ‘बाबु’ (पेट काटिएको ब) लेखिन्छ।' },
  { original: 'वाख्रा', replacement: 'बाख्रा', category: 'ब-व', explanation: 'तद्भव शब्दमा ‘बाख्रा’ हुन्छ।' },
  { original: 'विहान', replacement: 'बिहान', category: 'ब-व', explanation: 'तद्भव शब्द भएकाले ‘बिहान’ (पेट काटिएको ब) लेखिन्छ।' },

  // श, ष, स भेद नियमहरू
  { original: 'देस', replacement: 'देश', category: 'श-ष-स', explanation: 'तत्सम शब्द भएकाले मोटो ‘श’ (देश) लेखिन्छ।' },
  { original: 'सुशाषन', replacement: 'सुशासन', category: 'श-ष-स', explanation: 'तत्सम शब्द भएकाले ‘शासन’ (मोटो श र पातलो स) लेखिन्छ।' },
  { original: 'साशन', replacement: 'शासन', category: 'श-ष-स', explanation: 'तत्सम शब्द भएकाले मोटो ‘श’ (शासन) लेख्नुपर्छ।' },
  { original: 'विशेश', replacement: 'विशेष', category: 'श-ष-स', explanation: 'तत्सम शब्दमा पहिलो मोटो ‘शे’ र अन्त्यमा पेट काटिएको ‘ष’ (विशेष) हुन्छ।' },
  { original: 'बिशेष', replacement: 'विशेष', category: 'ब-व', explanation: 'तत्सम शब्द भएकाले ‘वि’ र ‘विशेष’ लेखिन्छ।' },
  { original: 'प्रकास', replacement: 'प्रकाश', category: 'श-ष-स', explanation: 'तत्सम शब्द भएकाले मोटो ‘श’ (प्रकाश) लेख्नुपर्छ।' },
  { original: 'सन्देस', replacement: 'सन्देश', category: 'श-ष-स', explanation: 'तत्सम शब्द भएकाले मोटो ‘श’ (सन्देश) लेखिन्छ।' },
  { original: 'सस्था', replacement: 'संस्था', category: 'श-ष-स', explanation: 'मानक तत्सम शब्द ‘संस्था’ (शिरविन्दु सहित) हो।' },
  { original: 'सविधान', replacement: 'संविधान', category: 'श-ष-स', explanation: 'मानक तत्सम शब्द ‘संविधान’ (शिरविन्दु सहित) हो।' },
  { original: 'संम्विधान', replacement: 'संविधान', category: 'श-ष-स', explanation: 'मानक तत्सम शब्द ‘संविधान’ हो।' },
  { original: 'संबैधानिक', replacement: 'संवैधानिक', category: 'ब-व', explanation: 'मानक रूप ‘संवैधानिक’ (पेट नकाटिएको व) हो।' },
  { original: 'सस्कृति', replacement: 'संस्कृति', category: 'श-ष-स', explanation: 'मानक तत्सम शब्द ‘संस्कृति’ (शिरविन्दु सहित) हो।' },
  { original: 'भासा', replacement: 'भाषा', category: 'श-ष-स', explanation: 'तत्सम शब्द भएकाले पेट काटिएको ‘ष’ (भाषा) लेखिन्छ।' },
  { original: 'मानिश', replacement: 'मानिस', category: 'श-ष-स', explanation: 'नेपाली तद्भव शब्द भएकाले पातलो ‘स’ (मानिस) लेखिन्छ।' },

  // ऋ र रि भेद तथा पञ्चम वर्ण
  { original: 'रिषीमुनि', replacement: 'ऋषिमुनि', category: 'ऋ-रि', explanation: 'तत्सम ‘ऋषि’ र ‘मुनि’ (ऋषिमुनि) लेखिन्छ।' },
  { original: 'रिषी', replacement: 'ऋषि', category: 'ऋ-रि', explanation: 'तत्सम शब्दमा ‘ऋ’ र पेट काटिएको ‘षि’ (ऋषि) लेखिन्छ।' },
  { original: 'रिन', replacement: 'ऋण', category: 'ऋ-रि', explanation: 'तत्सम शब्दमा ‘ऋ’ र वाण ‘ण’ (ऋण) लेखिन्छ।' },
  { original: 'ऋन', replacement: 'ऋण', category: 'ऋ-रि', explanation: 'तत्सम शब्दमा वाण ‘ण’ (ऋण) लेखिन्छ।' },
  { original: 'सम्पुर्ण', replacement: 'सम्पूर्ण', category: 'पञ्चम वर्ण', explanation: 'तत्सम शब्द भएकाले वाण ‘र्ण’ र दीर्घ ‘पू’ (सम्पूर्ण) लेखिन्छ।' },
  { original: 'पुर्ण', replacement: 'पूर्ण', category: 'ह्रस्व-दीर्घ', explanation: 'तत्सम शब्द भएकाले दीर्घ ‘पू’ र वाण ‘र्ण’ (पूर्ण) लेखिन्छ।' },
  { original: 'महत्वपुर्ण', replacement: 'महत्त्वपूर्ण', category: 'ह्रस्व-दीर्घ', explanation: 'द्वित्व ‘त्त्व’ र दीर्घ ‘पू’ एवं वाण ‘र्ण’ (महत्त्वपूर्ण) हुन्छ।' },
  { original: 'महत्वपूर्ण', replacement: 'महत्त्वपूर्ण', category: 'वर्णविन्यास', explanation: 'संस्कृत तत्सम शब्दमा द्वित्व ‘त्त्व’ (महत्त्वपूर्ण) मानक हो।' },
  { original: 'महत्व', replacement: 'महत्त्व', category: 'वर्णविन्यास', explanation: 'संस्कृत तत्सम शब्दमा द्वित्व ‘त्त्व’ (महत्त्व) मानक हो।' },

  // पदयोग र पदवियोग नियमहरू
  { original: 'गरेकोछ', replacement: 'गरेको छ', category: 'पदयोग-पदवियोग', explanation: 'संयुक्त क्रियापदमा मुख्य क्रिया र सहायक क्रिया छुट्याएर (पदवियोग गरी) लेखिन्छ।' },
  { original: 'भएकोछ', replacement: 'भएको छ', category: 'पदयोग-पदवियोग', explanation: '‘भएको’ र ‘छ’ छुट्याएर लेखिन्छ।' },
  { original: 'गरिएकोछ', replacement: 'गरिएको छ', category: 'पदयोग-पदवियोग', explanation: '‘गरिएको’ र ‘छ’ छुट्याएर लेखिन्छ।' },
  { original: 'गरेकोथियो', replacement: 'गरेको थियो', category: 'पदयोग-पदवियोग', explanation: 'संयुक्त क्रियापदमा सहायक क्रिया छुट्याएर लेखिन्छ।' },
  { original: 'भएकोथियो', replacement: 'भएको थियो', category: 'पदयोग-पदवियोग', explanation: '‘भएको’ र ‘थियो’ छुट्याएर लेखिन्छ।' },
  { original: 'जानेछन्', replacement: 'जाने छन्', category: 'पदयोग-पदवियोग', explanation: '‘जाने’ र ‘छन्’ छुट्याएर लेख्नु मानक हो।' },
  { original: 'गर्नेछ', replacement: 'गर्ने छ', category: 'पदयोग-पदवियोग', explanation: '‘गर्ने’ र ‘छ’ छुट्याएर लेख्नु मानक हो।' },
  { original: 'गर्नेछन्', replacement: 'गर्ने छन्', category: 'पदयोग-पदवियोग', explanation: '‘गर्ने’ र ‘छन्’ छुट्याएर लेख्नु मानक हो।' },
  { original: 'गर्नुपर्नेछ', replacement: 'गर्नुपर्ने छ', category: 'पदयोग-पदवियोग', explanation: '‘गर्नुपर्ने’ र सहायक क्रिया ‘छ’ छुट्याएर लेखिन्छ।' },
  { original: 'हुनुपर्दछ', replacement: 'हुनु पर्दछ', category: 'पदयोग-पदवियोग', explanation: '‘हुनु’ र ‘पर्दछ’ छुट्याएर लेख्नु मानक हो।' },
  { original: 'गरिनुपर्दछ', replacement: 'गरिनु पर्दछ', category: 'पदयोग-पदवियोग', explanation: '‘गरिनु’ र ‘पर्दछ’ छुट्याएर लेख्नु मानक हो।' },
  { original: 'गरिनुपर्छ', replacement: 'गरिनु पर्छ', category: 'पदयोग-पदवियोग', explanation: '‘गरिनु’ र ‘पर्छ’ छुट्याएर लेख्नु मानक हो।' },
  { original: 'अझैपनि', replacement: 'अझै पनि', category: 'पदयोग-पदवियोग', explanation: 'निपात ‘पनि’ शब्दबाट छुट्याएर (पदवियोग गरी) लेखिन्छ।' },
  { original: 'घर मा', replacement: 'घरमा', category: 'पदयोग-पदवियोग', explanation: 'विभक्ति चिन्ह (मा, ले, लाई, बाट) नामपदसँग जोडेर (पदयोग गरी) लेखिन्छ।' },
  { original: 'नेपाल मा', replacement: 'नेपालमा', category: 'पदयोग-पदवियोग', explanation: 'सप्तमी विभक्ति ‘मा’ नामपदसँग जोडेर लेखिन्छ।' },
  { original: 'कानुन को', replacement: 'कानूनको', category: 'पदयोग-पदवियोग', explanation: '‘कानून’ दीर्घ र षष्ठी विभक्ति ‘को’ जोडेर लेखिन्छ।' },
  { original: 'कानून को', replacement: 'कानूनको', category: 'पदयोग-पदवियोग', explanation: 'षष्ठी विभक्ति ‘को’ नामपदसँग जोडेर लेखिन्छ।' },
  { original: 'राम ले', replacement: 'रामले', category: 'पदयोग-पदवियोग', explanation: 'प्रथमा/तृतीया विभक्ति ‘ले’ जोडेर लेखिन्छ।' },
  { original: 'उस लाई', replacement: 'उसलाई', category: 'पदयोग-पदवियोग', explanation: 'द्वितीया विभक्ति ‘लाई’ सर्वनामसँग जोडेर लेखिन्छ।' },
  { original: 'यहाँ बाट', replacement: 'यहाँबाट', category: 'पदयोग-पदवियोग', explanation: 'पञ्चमी विभक्ति ‘बाट’ जोडेर लेखिन्छ।' },
  { original: 'पढछु', replacement: 'पढ्छु', category: 'व्याकरण', explanation: '‘पढ्’ धातुमा हलन्त खुट्टा काटिएर ‘पढ्छु’ लेखिन्छ।' },
  { original: 'लेखछु', replacement: 'लेख्छु', category: 'व्याकरण', explanation: '‘लेख्’ धातुमा हलन्त खुट्टा काटिएर ‘लेख्छु’ लेखिन्छ।' },
  { original: 'गर्नुहुनेछ', replacement: 'गर्नुहुने छ', category: 'पदयोग-पदवियोग', explanation: 'आदरार्थी सहायक क्रिया छुट्याएर लेखिन्छ।' },
  { original: 'भन्छन', replacement: 'भन्छन्', category: 'व्याकरण', explanation: 'प्रथम/तृतीय पुरुष बहुवचन क्रियापदमा हलन्त ‘न्’ (भन्छन्) हुन्छ।' },
  { original: 'गर्छन', replacement: 'गर्छन्', category: 'व्याकरण', explanation: 'बहुवचन क्रियापदमा हलन्त ‘न्’ (गर्छन्) लेखिन्छ।' },
  { original: 'गरेकाछन', replacement: 'गरेका छन्', category: 'पदयोग-पदवियोग', explanation: '‘गरेका’ र ‘छन्’ छुट्याएर हलन्त ‘न्’ लेखिन्छ।' },
  { original: 'गरेका छन', replacement: 'गरेका छन्', category: 'व्याकरण', explanation: 'बहुवचन क्रियापदमा हलन्त ‘न्’ (छन्) हुन्छ।' }
];

function runRuleBasedCorrection(inputText: string) {
  let correctedText = inputText;
  const corrections: any[] = [];
  const appliedOriginals = new Set<string>();

  // 1. First pass: Specific phrases & direct matches from rule list
  for (const rule of NEPALI_STANDARD_RULES) {
    if (rule.original.includes(' ')) {
      if (correctedText.includes(rule.original)) {
        if (!appliedOriginals.has(rule.original)) {
          corrections.push({
            sn: corrections.length + 1,
            original: rule.original,
            corrected: rule.replacement,
            category: rule.category,
            explanation: rule.explanation,
            context: `...${rule.original}...`
          });
          appliedOriginals.add(rule.original);
        }
        correctedText = correctedText.split(rule.original).join(rule.replacement);
      }
    } else {
      // Suffix-aware regex: matches rule.original + optional Nepali suffixes (e.g. हरु, हरू, मा, ले, लाई, को, का, की, बाट, सँग)
      const escaped = rule.original.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const suffixPattern = '(?:(हरू|हरु|मा|ले|लाई|को|का|की|बाट|देखि|सँग|समेत|भित्र|तिर|हरुमा|हरूमा|हरुले|हरूले|हरुलाई|हरूलाई|हरुको|हरूको|हरुबाट|हरूबाट))?';
      const regex = new RegExp(`(^|[^\\p{Script=Devanagari}\\w])(${escaped})(${suffixPattern})(?=[^\\p{Script=Devanagari}\\w]|$)`, 'gu');

      correctedText = correctedText.replace(regex, (fullMatch, prefix, root, suffix) => {
        const fullOriginal = root + (suffix || '');
        let fullReplacement = rule.replacement;
        if (suffix) {
          // If suffix has short 'हरु', correct it to 'हरू'
          const fixedSuffix = suffix.replace(/हरु/g, 'हरू');
          fullReplacement += fixedSuffix;
        }

        if (!appliedOriginals.has(fullOriginal)) {
          corrections.push({
            sn: corrections.length + 1,
            original: fullOriginal,
            corrected: fullReplacement,
            category: rule.category,
            explanation: rule.explanation + (suffix && suffix.includes('हरु') ? ' साथै बहुवचन ‘हरू’ दीर्घ लेखिन्छ।' : ''),
            context: `...${fullOriginal}...`
          });
          appliedOriginals.add(fullOriginal);
        }

        return (prefix || '') + fullReplacement;
      });
    }
  }

  // 2. Second pass: Generalized plural suffix 'हरु' -> 'हरू' on any remaining words
  const pluralRegex = /(^|[^\p{Script=Devanagari}\w])([\p{Script=Devanagari}]+)(हरु(मा|ले|लाई|को|का|की|बाट|देखि|सँग)?)(?=[^\p{Script=Devanagari}\w]|$)/gu;
  correctedText = correctedText.replace(pluralRegex, (fullMatch, prefix, stem, suffix) => {
    const fullOriginal = stem + suffix;
    const fixedSuffix = suffix.replace(/हरु/g, 'हरू');
    const fullReplacement = stem + fixedSuffix;

    if (suffix.includes('हरु') && !appliedOriginals.has(fullOriginal)) {
      corrections.push({
        sn: corrections.length + 1,
        original: fullOriginal,
        corrected: fullReplacement,
        category: 'ह्रस्व-दीर्घ',
        explanation: 'नेपाली मानक नियमअनुसार बहुवचन प्रत्यय ‘हरू’ मा दीर्घ ऊकार (रू) प्रयोग गरिन्छ।',
        context: `...${fullOriginal}...`
      });
      appliedOriginals.add(fullOriginal);
    }

    return (prefix || '') + fullReplacement;
  });

  return {
    corrections,
    correctedText,
    qualitySummary: corrections.length > 0 
      ? `नेपाल प्रज्ञा-प्रतिष्ठान एवं बृहत् नेपाली शब्दकोशका मानक नियमअनुसार ${corrections.length} वटा अशुद्धिहरू पहिचान गरी सच्याइएको छ।`
      : 'यस सामग्रीमा कुनै गम्भीर वर्णविन्यास वा व्याकरणिक अशुद्धि भेटिएन।'
  };
}

// Endpoint: Parse Word (.docx) Document
app.post('/api/parse-doc', upload.single('file'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'कुनै फाइल प्राप्त भएन। कृपया .docx फाइल छान्नुहोस्।' });
    }

    const { originalname, mimetype, buffer } = req.file;
    const isDocx = originalname.toLowerCase().endsWith('.docx') || mimetype.includes('wordprocessingml');

    if (!isDocx) {
      return res.status(400).json({ error: 'केवल Microsoft Word (.docx) फाइल मात्र अपलोड गर्न सकिन्छ।' });
    }

    // Extract FULL raw text from Word document using mammoth
    const mammothResult = await mammoth.extractRawText({ buffer });
    const extractedText = mammothResult.value ? mammothResult.value.trim() : '';

    if (!extractedText || extractedText.length === 0) {
      return res.status(400).json({
        error: 'यो Word file बाट Unicode text निकाल्न सकिएन। कृपया सामान्य `.docx` file upload गर्नुहोस्।'
      });
    }

    const characterCount = extractedText.length;

    // Strict 30,000 character limit validation
    if (characterCount > MAX_DOCUMENT_CHARS) {
      return res.status(400).json({
        error: 'यो document निर्धारित Free Demo limit भन्दा ठूलो छ। कृपया document छोटो बनाएर पुनः upload गर्नुहोस्।',
        characterCount,
        maxLimit: MAX_DOCUMENT_CHARS
      });
    }

    res.json({
      success: true,
      fileName: originalname,
      fileSize: req.file.size,
      fileType: 'docx',
      extractedText,
      characterCount
    });
  } catch (error: any) {
    console.error('File parsing error:', error);
    res.status(500).json({
      error: 'यो Word file बाट Unicode text निकाल्न सकिएन। कृपया सामान्य `.docx` file upload गर्नुहोस्।'
    });
  }
});

/**
 * Split long text into paragraph-safe chunks to prevent token limits and ensure 100% full document coverage
 */
function splitTextIntoChunks(fullText: string, maxChunkLength = 6500): string[] {
  if (fullText.length <= maxChunkLength) {
    return [fullText];
  }

  const paragraphs = fullText.split('\n');
  const chunks: string[] = [];
  let currentChunk = '';

  for (const para of paragraphs) {
    if ((currentChunk + '\n' + para).length <= maxChunkLength) {
      currentChunk = currentChunk ? currentChunk + '\n' + para : para;
    } else {
      if (currentChunk) {
        chunks.push(currentChunk);
      }
      if (para.length > maxChunkLength) {
        // If a single paragraph is ultra-long, split by sentences or space
        let remaining = para;
        while (remaining.length > maxChunkLength) {
          let splitIdx = remaining.lastIndexOf('।', maxChunkLength);
          if (splitIdx === -1 || splitIdx < maxChunkLength / 2) {
            splitIdx = remaining.lastIndexOf(' ', maxChunkLength);
          }
          if (splitIdx === -1) {
            splitIdx = maxChunkLength;
          } else {
            splitIdx += 1;
          }
          chunks.push(remaining.slice(0, splitIdx).trim());
          remaining = remaining.slice(splitIdx).trim();
        }
        currentChunk = remaining;
      } else {
        currentChunk = para;
      }
    }
  }

  if (currentChunk.trim()) {
    chunks.push(currentChunk);
  }

  return chunks;
}

/**
 * Process a single text chunk with Gemini strictly for orthography & grammar corrections
 */
async function processChunkWithAI(chunkText: string, ai: GoogleGenAI): Promise<{
  corrections: any[];
  correctedText: string;
  qualitySummary: string;
}> {
  const systemPrompt = `तपाईं नेपाल प्रज्ञा-प्रतिष्ठान (Nepal Academy) र बृहत् नेपाली शब्दकोशका मानक नियमहरूमा आधारित सर्वोच्च नेपाली भाषाविद् तथा शुद्धाशुद्धि (Orthography & Grammar) AI विशेषज्ञ हुनुहुन्छ।

तपाईंको एकमात्र काम दिइएको नेपाली सामग्रीमा भएका वास्तविक अशुद्धिहरू पहिचान गर्नु र त्यसको पूर्ण शुद्ध रूप तयार गर्नु हो।

कडा अनिवार्य नियमहरू (STRICT DISCIPLINARY RULES):
1. नयाँ वाक्य थप्न हुँदैन।
2. कुनै पनि वाक्य हटाउन हुँदैन।
3. मूल सामग्रीको अर्थ परिवर्तन गर्न हुँदैन।
4. कुनै summary बनाउन हुँदैन।
5. अनावश्यक rewriting गर्न हुँदैन।
6. साहित्यिक शैली परिवर्तन गर्न हुँदैन।
7. आफ्नो मनले शब्द बदल्न हुँदैन।
8. निश्चित नभएको अवस्थामा जबर्जस्ती correction नगर्नुहोस्।
9. केवल वास्तविक/विश्वसनीय शुद्धाशुद्धि, वर्णविन्यास तथा व्याकरण त्रुटि मात्र सच्याउने।
10. Proper noun, नाम, ठेगाना, अंग्रेजी/विदेशी प्राविधिक शब्दलाई नबदल्ने।
11. मानक नियमहरू:
    - ह्रस्व/दीर्घ नियम (e.g. निती → नीति, इत्यादी → इत्यादि, आदी → आदि)
    - श, ष, स भेद (e.g. साशन → शासन, विशेश → विशेष, देस → देश)
    - ब र व भेद (e.g. बिद्यालय → विद्यालय, वन्द → बन्द, बिकाश → विकास)
    - पञ्चम वर्ण, शिरविन्दु र चन्द्रविन्दु (e.g. सम्बन्धी, चञ्चल, पाँच)
    - पदयोग र पदवियोग नियम (e.g. गरेकोछ → गरेको छ, घर मा → घरमा)
    - क्ष, त्र, ज्ञ, ऋ/रि भेद (e.g. रिन → ऋण, रिषी → ऋषि)
    - व्याकरण तथा कारक/विभक्ति/लिङ्ग/वचन संगति

12. "correctedText" मा दिइएको पाठको सम्पूर्ण अंश, सबै अनुच्छेदहरू (paragraphs), शीर्षकहरू (headings), लाइन ब्रेक र विराम चिह्न जस्ताको तस्तै राख्नुपर्छ। केवल अशुद्ध शब्दहरूलाई मात्र शुद्ध बनाउनुपर्छ। पाठलाई बीचमै काट्ने वा छोट्याउने काम कडा रूपमा निषेध छ।`;

  const userPrompt = `तल दिइएको नेपाली सामग्रीको सम्पूर्ण रूपमा शुद्धाशुद्धि जाँच गरी JSON format मा output दिनुहोस्:

---
${chunkText}
---

Output format (JSON):
{
  "corrections": [
    {
      "sn": 1,
      "original": "मूल अशुद्ध शब्द वा पदावली",
      "corrected": "शुद्ध रूप",
      "category": "ह्रस्व-दीर्घ / श-ष-स / ब-व / पदयोग-पदवियोग / व्याकरण / अन्य",
      "explanation": "संक्षिप्त कारण",
      "context": "वाक्यको सन्दर्भ"
    }
  ],
  "correctedText": "मूल पाठको सम्पूर्ण संरचना, अनुच्छेद र शैली नछोडी केवल अशुद्धि शुद्ध गरिएको पूर्ण पाठ",
  "qualitySummary": "संक्षिप्त टिप्पणी"
}`;

  // Resilient and high-performance Gemini model selection
  const candidateModels = [
    'gemini-flash-latest',
    'gemini-3.1-flash-lite',
    'gemini-3.7-flash'
  ];
  let lastError: any = null;

  for (const modelName of candidateModels) {
    try {
      const aiPromise = ai.models.generateContent({
        model: modelName,
        contents: userPrompt,
        config: {
          systemInstruction: systemPrompt,
          temperature: 0.1,
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              corrections: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    sn: { type: Type.INTEGER },
                    original: { type: Type.STRING },
                    corrected: { type: Type.STRING },
                    category: { type: Type.STRING },
                    explanation: { type: Type.STRING },
                    context: { type: Type.STRING }
                  },
                  required: ['original', 'corrected', 'category', 'explanation']
                }
              },
              correctedText: {
                type: Type.STRING,
                description: 'मूल संरचना र शैली सुरक्षित राखिएको केवल अशुद्धि सुधार गरिएको पूर्ण पाठ'
              },
              qualitySummary: {
                type: Type.STRING
              }
            },
            required: ['corrections', 'correctedText']
          }
        }
      });

      // 25-second timeout per model attempt for thorough Nepali Devanagari analysis
      const timeoutPromise = new Promise((_, reject) =>
        setTimeout(() => reject(new Error(`AI model ${modelName} timeout`)), 25000)
      );

      const response: any = await Promise.race([aiPromise, timeoutPromise]);
      let responseText = response?.text || '';
      
      // Sanitize markdown fences if present
      if (responseText.startsWith('```')) {
        responseText = responseText.replace(/^```(?:json)?\n?/, '').replace(/\n?```$/, '');
      }
      responseText = responseText.trim();

      if (!responseText) {
        throw new Error('AI ले खाली प्रतिक्रिया दियो।');
      }

      const parsed = JSON.parse(responseText);
      return {
        corrections: Array.isArray(parsed.corrections) ? parsed.corrections : [],
        correctedText: typeof parsed.correctedText === 'string' && parsed.correctedText.trim() ? parsed.correctedText : chunkText,
        qualitySummary: parsed.qualitySummary || ''
      };
    } catch (err: any) {
      lastError = err;
      const errMsg = err?.message || (typeof err === 'string' ? err : 'Unknown error');
      console.log(`[AI Fallback] Model ${modelName} attempt: ${errMsg.substring(0, 120)}. Trying fallback model...`);
    }
  }

  console.error('[AI Error] All AI candidate models failed. Last error:', lastError);
  throw new Error('शुद्धाशुद्धि जाँच गर्न सकिएन। कृपया पुनः प्रयास गर्नुहोस्।');
}

// Endpoint: Check Nepali Orthography and Grammar for Full Documents
app.post('/api/check-orthography', async (req, res) => {
  try {
    const { text, fileName, fileType } = req.body;

    if (!text || typeof text !== 'string' || text.trim().length === 0) {
      return res.status(400).json({ error: 'जाँच गर्नका लागि कुनै नेपाली सामग्री (text) प्राप्त भएन।' });
    }

    if (text.length > MAX_DOCUMENT_CHARS) {
      return res.status(400).json({
        error: 'यो document Free Demo को 30,000 characters limit भन्दा ठूलो छ। कृपया document छोटो बनाएर पुनः प्रयास गर्नुहोस्।',
        characterCount: text.length,
        maxLimit: MAX_DOCUMENT_CHARS
      });
    }

    const ai = getGeminiClient();
    if (!ai) {
      return res.status(500).json({
        error: 'सर्भरमा GEMINI_API_KEY कन्फिगर गरिएको छैन। कृपया वातावरण चर (Environment Variables) मा GEMINI_API_KEY सेट गर्नुहोस्।'
      });
    }

    // Divide document into chunks if needed to guarantee 100% full coverage without truncation
    const chunks = splitTextIntoChunks(text, 6500);
    const allCorrections: any[] = [];
    const correctedChunks: string[] = [];
    let overallSummary = '';

    for (let i = 0; i < chunks.length; i++) {
      const chunk = chunks[i];
      const chunkResult = await processChunkWithAI(chunk, ai);

      if (chunkResult.corrections && Array.isArray(chunkResult.corrections)) {
        for (const corr of chunkResult.corrections) {
          if (corr.original && corr.corrected && corr.original.trim() !== corr.corrected.trim()) {
            allCorrections.push({
              ...corr,
              sn: allCorrections.length + 1
            });
          }
        }
      }

      // Preserve corrected text from each chunk
      const fixedChunk = chunkResult.correctedText || chunk;
      correctedChunks.push(fixedChunk);

      if (chunkResult.qualitySummary && !overallSummary) {
        overallSummary = chunkResult.qualitySummary;
      }
    }

    // Merge full corrected document preserving line breaks
    const fullCorrectedText = correctedChunks.join('\n');

    // Calculate category statistics
    const categoriesCount: Record<string, number> = {};
    allCorrections.forEach((c: any) => {
      const cat = c.category || 'अन्य';
      categoriesCount[cat] = (categoriesCount[cat] || 0) + 1;
    });

    const wordCount = text.trim().split(/\s+/).length || 1;
    const errorCount = allCorrections.length;
    const accuracyScore = Math.max(10, Math.min(100, Math.round((1 - (errorCount / (wordCount + 10))) * 100)));

    res.json({
      success: true,
      id: 'res_' + Date.now() + '_' + Math.random().toString(36).substring(2, 7),
      originalText: text,
      correctedText: fullCorrectedText && fullCorrectedText.trim() ? fullCorrectedText : text,
      corrections: allCorrections,
      totalErrors: errorCount,
      categoriesCount,
      accuracyScore,
      qualitySummary: overallSummary || (errorCount > 0
        ? `नेपाल प्रज्ञा-प्रतिष्ठान एवं बृहत् नेपाली शब्दकोशका मानक नियमअनुसार ${errorCount} वटा अशुद्धिहरू पहिचान गरी सच्याइएको छ।`
        : 'प्रविष्ट सामग्रीमा कुनै गम्भीर वर्णविन्यास वा व्याकरणिक अशुद्धि भेटिएन।'),
      fileName: fileName || undefined,
      fileType: fileType || 'text',
      timestamp: Date.now()
    });
  } catch (error: any) {
    console.error('Server check-orthography error:', error);
    res.status(500).json({
      error: error?.message || 'सामग्री विश्लेषण गर्दा सर्भरमा प्राविधिक समस्या आयो। कृपया पुनः प्रयास गर्नुहोस्।'
    });
  }
});

// Start Server with Vite middleware in dev or static files in prod
async function startServer() {
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true, host: '0.0.0.0', port: PORT },
      appType: 'spa'
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));

    // For any unmatched API endpoints, return JSON 404 error instead of serving index.html
    app.all('/api/*', (req, res) => {
      res.status(404).json({
        error: `API Route '${req.originalUrl}' फेला परेन। (HTTP 404 Not Found)`
      });
    });

    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Pawan's AI Agent Server running on port ${PORT}`);
  });
}

if (!process.env.VERCEL) {
  startServer();
}

export default app;

