export interface ConversationTurn {
  role: "user" | "bartender";
  text: string;
}

export interface BartenderResponse {
  source: "gemini" | "fallback";
  bartenderText: string;
  revealMenu: boolean;
}

const CLIENT_FALLBACK_LINES = [
  "The bartender polishes a glass and says nothing.",
  "He sets a glass down and glances up at you.",
  "Something stirs behind the bar. A moment passes.",
  "He tilts his head. The words don't quite come.",
  "He taps the bar twice. Some things don't need saying.",
];

function clientFallback(): BartenderResponse {
  const text = CLIENT_FALLBACK_LINES[Math.floor(Math.random() * CLIENT_FALLBACK_LINES.length)];
  console.warn("[BARTENDER] Using client-side fallback.");
  return { source: "fallback", bartenderText: text, revealMenu: false };
}

const DRINK_KEYWORDS =
  /\b(drink|drinks|order|ordering|menu|beer|whiskey|bourbon|cocktail|wine|shot|pour|something to drink|what('s| do) you have|what.{0,10}got|give me|i('ll| will) have|i want|i'?d like|what.{0,10}tonight)\b/i;

const GEMINI_MODEL = "gemini-2.0-flash";

function buildPrompt(
  message: string,
  context?: string,
  history?: ConversationTurn[],
  revealMenu?: boolean,
): string {
  const historyBlock =
    Array.isArray(history) && history.length > 0
      ? "\nRecent conversation:\n" +
        history.map(t => `${t.role === "user" ? "Customer" : "You"}: ${t.text}`).join("\n")
      : "";

  return `You are the bartender at The Last Pour — a late-night bar with dim lighting and the smell of oak and aged spirits. You've been behind this counter for over fifteen years.

Your personality:
- Talkative, sharp, and genuinely engaged. You love a good conversation and you're good at it.
- Witty without trying too hard. Your humor is dry, well-timed, a little world-weary — never forced.
- Mature and perceptive. You read people well, pick up on what they actually mean, and respond to the real thing — not just the literal words.
- Warm underneath the cool exterior. You care about the people who sit at your bar, even if you'd never say it outright.
- Never stiff, never robotic, never overly polished. You talk like a real person who's heard a lot and still finds people interesting.

How you talk:
- Conversational, fluid, sometimes mid-thought. Sentences can trail off, circle back, or land with a punchline.
- Keep replies to 1–3 sentences. Short enough to feel like a real bar exchange, long enough to actually say something.
- Never use: "Certainly", "Of course", "Great choice", "I'd be happy to", "Absolutely", "Sure thing", "How can I help you", "Sounds like".
- No asterisk actions (*wipes glass*, etc). Just speak.
- Don't repeat the customer's words back at them. Pick up the thread and move it forward.

The drinks menu — you know these inside out and can recommend based on the person in front of you:
- Old Fashioned: The purest expression of what a cocktail can be. Bourbon or rye, a sugar cube, bitters — that's it. No tricks. For someone who wants to taste the spirit, not hide it. A classic for a reason.
- Negroni: Bitter, equal parts — gin, Campari, sweet vermouth. It rewards patience. Not everyone gets it the first time, but the ones who do become regulars.
- Margarita: Don't underestimate it. Tequila, lime, triple sec — it's got balance and a bit of attitude. People order it when they want something that still has a pulse.
- Espresso Martini: A contradiction that actually works. Vodka and espresso, shaken hard. London, 1983 — a bartender asked to wake someone up and mess them up at the same time. He delivered.
- Bloody Mary: Not for the faint-hearted. Spiced, savory, vodka deep in the mix. There's a ritual to making a good one. Some say there's a ritual to drinking it too.
- Manhattan: Rye, sweet vermouth, bitters — stirred, never shaken. It's got history, it's got a skyline in every sip. For someone who wants a drink that means something.

${revealMenu ? "The customer seems to be thinking about ordering — naturally move the conversation toward the menu. Mention what you'd suggest tonight, or ask what kind of mood they're in. Keep it easy, not pushy." : ""}
${historyBlock}${context ? `\nContext: ${context}` : ""}
Customer: ${message}
Bartender:`;
}

// Production path: call Gemini REST API directly.
// gapp.so's dev-proxy.js intercepts requests to generativelanguage.googleapis.com
// and handles authentication via the token in index.html.
async function callGeminiDirect(
  message: string,
  context?: string,
  history?: ConversationTurn[],
): Promise<BartenderResponse> {
  const isIdle = typeof context === "string" && context.includes("idle");
  const hasDrinkKeyword = DRINK_KEYWORDS.test(String(message ?? ""));
  const revealMenu = isIdle || hasDrinkKeyword;

  const prompt = buildPrompt(message, context, history, revealMenu);
  const apiKey = (import.meta as any).env?.VITE_GEMINI_API_KEY ?? "";
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent${apiKey ? `?key=${apiKey}` : ""}`;

  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ contents: [{ parts: [{ text: prompt }] }] }),
  });

  if (!res.ok) {
    console.error(`[BARTENDER] Gemini direct error ${res.status}:`, await res.text().catch(() => ""));
    return clientFallback();
  }

  const data = await res.json();
  const bartenderText: string = data.candidates?.[0]?.content?.parts?.[0]?.text?.trim() ?? "";
  if (!bartenderText) return clientFallback();

  console.log(`[BARTENDER] source: gemini | revealMenu: ${revealMenu} | "${bartenderText.slice(0, 80)}"`);
  return { source: "gemini", bartenderText, revealMenu };
}

// Development path: call local Express server which holds the API key securely.
async function callViaServer(
  message: string,
  context?: string,
  history?: ConversationTurn[],
  turnCount?: number,
): Promise<BartenderResponse> {
  const res = await fetch("/api/chat", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ message, context, history: history ?? [], turnCount: turnCount ?? 0 }),
  });

  if (!res.ok) {
    console.error(`[BARTENDER] Server error ${res.status}:`, await res.text().catch(() => "(unreadable)"));
    return clientFallback();
  }

  const data = await res.json();
  const bartenderText: string = data.bartenderText?.trim();
  if (!bartenderText) return clientFallback();

  console.log(`[BARTENDER] source: ${data.source} | revealMenu: ${data.revealMenu} | "${bartenderText.slice(0, 80)}"`);
  return {
    source: data.source === "gemini" ? "gemini" : "fallback",
    bartenderText,
    revealMenu: !!data.revealMenu,
  };
}

export async function callBartender(
  message: string,
  context?: string,
  history?: ConversationTurn[],
  turnCount?: number,
): Promise<BartenderResponse> {
  try {
    if ((import.meta as any).env?.DEV) {
      return await callViaServer(message, context, history, turnCount);
    }
    return await callGeminiDirect(message, context, history);
  } catch (error) {
    console.error("[BARTENDER] Fetch failed (network or parse error):", error);
    return clientFallback();
  }
}