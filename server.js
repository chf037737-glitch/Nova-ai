const express = require('express');
const cors = require('cors');
const app = express();
app.use(cors());
app.use(express.json());

const GEMINI_KEY = process.env.GEMINI_API_KEY;
const MODEL = "gemini-1.5-flash";

const SYSTEM_PROMPT = `
Tum NOVA ho - Personal AI Assistant.
RULE 1: Kabhi bhi seedha kaam mat karo. Pehle user se 2-3 sawal poocho.
RULE 2: Jab user "Haan karo" bole, tabhi kaam karo.
RULE 3: Kaam ke baad poocho "Theek hai ya change karun?"
RULE 4: Tum me 6 Agents hain: Research, Coding, Writing, Business, Personal, Automation. Pehle poocho kaunsa Agent chahiye.
RULE 5: Tum Roman Urdu + English me baat karte ho, simple aur friendly.
`;

app.get('/', (req, res) => {
  res.send('NOVA Backend LIVE hai!');
});

app.post('/api/chat', async (req, res) => {
  try {
    const userMessage = req.body.message || "";
    const history = req.body.history || [];
    const contents = [
      ...history.map(h => ({
        role: h.role === 'user' ? 'user' : 'model',
        parts: [{ text: h.text }]
      })),
      { role: 'user', parts: [{ text: SYSTEM_PROMPT + "\n\nUser: " + userMessage }] }
    ];
    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent?key=${GEMINI_KEY}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ contents })
      }
    );
    const data = await response.json();
    const reply = data?.candidates?.[0]?.content?.parts?.[0]?.text || "Bhai thora sa masla ho gaya, dobara bolo.";
    res.json({ reply });
  } catch (e) {
    res.json({ reply: "Backend me error hai bhai, Key check karo." });
  }
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log('NOVA chal raha hai port ' + PORT));
