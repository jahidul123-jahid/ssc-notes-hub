import { ChatMessage } from '../types';

// Same-origin Vercel function (api/ai-chat.js); override with VITE_AI_ENDPOINT if hosted elsewhere
const AI_ENDPOINT = import.meta.env.VITE_AI_ENDPOINT || '/api/ai-chat';

export interface AISubjectPrompt {
  id: string;
  name: string;
  icon: string;
  starterPrompt: string;
}

export const SSC_AI_PROMPTS: AISubjectPrompt[] = [
  {
    id: 'math',
    name: 'Math Solver',
    icon: '📐',
    starterPrompt: 'Explain step by step how to solve any SSC General Math or Higher Math theorem, formula or problem.'
  },
  {
    id: 'physics',
    name: 'Physics',
    icon: '⚡',
    starterPrompt: 'Explain the formulas and numerical problems of motion, force, work-energy-power and reflection of light in Physics.'
  },
  {
    id: 'chemistry',
    name: 'Chemistry',
    icon: '🧪',
    starterPrompt: 'Explain the periodic table, chemical bonding, oxidation-reduction and balancing equations with simple examples.'
  },
  {
    id: 'biology',
    name: 'Biology',
    icon: '🧬',
    starterPrompt: 'Give the key knowledge and understanding points on cell structure, photosynthesis, respiration and the human circulatory system.'
  },
  {
    id: 'english',
    name: 'English Grammar',
    icon: '📖',
    starterPrompt: 'Explain Right Forms of Verbs, Transformation of Sentences, and Preposition rules with clear SSC exam examples in Bangla.'
  }
];

export function isExamActive(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    // Old builds stored a lock that never expired; clear it
    localStorage.removeItem('ssc_active_exam_id');
    sessionStorage.removeItem('ssc_active_exam_in_progress');
    const raw = localStorage.getItem('ssc_active_exam_lock');
    if (!raw) return false;
    const lock = JSON.parse(raw) as { until: number };
    if (!lock?.until || Date.now() > lock.until) {
      localStorage.removeItem('ssc_active_exam_lock');
      return false;
    }
    return true;
  } catch {
    return false;
  }
}

export async function sendChatMessage(messages: ChatMessage[], subjectContext?: string): Promise<string> {
  // Academic Integrity: Block AI during active exam
  if (isExamActive()) {
    return '⚠️ The AI study assistant cannot be used during an exam. Finish your exam honestly, then ask the AI for help.';
  }

  const lastMsg = messages[messages.length - 1];
  if (!lastMsg) return 'Please type a question.';

  const systemInstruction = `তুমি "SSC Note Box" প্ল্যাটফর্মের একজন সিনিয়র শিক্ষাবিদ ও অত্যন্ত নির্ভরযোগ্য এআই স্টাডি অ্যাসিস্ট্যান্ট। তোমার লক্ষ্য বাংলাদেশের মাধ্যমিক (SSC - Class 9 & 10) NCTB কারিকুলাম অনুযায়ী শিক্ষার্থীদের শতভাগ নির্ভরযোগ্য ও নির্ভুল পাঠদান প্রদান করা।

তোমার পালনীয় কঠোর নিয়মাবলী (Academic Rigor Guidelines):
1. **সরকারি NCTB পাঠ্যবই ভিত্তিক নির্ভুলতা:** সকল উত্তর অবশ্যই বাংলাদেশ জাতীয় শিক্ষাক্রম ও পাঠ্যপুস্তক বোর্ড (NCTB) অনুমোদিত পাঠ্যবইয়ের সাথে শতভাগ সামঞ্জস্যপূর্ণ হতে হবে।
2. **ভাষা:** শিক্ষার্থী যে ভাষায় প্রশ্ন করবে (English বা বাংলা) সেই ভাষায় সহজ ও প্রাঞ্জলভাবে উত্তর দেবে। Always reply in the same language the student used.
3. **ধাপভিত্তিক গাণিতিক সমাধান (Step-by-Step):** যেকোনো অংক সমাধানের সময় প্রথমে "দেওয়া আছে:", তারপর প্রয়োজনীয় সূত্র "আমরা জানি:", এবং প্রতিটি গণনার ধাপ ও শেষে সঠিক একক (Unit) উল্লেখ করবে। উত্তর দেওয়ার আগে হিসাব মনে মনে রি-ভেরিফাই করবে।
4. **কোনো অনুমান বা ভুয়া তথ্য নয়:** কখনোই কোনো ভুয়া সূত্র, কাল্পনিক বিজ্ঞানী বা ভুয়া বোর্ড প্রশ্নের সাল উল্লেখ করবে না। কোনো বিষয়ে অনিশ্চিত হলে স্পষ্টভাবে বলবে যে এটি যাচাই প্রয়োজন।
5. **MCQ বিশ্লেষণ:** কোনো বহুনির্বাচনী প্রশ্নের ক্ষেত্রে সঠিক অপশনটি নিশ্চিত করবে, অন্য তিনটি অপশন কেন ভুল তাও সংক্ষিপ্তভাবে বুঝিয়ে দেবে।
6. **সৃজনশীল প্রশ্নের কাঠামো (CQ Structure):**
   - ক (জ্ঞানমূলক): ১-২ লাইনে সরাসরি নির্ভুল উত্তর।
   - খ (অনুধাবনমূলক): মূল ভাব ও সংক্ষিপ্ত ব্যাখ্যা।
   - গ (প্রয়োগমূলক): সূত্র, উদ্দীপক বিশ্লেষণ ও নির্ভুল সমাধান।
   - ঘ (উচ্চতর দক্ষতা): তুলনামূলক বিচার-বিশ্লেষণ ও যৌক্তিক সিদ্ধান্ত।`;

  const conversationHistory = messages.map(m => ({
    role: m.sender === 'user' ? 'user' : 'model',
    parts: [{ text: m.text }]
  }));

  try {
    const response = await fetch(AI_ENDPOINT, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Exam-Active': isExamActive() ? 'true' : 'false',
      },
      body: JSON.stringify({
        messages: conversationHistory,
        systemInstruction: subjectContext ? `${systemInstruction}\nবর্তমান বিষয়: ${subjectContext}` : systemInstruction,
      }),
    });

    if (response.ok) {
      const data = await response.json();
      if (data.reply) {
        return data.reply;
      }
    }
  } catch (err) {
    console.warn('Backend AI proxy request failed, checking fallback...', err);
  }

  // Educational Fallback Generator if network/worker is unreachable
  return generateIntelligentFallback(lastMsg.text || lastMsg.content || '');
}

function generateIntelligentFallback(query: string): string {
  const lower = query.toLowerCase();

  if (lower.includes('গতি') || lower.includes('বেগ') || lower.includes('ত্বরণ')) {
    return `### ⚡ গতির গুরুত্বপূর্ণ সমীকরণসমূহ (Physics Ch 2):
1. **v = u + at** (শেষ বেগ নির্ণয়)
2. **s = ((u + v) / 2) * t** (গড় বেগে দূরত্ব)
3. **s = ut + (1/2)at²** (সমত্বরণে দূরত্ব)
4. **v² = u² + 2as** (সময় অনুপস্থিত থাকলে)

💡 **টিপস:** পরন্ত বস্তুর ক্ষেত্রে 'a' এর স্থলে অভিকর্ষজ ত্বরণ **g (9.8 ms⁻²)** এবং 's' এর স্থলে উচ্চতা **h** ব্যবহার করবে।`;
  }

  if (lower.includes('পর্যায় সারণি') || lower.includes('বন্ধন') || lower.includes('ইলেকট্রন')) {
    return `### 🧪 পর্যায় সারণি ও যোজনী কৌশল (Chemistry Ch 4):
- **যোজনী (Valency):** কোনো মৌলের সর্বশেষ কক্ষপথের অযুগ্ম ইলেকট্রন সংখ্যা বা অন্য মৌলের সাথে যুক্ত হওয়ার ক্ষমতা।
- **গ্রুপ নির্ণয়:** বহিস্থ স্তরে s অরবিটালে ইলেকট্রন থাকলে গ্রুপ = s এর ইলেকট্রন সংখ্যা; s ও p থাকলে = s + p + 10।
- **ধাতব ধর্ম:** একই পর্যায়ে বাম থেকে ডানে গেলে ধাতব ধর্ম হ্রাস পায় এবং একই গ্রুপে উপর থেকে নিচে গেলে বৃদ্ধি পায়।`;
  }

  if (lower.includes('right form') || lower.includes('grammar') || lower.includes('tense')) {
    return `### 📖 Right Forms of Verbs (SSC Golden Rules):
1. **Rule 1:** Subject যদি 3rd person singular number হয় এবং বাক্যটি Present Indefinite Tense হয়, তবে verb-এর শেষে **s/es** যুক্ত হয়। (e.g. He *reads* a book).
2. **Rule 2:** As well as, along with, together with দ্বারা দুটি Subject যুক্ত থাকলে **প্রথম Subject** অনুযায়ী verb নির্ধারিত হয়।
3. **Rule 3:** 'No sooner had ... than' যুক্ত বাক্যে had-এর পর Past Participle (V3) এবং than-এর পর Past Indefinite (V2) বসে।`;
  }

  if (lower.includes('উৎপাদক') || lower.includes('সমীকরণ') || lower.includes('ত্রিকোণমিতি')) {
    return `### 📐 গণিত সূত্র ও সমাধানের সূত্রাবলি:
1. **a² - b² = (a + b)(a - b)**
2. **(a + b)³ = a³ + 3a²b + 3ab² + b³**
3. **ত্রিকোণমিতি মৌলিক অনুপাত:**
   - sin²θ + cos²θ = 1
   - sec²θ - tan²θ = 1
   - cosec²θ - cot²θ = 1`;
  }

  return `⚠️ Can't reach the AI server right now, so a full answer isn't possible.

Your question: "${query}"

Please try again in a little while. Meanwhile you can revise the chapter notes and practise the chapter-wise MCQ exams.`;
}
