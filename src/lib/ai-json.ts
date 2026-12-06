// One chat call that answers in JSON: the stronger model first, the smaller one if this key can't use it.
// Returns "" when neither model is available.
export type ChatMessage = { role: string; content: string };

export async function askJSON(messages: ChatMessage[], { temperature = 0.3, timeoutMs = 60_000 } = {}) {
  const key = process.env.OPENAI_API_KEY;
  if (!key) throw new Error("AI isn't set up");
  for (const model of ["gpt-4o", "gpt-4o-mini"]) {
    const res = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${key}` },
      body: JSON.stringify({ model, max_tokens: 3000, temperature, response_format: { type: "json_object" }, messages }),
      signal: AbortSignal.timeout(timeoutMs),
    });
    if (res.ok) {
      const data = await res.json();
      return String(data.choices?.[0]?.message?.content ?? "");
    }
    if (res.status !== 404 && res.status !== 403) throw new Error(`AI error (${res.status})`);
  }
  return "";
}

// Parses an AI answer, or null if it isn't JSON.
export function parseJSON<T>(answer: string): T | null {
  try {
    return JSON.parse(answer) as T;
  } catch {
    return null;
  }
}
