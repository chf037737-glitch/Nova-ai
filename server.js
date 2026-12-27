
const express = require("express");
const cors = require("cors");

const app = express();

app.use(cors());
app.use(express.json({ limit: "10mb" }));

const GEMINI_KEY = process.env.GEMINI_API_KEY;
const MODEL = "gemini-2.5-flash";

const SYSTEM_PROMPT = `
You are NOVA, a helpful personal AI assistant.
You have 5 specialist agents:
1. Main Manager Agent
2. YouTube Agent
3. Facebook Agent
4. Instagram Agent
5. Business Agent

Automatically understand the user's request and help with the right agent.
Speak in simple Roman Urdu and English.
Be friendly, clear, practical and helpful.
Do not ask unnecessary questions.
Give complete answers and step-by-step guidance when needed.
Never pretend an integration or action is connected when it is not.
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
        reply: "Gemini API key missing hai. Vercel Environment Variables mein GEMINI_API_KEY add karo."
      });
    }

    const message = req.body.message || "";
    const history = Array.isArray(req.body.history)
      ? req.body.history
      : [];

    if (!message.trim()) {
      return res.status(400).json({
        reply: "Apna message likho."
      });
    }

    const contents = [
      ...history.slice(-12).map(item => ({
        role: item.role === "assistant" ? "model" : "user",
        parts: [{ text: String(item.text || "") }]
      })),
      {
        role: "user",
        parts: [{
          text: SYSTEM_PROMPT + "\n\nUser message: " + message
        }]
      }
    ];

    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent?key=${GEMINI_KEY}`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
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
      console.error("Gemini error:", data);
      return res.status(500).json({
        reply: "AI service mein masla hai. API key aur model access check karo."
      });
    }

    const reply =
      data?.candidates?.[0]?.content?.parts?.[0]?.text ||
      "NOVA ko jawab nahi mila. Dobara try karo.";

    res.json({ reply });

  } catch (error) {
    console.error(error);
    res.status(500).json({
      reply: "NOVA backend mein error aa gaya."
    });
  }
});

// Vercel serverless deployment
module.exports = app;
