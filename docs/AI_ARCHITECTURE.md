# SBMA COMMAND ZONE — AI Architecture
### AI-POWERED BUSINESS INTELLIGENCE COMMAND CENTER

---

## 1. AI Architecture Overview

SBMA COMMAND ZONE implements a decoupled artificial intelligence architecture that strictly separates mathematical computation from natural-language narrative synthesis.

```
USER
  │
  ▼
SBMA UI (React 19 SPA)
  │
  ▼
Analytical Request (Natural Language or Interactive Command)
  │
  ▼
Semantic Query Planning & Deterministic Computation (analyticalEngine.ts)
  │
  ▼
Validated Mathematical Result (Exact TypeScript Arithmetic)
  │
  ▼
Server Proxy Boundary (/api/gemini/* in server.ts)
  │
  ▼
Gemini Contextual Interpretation (Narrative, Insights, Domain Actions)
  │
  ▼
Grounded Executive Explanation
```

### The Boundary of Responsibility
**Google's Gemini models are NOT the primary mathematical calculation engine.** 
- All data profiling, missingness detection, duplicate identification, Tukey outlier bounds, conditional counts, rates, averages, medians, quartiles, and Pearson correlation coefficients are computed by the deterministic TypeScript analytics engine (`src/utils/analyticalEngine.ts`).
- Gemini is utilized exclusively as an executive interpreter: it takes the validated mathematical calculations, formula definitions, schema context, and domain rules to synthesize contextual narratives, explain operational anomalies, and recommend domain-appropriate business actions.

This architecture prevents stochastic model drift from compromising numerical accuracy while preserving the conversational flexibility and synthesis power of generative language models.

---

## 2. Gemini Integration

The server-side proxy is integrated using the modern `@google/genai` TypeScript SDK (version `^2.4.0` in `package.json`):

```typescript
import { GoogleGenAI, Type } from '@google/genai';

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
```

### Verified Model Tiering
The application implements an automated model tiering mechanism inside `server.ts`:
- **Primary Model**: `gemini-3.8-flash` (Optimized for low-latency reasoning and structured output generation).
- **Fallback Model**: `gemini-3.1-flash-lite` (Invoked automatically if the primary model encounters transient load or rate limits).

*Note: No other models (such as legacy PaLM or older Gemini 1.0/1.5 variants) are used in the active codebase.*

---

## 3. AI Request Boundary & Data Minimization

A fundamental security and accuracy principle of SBMA COMMAND ZONE is that **raw tabular records are never transmitted to Gemini**.

### What is Sent to Gemini
1. **Aggregated Analytical Results**: Formatted numerical values resulting from deterministic execution (e.g., `Delayed Flights: 2,511`, `Total Distance: 8,233,283 km`).
2. **Formula & Methodology Details**: Explicit formulas used during computation (e.g., `COUNT(Status = 'Delayed') / COUNT(*) * 100`).
3. **Dataset Profile Metadata**: Column names, inferred data types, completeness ratios, and row cardinality count (e.g., `8,000 rows`).
4. **Domain Classification**: Contextual tag (e.g., `'aviation'`, `'healthcare'`, `'hr'`, `'general'`).

### What is NEVER Sent to Gemini
- Raw row arrays (`dataset.data` or `dataset.rawData`).
- Individual customer, patient, passenger, or employee identification details.
- Unfiltered tabular cell dumps.

This boundary guarantees both user data confidentiality and strict containment against token context window overflow.

---

## 4. AI Responsibilities

| Responsibility | Handled By | Implementation Verification |
| :--- | :---: | :--- |
| **Row Counting & Cardinality** | Deterministic Engine | TypeScript array length evaluation (`rows.length`). |
| **Conditional Counts & Rates** | Deterministic Engine | Iterative loop over verified records in memory. |
| **Numeric Aggregations (Sum, Avg, Median)** | Deterministic Engine | Linear scan, sorting, and quantile interpolation. |
| **Outlier Detection** | Deterministic Engine | Tukey's Fences ($1.5 \times \text{IQR}$) in `dataQuality.ts`. |
| **Pearson Correlation** | Deterministic Engine | Pure mathematical evaluation in `dataProfiler.ts`. |
| **Executive Narrative Synthesis** | **Gemini AI** | Transforms computed numbers into executive English prose. |
| **Operational Anomaly Explanation** | **Gemini AI** | Contextualizes why an outlier or delay rate matters. |
| **Strategic Domain Recommendations** | **Gemini AI** | Suggests operational directives based on domain rules. |

Gemini is strictly prohibited from altering or re-computing the numerical values presented in the final response.

---

## 5. Structured AI Responses

To prevent unstructured rambling and ensure reliable frontend rendering, all interactions with Gemini enforce strict JSON schema validation via the SDK:

### Insights Schema (`/api/gemini/insights`)
Configured using `responseMimeType: 'application/json'` and `responseSchema`:
```typescript
responseSchema: {
  type: Type.ARRAY,
  items: {
    type: Type.OBJECT,
    properties: {
      id: { type: Type.STRING },
      category: { type: Type.STRING }, // "TREND", "ANOMALY", "PERFORMANCE", "COMPARISON", "DATA QUALITY"
      title: { type: Type.STRING },
      explanation: { type: Type.STRING },
      supportingMetric: { type: Type.STRING },
      calculationBasis: { type: Type.STRING },
      recommendation: { type: Type.STRING },
      impact: { type: Type.STRING },
    },
    required: ['id', 'category', 'title', 'explanation', 'supportingMetric', 'calculationBasis', 'recommendation'],
  },
}
```

### Analyst Schema (`/api/gemini/analyst`)
Enforces a structured JSON object response:
```typescript
responseSchema: {
  type: Type.OBJECT,
  properties: {
    answer: { type: Type.STRING },
    recommendation: { type: Type.STRING },
    calculationBasis: { type: Type.STRING },
    dataBasis: { type: Type.STRING },
  },
  required: ['answer', 'recommendation', 'calculationBasis', 'dataBasis'],
}
```

---

## 6. Domain Isolation & Containment Prompts

To prevent domain cross-contamination (e.g., discussing retail inventory when evaluating an emergency room dataset), the system prompt dynamically injects strict domain containment directives:

- **Healthcare Context**:
  > *"This is a HEALTHCARE dataset. Insights and recommendations MUST strictly focus on patient wait times, triage, department load, admission rates, satisfaction scores, and demographic equity. NEVER mention inventory, marketing, sales, or retail budgets."*
- **Aviation Context**:
  > *"This is an AVIATION dataset. Insights and recommendations MUST focus on flight delays, route efficiency, on-time rates, and fuel utilization."*
- **Human Resources Context**:
  > *"This is an HR workforce dataset. Focus on employee attrition, salary equity, department performance, and retention."*

### Numerical Grounding Directive
Every prompt enforces:
> *"NEVER invent numerical values. Every number you cite MUST come directly from the provided calculations and metrics. If data is insufficient to establish an insight, explicitly declare 'Insufficient data to determine this.'"*

---

## 7. Retry Architecture & Exponential Backoff

All calls to Gemini pass through the resilient wrapper function `callGeminiWithFallback` in `server.ts`:

- **Maximum Attempts**: Exactly 3 attempts (`maxRetries = 3`).
- **Target Transient HTTP Codes**:
  - `503` (Service Unavailable / High Demand)
  - `429` (Resource Exhausted / Rate Limit)
  - `500`, `502`, `504` (Server Errors & Gateway Timeouts)
- **Transient String Signatures**: Identifies text fragments including `overloaded`, `timed out`, `high demand`, `UNAVAILABLE`, `RESOURCE_EXHAUSTED`, and `ECONNRESET`.
- **Exponential Backoff Formula**:
  $$\text{Delay (ms)} = \text{round}\left(400 \times 1.8^{(\text{attempt} - 1)} + \text{random}(0, 100)\right)$$
- **Model Escalation**: On retry, alternates between `gemini-3.8-flash` and `gemini-3.1-flash-lite`.
- **Fast Failure**: Permanent client errors (e.g., HTTP `400` Bad Request or `403` Invalid Key) throw immediately without retrying.

---

## 8. Fallback Architecture

```
Primary Model (gemini-3.8-flash)
            │
            ▼ (Transient error: 503 / 429)
Exponential Backoff (400ms - 800ms)
            │
            ▼
Secondary Model (gemini-3.1-flash-lite)
            │
            ▼ (Exhausted 3 attempts or timeout)
Catch Block in server.ts
            │
            ▼
Graceful Fallback Response
{
  "aiAvailable": false,
  "aiUnavailableReason": "AI explanation temporarily unavailable. Deterministic calculations are still available.",
  "answer": "<Deterministic Calculation Result>",
  "recommendation": "<Deterministic Recommendation>",
  "calculationBasis": "<Deterministic Formula>",
  "dataBasis": "All records evaluated."
}
```

The deterministic calculation is never discarded. The user is always presented with the validated mathematical output regardless of external network state.

---

## 9. Graceful Degradation & UI State

When Gemini is unavailable:
1. **Calculation Presentation**: The exact metrics table, formula badge, and SVG chart render immediately.
2. **Telemetry Badge**: The UI switches the AI status indicator from `AI ENGINE ONLINE` to `Deterministic Analytics Active`.
3. **Honest Communication**: The interface displays an explicit notice:
   > *"AI explanation is temporarily unavailable. Deterministic calculations are still available."*
4. **Zero Simulated Success**: The application never generates fake AI responses or masks an API outage with fabricated text.

---

## 10. AI Reliability Principles

1. **Deterministic Grounding**: Every quantitative statement made by Gemini is bounded by pre-computed metrics.
2. **Bounded Retries**: Prevents thread starvation and runaway server billing by strictly capping retries at 3.
3. **Model Tiering**: Employs secondary lightweight models to absorb transient surges.
4. **Explicit State Representation**: Honest communication of AI service availability.
5. **Architectural Decoupling**: AI API availability is a non-blocking progressive enhancement, not a single point of failure.

---

## 11. Security Considerations

- **Server-Side Key Isolation**: `GEMINI_API_KEY` is loaded exclusively into Node.js memory via `process.env`. It is completely absent from client-side bundles.
- **Proxy Mediation**: The client React application cannot make direct outbound requests to Google's API endpoints; all requests pass through `/api/gemini/*`.
- **Strict Payload Sizing**: The Express application limits JSON bodies to `20mb`, mitigating denial-of-service risks from oversized requests.

*Compliance Notice: The system has not undergone formal SOC 2, ISO 27001, or HIPAA certification.*

---

## 12. Current AI Limitations

- **Probabilistic Phrasing**: While numbers are grounded in deterministic calculations, narrative phrasing and sentence structure remain probabilistic.
- **Model Availability Dependency**: AI explanations require external network connectivity and a valid Gemini API key.
- **No In-Browser Local LLM**: The current release does not execute models locally via WebGPU or WASM; all AI synthesis uses the cloud Gemini API. *(Local LLM execution via Ollama/vLLM is PLANNED / NOT CURRENTLY IMPLEMENTED).*
