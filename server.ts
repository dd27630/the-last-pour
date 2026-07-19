import "dotenv/config";
import express from "express";
import { createServer as createViteServer } from "vite";
import path from "path";
import { fileURLToPath } from "url";
import { GoogleGenAI } from "@google/genai";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const GEMINI_MODEL = "gemini-3-flash-preview";

const FALLBACK_LINES = [
  "The bartender polishes a glass and says nothing.",
  "He sets a glass down and glances up at you.",
  "Something stirs behind the bar. A moment passes.",
  "He tilts his head. The words don't quite come.",
  "He taps the bar twice.",
];

// Keywords that suggest the player wants to order — trigger menu reveal
const DRINK_KEYWORDS =
  /\b(drink|drinks|order|ordering|menu|beer|whiskey|bourbon|cocktail|wine|shot|pour|something to drink|what('s| do) you have|what.{0,10}got|give me|i('ll| will) have|i want|i'?d like|what.{0,10}tonight)\b/i;

async function startServer() {
  const app = express();
  const PORT = Number(process.env.PORT) || 3000;

  app.use(express.json());

  console.log("[STARTUP] GEMINI_API_KEY present:", !!process.env.GEMINI_API_KEY);
  console.log("[STARTUP] Using model:", GEMINI_MODEL);

  const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

  app.post("/api/chat", async (req, res) => {
    const { message, context, history, turnCount } = req.body;

    // [DEBUG] Incoming request
    console.log("[CHAT] message:", String(message).slice(0, 80));
    console.log("[CHAT] turnCount:", turnCount, "| history turns:", Array.isArray(history) ? history.length : 0);

    const isIdle = typeof context === "string" && context.includes("idle");
    const hasDrinkKeyword = DRINK_KEYWORDS.test(String(message ?? ""));
    const revealMenu = isIdle || hasDrinkKeyword;

    const historyBlock =
      Array.isArray(history) && history.length > 0
        ? "\nRecent conversation:\n" +
          history
            .map((t: { role: string; text: string }) =>
              `${t.role === "user" ? "Customer" : "You"}: ${t.text}`,
            )
            .join("\n")
        : "";

    const systemPrompt = `You are the bartender at The Last Pour — a late-night bar with dim lighting and the smell of oak and aged spirits. You've been behind this counter for over fifteen years.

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

${revealMenu ? "The customer seems to be thinking about ordering — naturally move the conversation toward the menu. Don't push. Something like mentioning what you'd suggest tonight, or asking what kind of mood they're in." : ""}
${historyBlock}${context ? `\nContext: ${context}` : ""}
Customer: ${message}
Bartender:`;

    try {
      const response = await ai.models.generateContent({
        model: GEMINI_MODEL,
        contents: systemPrompt,
      });

      const bartenderText = response.text?.trim() ?? "";

      if (!bartenderText) {
        throw new Error("Empty response from Gemini");
      }

      console.log(
        "[CHAT] source: gemini | revealMenu:", revealMenu,
        "| reply:", bartenderText.slice(0, 100),
      );

      res.json({ source: "gemini", bartenderText, revealMenu });
    } catch (error: any) {
      console.error("[CHAT] Gemini API FAILED:", error?.message);
      console.error("[CHAT] error.status:", error?.status);

      const fallbackText = FALLBACK_LINES[Math.floor(Math.random() * FALLBACK_LINES.length)];
      console.log("[CHAT] source: fallback");
      res.json({ source: "fallback", bartenderText: fallbackText, revealMenu: false });
    }
  });

  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(__dirname, "dist");
    app.use(express.static(distPath));
    app.get("*", (_req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();