require("dotenv").config();
const express = require("express");
const bodyParser = require("body-parser");
const axios = require("axios");
const cors = require("cors");

const app = express();
const PORT = process.env.PORT || 3000;

// ✅ Enable CORS for frontend
app.use(cors({
  origin: "https://swipe-interview-assistant-3.onrender.com/", 
  methods: ["GET", "POST", "OPTIONS"],
  allowedHeaders: ["Content-Type", "Authorization"]
}));

app.use(bodyParser.json());

const NLP_CLOUD_API_KEY = process.env.NLP_CLOUD_API_KEY;
const MODEL_NAME = process.env.MODEL_NAME || "llama-3-1-405b";
const NLP_CLOUD_URL = `https://api.nlpcloud.io/v1/gpu/${MODEL_NAME}/generation`;

app.post("/generate-questions", async (req, res) => {
  try {
    const { role } = req.body;

    if (!role) {
      return res.status(400).json({ error: "role is required" });
    }

    // ✅ Prompt for all difficulties in one call
    const prompt = `Generate technical interview questions for a ${role} role:
- 2 easy questions
- 2 medium questions
- 2 hard questions
Number each question clearly starting from 1.`;

    const response = await axios.post(
      NLP_CLOUD_URL,
      { text: prompt, max_length: 500 },
      { headers: { Authorization: `Token ${NLP_CLOUD_API_KEY}`, "Content-Type": "application/json" } }
    );

    const rawText = response.data.generated_text;

    // ✅ Extract only numbered lines
    let questions = rawText
      .split("\n")
      .map(line => line.trim())
      .filter(line => line.match(/^\d+\./));

    // ✅ Fallback if parsing fails
    if (!questions.length) {
      throw new Error("No valid questions parsed from NLP Cloud.");
    }

    res.json({ success: true, questions });

  } catch (error) {
    console.error("❌ Error in /generate-questions:", error.message);
    if (error.response) {
      console.error("🔎 NLP Cloud error:", error.response.data);
    }

    // ✅ Fallback static questions
    const fallbackQuestions = [
      "1. Easy: Explain REST vs GraphQL.",
      "2. Easy: What is the virtual DOM in React?",
      "3. Medium: Explain middleware in Express.js.",
      "4. Medium: How does JWT authentication work in Node.js?",
      "5. Hard: Differences between SQL and NoSQL databases, and when to use each.",
      "6. Hard: How would you optimize performance of a large React app?"
    ];

    res.json({
      success: true,
      questions: fallbackQuestions,
      note: "⚠ Fallback questions used due to NLP Cloud error."
    });
  }
});

// ✅ Evaluate a user's answer
app.post("/evaluate-answer", async (req, res) => {
  try {
    const { question, answer } = req.body;

    if (!question || !answer) {
      return res.status(400).json({ error: "Question and answer required" });
    }

    const prompt = `Question: ${question}
User's Answer: ${answer}

Evaluate the answer for correctness, depth, and clarity. Give a score between 1 and 10, and provide brief feedback.`;

    const response = await axios.post(
      NLP_CLOUD_URL,
      { text: prompt, max_length: 150, temperature: 0.5 },
      { headers: { Authorization: `Token ${NLP_CLOUD_API_KEY}`, "Content-Type": "application/json" } }
    );

    const evaluation = response.data.generated_text;
    res.json({ evaluation });

  } catch (err) {
    console.error(err.response?.data || err.message);
    res.status(500).json({ error: err.response?.data || "Failed to evaluate answer" });
  }
});

// ✅ Start server
app.listen(PORT, () => {
  console.log(`🚀 Server running on port ${PORT}`);
});
