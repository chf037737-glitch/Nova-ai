
const express = require("express");
const cors = require("cors");

const app = express();

app.use(cors());
app.use(express.json({ limit: "10mb" }));

const GEMINI_KEY = process.env.GEMINI_API_KEY;
const MODEL = "gemini-3.8-flash";

const SYSTEM_PROMPT = `
You are NOVA, a helpful personal AI assistant.

You have five specialist agents:
1. Main Manager Agent
2. YouTube Agent
3. Facebook Agent
4. Instagram Agent
5. Business Agent

Automatically understand the user's request and help with the right agent.

Speak in simple Roman Urdu and English.
Give practical answers and step-by-step guidance.
Do not ask unnecessary questions.
Never pretend an action or integration is connected when it is not.
`;

app.get("/", (req, res) => {
  res.send("NOVA AI Backend is LIVE!");
});

app.get("/api/status", (req, res) => {
  res.json({
    status: "online",
    assistant: "NOVA AI",
    model: MODEL
  });
});

app.post("/api/chat", async (req, res) => {
  try {
    if (!GEMINI_KEY) {
      return res.status(500).json({
        reply: "GEMINI_API_KEY Vercel mein missing hai."
      });
    }

    const message = String(req.body.message || "").trim();

    const history = Array.isArray(req.body.history)
      ? req.body.history
      : [];

    if (!message) {
      return res.status(400).json({
        reply: "Apna message likho."
      });
    }

    const contents = [
      ...history.slice(-10).map(item => ({
        role: item.role === "assistant" ? "model" : "user",
        parts: [{ text: String(item.text || "") }]
      })),
      {
        role: "user",
        parts: [{
          text: SYSTEM_PROMPT + "\n\nUser: " + message
        }]
      }
    ];

    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-goog-api-key": GEMINI_KEY
        },
        body: JSON.stringify({
          contents,
          generationConfig: {
            temperature: 0.7,
            maxOutputTokens: 2048
          }
        })
      }
    );

    const data = await response.json();

    if (!response.ok) {
      console.error("Gemini API error:", response.status, data);

      const detail =
        data?.error?.message || "Unknown Gemini API error";

      return res.status(response.status).json({
        reply: "Gemini API error (" + response.status + "): " + detail
      });
    }

    const reply =
      data?.candidates?.[0]?.content?.parts
        ?.map(part => part.text || "")
        .join("") ||
      "NOVA ko jawab nahi mila. Dobara try karo.";

    return res.json({ reply });

  } catch (error) {
    console.error("NOVA backend error:", error);

    return res.status(500).json({
      reply: "Backend error: " + error.message
    });
  }
});

module.exports = app;
