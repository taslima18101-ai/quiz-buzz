import express from "express";
import OpenAI from "openai";
import Anthropic from "@anthropic-ai/sdk";
import { GoogleGenAI } from "@google/genai";
import "dotenv/config";

const app = express();
app.use(express.json({ limit: "20kb" }));
app.use(express.static("public"));

const providerConfig = {
  gemini: { key: "GEMINI_API_KEY", model: process.env.GEMINI_MODEL || "gemini-2.5-flash" },
  claude: { key: "ANTHROPIC_API_KEY", model: process.env.CLAUDE_MODEL || "claude-3-5-haiku-latest" },
  deepseek: { key: "DEEPSEEK_API_KEY", model: process.env.DEEPSEEK_MODEL || "deepseek-chat" },
  openai: { key: "OPENAI_API_KEY", model: process.env.OPENAI_MODEL || "gpt-4.1-mini" },
  meta: { key: "META_MODEL_API_KEY", model: process.env.META_MODEL || "muse-spark-1.3" }
};

function quizPrompt(category, difficulty, count) {
  return `বাংলা ভাষায় "${category}" বিষয়ে ${count}টি নির্ভুল বহুনির্বাচনী কুইজ প্রশ্ন তৈরি করো। কঠিনতার স্তর: ${difficulty}। ${difficulty === "Infinity" ? "ইনফিনিটি স্তরে অত্যন্ত উন্নত, বিশেষজ্ঞ-স্তরের, বহু-ধাপের বিশ্লেষণধর্মী প্রশ্ন তৈরি করো।" : "স্তর অনুযায়ী প্রশ্নের কঠিনতা নির্ধারণ করো।"} প্রশ্ন, চারটি অপশন এবং ব্যাখ্যা—সবকিছু শুধুমাত্র প্রমিত বাংলায় লিখবে।
শুধু এই JSON কাঠামো ফেরত দাও:
{"questions":[{"question":"...","options":["...","...","...","..."],"answerIndex":0,"explanation":"..."}]}
নিয়ম: প্রতিটি প্রশ্নে ঠিক চারটি আলাদা অপশন; answerIndex হবে ০-৩ এর মধ্যে JSON integer; একটি দ্ব্যর্থহীন সঠিক উত্তর; সংক্ষিপ্ত শিক্ষণীয় ব্যাখ্যা; কোনো ইংরেজি বাক্য নয়; Markdown নয়।`;
}
function extractJson(text) {
  const cleaned = String(text || "").replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/, "").trim();
  const start = cleaned.indexOf("{"), end = cleaned.lastIndexOf("}");
  if (start < 0 || end < start) throw new Error("AI did not return JSON.");
  return JSON.parse(cleaned.slice(start, end + 1));
}
async function generate(provider, prompt) {
  const cfg = providerConfig[provider];
  if (!cfg) throw Object.assign(new Error("Unsupported AI provider."), { status: 400 });
  const apiKey = process.env[cfg.key];
  if (!apiKey) throw Object.assign(new Error(`${cfg.key} is not configured on the server.`), { status: 503 });

  if (provider === "gemini") {
    const ai = new GoogleGenAI({ apiKey });
    const response = await ai.models.generateContent({
      model: cfg.model, contents: prompt,
      config: { responseMimeType: "application/json" }
    });
    return extractJson(response.text);
  }
  if (provider === "claude") {
    const client = new Anthropic({ apiKey });
    const response = await client.messages.create({
      model: cfg.model, max_tokens: 3500,
      messages: [{ role: "user", content: prompt }]
    });
    return extractJson(response.content.filter(x => x.type === "text").map(x => x.text).join("\n"));
  }
  const baseURL = provider === "deepseek"
    ? "https://api.deepseek.com"
    : provider === "meta" ? "https://api.meta.ai/v1" : undefined;
  const client = new OpenAI({ apiKey, ...(baseURL ? { baseURL } : {}) });
  const response = await client.chat.completions.create({
    model: cfg.model,
    messages: [{ role: "user", content: prompt }],
    ...(provider === "openai" ? { response_format: { type: "json_object" } } : {})
  });
  return extractJson(response.choices?.[0]?.message?.content);
}

app.post("/api/quiz", async (req, res) => {
  try {
    const provider = String(req.body?.provider || "gemini").toLowerCase();
    const category = String(req.body?.category || "General Knowledge").slice(0, 80);
    const difficulty = ["Easy", "Medium", "Hard", "Infinity"].includes(req.body?.difficulty) ? req.body.difficulty : "Medium";
    const count = Math.min(20, Math.max(1, Number(req.body?.count) || 5));
    const data = await generate(provider, quizPrompt(category, difficulty, count));
    if (!Array.isArray(data.questions) || data.questions.length !== count ||
      data.questions.some(q => typeof q.question !== "string" || !Array.isArray(q.options) ||
        q.options.length !== 4 || !Number.isInteger(q.answerIndex) ||
        q.answerIndex < 0 || q.answerIndex > 3)) {
      throw new Error("AI returned an invalid quiz structure. Try again.");
    }
    res.json(data);
  } catch (error) {
    console.error("Quiz generation error:", error);
    res.status(error.status || 502).json({ error: error.message || "AI quiz generation failed." });
  }
});

app.listen(process.env.PORT || 3000, () =>
  console.log(`Quizzy AI is running on http://localhost:${process.env.PORT || 3000}`)
);
