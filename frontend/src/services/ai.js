import axios from "axios";

const API_BASE = "http://localhost:3000"; // your backend URL

/**
 * Generate 6 interview questions (2 easy, 2 medium, 2 hard) for a given role.
 * Returns an array of strings.
 */
export async function generateQuestions(role = "Full Stack Developer") {
  try {
    const res = await axios.post(`${API_BASE}/generate-questions`, {
      role,
    });

    if (res.data && res.data.questions && res.data.questions.length) {
      return res.data.questions; // array of strings
    }

    return [];
  } catch (err) {
    console.error("Failed to generate questions:", err);
    return [];
  }
}

/**
 * Evaluate a user's answer for a given question.
 * Returns the evaluation text from the backend.
 */
export async function evaluateAnswer(question, answer) {
  try {
    const res = await axios.post(`${API_BASE}/evaluate-answer`, {
      question,
      answer,
    });

    if (res.data && res.data.evaluation) {
      return res.data.evaluation;
    }

    return "Evaluation not available.";
  } catch (err) {
    console.error("Failed to evaluate answer:", err);
    return "Evaluation failed due to server error.";
  }
}