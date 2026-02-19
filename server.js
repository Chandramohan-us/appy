require("dotenv").config();
const express = require("express");
const cors = require("cors");
const { GoogleGenerativeAI } = require("@google/generative-ai");
const { v4: uuidv4 } = require("uuid");
const path = require("path");

const app = express();
app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, "public")));

// In-memory session store
const sessions = {};

// Initialize Gemini
const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
const model = genAI.getGenerativeModel({ model: "gemini-1.5-flash" });

const QUESTIONS = [
  "Describe what happened.",
  "Explain the timeline in detail.",
  "Tell the story again in reverse order.",
  "Why did you make those decisions?",
];

// Helper: parse JSON from Gemini response (handles markdown fences)
function parseJSON(text) {
  const clean = text.replace(/```json\n?|```\n?/g, "").trim();
  return JSON.parse(clean);
}

// Helper: call Gemini with retry on rate limit
async function callGemini(prompt, retries = 3) {
  for (let i = 0; i < retries; i++) {
    try {
      const result = await model.generateContent(prompt);
      return result.response.text();
    } catch (err) {
      if (err.status === 429 && i < retries - 1) {
        await new Promise((r) => setTimeout(r, 2000 * (i + 1)));
      } else {
        throw err;
      }
    }
  }
}

// POST /api/start — create a new session
app.post("/api/start", (req, res) => {
  const sessionId = uuidv4();
  sessions[sessionId] = { responses: [], results: null, createdAt: Date.now() };
  res.json({ sessionId, questions: QUESTIONS });
});

// POST /api/analyze — receive all responses and run analysis
app.post("/api/analyze", async (req, res) => {
  const { sessionId, responses } = req.body;

  if (!sessionId || !sessions[sessionId]) {
    return res.status(400).json({ error: "Invalid session." });
  }
  if (!responses || responses.length !== QUESTIONS.length) {
    return res
      .status(400)
      .json({ error: `Expected ${QUESTIONS.length} responses.` });
  }

  sessions[sessionId].responses = responses;

  try {
    // Step 1: Analyze each response individually
    const analysisResults = [];

    for (let i = 0; i < responses.length; i++) {
      const prompt = `You are an expert in forensic linguistics and behavioral psychology.
Analyze this response for:
- Evasive language
- Emotional stress
- Cognitive load
- Over-explanation
- Vagueness

Return ONLY valid JSON (no markdown, no explanation):
{
  "linguistic_risk_score": 0-100,
  "stress_indicator_score": 0-100,
  "cognitive_load_score": 0-100,
  "deception_probability_estimate": 0-100,
  "reasoning_summary": ""
}

Response:
"${responses[i]}"`;

      const raw = await callGemini(prompt);
      const parsed = parseJSON(raw);
      analysisResults.push(parsed);
    }

    // Step 2: Compare response 1 and response 3 for inconsistencies
    const comparisonPrompt = `Compare these two responses and detect inconsistencies.

Return ONLY valid JSON (no markdown, no explanation):
{
  "contradiction_score": 0-100,
  "inconsistency_summary": ""
}

Response A:
"${responses[0]}"

Response B:
"${responses[2]}"`;

    const compRaw = await callGemini(comparisonPrompt);
    const comparison = parseJSON(compRaw);

    // Step 3: Calculate final risk score
    const avgLinguistic =
      analysisResults.reduce((s, r) => s + r.linguistic_risk_score, 0) /
      analysisResults.length;
    const avgStress =
      analysisResults.reduce((s, r) => s + r.stress_indicator_score, 0) /
      analysisResults.length;
    const avgCognitive =
      analysisResults.reduce((s, r) => s + r.cognitive_load_score, 0) /
      analysisResults.length;
    const contradictionScore = comparison.contradiction_score;

    const finalScore =
      avgLinguistic * 0.4 +
      contradictionScore * 0.3 +
      avgStress * 0.2 +
      avgCognitive * 0.1;

    const riskLevel =
      finalScore <= 30 ? "Low" : finalScore <= 60 ? "Moderate" : "High";

    const sessionResult = {
      finalScore: Math.round(finalScore),
      riskLevel,
      breakdown: {
        linguisticRisk: Math.round(avgLinguistic),
        stressScore: Math.round(avgStress),
        cognitiveLoad: Math.round(avgCognitive),
        inconsistencyScore: Math.round(contradictionScore),
      },
      perResponseAnalysis: analysisResults.map((r, i) => ({
        question: QUESTIONS[i],
        response: responses[i],
        ...r,
      })),
      inconsistencyAnalysis: comparison,
    };

    sessions[sessionId].results = sessionResult;

    res.json(sessionResult);
  } catch (err) {
    console.error("Analysis error:", err);
    res.status(500).json({ error: "Analysis failed: " + err.message });
  }
});

// GET /api/session/:id — retrieve session results
app.get("/api/session/:id", (req, res) => {
  const session = sessions[req.params.id];
  if (!session) return res.status(404).json({ error: "Session not found." });
  res.json(session);
});

// Catch-all: serve index.html
app.get("*", (req, res) => {
  res.sendFile(path.join(__dirname, "public", "index.html"));
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`AI Behavioral Risk Interview running at http://localhost:${PORT}`);
});
