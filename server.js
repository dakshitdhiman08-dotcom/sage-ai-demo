require("dotenv").config();
const express = require("express");
const Groq = require("groq-sdk");
const app = express();
app.use(express.json());
app.use(express.static("public"));
const groq = new Groq({
  apiKey: process.env.GROQ_API_KEY
});

app.post("/generate", async (req, res) => {
  console.log("HIT /generate");
  console.log("BODY:", req.body);
  try {
    const { idea, hook, type, goal, fileName } = req.body;

    const systemPrompt = `You are a viral short-form content strategist.
You must respond with ONLY valid JSON, no markdown, no code fences, no extra text.
Use exactly this schema:
{
  "hook": "a punchy rewritten hook, 1-2 sentences",
  "script": "the full improved script, ready to read on camera",
  "structure": {
    "hook": "what happens 0-3 sec",
    "buildup": "what happens 3-10 sec",
    "payoff": "what happens 10-20 sec",
    "loop": "how it loops back to the start"
  },
  "tips": ["short actionable tip", "short actionable tip", "short actionable tip"],
  "caption": "a short social caption with 3-5 relevant hashtags",
  "score": 85
}
"score" must be an integer 1-100 rating viral potential.`;

    const userPrompt = `
Idea: ${idea}
Hook style: ${hook}
Content type: ${type}
Goal: ${goal}
${fileName ? `Attached reference file: ${fileName} (use as extra context if relevant)` : ""}
`;

    const completion = await groq.chat.completions.create({
      model: "openai/gpt-oss-20b",
      response_format: { type: "json_object" },
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user", content: userPrompt }
      ]
    });

    const raw = completion.choices[0].message.content;
    let parsed;
    try {
      parsed = JSON.parse(raw);
    } catch (parseErr) {
      console.error("JSON PARSE FAILED. RAW OUTPUT:", raw);
      return res.status(502).json({ error: "AI returned invalid JSON", raw });
    }

    res.json(parsed);
  } catch (err) {
    console.error("REAL ERROR:", err);
    res.status(500).json({ error: err.message });
  }
});

app.listen(3000, () => {
  console.log("Server running on http://localhost:3000");
});