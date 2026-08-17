# Live Deployment Fix — नेपाली शुद्धाशुद्धि AI Portal

## १. वास्तविक Root Cause (Code बाट प्रमाणित)

**Preview मा** (`npm run dev`) `server.ts` ले Express + Vite लाई **एउटै process** मा चलाउँछ। त्यसैले `/api/check-orthography` जस्ता request हरू सिधै Express backend मा पुग्छन् र Gemini बाट वास्तविक JSON फर्किन्छ।

**Firebase Hosting मा Live** गर्दा भने `firebase.json` मा यस्तो rewrite छ:

```json
"rewrites": [{ "source": "**", "destination": "/index.html" }]
```

यसको मतलब **Firebase Hosting ले static file मात्र serve गर्छ — Node.js/Express चलाउँदैन।** त्यसैले `/api/check-orthography` मा गएको request पनि यही rule ले समातेर `index.html` (HTML) फर्काइदिन्छ, JSON होइन। त्यही भएर तपाईंले देख्नुभएको:

> "सर्भरले JSON को सट्टा HTML वेबपेज (SPA Fallback) पठायो (HTTP Status: 200)"

यो error ठ्याक्कै त्यही ठाउँबाट (`src/services/orthographyService.ts` को Content-Type जाँच) आएको हो, र यो जाँच पहिल्यै राम्रोसँग लेखिएको रहेछ (राम्रो कुरा — यसले "सबै शुद्ध छ" भन्ने false-positive देखाउनुको सट्टा स्पष्ट error देखाउँछ)।

यो **Node.js/Express backend लाई Cloud Functions/Cloud Run जस्तो billing-required service मा नराखी कहीं पनि नचलाइएकोले** भएको हो — architecture को समस्या हो, code को logic bug होइन।

## २. समाधान: Vercel (Free, No Billing/Card आवश्यक पर्दैन)

राम्रो कुरा — तपाईंको ZIP भित्र पहिल्यै `vercel.json` र `api/index.ts` तयार अवस्थामा थिए (सम्भवतः AI Studio export ले नै राखेको):

```
api/index.ts   → server.ts बाटै Express app import गरेर serverless function बनाउँछ
vercel.json    → /api/* सबै request यही function मा route गर्छ
```

अर्थात् तपाईंको backend (Gemini call, chunking, rule-engine, document parsing — सबै) Vercel मा **एउटै deployment** मा चल्छ। थप कुनै अर्को free backend service खोज्नु पर्दैन।

**Vercel Hobby plan सम्पूर्ण free हो, credit card/billing आवश्यक पर्दैन।** (केवल व्यक्तिगत/non-commercial प्रयोगका लागि हो — व्यावसायिक प्रयोगमा Pro plan चाहिन्छ, यो कुरा पारदर्शी रूपमा बताउनु उचित ठानें।)

### Firebase को के हुन्छ?

`src/firebase/config.ts` हेर्दा Firebase **Login/Auth का लागि मात्र** प्रयोग भएको छ (Firestore/Storage/Hosting होइन)। Firebase Auth client-side SDK हो — यो billing बिना नै free मा चल्छ, र यसमा कुनै परिवर्तन गर्नु परेन। **Firebase Hosting भने अब चाहिँदैन** — किनभने Vercel ले नै frontend (dist) र backend (api/) दुवै एउटै domain मा serve गर्छ, अलग-अलग hosting/CORS को झन्झट पर्दैन।

## ३. के-के परिवर्तन गरें

| File | परिवर्तन | किन |
|---|---|---|
| `server.ts` | Duplicate/unreachable `/api/health` route हटाइयो | Express मा उही path दुई पटक भएकोले दोस्रो कहिल्यै चल्दैनथ्यो — dead code, debugging मा भ्रम पार्थ्यो |
| `vercel.json` | `functions.api/index.ts.maxDuration: 60` थपियो | तपाईंको लामो document (३०,००० अक्षरसम्म) लाई ६,५०० अक्षरका टुक्रामा बाँडेर क्रमशः धेरै पटक Gemini बोलाउँछ — यो Vercel को default 5-10 सेकेन्ड timeout भन्दा लामो समय लाग्न सक्छ। ६० सेकेन्ड Vercel Hobby (free) plan मा अनुमति दिइने अधिकतम हो |

**अरू कुनै UI, design, checking logic, वा existing feature छोइएको छैन** — जस्तो तपाईंले अनुरोध गर्नुभएको थियो।

## ४. Deploy गर्ने Steps

### Step 1 — Vercel account बनाउनुहोस्
https://vercel.com मा GitHub/GitLab/Email बाट free signup गर्नुहोस्। **कुनै credit card माग्दैन।**

### Step 2 — Code लाई GitHub मा push गर्नुहोस्
```bash
git init
git add .
git commit -m "Fix: Vercel deployment ready"
git remote add origin <तपाईंको GitHub repo URL>
git push -u origin main
```

### Step 3 — Vercel मा Import गर्नुहोस्
Vercel Dashboard → "Add New Project" → आफ्नो GitHub repo select गर्नुहोस् → Import.
Vercel ले `vercel.json` बाट build settings आफैं detect गर्छ (`vite build`, `dist` output)।

### Step 4 — Environment Variable सेट गर्नुहोस् (सबैभन्दा महत्त्वपूर्ण)
Vercel Project → Settings → Environment Variables मा:

```
GEMINI_API_KEY = <तपाईंको वास्तविक Gemini API key>
```

**यो key कहिल्यै frontend मा जाँदैन** — `server.ts` मा `process.env.GEMINI_API_KEY` server-side (Node.js serverless function) भित्र मात्र पढिन्छ, browser bundle मा compile हुँदैन। यसैले सुरक्षित छ।

(Firebase client keys — `VITE_FIREBASE_API_KEY` आदि — ती secret होइनन्, अहिले जस्तै default value सहित code मै राख्दा पनि हुन्छ, वा चाहेमा अलग्गै env variable राख्न सक्नुहुन्छ।)

### Step 5 — Deploy
"Deploy" थिच्नुहोस्। २-३ मिनेटमा live URL (जस्तै `your-project.vercel.app`) पाउनुहुन्छ।

### Step 6 — Custom domain (वैकल्पिक)
चाहेमा Vercel Project → Settings → Domains मा आफ्नो domain जोड्न सक्नुहुन्छ (यो पनि free हो)।

## ५. Deploy पछि अनिवार्य Production Test

म आफैं (यो sandbox मा internet access नभएकोले) `npm install` र वास्तविक Gemini API call test गर्न सक्दिनँ — यो इमानदारीपूर्वक बताउनु जरुरी ठानें। तपाईंले Deploy पछि यी test आफैं गर्नुहोस्:

1. `https://your-project.vercel.app/api/health` खोल्नुहोस् → JSON फर्किनुपर्छ (`"status":"ok"`, `"geminiConfigured":true`)। HTML आयो भने environment variable/deployment मा समस्या छ।
2. Portal खोलेर माथिको सरकारी paragraph paste गरी जाँच्नुहोस् — Preview मा जस्तै ८-१० वटा अशुद्धता (मिती→मिति, प्राप्त्र→प्राप्त आदि) आउनुपर्छ।
3. `.docx` file upload गरेर टेस्ट गर्नुहोस् (`/api/parse-doc`)।
4. एउटा साह्रै ठूलो अनावश्यक request पठाएर वा `GEMINI_API_KEY` अस्थायी रूपमा हटाएर error case हेर्नुहोस् — "सबै शुद्ध छ" जस्तो गलत result नआएको सुनिश्चित गर्नुहोस् (यो logic पहिल्यै `server.ts` मा राम्रोसँग handle गरिएको छ)।

## ६. पारदर्शी रूपमा थाहा पाउनुपर्ने limitation

- **Vercel Hobby = personal/non-commercial use।** यदि यो portal कुनै संस्था/व्यावसायिक रूपमा धेरै प्रयोगकर्ताले प्रयोग गर्ने हो भने Vercel को Terms अनुसार Pro plan ($20/month) उपयुक्त हुन्छ। तर व्यक्तिगत/प्रयोगात्मक प्रयोगका लागि Hobby पूर्ण free छ।
- **Request body/file upload size limit ≈ 4.5MB** Vercel serverless function मा (तपाईंको multer config ले 25MB सम्म अनुमति दिए पनि)। सामान्य टेक्स्ट/.docx document का लागि यो पर्याप्त हुन्छ, तर धेरै ठूलो image-heavy .docx भए 413 error आउन सक्छ।
- **Function timeout 60 सेकेन्ड (Hobby)।** धेरै लामो document (नजिक ३०,००० अक्षर, धेरै chunk) मा Gemini ढिलो भयो भने timeout हुन सक्छ। भयो भने chunk size घटाउने वा parallel Promise.all मा चलाउने optimization पछि गर्न सकिन्छ।
