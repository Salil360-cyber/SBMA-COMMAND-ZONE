# Changelog

All notable technical milestones, validation tests, and documentation additions for **SBMA COMMAND ZONE** are documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/).

---

## [Unreleased]

### Fixed (31 Dec 2026)
- **Any-value conditional counts and rates**: questions like "How many claims were approved?", "How many pending claims?" or "What is the rejection rate?" now work on any uploaded dataset, by matching words to the distinct values of low-cardinality columns.
- **Satisfaction KPI scale**: shows "/ 5" when scores are on a 1–5 scale (was always "/ 10").
- **Trend insight**: now uses monthly record volume (the same basis as the Volume Over Time chart); it previously averaged the first numeric column per day and could report the wrong direction.
- **AI status badge**: shows "Temporarily Unavailable" when the AI server cannot be reached (it showed "Online" after a failed health check).

### Fixed (30 Dec 2026)
- **Conditional counts**: questions such as "How many patients were admitted?" or "How many flights were cancelled?" now count only matching rows (e.g. 64 of 150, 139 of 8,000) instead of the total row count; negation ("not admitted") is supported.
- **Example query**: "Compare all airlines by average delay" now maps "delay" to Delay Minutes and returns an airline breakdown.
- **Synonyms**: "salary / income" → Monthly Income, "churn rate" → ChurnRatePct, "on-time rate" → OnTime = Yes.
- **Dashboard**: missingness ratio now shows the correct percentage (2.1% instead of 0.0%).
- **Domain detection**: the logistics sample is no longer detected as aviation ("CustomsDelayDays" contained "delay").
- **Sample data**: removed duplicate column variants in the HR and Aviation samples.
- **Package name**: renamed from `react-example` to `sbma-command-zone`.
- **Self-test suite**: expanded from 11 to 22 checks (22 / 22 PASS).

### Fixed
- **Install error**: updated the `esbuild` dev dependency from `^0.25.0` to `^0.28.0` so `npm install` runs cleanly with Vite 8 (previously it stopped with an `ERESOLVE` peer dependency conflict).

### Documentation
- **Project Overview (`/docs/PROJECT_OVERVIEW.md`)**: Comprehensive product mission, user personas, problem statement on LLM arithmetic failure modes, and architectural pillars.
- **System Architecture (`/docs/SYSTEM_ARCHITECTURE.md`)**: Multi-layer software topology, runtime environment, data lifecycle, and security boundaries.
- **AI Architecture (`/docs/AI_ARCHITECTURE.md`)**: Detailed specification of `@google/genai` (2.4.0) integration, primary `gemini-3.8-flash` and fallback `gemini-3.1-flash-lite` models, bounded retries, and domain isolation prompts.
- **Deterministic Analytics Engine (`/docs/DATA_ANALYTICS_ENGINE.md`)**: Algorithmic rules for exact counting, conditional rates, sums, averages, medians, Tukey outlier detection ($1.5 \times \text{IQR}$), and Pearson correlation ($r$).
- **Query Planner (`/docs/QUERY_PLANNER.md`)**: Natural-language intent compiler, semantic column mapping, identifier safeguards, and metric cardinality preservation rules.
- **Product Documentation (`/docs/PRODUCT_DOCUMENTATION.md`)**: Feature catalog across all 12 command modules, user journeys, and capability matrices.
- **UI/UX Documentation (`/docs/UI_UX_DOCUMENTATION.md`)**: Dark luxury command center design tokens, typography, native SVG charting, and responsive layout architecture.
- **Security & Privacy (`/docs/SECURITY.md`)**: Server proxy pattern, server-side `GEMINI_API_KEY` protection, Express 20MB payload limit, and raw data minimization firewall.
- **Testing & QA (`/docs/TESTING_AND_QA.md`)**: Static typing validation, 11-point diagnostic suite, aviation benchmark verification, and group-by reconciliation audits.
- **Technical Reference (`/docs/TECHNICAL_DOCUMENTATION.md`)**: In-depth code-level reference explaining full-stack architecture, file responsibilities, and data models.
- **API Reference (`/docs/API_DOCUMENTATION.md`)**: Route specifications for `/api/health`, `/api/gemini/insights`, and `/api/gemini/analyst` with request/response schemas.
- **Deployment Guide (`/docs/DEPLOYMENT.md`)**: Local development setup, Cloud Run container hosting, port bindings, and operational smoke tests.

### Engineering Validation
- **Deterministic Analytics Self-Test Suite**: 11 automated diagnostic tests embedded in `src/utils/analyticalEngine.ts` verifying metric preservation, grouping logic, and calculations (`11/11 PASS`).
- **Commercial Aviation Benchmark**: Validated 8 exact metrics over 8,000 live flight records (`Total Flights: 8,000`, `Delayed Flights: 2,511`, `On-Time Flights: 5,350`, `Cancelled Flights: 139`, `Delay Rate: 31.39%`, `Average Delay: 7.85 mins`, `Average Distance: 1,029.16 km`, `Total Distance: 8,233,283 km`).
- **Group-By Reconciliation Validation**: Verified that categorical distance breakdowns by `Status` sum exactly to total flight distance ($5,510,208 + 2,581,318 + 141,757 = 8,233,283\text{ km}$).
- **TypeScript Static Verification**: Passed strict compilation checks via `npm run lint` (`tsc --noEmit`) with 0 errors and 0 warnings.
- **Production Build Validation**: Production bundle compiled successfully into `/dist` via `npm run build`.

---

## [Current Implementation State]

### Implemented Functionality
- In-memory deterministic calculation engine executing exact arithmetic in pure TypeScript.
- Semantic query planner converting natural-language business inquiries into executable query plans.
- Server-side Express proxy mediating AI requests and isolating `GEMINI_API_KEY`.
- Dual-model AI resilience architecture with automatic fallback from `gemini-3.8-flash` to `gemini-3.1-flash-lite`.
- Multi-format data intake supporting CSV (PapaParse), multi-sheet Excel (SheetJS), and JSON files.
- Automated data profiling computing data types, completeness, unique counts, quantiles, and standard deviations.
- Objective data quality scoring (0–100) and letter grading (A+ to F) with Tukey outlier detection.
- Zero-dependency native SVG visualizations (Bar, Line, Area, Donut, Heatmap).
- Executive audit reporting with client-side CSV downloads and JSON audit dossier export.
- System health monitoring with memory heap tracking and interactive diagnostic test runner.

### Planned Functionality (Not Currently Implemented)
- Persistent SQL / Cloud SQL database storage.
- User authentication, login sessions, and role-based access control (RBAC).
- Multi-user collaborative shared dashboards.
- Server-Sent Events (SSE) streaming response tokens for AI narratives.
- External database connectors (PostgreSQL, Snowflake, BigQuery, Google Sheets).
- Automated scheduled email and webhook alert delivery.
