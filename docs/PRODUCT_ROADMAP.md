# SBMA COMMAND ZONE — Product Roadmap
### AI-POWERED BUSINESS INTELLIGENCE COMMAND CENTER

---

## 1. Roadmap Overview

This document outlines the strategic product and technical roadmap for **SBMA COMMAND ZONE**. 

The roadmap is structured into phased milestones to transparently differentiate between:
- **CURRENT / IMPLEMENTED**: Features verified and active in the existing codebase.
- **NEAR-TERM IMPROVEMENTS (Phase 2)**: Architectural hardening and persistence foundations.
- **MEDIUM-TERM EVOLUTION (Phase 3)**: External connectors, streaming interfaces, and deeper analytics.
- **LONG-TERM VISION (Phase 4)**: Distributed execution, multi-user collaboration, and local LLM runtimes.

*Notice: All items listed under Phase 2, Phase 3, and Phase 4 represent planned architectural objectives. No delivery dates or commercial commitments are claimed.*

---

## 2. Current Release State

The current release represents a fully functional exploratory analytics platform operating as a single-tenant, in-memory command center. It successfully proves the dual-layer architecture: separating exact mathematical computations from probabilistic generative AI interpretation.

---

## 3. Completed Capabilities *(CURRENT / IMPLEMENTED)*

- [x] In-memory deterministic calculation engine in pure TypeScript (`src/utils/analyticalEngine.ts`).
- [x] Automated data intake for CSV (PapaParse), multi-sheet XLSX (SheetJS), and JSON files.
- [x] Automated schema profiling (types, missingness, unique counts, quantiles, distributions).
- [x] Objective data quality scoring (0–100), letter grading (A+ to F), duplicate row detection, and Tukey outlier filtering ($1.5 \times \text{IQR}$).
- [x] Semantic query planning translating natural language into validated execution plans.
- [x] Metric cardinality preservation preventing metric drift and auto-grouping injection.
- [x] Server-side Express proxy mediating AI requests and isolating `GEMINI_API_KEY`.
- [x] Dual-model fallback architecture (`gemini-3.8-flash` primary $\rightarrow$ `gemini-3.1-flash-lite` secondary).
- [x] Bounded exponential backoff retries (maximum 3 attempts) on transient errors.
- [x] Graceful offline fallback displaying deterministic math when AI is unreachable.
- [x] Custom native SVG charts (Bar, Line, Area, Donut, Heatmap) without external charting bundles.
- [x] Executive reporting view with print styling, CSV downloads, and JSON audit dossier export.
- [x] 11-point automated diagnostic test suite runnable directly from the System Monitor.

---

## 4. Near-Term Improvements *(PLANNED — Phase 2)*

- **Persistent SQL Database Integration**:
  - Provision a relational database (PostgreSQL / Cloud SQL) to persist uploaded datasets across browser refreshes and sessions.
- **User Authentication & Session Management**:
  - Implement secure user sign-in (OAuth 2.0 / Firebase Auth) with session tokens.
- **Token Streaming for AI Narratives**:
  - Implement Server-Sent Events (SSE) on `/api/gemini/analyst` to stream narrative responses token-by-token for a more responsive UI experience.
- **Dataset Versioning & History**:
  - Track upload history and analytical query logs per authenticated user.

---

## 5. Medium-Term Product Evolution *(PLANNED — Phase 3)*

- **Direct Enterprise Data Connectors**:
  - Ingestion connectors for live PostgreSQL, Snowflake, Google BigQuery, and Google Sheets.
- **Automated Anomaly Alerting**:
  - Webhook dispatchers and SMTP email notifications when key operational KPIs exceed defined statistical outlier thresholds.
- **Client-Side WebAssembly (WASM) Engine**:
  - Compile the core analytical engine to WebAssembly to increase in-browser processing capacity from ~100,000 to $>500,000$ rows.
- **Time-Series Forecasting Primitives**:
  - Deterministic linear regression, moving averages, and seasonal decomposition models.

---

## 6. Long-Term Vision *(FUTURE / LONG-TERM — Phase 4)*

- **Real-Time Multi-User Collaboration**:
  - Shared command center canvas enabling multiple analysts to explore datasets and view shared query results simultaneously.
- **Local & Air-Gapped LLM Execution**:
  - Provide an endpoint adapter for local open-weights language models (via Ollama or vLLM) for fully air-gapped enterprise environments.
- **Multi-Tenant Role-Based Access Control (RBAC)**:
  - Granular permissions separating Organization Admins, Senior Analysts, and Read-Only Viewers.

---

## 7. AI Evolution

```
CURRENT (v1.0.0)
- Single-turn JSON structured generation
- gemini-3.8-flash primary -> gemini-3.1-flash-lite fallback
- Server-side REST proxy mediation

PLANNED (Near/Medium-Term)
- Server-Sent Events (SSE) token streaming
- Multi-turn conversational memory with analytical context retention
- Automated chart type recommendation based on dataset distribution

FUTURE (Long-Term)
- Optional local LLM inference (Ollama / vLLM runtime support)
- Multi-agent debate for complex operational anomaly triage
```

---

## 8. Analytics Evolution

- **Current**: Exact counts, conditional counts, conditional rates, sums, averages, medians, quantiles ($Q_1, Q_3$), Tukey outliers, and Pearson correlation ($r$).
- **Planned**:
  - Weighted averages and multi-column composite scores.
  - Multi-condition boolean query filters (`AND` / `OR` clause trees).
  - Multi-level hierarchical grouping (e.g., `GROUP BY Airline, Status`).
- **Future**:
  - Automated causal inference hypothesis testing.
  - Non-linear distribution curve fitting.

---

## 9. Data Integration Evolution

- **Current**: Drag-and-drop CSV, XLSX (with multi-sheet picker), and JSON file ingestion.
- **Planned**:
  - Google Sheets API live synchronization.
  - Direct PostgreSQL / MySQL database connection strings.
- **Future**:
  - Cloud data warehouse pushdown queries (Snowflake, BigQuery).
  - Kafka / EventHub streaming data intake.

---

## 10. Security Evolution

- **Current**: Server-side API key isolation; Express 20MB payload limit; raw tabular rows omitted from AI requests.
- **Planned**:
  - Authenticated REST endpoints with JWT / session validation.
  - Per-tenant data isolation and encryption at rest.
- **Future**:
  - Formal SOC 2 Type II and ISO 27001 compliance auditing.
  - Customer-managed encryption keys (CMEK).

---

## 11. Collaboration Evolution

- **Current**: Single-user local workspace; export to CSV/JSON files.
- **Planned**: Shareable permalinks for specific query results and charts.
- **Future**: Real-time collaborative command center with live analyst presence indicators.

---

## 12. Deployment Evolution

- **Current**: Single-process Node.js runtime (Cloud Run container or local server).
- **Planned**: Multi-stage production Docker containerization.
- **Future**: Multi-region Kubernetes deployment with automated horizontal autoscaling.

---

## 13. Scalability Evolution

| Tier | Dataset Capacity | Execution Architecture | Status |
| :--- | :--- | :--- | :---: |
| **Exploratory In-Memory** | Up to ~100,000 records | Pure TypeScript array evaluation | **CURRENT** |
| **WASM Accelerated** | Up to ~1,000,000 records | WebAssembly-compiled linear math | **PLANNED** |
| **Distributed Pushdown** | Multi-million / Billions of rows | Server-side SQL pushdown / BigQuery | **FUTURE** |

---

## 14. UX Evolution

- **Current**: Dark luxury industrial command center with monospace telemetry and native SVG charts.
- **Planned**:
  - Interactive visual pivot matrix builder with drag-and-drop chips.
  - Customizable dashboard card layouts with user-saved view presets.
- **Future**:
  - High-density multi-monitor command wall display mode.

---

## 15. Roadmap Priorities

1. **Top Priority**: PostgreSQL persistence and user authentication (Phase 2 foundation).
2. **Secondary Priority**: Token streaming for Gemini narrative explanations.
3. **Tertiary Priority**: Google Sheets and external SQL database connectors.

---

## 16. Product Success Criteria

- **Zero Calculation Compromise**: Future features must never delegate core arithmetic to stochastic language models.
- **Fast Interactive Response**: Analytical calculations must execute in $<50\text{ ms}$ for standard datasets.
- **Transparent Separation**: Users must always be able to distinguish verified calculations from AI commentary.

---

## Documentation Status

- **Current Implementation**: Complete and verified across existing in-memory architecture.
- **Verified Evidence**: All completed capabilities verified in source code.
- **Known Limitations**: Persistent database storage, authentication, and live streaming are planned future objectives.
- **Future Work**: Execution of Phase 2 roadmap priorities (PostgreSQL integration and user auth).
