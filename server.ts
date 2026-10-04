import express from 'express';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, Type } from '@google/genai';
import { createServer as createViteServer } from 'vite';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
app.use(express.json({ limit: '20mb' }));

const PORT = parseInt(process.env.PORT || '3000', 10);
const isProd = process.env.NODE_ENV === 'production';

// Initialize Gemini Client
const apiKey = process.env.GEMINI_API_KEY;
let ai: GoogleGenAI | null = null;
if (apiKey) {
  ai = new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

/**
 * Resilient Gemini caller with model fallback ('gemini-3.8-flash' -> 'gemini-3.1-flash-lite')
 * and exponential backoff for transient errors (503, 429, 5xx, timeouts).
 * Maximum 3 attempts.
 */
async function callGeminiWithFallback<T>(
  actionName: string,
  generateFn: (modelName: string) => Promise<T>,
  maxRetries = 3
): Promise<T> {
  const models = ['gemini-3.8-flash', 'gemini-3.1-flash-lite'];
  let attempt = 0;
  let lastError: any = null;

  while (attempt < maxRetries) {
    const currentModel = models[attempt % models.length];
    attempt++;
    try {
      return await generateFn(currentModel);
    } catch (err: any) {
      lastError = err;
      const errStr = String(err?.message || err || '');
      const statusCode =
        err?.status ||
        err?.statusCode ||
        (errStr.match(/\b(503|429|500|502|504)\b/) ? parseInt(RegExp.$1, 10) : null);

      const isTransient =
        statusCode === 503 ||
        statusCode === 429 ||
        (statusCode !== null && statusCode >= 500 && statusCode < 600) ||
        errStr.includes('503') ||
        errStr.includes('429') ||
        errStr.includes('high demand') ||
        errStr.includes('UNAVAILABLE') ||
        errStr.includes('RESOURCE_EXHAUSTED') ||
        errStr.includes('overloaded') ||
        errStr.includes('timed out') ||
        errStr.includes('ECONNRESET');

      if (attempt >= maxRetries || !isTransient) {
        console.log(`[Gemini Engine] ${actionName} finalized attempt ${attempt}/${maxRetries} (transient: ${isTransient})`);
        throw err;
      }

      const delayMs = Math.round(400 * Math.pow(1.8, attempt - 1) + Math.random() * 100);
      console.log(`[Gemini Engine] ${actionName} model ${currentModel} busy (${statusCode || 'transient'}). Reconnecting in ${delayMs}ms with backup model...`);
      await new Promise((resolve) => setTimeout(resolve, delayMs));
    }
  }

  throw lastError;
}

// 1. Health check
app.get('/api/health', (req, res) => {
  res.json({
    status: 'ok',
    hasApiKey: !!apiKey,
    model: 'gemini-3.8-flash',
    environment: isProd ? 'production' : 'development',
  });
});

// 2. AI Insights Generation via Gemini (with Deterministic Fallback)
app.post('/api/gemini/insights', async (req, res) => {
  const { datasetSummary, fallbackInsights, domain = 'general' } = req.body;

  if (!ai) {
    return res.json({
      insights: fallbackInsights || [],
      source: 'deterministic_engine',
      aiAvailable: false,
      message: 'Calculated using local mathematical analytics engine.',
    });
  }

  try {
    const domainInstructions =
      domain === 'healthcare'
        ? 'This is a HEALTHCARE dataset. Insights and recommendations MUST strictly focus on patient wait times, triage, department load, admission rates, satisfaction scores, and demographic equity. NEVER mention inventory, marketing, sales, or retail budgets.'
        : domain === 'aviation'
        ? 'This is an AVIATION dataset. Insights and recommendations MUST focus on flight delays, route efficiency, on-time rates, and fuel utilization.'
        : domain === 'hr'
        ? 'This is an HR workforce dataset. Focus on employee attrition, salary equity, department performance, and retention.'
        : 'Insights must strictly match the actual columns and domain of the dataset.';

    const systemPrompt = `You are SBMA AI's Chief Data Analyst.
Analyze the provided dataset summary, statistics, and pre-calculated aggregations.
Generate 5 sharp, executive-level business insights across categories: TREND, ANOMALY, PERFORMANCE, COMPARISON, DATA QUALITY.

STRICT CONSTRAINTS:
1. DOMAIN SPECIFICITY: ${domainInstructions}
2. NEVER invent numerical values. Every number you cite MUST come directly from the provided calculations and metrics.
3. If data is insufficient to establish an insight, explicitly declare "Insufficient data to determine this."
4. Do not state random statistical confidence percentages unless statistically backed.
5. Provide actionable recommendations specific to the dataset domain.`;

    const userPrompt = `Here is the dataset summary and pre-calculated statistics:
${JSON.stringify(datasetSummary, null, 2)}

Produce a JSON array of insights with the following properties for each insight:
- id: string (e.g. "insight-1")
- category: one of "TREND", "ANOMALY", "PERFORMANCE", "COMPARISON", "DATA QUALITY"
- title: string (short, punchy title)
- explanation: string (clear narrative explaining what happened with real numbers from payload)
- supportingMetric: string (exact metric string, e.g. "Average Wait Time: 42.1 mins")
- calculationBasis: string (the mathematical formula/aggregation basis)
- recommendation: string (practical, domain-appropriate action to take)
- impact: "high" | "medium" | "low"`;

    const response = await callGeminiWithFallback('insights-synthesis', (modelName) =>
      ai!.models.generateContent({
        model: modelName,
        contents: userPrompt,
        config: {
          systemInstruction: systemPrompt,
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                id: { type: Type.STRING },
                category: { type: Type.STRING },
                title: { type: Type.STRING },
                explanation: { type: Type.STRING },
                supportingMetric: { type: Type.STRING },
                calculationBasis: { type: Type.STRING },
                recommendation: { type: Type.STRING },
                impact: { type: Type.STRING },
              },
              required: ['id', 'category', 'title', 'explanation', 'supportingMetric', 'calculationBasis', 'recommendation'],
            },
          },
        },
      })
    );

    const text = response.text?.trim() || '[]';
    let insights = [];
    try {
      insights = JSON.parse(text);
    } catch {
      insights = fallbackInsights || [];
    }

    res.json({
      insights: insights.length > 0 ? insights : fallbackInsights,
      source: 'gemini',
      aiAvailable: true,
    });
  } catch (error: any) {
    console.log('[Gemini Insights] Fallback to deterministic insights:', error?.message || error);
    res.json({
      insights: fallbackInsights || [],
      source: 'deterministic_engine',
      aiAvailable: false,
      aiUnavailableReason: 'AI explanation temporarily unavailable. Deterministic calculations are still available.',
      error: error.message,
    });
  }
});

// 3. AI Data Analyst Explanation via Gemini (Grounded in Executed Results)
app.post('/api/gemini/analyst', async (req, res) => {
  const { question, plan, executionResult, datasetSummary, history } = req.body;

  if (!question || typeof question !== 'string') {
    return res.status(400).json({ error: 'Question is required.' });
  }

  const domain = datasetSummary?.domain || 'general';
  const entityTerm =
    domain === 'aviation'
      ? 'flights'
      : domain === 'healthcare'
      ? 'patients'
      : domain === 'hr'
      ? 'employees'
      : 'records';
  const entityRecordsTerm =
    domain === 'aviation'
      ? 'flight records'
      : domain === 'healthcare'
      ? 'patient records'
      : domain === 'hr'
      ? 'employee records'
      : 'records';

  const deterministicAnswer = executionResult?.directAnswer || 'Deterministic calculations completed.';
  const deterministicRec =
    domain === 'aviation'
      ? 'Potential next analysis: compare delay rates and average delay minutes across route-distance bands and investigate operational factors where corresponding data is available.'
      : executionResult?.recommendation || 'Potential next analysis: examine distributions across secondary dimensions where corresponding operational data is available.';
  const deterministicFormula = executionResult?.calculationDetails?.formula || 'Deterministic analytics engine';
  const deterministicDataBasis = `${executionResult?.calculationDetails?.rowsAnalyzed?.toLocaleString() || 'All'} ${entityRecordsTerm} evaluated.`;

  // If Gemini client not available, gracefully return deterministic direct answer
  if (!ai || !executionResult) {
    return res.json({
      aiAvailable: false,
      aiUnavailableReason: 'AI explanation is temporarily unavailable.',
      answer: deterministicAnswer,
      recommendation: deterministicRec,
      calculationBasis: deterministicFormula,
      dataBasis: deterministicDataBasis,
    });
  }

  try {
    const systemPrompt = `You are SBMA AI's Principal Data Analyst.
You assist users by explaining the deterministic results produced by SBMA AI's analytical calculation engine.

CRITICAL RULES:
1. FACTUAL GROUNDING: Mathematical calculations have ALREADY been executed with 100% precision against the raw uploaded dataset rows. DO NOT estimate, recalculate, or invent any numbers. Every number you cite MUST come directly from the provided calculations.
2. STRICT DOMAIN-AWARE ENTITY TERMINOLOGY:
   - This dataset belongs to domain: "${domain.toUpperCase()}".
   - Always refer to entities as "${entityRecordsTerm}" or "${entityTerm}".
   - NEVER use generic or incorrect entity labels such as "employee records", "employees", or "patient records" when analyzing flight/aviation or other non-HR data.
   - For total distance, state factually: "The analyzed flights covered a total distance of [exact number] km."
3. AVOID UNSUPPORTED ASSUMPTIONS & SPECULATION:
   - Do NOT automatically introduce operational terms like "fleet", "scheduled operations", "ground handling", "gate operations", or "turnaround buffer" unless those concepts are actually represented by columns in the dataset.
   - Focus exclusively on the calculated facts (e.g. flight records analyzed, delayed flights, on-time flights, cancelled flights, delay rate, on-time rate, average delay minutes, average flight distance KM, total flight distance KM).
4. SEPARATE FACTS FROM RECOMMENDATIONS:
   - Deterministic metrics must be presented purely as factual calculated results.
   - Recommendations must NOT claim that a specific operational intervention (such as "10–15 minute buffer adjustments will substantially elevate on-time performance") will improve performance unless the uploaded data directly supports that conclusion.
   - Instead, use evidence-grounded language such as: "Potential next analysis: compare delay rates and average delay minutes across route-distance bands and investigate operational factors where corresponding data is available."
5. ROOT-CAUSE LANGUAGE:
   - NEVER call something a "root cause" unless causality is proven by causal variables in the dataset. Use "potential factor", "area for investigation", or "hypothesis to test".
6. If the execution result indicates a field was missing or unsupported, clearly explain why and state which columns are available.`;

    const userPrompt = `User Question: "${question}"

Dataset Domain: ${domain} (Entities: ${entityRecordsTerm})

Query Plan:
${JSON.stringify(plan, null, 2)}

Deterministic Calculation Results:
${JSON.stringify({
  success: executionResult.success,
  directAnswer: executionResult.directAnswer,
  calculationDetails: executionResult.calculationDetails,
  tableSample: executionResult.tableResult?.rows?.slice(0, 8),
  headers: executionResult.tableResult?.headers,
  rowsAnalyzed: executionResult.calculationDetails?.rowsAnalyzed,
}, null, 2)}

Provide a JSON response:
- answer: string (executive synthesis interpreting the calculated numbers clearly and factually using "${entityRecordsTerm}")
- recommendation: string (evidence-grounded recommendation without unsupported causal assumptions)
- calculationBasis: string (formula/methodology)
- dataBasis: string (columns and rows referenced, referencing "${entityRecordsTerm}")`;

    const response = await callGeminiWithFallback('analyst-explanation', (modelName) =>
      ai!.models.generateContent({
        model: modelName,
        contents: userPrompt,
        config: {
          systemInstruction: systemPrompt,
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              answer: { type: Type.STRING },
              recommendation: { type: Type.STRING },
              calculationBasis: { type: Type.STRING },
              dataBasis: { type: Type.STRING },
            },
            required: ['answer', 'recommendation', 'calculationBasis', 'dataBasis'],
          },
        },
      })
    );

    const parsed = JSON.parse(response.text?.trim() || '{}');
    res.json({
      aiAvailable: true,
      answer: parsed.answer || deterministicAnswer,
      recommendation: parsed.recommendation || deterministicRec,
      calculationBasis: parsed.calculationBasis || deterministicFormula,
      dataBasis: parsed.dataBasis || deterministicDataBasis,
    });
  } catch (error: any) {
    console.log('[Gemini Analyst] Fallback to deterministic analytics engine:', error?.message || error);
    // Graceful fallback: return deterministic calculations and explain AI explanation unavailability
    res.json({
      aiAvailable: false,
      aiUnavailableReason: 'AI explanation temporarily unavailable. Deterministic calculations are still available.',
      answer: deterministicAnswer,
      recommendation: deterministicRec,
      calculationBasis: deterministicFormula,
      dataBasis: deterministicDataBasis,
    });
  }
});

// Setup Vite or Static File Serving
async function startServer() {
  if (!isProd) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static(path.resolve(__dirname, 'dist')));
    app.get('*', (req, res) => {
      res.sendFile(path.resolve(__dirname, 'dist', 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`[SBMA AI] Server running on http://0.0.0.0:${PORT} (${isProd ? 'production' : 'development'})`);
  });
}

startServer();
