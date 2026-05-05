/**
 * AI Service
 *
 * Design decisions:
 * - Falls back to a smart mock if ANTHROPIC_API_KEY is not set, so the app
 *   works out of the box without any API key.
 * - Real API path uses the Anthropic messages endpoint with a structured JSON
 *   prompt so output is predictable and parsable.
 * - We store the model name used ('mock' vs 'claude-*') so future devs can
 *   audit which version generated a given insight.
 * - Bad AI output (malformed JSON, missing fields) is caught and handled
 *   gracefully — the UI always gets a valid object.
 */

const SENTIMENTS = ['positive', 'neutral', 'frustrated', 'angry'];
const PRIORITIES = ['low', 'medium', 'high', 'critical'];

// ── Mock generator (keyword-based heuristics) ─────────────────────
function mockInsight(ticket) {
  const text = `${ticket.title} ${ticket.description}`.toLowerCase();

  // Naive sentiment detection
  let sentiment = 'neutral';
  if (/angry|furious|unacceptable|terrible|worst/.test(text)) sentiment = 'angry';
  else if (/frustrated|annoying|still not|keeps failing|again/.test(text)) sentiment = 'frustrated';
  else if (/thank|great|love|appreciate|happy/.test(text)) sentiment = 'positive';

  // Naive priority detection
  let suggestedPriority = ticket.priority || 'medium';
  if (/urgent|asap|critical|cannot work|production down/.test(text)) suggestedPriority = 'critical';
  else if (/billing|payment|charge|invoice/.test(text)) suggestedPriority = 'high';
  else if (/feature request|nice to have|suggestion/.test(text)) suggestedPriority = 'low';

  const nextActions = {
    billing: 'Review customer billing records and verify the charge in the payment gateway.',
    technical: 'Reproduce the issue in a test environment and check recent deployment logs.',
    account: 'Verify account status and recent authentication logs.',
    feature_request: 'Log as feature request and link to the product roadmap.',
    other: 'Gather more details from customer and escalate if unresolved within 24h.',
  };

  return {
    summary: `Customer ${ticket.customer?.name || ''} reported: "${ticket.title}". Issue appears to be ${ticket.category || 'general'}-related and requires ${suggestedPriority} attention.`,
    suggestedPriority,
    sentiment,
    nextAction: nextActions[ticket.category] || nextActions.other,
    modelUsed: 'mock',
  };
}

// ── Real Anthropic API call ────────────────────────────────────────
async function realInsight(ticket) {
  const prompt = `You are a support ticket triage assistant. Analyze this support ticket and respond ONLY with a valid JSON object — no extra text, no markdown.

Ticket Title: ${ticket.title}
Description: ${ticket.description}
Category: ${ticket.category}
Current Priority: ${ticket.priority}
Customer Plan: ${ticket.customer?.plan || 'unknown'}

Return exactly this JSON structure:
{
  "summary": "<1-2 sentence summary of the issue>",
  "suggestedPriority": "<one of: low, medium, high, critical>",
  "sentiment": "<one of: positive, neutral, frustrated, angry>",
  "nextAction": "<specific actionable next step for the support agent>"
}`;

  const response = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-api-key': process.env.ANTHROPIC_API_KEY,
      'anthropic-version': '2023-06-01',
    },
    body: JSON.stringify({
      model: 'claude-sonnet-4-20250514',
      max_tokens: 400,
      messages: [{ role: 'user', content: prompt }],
    }),
  });

  if (!response.ok) {
    throw new Error(`Anthropic API error: ${response.status}`);
  }

  const data = await response.json();
  const rawText = data.content?.[0]?.text || '{}';

  // Strip accidental markdown fences
  const cleaned = rawText.replace(/```json|```/g, '').trim();
  const parsed = JSON.parse(cleaned);

  // Validate and sanitize fields to prevent bad AI output from reaching the UI
  return {
    summary: typeof parsed.summary === 'string' ? parsed.summary : 'Unable to generate summary.',
    suggestedPriority: PRIORITIES.includes(parsed.suggestedPriority)
      ? parsed.suggestedPriority
      : ticket.priority,
    sentiment: SENTIMENTS.includes(parsed.sentiment) ? parsed.sentiment : 'neutral',
    nextAction:
      typeof parsed.nextAction === 'string'
        ? parsed.nextAction
        : 'Please review ticket manually.',
    modelUsed: 'claude-sonnet-4-20250514',
  };
}

// ── Public API ────────────────────────────────────────────────────
exports.generateAIInsight = async (ticket) => {
  // If API key present, use real AI; otherwise use smart mock
  if (process.env.ANTHROPIC_API_KEY) {
    try {
      return await realInsight(ticket);
    } catch (err) {
      console.error('AI API failed, falling back to mock:', err.message);
      return mockInsight(ticket);
    }
  }
  return mockInsight(ticket);
};
