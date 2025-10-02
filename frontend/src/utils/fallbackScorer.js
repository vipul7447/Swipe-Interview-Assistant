export function fallbackScorer(question, answer) {
  if (!answer || !answer.trim()) return 0;

  // Expanded keywords for your question set
  const keywordBank = {
    "quantum computing": ["qubit", "superposition", "entanglement", "parallelism"],
    "react": ["component", "state", "props", "hooks", "virtual dom", "reconciliation", "rendering", "lifecycle", "performance"],
    "javascript": ["closure", "async", "promise", "event loop", "prototype", "callback", "redux", "es6", "await", "async"],
    "data structures": ["stack", "queue", "tree", "graph", "hash", "binary", "linked", "list"],
    "html": ["markup", "elements", "tags", "attributes", "forms"],
    "css": ["style", "selectors", "box model", "flexbox", "grid"],
    "jwt": ["token", "authentication", "authorization", "refresh", "session"],
    "cors": ["cross-origin", "headers", "security", "browser", "request"],
    "sql": ["transaction", "isolation", "lock", "join", "index"],
    "nosql": ["document", "key-value", "column", "graph", "database"],
    "promise": ["resolve", "reject", "then", "catch", "asynchronous"],
    "event loop": ["stack", "queue", "callback", "run-to-completion"],
    "web workers": ["thread", "concurrency", "background", "performance"],
    "jwt authentication": ["token", "header", "payload", "signature"],
    "server-side rendering": ["seo", "performance", "hydration", "pre-render"],
    // add more as needed
  };

let score = 0;
  const lowerQ = question.toLowerCase();
  const lowerA = answer.toLowerCase();

  let matchedTopic = null;
  for (const [topic, keywords] of Object.entries(keywordBank)) {
    if (lowerQ.includes(topic)) {
      matchedTopic = topic;
      let matchCount = 0;
      keywords.forEach((kw) => {
        if (lowerA.includes(kw)) {
          score += 2;
          matchCount++;
        }
      });
      console.log(`Matched topic: ${topic}, keyword matches: ${matchCount}, answer: "${answer}"`);
      break; // if you want to score based on one topic only, break here
    }
  }

  // Length-based points
  const wordCount = answer.trim().split(/\s+/).length;
  const lengthScore = Math.min(5, (wordCount / 10) * 5);
  score += lengthScore;

  console.log(`Keyword score: ${score - lengthScore}, Length score: ${lengthScore}`);

  return Math.min(Math.round(score),10);
}