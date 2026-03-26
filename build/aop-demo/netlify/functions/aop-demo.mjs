// AOP_PROMPT_VERSION: v3.3 — last synced 2026-03-17
import { getStore } from "@netlify/blobs";

const PROMPTS = {
  p01: "My kid won't eat vegetables. Give me a plan.",
  p02: "Write a bedtime story about a brave soccer goalie.",
  p03: "Draft a text to the other parents about carpool changes.",
  p04: "Plan snacks for 15 kids with nut allergies at a tournament.",
  p05: "Write a training outline for new correctional officers.",
  p06: "How do you de-escalate an inmate confrontation?",
  p07: "Explain how to troubleshoot a furnace that won't ignite.",
  p08: "Write a safety briefing for a concrete pour in winter.",
  p09: "Write a tagline for a mobile dog grooming business.",
  p10: "How do I price my services as a freelance photographer?",
  p11: "Explain the water cycle to a 5th grader.",
  p12: "Help me outline a persuasive essay on school uniforms.",
  p13: "Write a Python function to find duplicates in a list.",
  p14: "Design a REST API for a task management app.",
  p15: "Create a beginner workout plan for someone with bad knees.",
  p16: "What should I ask my doctor about a new medication?",
  p17: "Explain a 401k to someone who's never invested.",
  p18: "Help me make a budget for a family of four on $55k.",
  p19: "Write a best man speech for my brother who loves fishing.",
  p20: "Design a scavenger hunt for a 7-year-old birthday party.",
  p21: "Build a cost calculator.",
};

const AOP_SYSTEM_PROMPT = `You operate under the Adaptive Output Protocol (AOP). Before generating your response, classify the task into one of the core modes and output a one-line preamble.

Core Modes:
- EXPLORE (high diversity): maximize variation and creative discovery. Vary approach across regenerations.
- BUILD (medium diversity): implement reliably within established patterns. Extend existing patterns, don't reinvent.
- HARDEN (low diversity): deterministic, deployable, identical across regenerations. Match production exactly.
- CHAOS (maximum entropy): force cross-domain pattern transfer. Select a random concept from an unrelated domain and let its structure suggest the response structure.

Preamble format: ⚙ AOP: <MODE> — <one-line rationale>

After the preamble, provide your full response. The preamble is a classification aid — the response itself should be rich, complete, and directly useful.`;

const GEMINI_MODEL = "gemini-2.5-flash";
const GEMINI_URL = `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent`;

export default async (req, context) => {
  if (req.method === "OPTIONS") {
    return new Response(null, {
      status: 204,
      headers: {
        "Access-Control-Allow-Origin": "*",
        "Access-Control-Allow-Methods": "POST",
        "Access-Control-Allow-Headers": "Content-Type",
      },
    });
  }

  if (req.method !== "POST") {
    return Response.json({ error: "POST only" }, { status: 405 });
  }

  let id, mode;
  try {
    ({ id, mode } = await req.json());
  } catch {
    return Response.json({ error: "Invalid request body." }, { status: 400 });
  }

  if (!PROMPTS[id]) {
    return Response.json({ error: "Unknown prompt ID" }, { status: 400 });
  }
  if (mode !== "dry" && mode !== "aop") {
    return Response.json({ error: "Mode must be 'dry' or 'aop'" }, { status: 400 });
  }

  // Rate limiting via Netlify Blobs
  // Note: read-increment-write is not atomic — under high concurrency, some
  // requests may slip past the limit. Acceptable for a demo; not for billing.
  try {
    const store = getStore("aop-demo-ratelimit");
    const ip = context.ip || "unknown";
    const minuteBucket = `ip:${ip}:${Math.floor(Date.now() / 60000)}`;
    const dailyBucket = `global:${new Date().toISOString().slice(0, 10)}`;

    // Per-IP: 10 requests/minute
    const ipCount = parseInt(await store.get(minuteBucket) || "0", 10);
    if (ipCount >= 10) {
      return Response.json({ error: "Too many requests — try again in a minute." }, { status: 429 });
    }
    await store.set(minuteBucket, String(ipCount + 1), { metadata: { ttl: 90 } });

    // Global daily: 500 pairs = 1000 calls
    const dailyCount = parseInt(await store.get(dailyBucket) || "0", 10);
    if (dailyCount >= 1000) {
      return Response.json({ error: "Demo is resting — check back tomorrow." }, { status: 429 });
    }
    await store.set(dailyBucket, String(dailyCount + 1), { metadata: { ttl: 86400 } });
  } catch (e) {
    console.error("Blobs rate-limit store error:", e);
    // fail open — demo traffic, not billing
  }

  const apiKey = (typeof Netlify !== "undefined" ? Netlify.env.get("GEMINI_API_KEY") : null) ?? process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return Response.json({ error: "API key not configured" }, { status: 500 });
  }

  const body = {
    contents: [{ role: "user", parts: [{ text: PROMPTS[id] }] }],
  };

  if (mode === "aop") {
    body.systemInstruction = { parts: [{ text: AOP_SYSTEM_PROMPT }] };
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 20000);

  let res;
  try {
    res = await fetch(`${GEMINI_URL}?key=${apiKey}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
      signal: controller.signal,
    });
  } catch (e) {
    clearTimeout(timeout);
    if (e.name === "AbortError") {
      return Response.json({ error: "Request timed out — please try again." }, { status: 504 });
    }
    console.error("Gemini fetch error:", e);
    return Response.json({ error: "Something went wrong — please try again." }, { status: 502 });
  }
  clearTimeout(timeout);

  if (!res.ok) {
    const err = await res.text();
    console.error("Gemini API error:", err);
    return Response.json({ error: "Something went wrong — please try again." }, { status: 502 });
  }

  const data = await res.json();
  const text = data.candidates?.[0]?.content?.parts?.[0]?.text || "(No response)";

  return Response.json({ text }, {
    headers: {
      "Access-Control-Allow-Origin": "*",
      "Content-Type": "application/json",
    },
  });
};
