# SBMA COMMAND ZONE — Security & Privacy Architecture
### AI-POWERED BUSINESS INTELLIGENCE COMMAND CENTER

---

## 1. Security Overview

Security and data confidentiality in **SBMA COMMAND ZONE** are enforced through architectural separation. Rather than treating security as an afterthought or relying on generic client-side API calls, the platform implements a strict **Server Proxy Boundary** and a **Data Minimization Firewall**.

This document outlines the verified security controls, threat mitigations, and data privacy boundaries implemented in the current codebase.

*Notice: This application is a technical portfolio and demonstration system. It has not undergone formal SOC 2, ISO 27001, HIPAA, or third-party penetration testing.*

---

## 2. Security Design Principles

1. **Zero Client-Side Secrets**: API keys, tokens, and backend credentials must never exist in the client JavaScript bundle.
2. **Data Minimization & AI Boundary**: Raw tabular row records must never be transmitted to external generative AI inference APIs.
3. **Deterministic Isolation**: Calculations are performed locally in-memory; external API failures do not compromise numerical computation.
4. **Bounded Operations**: Network retries, request payload sizes, and computational loops are strictly bounded to prevent denial-of-service and runaway costs.
5. **Transparent Posture**: Accurately reporting verified controls without exaggerating compliance certifications.

---

## 3. Threat Model

| Threat Scenario | Potential Impact | Mitigation in SBMA Command Zone | Status |
| :--- | :--- | :--- | :---: |
| **API Key Theft from Client Bundle** | Unauthorized Gemini API usage and quota drain. | `GEMINI_API_KEY` is loaded strictly server-side in `server.ts`. Zero client exposure. | **IMPLEMENTED** |
| **Confidential Tabular Data Exposure** | PII or proprietary operational records leaked to external AI models. | Raw row arrays are filtered out; only aggregated numbers and schema headers are sent to Gemini. | **IMPLEMENTED** |
| **Denial of Service via Massive Payloads** | Server memory exhaustion via multi-gigabyte uploads. | Express JSON body size is restricted to 20MB (`express.json({ limit: '20mb' })`). | **IMPLEMENTED** |
| **Infinite Retry / Cascading API Storms** | Exponential billing and server thread exhaustion. | Retries are strictly capped at 3 attempts with randomized exponential backoff. | **IMPLEMENTED** |
| **Cross-Site Scripting (XSS)** | Execution of malicious JavaScript in user sessions. | React JSX automatic escaping; zero usage of `eval()` or unvalidated `dangerouslySetInnerHTML`. | **IMPLEMENTED** |
| **Stochastic Numerical Hallucination** | Misleading business decisions based on fabricated numbers. | All calculations are computed by pure TypeScript deterministic engine prior to narrative synthesis. | **IMPLEMENTED** |

---

## 4. Application Architecture & Trust Zones

```
[ UNTRUSTED ZONE: User Browser / External Network ]
                      │
                      │ HTTPS / HTTP Requests
                      ▼
[ PERIMETER ZONE: Express Proxy Server (server.ts) ]
  - Payload Limit: 20MB
  - Environment Isolation: process.env.GEMINI_API_KEY
  - Data Filtering: Discards raw rows; forwards only aggregates
                      │
                      │ Authenticated HTTPS API Call (Server-to-Server)
                      ▼
[ EXTERNAL SERVICE: Google Gemini API ]
```

---

## 5. API Key & Secret Protection

- **Storage**: The Gemini API key is stored exclusively in server environment variables (`process.env.GEMINI_API_KEY`).
- **Loading**: Loaded at server startup via `dotenv` in `server.ts`.
- **Validation**: If `GEMINI_API_KEY` is missing, the server does not crash; `/api/health` reports `hasApiKey: false`, and endpoints gracefully switch to deterministic calculation mode.
- **Client Bundle Verification**: A full project static analysis confirms zero occurrences of `GEMINI_API_KEY` or `VITE_` API key prefixes in client source files.

---

## 6. Server-Side Gemini Proxy

Direct browser-to-Gemini requests are architecturally blocked:
- All AI operations are proxied through local Express routes:
  - `POST /api/gemini/insights`
  - `POST /api/gemini/analyst`
- The client communicates only with its own origin server, preventing exposure of external endpoints or authorization headers.

---

## 7. Client-Side Secret Isolation

The frontend codebase (`/src`) is completely decoupled from API authorization logic:
- The React application never handles bearer tokens or API key strings.
- System health probes inspect `/api/health` to determine whether AI features are available.

---

## 8. Data Minimization

SBMA COMMAND ZONE implements strict data minimization:
- **Local Ingestion**: When a user drops a 10MB CSV or Excel file, it is parsed directly into the browser's local memory.
- **Local Processing**: Profiling, quality scoring, sorting, filtering, and metric aggregations execute inside the client or local Node environment.
- **Minimal Transmission**: Only high-level column names, inferred data types, and calculated summary metrics are sent across the server proxy.

---

## 9. AI Request Boundary

### Transmitted Data
- Summary metadata: Column names (e.g., `["Status", "FlightDistanceKM", "DelayMinutes"]`).
- Computed metrics: (e.g., `{"Total Flights": 8000, "Delayed Flights": 2511, "Delay Rate": "31.39%"}`).
- Formula definitions: (e.g., `"COUNT(Status = 'Delayed') / COUNT(*) * 100"`).
- Contextual domain tag: (e.g., `"aviation"`).

### Non-Transmitted Data
- Raw row records (`dataset.data`).
- Customer names, employee IDs, passenger names, or confidential transaction keys.
- Free-form text fields containing unstructured operational notes.

---

## 10. Raw Data Handling

- Ingested files reside in the JavaScript memory heap of the user's active browser session.
- No files are written to server disk storage.
- Reloading the browser or clearing the workspace immediately purges all user data from memory.

---

## 11. Input Validation

- **File Intake**: Files are validated for supported extensions (`.csv`, `.xlsx`, `.xls`, `.json`) and verified for structured tabular data.
- **JSON Schemas**: Request payloads to `/api/gemini/*` are validated for expected property types before forwarding to Google's SDK.
- **Query Validation**: Natural-language inquiries are checked against the active dataset schema via `validateQueryPlan`.

---

## 12. Payload Limits

- The Express application enforces a strict body parser limit:
  ```typescript
  app.use(express.json({ limit: '20mb' }));
  ```
- Payloads exceeding 20MB are rejected at the network layer with HTTP `413 Payload Too Large`, preventing memory exhaustion attacks.

---

## 13. Error Handling

- **Error Masking**: Stack traces and internal server paths are not exposed to the user.
- **Structured Error Responses**: API routes catch exceptions and return standardized JSON error objects with user-friendly messages.
- **Safe Fallback**: Catch blocks return deterministic calculation results alongside an explicit status flag (`aiAvailable: false`).

---

## 14. Retry Safety & Rate Limiting Defense

The Gemini caller (`callGeminiWithFallback` in `server.ts`) protects against rate-limit storms:
- **Maximum Retries**: Capped at 3 attempts.
- **Jittered Exponential Backoff**: Delay scales exponentially with added randomization (`Math.random() * 100`) to prevent thundering herd problems.
- **Non-Transient Fast Failure**: Permanent client errors (HTTP 400, 401, 403) fail immediately without retrying.

---

## 15. Dependency Security

- Third-party packages are vetted and pinned in `package.json`:
  - `express`: 4.21.2
  - `@google/genai`: 2.4.0
  - `papaparse`: 5.7.0
  - `xlsx`: 0.18.5
- Development tools (`tsx`, `vite`, `typescript`) are isolated in `devDependencies`.

---

## 16. XSS & Injection Considerations

- **No Dynamic Code Evaluation**: The codebase contains zero occurrences of `eval()`, `new Function()`, or `setTimeout` with string arguments.
- **JSX Escaping**: React automatically escapes strings rendered in the DOM, preventing Cross-Site Scripting (XSS) via data fields.
- **SQL Injection Immunity**: Because the current release operates entirely in TypeScript memory without an external SQL database, SQL injection vulnerabilities are structurally eliminated.

---

## 17. File Upload Security Considerations

- Ingested files are parsed into native JavaScript objects in memory; they are never executed as binaries or shell scripts.
- Multi-sheet Excel files are parsed using SheetJS with disabled formula evaluation to mitigate spreadsheet formula injection risks.

---

## 18. Sensitive Data Considerations

- Because datasets remain in memory, sensitive information is not persisted to disk or cloud databases in the current version.
- Analysts working with confidential data can verify that raw records do not leave their local environment by inspecting network traffic in browser developer tools.

---

## 19. Privacy Considerations

- **No User Tracking**: The application does not include third-party tracking scripts, analytics cookies, or behavioral telemetry.
- **No Model Training on Data**: Google's API terms for enterprise API keys explicitly prohibit training foundational models on customer API payloads.

---

## 20. Current Security Controls

| Control | Implementation Mechanism | Verification Status |
| :--- | :--- | :---: |
| **API Secret Isolation** | `server.ts` environment variables | **VERIFIED** |
| **Server Proxy Boundary** | `/api/gemini/*` endpoints | **VERIFIED** |
| **Data Minimization** | Raw rows omitted from API requests | **VERIFIED** |
| **Payload Size Limiting** | Express `20mb` limit | **VERIFIED** |
| **Bounded Retries** | Maximum 3 retries with jitter | **VERIFIED** |
| **Input Validation** | Schema validation & type checking | **VERIFIED** |
| **XSS Mitigation** | React JSX automatic escaping | **VERIFIED** |

---

## 21. Current Security Limitations

- **No User Authentication**: The current release does not implement user login, sessions, or passwords. Any user with network access to the port can interact with the app. *(PLANNED / NOT CURRENTLY IMPLEMENTED)*
- **No Role-Based Access Control (RBAC)**: All users have identical access to upload and query data. *(PLANNED / NOT CURRENTLY IMPLEMENTED)*
- **Single-Tenant Memory**: Uploaded datasets are visible to anyone sharing the active browser tab.
- **No Audit Logging Service**: User actions are not written to a tamper-proof audit log database. *(PLANNED / NOT CURRENTLY IMPLEMENTED)*

---

## 22. Production Security Recommendations

For organizations planning to deploy SBMA COMMAND ZONE to production:
1. **Implement TLS/HTTPS**: Enforce HTTPS termination at the reverse proxy (e.g., Cloud Run, Nginx, or Cloudflare).
2. **Add Authentication**: Integrate an identity provider (OAuth 2.0 / OIDC / Firebase Auth) to authenticate users before granting access.
3. **Configure Rate Limiting**: Deploy IP-based rate limiting (e.g., `express-rate-limit`) to prevent API abuse.
4. **Content Security Policy (CSP)**: Configure strict HTTP response headers restricting script and connect sources.

---

## 23. Security Roadmap

- **Phase 2**: User authentication and session management; tenant data isolation. *(PLANNED / NOT CURRENTLY IMPLEMENTED)*
- **Phase 3**: Role-based access control (Admin, Analyst, Viewer); encrypted persistent database storage at rest. *(PLANNED / NOT CURRENTLY IMPLEMENTED)*
- **Phase 4**: Enterprise audit logging and formal third-party compliance audits. *(PLANNED / NOT CURRENTLY IMPLEMENTED)*

---

## Documentation Status

- **Current Implementation**: Complete and verified across server proxy, payload limits, and data minimization boundaries.
- **Verified Evidence**: Zero client-side API secrets; Express 20MB limit active in `server.ts`; raw rows omitted from `/api/gemini/*`.
- **Known Limitations**: No user login or RBAC; single-session in-memory storage.
- **Future Work**: User authentication, role-based access control, and formal compliance certifications.
