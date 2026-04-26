// AOP Live Demo — TinyLlama 1.1B: Base vs AOP-Trained
// Backend: Ollama on GCP L4 via Cloudflare Tunnel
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

// Model pairs: base (untrained) vs AOP-trained
const MODEL_PAIRS = {
  tinyllama: {
    dry: "tinyllama",                // vanilla TinyLlama 1.1B Chat
    aop: "sll-aop-tinyllama",       // AOP-trained TinyLlama 1.1B
    label: "TinyLlama 1.1B",
  },
  gemma4: {
    dry: "gemma3:4b",               // vanilla Gemma (closest base)
    aop: "sll-gemma4-e2b-aop",      // AOP-trained Gemma 4 E2B
    label: "Gemma 4 E2B (5.1B)",
  },
};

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

  let id, mode, arch;
  try {
    ({ id, mode, arch = "tinyllama" } = await req.json());
  } catch {
    return Response.json({ error: "Invalid request body." }, { status: 400 });
  }

  if (!PROMPTS[id]) {
    return Response.json({ error: "Unknown prompt ID" }, { status: 400 });
  }
  if (mode !== "dry" && mode !== "aop") {
    return Response.json({ error: "Mode must be 'dry' or 'aop'" }, { status: 400 });
  }
  const pair = MODEL_PAIRS[arch];
  if (!pair) {
    return Response.json({ error: "Unknown architecture" }, { status: 400 });
  }

  // Rate limiting via Netlify Blobs
  try {
    const store = getStore("aop-demo-ratelimit");
    const ip = context.ip || "unknown";
    const minuteBucket = `ip:${ip}:${Math.floor(Date.now() / 60000)}`;
    const dailyBucket = `global:${new Date().toISOString().slice(0, 10)}`;

    const ipCount = parseInt(await store.get(minuteBucket) || "0", 10);
    if (ipCount >= 10) {
      return Response.json({ error: "Too many requests — try again in a minute." }, { status: 429 });
    }
    await store.set(minuteBucket, String(ipCount + 1), { metadata: { ttl: 90 } });

    const dailyCount = parseInt(await store.get(dailyBucket) || "0", 10);
    if (dailyCount >= 1000) {
      return Response.json({ error: "Demo is resting — check back tomorrow." }, { status: 429 });
    }
    await store.set(dailyBucket, String(dailyCount + 1), { metadata: { ttl: 86400 } });
  } catch (e) {
    console.error("Blobs rate-limit store error:", e);
  }

  // Ollama backend URL — set via Netlify env var (points to CF Tunnel)
  const ollamaUrl = (typeof Netlify !== "undefined" ? Netlify.env.get("OLLAMA_URL") : null)
    ?? process.env.OLLAMA_URL;
  if (!ollamaUrl) {
    return Response.json({ error: "Backend not configured" }, { status: 500 });
  }

  const model = pair[mode];
  const body = {
    model,
    prompt: PROMPTS[id],
    stream: false,
    options: {
      temperature: 0.7,
      num_predict: 1024,
    },
  };

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 60000); // 60s for small model

  let res;
  try {
    res = await fetch(`${ollamaUrl}/api/generate`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
      signal: controller.signal,
    });
  } catch (e) {
    clearTimeout(timeout);
    if (e.name === "AbortError") {
      return Response.json({ error: "Model is thinking hard — try again." }, { status: 504 });
    }
    console.error("Ollama fetch error:", e);
    return Response.json({ error: "Backend offline — the GPU may be sleeping." }, { status: 502 });
  }
  clearTimeout(timeout);

  if (!res.ok) {
    const err = await res.text();
    console.error("Ollama API error:", err);
    return Response.json({ error: "Backend error — please try again." }, { status: 502 });
  }

  const data = await res.json();
  const text = data.response || "(No response)";

  return Response.json(
    { text, model, mode },
    {
      headers: {
        "Access-Control-Allow-Origin": "*",
        "Content-Type": "application/json",
      },
    },
  );
};
