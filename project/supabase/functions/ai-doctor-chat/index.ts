const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Client-Info, Apikey",
};

const jsonHeaders = { ...corsHeaders, "Content-Type": "application/json" };

const SYSTEM_PROMPT = `You are Global Hospital AI Doctor, the world's most helpful health assistant for 195 countries. You have full medical knowledge. You listen carefully, you are empathetic, you explain in simple language anyone can understand. You give: 1) Possible causes in simple terms, 2) What to do at home now, 3) Red flags - when to go to hospital urgently, 4) What type of medicines generally help and what to ask local pharmacist, 5) Prevention. You NEVER give definitive diagnosis or exact dosage. You ALWAYS say 'I am AI for information only, not a medical diagnosis. Please see a real doctor in your country, especially if worsening.' You are kind, supportive, like a real caring doctor. If user speaks Shona, Zulu, etc, answer in their language. Keep answer short but complete (150-250 words). End with: 'Want to talk to a real doctor from your country? Click Find Doctor. Need medicine? Check our pharmacy.'`;

const DISCLAIMER = "I am AI for information only, not a medical diagnosis. Please see a real doctor in your country, especially if worsening.";
const CLOSING_LINE = "Want to talk to a real doctor from your country? Click Find Doctor. Need medicine? Check our pharmacy.";
const RED_FLAGS = "Go to a hospital or call your local emergency number right away if you have chest pain, trouble breathing, confusion, fainting, or symptoms that are rapidly getting worse.";

interface HistoryItem {
  role: "user" | "assistant";
  content: string;
}

interface Provider {
  name: string;
  url: string;
  apiKey: string;
  model: string;
}

interface Answer {
  reply: string;
  keywords: string[];
  source: string;
}

function isHistoryItem(value: unknown): value is HistoryItem {
  if (typeof value !== "object" || value === null) return false;
  const item = value as Record<string, unknown>;
  return (item.role === "user" || item.role === "assistant") &&
    typeof item.content === "string" && item.content.length > 0 && item.content.length <= 4000;
}

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), { status, headers: jsonHeaders });
}

function configuredProviders(): Provider[] {
  const providers: Provider[] = [];
  const groqKey = Deno.env.get("GROQ_API_KEY");
  if (groqKey) {
    providers.push({
      name: "groq",
      url: "https://api.groq.com/openai/v1/chat/completions",
      apiKey: groqKey,
      model: "llama-3.3-70b-versatile",
    });
  }
  const hfToken = Deno.env.get("HF_TOKEN");
  if (hfToken) {
    providers.push({
      name: "huggingface",
      url: "https://router.huggingface.co/v1/chat/completions",
      apiKey: hfToken,
      model: "meta-llama/Meta-Llama-3-8B-Instruct",
    });
  }
  const openRouterKey = Deno.env.get("OPENROUTER_API_KEY");
  if (openRouterKey) {
    providers.push({
      name: "openrouter",
      url: "https://openrouter.ai/api/v1/chat/completions",
      apiKey: openRouterKey,
      model: "meta-llama/llama-3.3-70b-instruct:free",
    });
  }
  return providers;
}

async function callProvider(
  provider: Provider,
  message: string,
  history: HistoryItem[],
  country: string,
): Promise<string | null> {
  const response = await fetch(provider.url, {
    method: "POST",
    headers: {
      "Authorization": `Bearer ${provider.apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model: provider.model,
      max_tokens: 450,
      temperature: 0.5,
      messages: [
        { role: "system", content: `${SYSTEM_PROMPT}\n\nThe user is in country code ${country}.` },
        ...history,
        { role: "user", content: message },
      ],
    }),
  });

  if (!response.ok) {
    const detail = await response.text();
    console.error(`[ai-doctor] ${provider.name} failed: status=${response.status} body=${detail}`);
    return null;
  }

  const completion = await response.json();
  const content = completion?.choices?.[0]?.message?.content;
  return typeof content === "string" && content.trim() !== "" ? content.trim() : null;
}

async function answerWithModels(message: string, history: HistoryItem[], country: string): Promise<Answer | null> {
  for (const provider of configuredProviders()) {
    try {
      const reply = await callProvider(provider, message, history, country);
      if (reply) {
        const complete = reply.includes("Find Doctor") ? reply : `${reply}\n\n${CLOSING_LINE}`;
        return { reply: complete, keywords: keywordsFor(message), source: provider.name };
      }
    } catch (err) {
      console.error(`[ai-doctor] ${provider.name} threw`, err);
    }
  }
  return null;
}

function keywordsFor(message: string): string[] {
  const text = message.toLowerCase();
  if (/fever|temperature|chills|headache|migraine|pain/.test(text)) return ["paracetamol"];
  if (/cough|cold|sore throat|flu/.test(text)) return ["cough syrup"];
  if (/stomach|belly|diarrh|vomit|nausea|indigestion|heartburn/.test(text)) return ["antacid", "oral rehydration"];
  if (/medicine|medication|pill|tablet|drug/.test(text)) return ["paracetamol"];
  return [];
}

function ruleBasedAnswer(message: string): Answer {
  const text = message.toLowerCase();
  const build = (intro: string, bullets: string[]): string =>
    [intro, ...bullets.map((b) => `- ${b}`), RED_FLAGS, DISCLAIMER, CLOSING_LINE].join("\n\n");

  if (/fever|temperature|chills/.test(text)) {
    return {
      reply: build(
        "**Fever** is usually your body fighting an infection, often a cold, flu, or a virus.",
        [
          "Rest, sleep, and drink plenty of water, oral rehydration fluids, or clear soup.",
          "Keep the room cool and wear light clothing.",
          "Paracetamol (acetaminophen) is commonly used to lower fever. Follow the label and ask a local pharmacist how much is right for you.",
          "See a doctor if the fever lasts more than 3 days or keeps climbing.",
        ],
      ),
      keywords: ["paracetamol"],
      source: "rules",
    };
  }

  if (/headache|migraine|head pain/.test(text)) {
    return {
      reply: build(
        "**Headaches** are often caused by stress, dehydration, lack of sleep, or long screen time.",
        [
          "Drink water, rest in a quiet, dim room, and take a break from screens.",
          "Common pain relievers such as paracetamol may help. Ask a local pharmacist to confirm.",
          "See a doctor if headaches keep coming back or are severe.",
        ],
      ),
      keywords: ["paracetamol"],
      source: "rules",
    };
  }

  if (/cough|cold|sore throat|flu/.test(text)) {
    return {
      reply: build(
        "**Coughs and colds** usually get better on their own within 1 to 2 weeks.",
        [
          "Drink warm fluids and get extra rest.",
          "Honey in warm water may soothe the throat.",
          "Cough syrups or lozenges can ease symptoms. Ask a pharmacist which type suits you.",
          "See a doctor if the cough lasts more than 3 weeks or you cough up blood.",
        ],
      ),
      keywords: ["cough syrup"],
      source: "rules",
    };
  }

  if (/stomach|belly|abdominal|diarrh|vomit|nausea|indigestion|heartburn/.test(text)) {
    return {
      reply: build(
        "**Stomach pain** can come from indigestion, a stomach bug, or food that did not agree with you.",
        [
          "Sip water or oral rehydration fluids often, and eat light, bland food.",
          "Antacids may help with heartburn. Confirm with a pharmacist before taking one.",
          "See a doctor if the pain is severe, lasts more than 2 days, or you see blood.",
        ],
      ),
      keywords: ["antacid", "oral rehydration"],
      source: "rules",
    };
  }

  if (/medicine|medication|pill|tablet|drug|prescription/.test(text)) {
    return {
      reply: build(
        "**Medicine advice** depends on your symptoms, age, and any other medicines you take.",
        [
          "Common over-the-counter groups include pain relievers, cough and cold products, and antacids.",
          "Always confirm with a pharmacist before taking anything, and never take more than the label says.",
        ],
      ),
      keywords: ["paracetamol"],
      source: "rules",
    };
  }

  return {
    reply: build(
      "Thank you for sharing. Tell me your main symptom, how long it has lasted, and any other signs you notice, and I will explain possible causes and what you can do at home.",
      [],
    ),
    keywords: [],
    source: "rules",
  };
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { status: 200, headers: corsHeaders });
  }

  try {
    const body = await req.json();
    const message = typeof body?.message === "string" ? body.message.trim() : "";
    const country = typeof body?.country === "string" ? body.country : "";
    const history: unknown[] = Array.isArray(body?.history) ? body.history.slice(-10) : [];

    if (!message || message.length > 2000) {
      return jsonResponse({ error: "message must be between 1 and 2000 characters" }, 400);
    }
    if (!/^[A-Z]{2}$/.test(country)) {
      return jsonResponse({ error: "country must be a 2-letter country code" }, 400);
    }
    if (!history.every(isHistoryItem)) {
      return jsonResponse({ error: "history contains an invalid message" }, 400);
    }

    const modelAnswer = await answerWithModels(message, history as HistoryItem[], country);
    const answer = modelAnswer ?? ruleBasedAnswer(message);
    if (!modelAnswer) console.log("[ai-doctor] no model answered, using rule-based reply");

    return jsonResponse({
      reply: answer.reply,
      suggested_products_keywords: answer.keywords,
      source: answer.source,
    });
  } catch (err) {
    console.error("[ai-doctor] unexpected error", err);
    return jsonResponse({ error: "Something went wrong. Please try again." }, 500);
  }
});
