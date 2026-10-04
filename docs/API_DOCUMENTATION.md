# SBMA COMMAND ZONE — API Reference Documentation
### AI-POWERED BUSINESS INTELLIGENCE COMMAND CENTER

---

## 1. API Overview

The **SBMA COMMAND ZONE** backend server (`server.ts`) exposes internal HTTP endpoints to mediate interactions between the client React application and external AI inference services.

The platform deliberately does **not** expose a public CRUD database API or arbitrary data persistence endpoints in the current release. The server operates as:
1. A runtime static file server and development proxy.
2. A health and telemetry monitor (`/api/health`).
3. A secure, server-side AI proxy and data minimization gateway (`/api/gemini/*`).

All mathematical calculations and data profiling execute in-memory on the client; the API is leveraged solely for health verification and narrative generation.

---

## 2. Runtime Server Specification

- **Server Framework**: Express 4.21.2 on Node.js 20+
- **Protocol**: HTTP/1.1 (HTTPS terminated by host/reverse proxy in cloud deployments)
- **Host Binding**: `0.0.0.0`
- **Default Port**: `3000` (Configurable via `process.env.PORT`)
- **Body Parsing Limit**: `20mb` (`express.json({ limit: '20mb' })`)
- **Content-Type**: `application/json`

---

## 3. Endpoint Reference

| Method | Route | Purpose | Authentication | Payload Limit |
| :--- | :--- | :--- | :---: | :---: |
| `GET` | `/api/health` | Liveness probe and AI engine readiness check. | None (Public) | N/A |
| `POST` | `/api/gemini/insights` | Generates domain-constrained executive insight cards. | Internal Server Key | 20 MB |
| `POST` | `/api/gemini/analyst` | Generates grounded narrative explanations for calculated queries. | Internal Server Key | 20 MB |

---

## 4. Request Validation

- **Headers**: All `POST` requests require `Content-Type: application/json`.
- **Payload Limits**: Requests exceeding 20MB are rejected with HTTP `413 Payload Too Large`.
- **Field Validation**:
  - `/api/gemini/analyst`: Rejects requests missing `question` with HTTP `400 Bad Request` (`{ "error": "Question is required." }`).
  - `/api/gemini/insights`: Rejects malformed JSON bodies; gracefully defaults missing fields.

---

## 5. Response Contracts

### 1. `GET /api/health`
Checks server availability, environment mode, and whether `GEMINI_API_KEY` is loaded.

- **Status**: `200 OK`
- **Response Schema**:
  ```json
  {
    "status": "ok",
    "hasApiKey": true,
    "model": "gemini-3.8-flash",
    "environment": "development"
  }
  ```

---

### 2. `POST /api/gemini/insights`
Generates structured strategic insights based on pre-calculated data summaries.

- **Request Body**:
  ```typescript
  {
    datasetSummary: {
      name: string;
      rowCount: number;
      columnCount: number;
      missingRatio: number;
      columns: Array<{ name: string; type: string; missingPct: number }>;
      aggregations?: Record<string, any>;
    };
    fallbackInsights?: Array<any>;
    domain?: 'aviation' | 'healthcare' | 'hr' | 'general';
  }
  ```

- **Success Response (`200 OK`)**:
  ```json
  {
    "insights": [
      {
        "id": "insight_1",
        "category": "PERFORMANCE",
        "title": "Commercial Delay Concentration",
        "explanation": "Out of 8,000 analyzed flights, 2,511 experienced delays resulting in a 31.39% delay rate.",
        "supportingMetric": "31.39% Delay Rate",
        "calculationBasis": "COUNT(Status = 'Delayed') / COUNT(*) * 100",
        "recommendation": "Investigate route-distance bands with above-average delay minutes.",
        "impact": "HIGH"
      }
    ],
    "source": "gemini_3.8_flash",
    "aiAvailable": true
  }
  ```

- **Fallback Response (`200 OK`)** *(When API key is missing or model fails)*:
  ```json
  {
    "insights": [ ... ],
    "source": "deterministic_engine",
    "aiAvailable": false,
    "message": "Calculated using local mathematical analytics engine."
  }
  ```

---

### 3. `POST /api/gemini/analyst`
Generates executive narrative explanations grounded strictly in pre-calculated numerical results.

- **Request Body**:
  ```typescript
  {
    question: string;
    plan: StructuredQueryPlan;
    executionResult: {
      success: boolean;
      directAnswer: string;
      calculationDetails: {
        formula: string;
        rowsAnalyzed: number;
        multiMetrics?: any[];
      };
      tableResult?: {
        headers: string[];
        rows: any[][];
      };
      recommendation?: string;
    };
    datasetSummary?: {
      domain?: string;
      entityName?: string;
    };
    history?: any[];
  }
  ```

- **Success Response (`200 OK`)**:
  ```json
  {
    "aiAvailable": true,
    "answer": "Executive analysis indicates that across all 8,000 flight records, 2,511 flights were delayed while 5,350 were on-time.",
    "recommendation": "Potential next analysis: compare delay rates across route-distance bands.",
    "calculationBasis": "COUNT(Status = 'Delayed') / COUNT(*) * 100",
    "dataBasis": "8,000 flight records evaluated."
  }
  ```

- **Fallback Response (`200 OK`)** *(When API is unavailable)*:
  ```json
  {
    "aiAvailable": false,
    "aiUnavailableReason": "AI explanation temporarily unavailable. Deterministic calculations are still available.",
    "answer": "Calculations completed: 2,511 delayed flights out of 8,000 total flights.",
    "recommendation": "Examine distributions across secondary dimensions.",
    "calculationBasis": "COUNT(Status = 'Delayed') / COUNT(*) * 100",
    "dataBasis": "8,000 flight records evaluated."
  }
  ```

---

## 6. Error Handling

- **Invalid Query (`400 Bad Request`)**: Returned when `question` is missing from `/api/gemini/analyst`.
- **Payload Exceeded (`413 Payload Too Large`)**: Returned by Express if request body exceeds 20MB.
- **Graceful Error Recovery**: If Gemini encounters an unrecoverable failure, the proxy catches the exception and returns HTTP `200` with `aiAvailable: false` and the deterministic calculations intact.

---

## 7. Gemini Proxy Implementation Details

All model requests are managed via `callGeminiWithFallback` in `server.ts`:
- **Model Escalation**: Primary: `gemini-3.8-flash`; Secondary: `gemini-3.1-flash-lite`.
- **Retry Cap**: Maximum 3 attempts.
- **Transient Status Codes**: `503`, `429`, `500`, `502`, `504`.
- **Backoff Equation**:
  $$\text{Delay} = \text{round}\left(400 \times 1.8^{(\text{attempt} - 1)} + \text{random}(0, 100)\right)\text{ ms}$$

---

## 8. Payload Limits

- Body size limit: `20mb`.
- Because raw tabular rows are filtered out client-side, typical payload sizes for `/api/gemini/*` range between **2 KB and 15 KB**, well below the 20MB limit.

---

## 9. Security

- **Server-Side API Key**: The `GEMINI_API_KEY` is accessed via `process.env` and is never returned in API responses.
- **No Client Credentials**: The frontend does not send bearer tokens or client secrets.
- **Zero Raw Data Transmission**: Tabular row records are never included in API requests.

---

## 10. Example Requests (cURL)

### Health Probe
```bash
curl -X GET http://localhost:3000/api/health
```

### AI Analyst Explanation
```bash
curl -X POST http://localhost:3000/api/gemini/analyst \
  -H "Content-Type: application/json" \
  -d '{
    "question": "What is the delay rate?",
    "plan": {
      "intent": "metric_calculation",
      "metrics": [{ "label": "Delay Rate", "operation": "conditional_rate" }]
    },
    "executionResult": {
      "success": true,
      "directAnswer": "Delay Rate is 31.39% across 8,000 flights.",
      "calculationDetails": {
        "formula": "COUNT(Status = \"Delayed\") / COUNT(*) * 100",
        "rowsAnalyzed": 8000
      }
    },
    "datasetSummary": {
      "domain": "aviation"
    }
  }'
```

---

## 11. Example Responses

### Health Check Response
```json
{
  "status": "ok",
  "hasApiKey": true,
  "model": "gemini-3.8-flash",
  "environment": "development"
}
```

### Analyst Response (AI Available)
```json
{
  "aiAvailable": true,
  "answer": "Analysis confirms that out of 8,000 flight records evaluated, 2,511 flights were delayed, representing a 31.39% delay rate.",
  "recommendation": "Potential next analysis: compare delay rates across route-distance bands.",
  "calculationBasis": "COUNT(Status = 'Delayed') / COUNT(*) * 100",
  "dataBasis": "8,000 flight records evaluated."
}
```

---

## 12. API Limitations

- No public database CRUD routes (`/api/datasets`, `/api/records` do not exist).
- No user authentication or token-based authorization headers.
- No WebSocket or Server-Sent Events (SSE) streaming endpoints.
- Single-turn JSON responses only.

---

## 13. Future API Expansion

- **Phase 2**: Authenticated REST API (`/api/v1/datasets`, `/api/v1/auth/login`). *(PLANNED)*
- **Phase 2**: Server-Sent Events (SSE) streaming endpoint (`/api/gemini/analyst/stream`). *(PLANNED)*
- **Phase 3**: Webhook event dispatchers for anomaly alerts. *(PLANNED)*

---

## Documentation Status

- **Current Implementation**: Complete and verified against `server.ts`.
- **Verified Evidence**: Routes `/api/health`, `/api/gemini/insights`, and `/api/gemini/analyst` match actual server code.
- **Known Limitations**: Internal proxy endpoints only; no public REST CRUD API.
- **Future Work**: Authenticated dataset storage endpoints and SSE streaming.
