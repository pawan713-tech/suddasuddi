import type { AnalysisResult, UsageStats } from '../types';
import mammoth from 'mammoth';

const DAILY_LIMIT = 50;
export const MAX_CHAR_LIMIT = 30000;

/**
 * Returns configured API base URL (empty string for same-origin relative paths)
 */
export function getApiBaseUrl(): string {
  const envUrl = (
    (typeof import.meta !== 'undefined' && import.meta.env?.VITE_API_BASE_URL) ||
    (typeof import.meta !== 'undefined' && import.meta.env?.VITE_API_URL) ||
    ''
  ).trim();

  return envUrl ? envUrl.replace(/\/+$/, '') : '';
}

/**
 * Get the current user's usage statistics for today
 */
export function getUserUsageStats(uid: string): UsageStats {
  const today = new Date().toISOString().split('T')[0];
  const storageKey = `usage_${uid}_${today}`;
  
  let count = 0;
  try {
    const saved = localStorage.getItem(storageKey);
    if (saved) {
      count = parseInt(saved, 10) || 0;
    }
  } catch (e) {
    console.error('Failed to read usage stats', e);
  }

  return {
    date: today,
    count,
    maxDailyLimit: DAILY_LIMIT,
    remaining: Math.max(0, DAILY_LIMIT - count)
  };
}

/**
 * Increment usage count for the user
 */
export function incrementUserUsage(uid: string): UsageStats {
  const today = new Date().toISOString().split('T')[0];
  const storageKey = `usage_${uid}_${today}`;
  
  const current = getUserUsageStats(uid);
  const newCount = current.count + 1;
  
  try {
    localStorage.setItem(storageKey, newCount.toString());
  } catch (e) {
    console.error('Failed to update usage stats', e);
  }

  return {
    date: today,
    count: newCount,
    maxDailyLimit: DAILY_LIMIT,
    remaining: Math.max(0, DAILY_LIMIT - newCount)
  };
}

// Client-side rule engine fallback in case server response is unavailable
interface ClientRule {
  original: string;
  replacement: string;
  category: string;
  explanation: string;
}

const CLIENT_NEPALI_RULES: ClientRule[] = [
  // ह्रस्व-दीर्घ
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
  { original: 'शहिद', replacement: 'सहिद', category: 'ह्रस्व-दीर्घ', explanation: 'मानक नेपाली वर्णविन्यास नियमअनुसार ‘सहिद’ लेखिन्छ।' },
  { original: 'शहीद', replacement: 'सहिद', category: 'ह्रस्व-दीर्घ', explanation: 'नेपाल प्रज्ञा-प्रतिष्ठानको नियमअनुसार ‘सहिद’ लेख्नु मानक हो।' },
  { original: 'अधिकारि', replacement: 'अधिकारी', category: 'ह्रस्व-दीर्घ', explanation: 'पुल्लिंगी नामपदको अन्त्यमा दीर्घ ‘री’ हुन्छ।' },
  { original: 'कर्मचारि', replacement: 'कर्मचारी', category: 'ह्रस्व-दीर्घ', explanation: 'नामपदको अन्त्यमा दीर्घ ‘री’ हुनुपर्छ।' },
  { original: 'बिद्यार्थि', replacement: 'विद्यार्थी', category: 'ह्रस्व-दीर्घ', explanation: 'तत्सम शब्दमा ‘वि’ र अन्त्यमा दीर्घ ‘र्थी’ लेखिन्छ।' },
  { original: 'विद्यार्थि', replacement: 'विद्यार्थी', category: 'ह्रस्व-दीर्घ', explanation: 'नामपदको अन्त्यमा दीर्घ ‘र्थी’ हुन्छ।' },
  { original: 'रास्ट्रिय', replacement: 'राष्ट्रिय', category: 'ह्रस्व-दीर्घ', explanation: 'संस्कृत तत्सम शब्दमा मूर्धन्य ‘ष्ट्रि’ (राष्ट्रिय) हुन्छ।' },
  { original: 'रास्ट्रीय', replacement: 'राष्ट्रिय', category: 'ह्रस्व-दीर्घ', explanation: 'तत्सम शब्दमा ‘राष्ट्रिय’ (ह्रस्व य) मानक हो।' },
  { original: 'सिमा', replacement: 'सीमा', category: 'ह्रस्व-दीर्घ', explanation: 'तत्सम शब्द भएकाले ‘सी’ दीर्घ (सीमा) हुन्छ।' },

  // ब र व भेद
  { original: 'बिद्यालय', replacement: 'विद्यालय', category: 'ब-व', explanation: 'संस्कृत तत्सम शब्द भएकाले पेट नकाटिएको ‘वि’ (विद्यालय) लेख्नुपर्छ।' },
  { original: 'बिद्यार्थी', replacement: 'विद्यार्थी', category: 'ब-व', explanation: 'तत्सम शब्द ‘विद्यार्थी’ (पेट नकाटिएको वि) लेखिन्छ।' },
  { original: 'बिकाश', replacement: 'विकास', category: 'ब-व', explanation: 'संस्कृत तत्सम शब्द भएकाले ‘वि’ र अन्त्यमा पातलो ‘स’ (विकास) लेखिन्छ।' },
  { original: 'बिकास', replacement: 'विकास', category: 'ब-व', explanation: 'तत्सम शब्द भएकाले पेट नकाटिएको ‘वि’ (विकास) लेख्नुपर्छ।' },
  { original: 'बिस्तृत', replacement: 'विस्तृत', category: 'ब-व', explanation: 'तत्सम शब्द भएकाले ‘विस्तृत’ (पेट नकाटिएको वि) हुन्छ।' },
  { original: 'प्रबिधि', replacement: 'प्रविधि', category: 'ब-व', explanation: 'तत्सम शब्दमा ‘वि’ (प्रविधि) लेख्नुपर्छ।' },
  { original: 'प्राविधिकि', replacement: 'प्राविधिक', category: 'ब-व', explanation: 'मानक रूप ‘प्राविधिक’ हो।' },
  { original: 'वातावरणिय', replacement: 'वातावरणीय', category: 'ह्रस्व-दीर्घ', explanation: 'प्रत्यय ‘ईय’ दीर्घ हुने हुनाले ‘वातावरणीय’ हुन्छ।' },
  { original: 'ब्यवस्था', replacement: 'व्यवस्था', category: 'ब-व', explanation: 'तत्सम शब्द भएकाले ‘व्य’ (व्यवस्था) लेखिन्छ।' },
  { original: 'ब्यक्ति', replacement: 'व्यक्ति', category: 'ब-व', explanation: 'तत्सम शब्द भएकाले ‘व्यक्ति’ हुन्छ।' },
  { original: 'ब्यवहार', replacement: 'व्यवहार', category: 'ब-व', explanation: 'तत्सम शब्द भएकाले ‘व्यवहार’ लेखिन्छ।' },
  { original: 'ब्यापार', replacement: 'व्यापार', category: 'ब-व', explanation: 'तत्सम शब्दमा ‘व्यापार’ लेखिन्छ।' },
  { original: 'बिवरण', replacement: 'विवरण', category: 'ब-व', explanation: 'तत्सम शब्द भएकाले दुवै ‘व’ (विवरण) लेखिन्छ।' },
  { original: 'वन्द', replacement: 'बन्द', category: 'ब-व', explanation: 'तद्भव/आगन्तुक शब्दमा पेट काटिएको ‘ब’ (बन्द) लेखिन्छ।' },
  { original: 'वाटो', replacement: 'बाटो', category: 'ब-व', explanation: 'तद्भव शब्द भएकाले पेट काटिएको ‘ब’ (बाटो) लेखिन्छ।' },
  { original: 'वावु', replacement: 'बाबु', category: 'ब-व', explanation: 'तद्भव शब्दमा ‘बाबु’ (पेट काटिएको ब) लेखिन्छ।' },
  { original: 'वाख्रा', replacement: 'बाख्रा', category: 'ब-व', explanation: 'तद्भव शब्दमा ‘बाख्रा’ हुन्छ।' },
  { original: 'विहान', replacement: 'बिहान', category: 'ब-व', explanation: 'तद्भव शब्द भएकाले ‘बिहान’ (पेट काटिएको ब) लेखिन्छ।' },

  // श-ष-स भेद
  { original: 'देस', replacement: 'देश', category: 'श-ष-स', explanation: 'तत्सम शब्द भएकाले मोटो ‘श’ (देश) लेखिन्छ।' },
  { original: 'सुशाषन', replacement: 'सुशासन', category: 'श-ष-स', explanation: 'तत्सम शब्द भएकाले ‘शासन’ (मोटो श र पातलो स) लेखिन्छ।' },
  { original: 'साशन', replacement: 'शासन', category: 'श-ष-स', explanation: 'तत्सम शब्द भएकाले मोटो ‘श’ (शासन) लेख्नुपर्छ।' },
  { original: 'विशेश', replacement: 'विशेष', category: 'श-ष-स', explanation: 'तत्सम शब्दमा पहिलो मोटो ‘शे’ र अन्त्यमा पेट काटिएको ‘ष’ (विशेष) हुन्छ।' },
  { original: 'बिशेष', replacement: 'विशेष', category: 'ब-व', explanation: 'तत्सम शब्द भएकाले ‘विशेष’ लेखिन्छ।' },
  { original: 'प्रकास', replacement: 'प्रकाश', category: 'श-ष-स', explanation: 'तत्सम शब्द भएकाले मोटो ‘श’ (प्रकाश) लेख्नुपर्छ।' },
  { original: 'सन्देस', replacement: 'सन्देश', category: 'श-ष-स', explanation: 'तत्सम शब्द भएकाले मोटो ‘श’ (सन्देश) लेखिन्छ।' },
  { original: 'सस्था', replacement: 'संस्था', category: 'श-ष-स', explanation: 'मानक तत्सम शब्द ‘संस्था’ (शिरविन्दु सहित) हो।' },
  { original: 'सविधान', replacement: 'संविधान', category: 'श-ष-स', explanation: 'मानक तत्सम शब्द ‘संविधान’ (शिरविन्दु सहित) हो।' },
  { original: 'संम्विधान', replacement: 'संविधान', category: 'श-ष-स', explanation: 'मानक तत्सम शब्द ‘संविधान’ हो।' },
  { original: 'संबैधानिक', replacement: 'संवैधानिक', category: 'ब-व', explanation: 'मानक रूप ‘संवैधानिक’ (पेट नकाटिएको व) हो।' },
  { original: 'सस्कृति', replacement: 'संस्कृति', category: 'श-ष-स', explanation: 'मानक तत्सम शब्द ‘संस्कृति’ (शिरविन्दु सहित) हो।' },
  { original: 'भासा', replacement: 'भाषा', category: 'श-ष-स', explanation: 'तत्सम शब्द भएकाले पेट काटिएको ‘ष’ (भाषा) लेखिन्छ।' },
  { original: 'मानिश', replacement: 'मानिस', category: 'श-ष-स', explanation: 'नेपाली तद्भव शब्द भएकाले पातलो ‘स’ (मानिस) लेखिन्छ।' },

  // ऋ र रि तथा पञ्चम वर्ण
  { original: 'रिषीमुनि', replacement: 'ऋषिमुनि', category: 'ऋ-रि', explanation: 'तत्सम ‘ऋषि’ र ‘मुनि’ (ऋषिमुनि) लेखिन्छ।' },
  { original: 'रिषी', replacement: 'ऋषि', category: 'ऋ-रि', explanation: 'तत्सम शब्दमा ‘ऋ’ र ‘षि’ (ऋषि) लेखिन्छ।' },
  { original: 'रिन', replacement: 'ऋण', category: 'ऋ-रि', explanation: 'तत्सम शब्दमा ‘ऋ’ र वाण ‘ण’ (ऋण) लेखिन्छ।' },
  { original: 'ऋन', replacement: 'ऋण', category: 'ऋ-रि', explanation: 'तत्सम शब्दमा वाण ‘ण’ (ऋण) लेखिन्छ।' },
  { original: 'सम्पुर्ण', replacement: 'सम्पूर्ण', category: 'पञ्चम वर्ण', explanation: 'तत्सम शब्द भएकाले वाण ‘र्ण’ (सम्पूर्ण) लेखिन्छ।' },
  { original: 'पुर्ण', replacement: 'पूर्ण', category: 'ह्रस्व-दीर्घ', explanation: 'तत्सम शब्द भएकाले दीर्घ ‘पू’ र वाण ‘र्ण’ (पूर्ण) लेखिन्छ।' },
  { original: 'महत्वपुर्ण', replacement: 'महत्त्वपूर्ण', category: 'ह्रस्व-दीर्घ', explanation: 'द्वित्व ‘त्त्व’ र दीर्घ ‘पू’ एवं वाण ‘र्ण’ (महत्त्वपूर्ण) हुन्छ।' },
  { original: 'महत्वपूर्ण', replacement: 'महत्त्वपूर्ण', category: 'वर्णविन्यास', explanation: 'संस्कृत तत्सम शब्दमा द्वित्व ‘त्त्व’ (महत्त्वपूर्ण) मानक हो।' },
  { original: 'महत्व', replacement: 'महत्त्व', category: 'वर्णविन्यास', explanation: 'संस्कृत तत्सम शब्दमा द्वित्व ‘त्त्व’ (महत्त्व) मानक हो।' },

  // पदयोग-पदवियोग तथा व्याकरण
  { original: 'गरेकोछ', replacement: 'गरेको छ', category: 'पदयोग-पदवियोग', explanation: 'संयुक्त क्रियापदमा सहायक क्रिया छुट्याएर लेखिन्छ।' },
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
  { original: 'घर मा', replacement: 'घरमा', category: 'पदयोग-पदवियोग', explanation: 'सप्तमी विभक्ति ‘मा’ नामपदसँग जोडेर लेखिन्छ।' },
  { original: 'नेपाल मा', replacement: 'नेपालमा', category: 'पदयोग-पदवियोग', explanation: 'सप्तमी विभक्ति ‘मा’ नामपदसँग जोडेर लेखिन्छ।' },
  { original: 'कानुन को', replacement: 'कानूनको', category: 'पदयोग-पदवियोग', explanation: '‘कानून’ दीर्घ र षष्ठी विभक्ति ‘को’ जोडेर लेखिन्छ।' },
  { original: 'कानून को', replacement: 'कानूनको', category: 'पदयोग-पदवियोग', explanation: 'षष्ठी विभक्ति ‘को’ नामपदसँग जोडेर लेखिन्छ।' },
  { original: 'राम ले', replacement: 'रामले', category: 'पदयोग-पदवियोग', explanation: 'विभक्ति ‘ले’ जोडेर लेखिन्छ।' },
  { original: 'उस लाई', replacement: 'उसलाई', category: 'पदयोग-पदवियोग', explanation: 'विभक्ति ‘लाई’ जोडेर लेखिन्छ।' },
  { original: 'यहाँ बाट', replacement: 'यहाँबाट', category: 'पदयोग-पदवियोग', explanation: 'पञ्चमी विभक्ति ‘बाट’ जोडेर लेखिन्छ।' },
  { original: 'पढछु', replacement: 'पढ्छु', category: 'व्याकरण', explanation: '‘पढ्’ धातुमा हलन्त भएर ‘पढ्छु’ लेखिन्छ।' },
  { original: 'लेखछु', replacement: 'लेख्छु', category: 'व्याकरण', explanation: '‘लेख्’ धातुमा हलन्त भएर ‘लेख्छु’ लेखिन्छ।' },
  { original: 'गर्नुहुनेछ', replacement: 'गर्नुहुने छ', category: 'पदयोग-पदवियोग', explanation: 'आदरार्थी सहायक क्रिया छुट्याएर लेखिन्छ।' },
  { original: 'भन्छन', replacement: 'भन्छन्', category: 'व्याकरण', explanation: 'बहुवचन क्रियापदमा हलन्त ‘न्’ (भन्छन्) हुन्छ।' },
  { original: 'गर्छन', replacement: 'गर्छन्', category: 'व्याकरण', explanation: 'बहुवचन क्रियापदमा हलन्त ‘न्’ (गर्छन्) हुन्छ।' },
  { original: 'गरेकाछन', replacement: 'गरेका छन्', category: 'पदयोग-पदवियोग', explanation: '‘गरेका’ र ‘छन्’ छुट्याएर हलन्त ‘न्’ लेखिन्छ।' },
  { original: 'गरेका छन', replacement: 'गरेका छन्', category: 'व्याकरण', explanation: 'बहुवचन क्रियापदमा हलन्त ‘न्’ (छन्) हुन्छ।' }
];

function runClientRuleCorrection(inputText: string, fileName?: string, fileType?: 'text' | 'docx'): AnalysisResult {
  let correctedText = inputText;
  const corrections: any[] = [];
  const appliedOriginals = new Set<string>();

  // 1. First pass: Suffix-aware rule matching
  for (const rule of CLIENT_NEPALI_RULES) {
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
      const escaped = rule.original.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const suffixPattern = '(?:(हरू|हरु|मा|ले|लाई|को|का|की|बाट|देखि|सँग|समेत|भित्र|तिर|हरुमा|हरूमा|हरुले|हरूले|हरुलाई|हरूलाई|हरुको|हरूको|हरुबाट|हरूबाट))?';
      const regex = new RegExp(`(^|[^\\p{Script=Devanagari}\\w])(${escaped})(${suffixPattern})(?=[^\\p{Script=Devanagari}\\w]|$)`, 'gu');

      correctedText = correctedText.replace(regex, (fullMatch, prefix, root, suffix) => {
        const fullOriginal = root + (suffix || '');
        let fullReplacement = rule.replacement;
        if (suffix) {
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

  // 2. Second pass: Generalized plural suffix 'हरु' -> 'हरू'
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

  const categoriesCount: Record<string, number> = {};
  corrections.forEach((c) => {
    categoriesCount[c.category] = (categoriesCount[c.category] || 0) + 1;
  });

  const wordCount = inputText.trim().split(/\s+/).length || 1;
  const errorCount = corrections.length;
  const accuracyScore = Math.max(10, Math.min(100, Math.round((1 - (errorCount / (wordCount + 10))) * 100)));

  return {
    id: 'res_' + Date.now(),
    originalText: inputText,
    correctedText,
    corrections,
    totalErrors: errorCount,
    categoriesCount,
    accuracyScore,
    qualitySummary: errorCount > 0 
      ? `नेपाल प्रज्ञा-प्रतिष्ठान एवं बृहत् नेपाली शब्दकोशका मानक नियमअनुसार ${errorCount} वटा अशुद्धिहरू पहिचान गरी सच्याइएको छ।`
      : 'प्रविष्ट सामग्रीमा कुनै गम्भीर वर्णविन्यास वा व्याकरणिक अशुद्धि भेटिएन।',
    fileName,
    fileType: fileType || 'text',
    timestamp: Date.now()
  };
}

/**
 * Parse Word (.docx) document via Dual-Engine (Client-side fast extraction + Server API fallback)
 */
export async function uploadAndParseDocument(file: File): Promise<{
  success: boolean;
  fileName: string;
  fileSize: number;
  fileType: 'docx';
  extractedText: string;
  characterCount: number;
}> {
  // Engine 1: Fast client-side decoding with Mammoth (100% reliable even on static hosting or offline)
  try {
    const arrayBuffer = await file.arrayBuffer();
    if (mammoth && typeof mammoth.extractRawText === 'function') {
      const result = await mammoth.extractRawText({ arrayBuffer });
      const extractedText = (result.value || '').trim();
      if (extractedText) {
        return {
          success: true,
          fileName: file.name,
          fileSize: file.size,
          fileType: 'docx',
          extractedText,
          characterCount: extractedText.length
        };
      }
    }
  } catch (clientExtractErr) {
    console.warn('Client-side docx parsing note, switching to backend parser:', clientExtractErr);
  }

  // Engine 2: Backend server parser via /api/parse-doc
  const apiBase = getApiBaseUrl();
  const endpoint = `${apiBase}/api/parse-doc`;
  const formData = new FormData();
  formData.append('file', file);

  try {
    const response = await fetch(endpoint, {
      method: 'POST',
      body: formData
    });

    const contentType = response.headers.get('content-type') || '';
    const responseText = await response.text();
    let data: any;

    if (!contentType.toLowerCase().includes('application/json')) {
      if (response.status === 404) {
        throw new Error(`Word parse API (${endpoint}) फेला परेन (HTTP 404)।`);
      }
      throw new Error(`Word parse गर्दा सर्भरबाट अमान्य ढाँचा आयो (HTTP ${response.status})।`);
    }

    try {
      data = JSON.parse(responseText);
    } catch {
      throw new Error('यो Word file बाट Unicode text निकाल्न सकिएन। कृपया सामान्य `.docx` file upload गर्नुहोस्।');
    }

    if (!response.ok || data.error) {
      throw new Error(data.error || 'यो Word file बाट Unicode text निकाल्न सकिएन। कृपया सामान्य `.docx` file upload गर्नुहोस्।');
    }

    return data;
  } catch (err: any) {
    throw new Error(err?.message || 'यो Word file बाट Unicode text निकाल्न सकिएन। कृपया सामान्य `.docx` file upload गर्नुहोस्।');
  }
}

/**
 * Analyze Nepali text for orthography and grammar errors with Live Deployment Diagnostics
 */
export async function checkNepaliOrthography(
  text: string,
  userUid: string,
  fileName?: string,
  fileType?: 'text' | 'docx'
): Promise<AnalysisResult> {
  if (!text || text.trim().length === 0) {
    throw new Error('कृपया जाँच्नका लागि कुनै नेपाली सामग्री प्रविष्ट गर्नुहोस्।');
  }

  if (text.length > MAX_CHAR_LIMIT) {
    throw new Error('यो document निर्धारित Free Demo limit भन्दा ठूलो छ। कृपया document छोटो बनाएर पुनः upload गर्नुहोस्।');
  }

  const usage = getUserUsageStats(userUid);
  if (usage.remaining <= 0) {
    throw new Error('आजको दैनिक कोटा सकिएको छ। भोलि पुनः प्रयास गर्नुहोस्।');
  }

  const apiBase = getApiBaseUrl();
  const endpoint = `${apiBase}/api/check-orthography`;

  let response: Response;
  try {
    response = await fetch(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json'
      },
      body: JSON.stringify({
        text,
        fileName,
        fileType
      })
    });
  } catch (netErr: any) {
    console.error('Network fetch error in checkNepaliOrthography:', netErr);
    throw new Error(`सर्भरमा अनुरोध पठाउन सकिएन (${netErr?.message || 'Network Failure'})। कृपया इन्टरनेट जडान वा Live API स्थिति जाँच गर्नुहोस्।`);
  }

  const contentType = response.headers.get('content-type') || '';
  const isJson = contentType.toLowerCase().includes('application/json');
  const responseText = await response.text();

  // Handle Non-JSON Responses (SPA fallback HTML, 404, 502 Bad Gateway, 503 Overload)
  if (!isJson) {
    console.error('Non-JSON response received from server:', {
      status: response.status,
      contentType,
      endpoint,
      preview: responseText.substring(0, 300)
    });

    if (response.status === 404) {
      throw new Error(`Live सर्भरमा API Endpoint '${endpoint}' फेला परेन (HTTP 404 Not Found)। यदि Frontend र Backend अलग Domain मा छन् भने VITE_API_URL कन्फिगर गरिएको छ कि छैन जाँच गर्नुहोस्।`);
    }
    if (response.status === 502 || response.status === 503 || response.status === 504) {
      throw new Error(`होस्टिङ वा गेटवे सर्भर अस्थायी रूपमा अनुत्तरदायी छ (HTTP ${response.status})। कृपया केही सेकेन्डपछि पुनः प्रयास गर्नुहोस्।`);
    }
    if (responseText.includes('<!doctype html') || responseText.includes('<html') || responseText.includes('<head')) {
      throw new Error(`सर्भरले JSON को सट्टा HTML वेबपेज (SPA Fallback) पठायो (HTTP Status: ${response.status})। कृपया Live Environment मा Backend Service चालू रहेको सुनिश्चित गर्नुहोस्।`);
    }

    throw new Error(`सर्भरबाट अमान्य ढाँचा प्राप्त भयो (Content-Type: ${contentType || 'unknown'}, HTTP Status: ${response.status})।`);
  }

  let data: any;
  try {
    data = JSON.parse(responseText);
  } catch (parseErr) {
    console.error('Backend returned malformed JSON response:', responseText.substring(0, 300), parseErr);
    throw new Error(`सर्भरबाट मान्य JSON प्रतिक्रिया पार्स गर्न सकिएन (HTTP Status: ${response.status})।`);
  }

  if (!response.ok || !data.success || data.error) {
    console.error('API error returned from backend:', data?.error || response.statusText);
    throw new Error(data?.error || `सर्भरबाट त्रुटि कोड (${response.status}) प्राप्त भयो। कृपया पुनः प्रयास गर्नुहोस्।`);
  }

  // Increment usage on success
  incrementUserUsage(userUid);
  return data;
}

/**
 * Pre-defined sample Nepali texts with common orthographical and grammatical errors
 * for quick demonstration & testing.
 */
export const SAMPLE_NEPALI_TEXTS = [
  {
    title: 'नमूना १: प्रशासनिक तथा सरकारी सूचना (ह्रस्व/दीर्घ र ब/व)',
    text: `नेपाल सरकारले नयाँ निती सार्वजनिक गरेकोछ। शिक्षा मन्त्रालयले सबै बिद्यालयहरुमा नयाँ पाठ्यपुस्तक लागु गर्ने निर्णय गरेको छ। यस सम्बन्धी बिस्तृत जानकारी आगामी हप्ता प्रकाशित गरिनेछ। सम्पुर्ण शिक्षक तथा बिद्यार्थीहरुले यसलाई पालना गर्नुपर्ने छ।`
  },
  {
    title: 'नमूना २: समाचार प्रतिवेदन (श/ष/स र पदयोग/पदवियोग)',
    text: `काठमाडौँमा आयोजित विशेश कार्यक्रममा अर्थमन्त्रीले आर्थिक बिकाशको चर्चा गरे। देशमा सुशाषन कायम गर्नका लागी सबै निकायहरु सचेत हुनुपर्दछ। कानुन को पालना नगर्ने ब्यक्तिलाई कडा कारवाही हुनेछ।`
  },
  {
    title: 'नमूना ३: साहित्यिक/शैक्षिक अनुच्छेद (वर्णविन्यास र पञ्चम वर्ण)',
    text: `हाम्रो समाजमा नारीको भुमिका महत्वपुर्ण छ। प्राचिन कालदेखि नै रिषीमुनिहरुले ज्ञानको दिप प्रज्वलित गरेका थिए। यध्यपी समाजमा अझैपनि रुढीवादी परम्पराहरु कायमै छन्। हामीले यस्ता कुरीतिहरुलाई हटाउनु पर्दछ।`
  }
];

