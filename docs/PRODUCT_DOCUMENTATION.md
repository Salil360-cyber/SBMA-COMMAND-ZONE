# SBMA COMMAND ZONE — Product Documentation
### AI-POWERED BUSINESS INTELLIGENCE COMMAND CENTER

---

## 1. Product Overview

**SBMA COMMAND ZONE** is an exploratory business intelligence command center engineered for data analysts, operations managers, and analytics engineers. The platform unifies automated data profiling, data quality scoring, deterministic metric computation, and natural-language query planning into a high-density, dark luxury command interface.

The core architectural innovation of SBMA COMMAND ZONE is its strict separation between **Data Computation** and **AI Interpretation**:
- Mathematical calculations, aggregations, ratios, and distributions are executed deterministically in TypeScript memory without stochastic approximation.
- Google's Gemini models (`gemini-3.8-flash` and `gemini-3.1-flash-lite`) are utilized exclusively to provide contextual interpretation, executive narrative summaries, and domain-grounded operational recommendations.

---

## 2. Product Vision

The vision of SBMA COMMAND ZONE is to establish a trustworthy foundation for AI-assisted business analytics. Rather than asking a generative model to guess arithmetic calculations over thousands of rows, the platform provides an exact mathematical engine that delivers verifiable analytical outputs, which language models can then reliably interpret and present in natural language.

---

## 3. Problem Statement

Standard generative AI analytics tools suffer from severe fundamental flaws when applied directly to tabular data:
1. **Mathematical Inconsistency**: Probabilistic language models approximate arithmetic, leading to inaccurate sums, averages, and rates across identical queries.
2. **Metric Drift & Hallucination**: Unconstrained models frequently invent non-existent metrics or inject unrequested dimensional breakdowns.
3. **Identifier Corruption**: Models frequently aggregate non-additive entity identifiers (e.g., summing flight numbers, averaging employee numbers).
4. **Data Exposure**: Sending full raw tabular datasets over external APIs creates data privacy and compliance risks.
5. **Brittle Network Dependency**: Pure cloud AI tools become unusable during API rate limits or third-party outages.

SBMA COMMAND ZONE resolves these challenges by ensuring that all numbers are computed deterministically prior to narrative synthesis.

---

## 4. Target Users

- **Data Analysts**: Requiring zero-configuration data profiling, outlier detection, and rapid verification of structured datasets.
- **Operations & Business Analysts**: Seeking to convert complex operational tables into executive summaries, group-by breakdowns, and audit reports.
- **Analytics Engineers**: Validating data quality rules, profiling distribution quantiles, and evaluating natural-language query semantics.
- **Technical Reviewers & Portfolio Evaluators**: Assessing modern full-stack architectures that safely integrate generative AI with deterministic software engineering.

---

## 5. Core User Personas

| Persona | Role | Primary Goal in SBMA Command Zone | Key Features Used |
| :--- | :--- | :--- | :--- |
| **Elena Vance** | Lead Operations Analyst | Monitor commercial flight operations, delay rates, and route efficiency. | Dashboard, Aviation Benchmark, Group-By Explorer. |
| **Marcus Chen** | People Analytics Lead | Audit workforce retention, attrition rates, and compensation equity. | Natural Language AI Analyst, Quality View, Reports. |
| **Sarah Jenkins** | Data Quality Auditor | Identify missing cell ratios, duplicate records, and statistical outliers. | Quality View, Profiling View, JSON Audit Export. |
| **Alex Rivera** | BI Architect / Reviewer | Inspect query planning semantics and verify deterministic calculation separation. | System Monitor, Self-Test Suite, Query Planner. |

---

## 6. Primary Use Cases

1. **Commercial Aviation Operations Analysis**:
   - Rapid ingestion of flight records (e.g., the 8,000-row benchmark dataset).
   - Dynamic calculation of delay rates, cancelation distributions, and average delay minutes.
   - Cross-tabulation of total flight distance across operational status categories.
2. **Workforce & Human Resources Analytics**:
   - Evaluation of employee attrition, department headcount distributions, and compensation equity.
   - Analysis of conditional operations (e.g., comparing employees with Overtime Yes vs. No).
3. **E-Commerce & Retail Transaction Auditing**:
   - Examination of transaction volume, customer ratings, shipping durations, and revenue metrics.
   - Auditing transaction data quality, missing cell ratios, and statistical outliers.
4. **Ad-Hoc Natural-Language Inquiries**:
   - Executing ad-hoc business inquiries without writing SQL or complex spreadsheet formulas.
5. **Executive Audit Reporting & Data Export**:
   - Generating formatted executive reports and exporting validated CSV tables and JSON audit dossiers.

---

## 7. Product Workflow

```mermaid
flowchart TD
    A([User Intake]) --> B[Upload CSV / XLSX / JSON]
    B --> C[Data Parsing & Normalization]
    C --> D[Data Profiling Engine]
    D --> E[Data Quality & Outlier Audit]
    E --> F[User Query / Exploratory Command]
    F --> G[Semantic Query Planner]
    G --> H[Deterministic Analytics Engine]
    H --> I[(Validated Numerical Result)]
    I --> J[Interactive Native SVG Visualizations]
    I --> K[Executive Dossier / CSV & JSON Export]
    I --> L[Server Proxy Boundary]
    L --> M[Gemini Grounded Narrative Synthesis]
    M --> N[AI Analyst Response & Strategic Recommendations]
```

---

## 8. End-to-End User Journey

1. **Intake**: The user enters the Command Zone and drops a file (CSV, multi-sheet XLSX, or JSON) into `UploadView.tsx` or selects a pre-loaded benchmark dataset.
2. **Automated Profiling**: Within milliseconds, the platform parses all records, profiles column types, and computes distributions.
3. **Quality Assessment**: The user navigates to `QualityView.tsx` to inspect the Quality Score, Letter Grade, duplicate rows, and Tukey-flagged outliers.
4. **Exploration & Visual Analysis**: In `ExploreView.tsx` and `VisualizationsView.tsx`, the user configures interactive SVG charts and views dimensional cross-tabulations.
5. **Inquiry via AI Analyst**: In `AnalystView.tsx`, the user types an analytical question in plain English. The Query Planner converts it into an executable plan, the deterministic engine calculates exact results, and Gemini generates a grounded executive explanation.
6. **Executive Dossier Export**: In `ReportsView.tsx`, the user downloads a formatted CSV of active records or exports a complete JSON audit dossier.

---

## 9. Feature Inventory

| Module / Component | Implementation Status | Core Purpose |
| :--- | :---: | :--- |
| **Data Intake** (`UploadView`) | **CURRENT** | Ingests CSV, XLSX, and JSON files with multi-sheet workbook detection. |
| **Data Profiler** (`ProfileView`) | **CURRENT** | Calculates data types, missingness, unique counts, quantiles, and distributions. |
| **Data Quality** (`QualityView`) | **CURRENT** | Calculates Quality Score (0–100), Letter Grade (A+ to F), duplicate rows, and Tukey outliers. |
| **Data Explorer** (`ExploreView`) | **CURRENT** | Provides dynamic multi-column filtering, sorting, and dimension pivot matrices. |
| **Visualizations** (`VisualizationsView`) | **CURRENT** | Custom native SVG renderers (Bar, Line, Area, Donut, Heatmap) without external charting bundles. |
| **AI Analyst** (`AnalystView`) | **CURRENT** | Natural-language query interface returning deterministic execution tables and Gemini narratives. |
| **AI Insights** (`InsightsView`) | **CURRENT** | Generates domain-constrained executive insight cards with formula audit trails. |
| **Executive Reports** (`ReportsView`) | **CURRENT** | Full audit dossier presentation with native print stylesheets and client file exports. |
| **Alerts Feed** (`AlertsView`) | **CURRENT** | Evaluates data quality anomalies, high null ratios, and extreme outliers. |
| **Workflows Audit** (`WorkflowsView`) | **CURRENT** | Visualizes the multi-stage ingestion, profiling, and quality pipeline. |
| **System Monitor** (`SystemMonitorView`) | **CURRENT** | Displays heap memory consumption, server health, and executes the 11-point diagnostic suite. |
| **Settings** (`SettingsView`) | **CURRENT** | Controls active dataset selection, missing value imputation placeholders, and session state. |
| **Persistent SQL Storage** | **PLANNED** | Integration with PostgreSQL or Cloud SQL for saved datasets across sessions. |
| **Authentication & RBAC** | **PLANNED** | User login, tenant isolation, and role-based permissions. |
| **Real-Time Collaboration** | **PLANNED** | Multi-user shared command center canvases via WebSockets. |

---

## 10. Data Intake

- **Supported Formats**: CSV (`text/csv`), Excel Workbooks (`.xlsx`, `.xls`), and JSON arrays (`application/json`).
- **Parsing Engines**: PapaParse for CSV parsing; SheetJS (`xlsx`) for Excel workbooks; native JSON parser for structured arrays.
- **Multi-Sheet Support**: When an Excel workbook contains multiple worksheets, the interface opens an interactive Sheet Picker modal, allowing the user to select the specific sheet for ingestion.
- **Pre-Loaded Benchmarks**: Provides one-click loading of three curated enterprise datasets:
  - *Commercial Aviation Flight Operations* (8,000 rows, 16 columns)
  - *Global E-Commerce Omnichannel Retail* (5,000 rows, 15 columns)
  - *Enterprise Workforce & Attrition* (1,470 rows, 18 columns)

---

## 11. Data Profiling

The profiling engine (`src/utils/dataProfiler.ts`) inspects every column in the dataset:
- **Inferred Types**: `'numeric'`, `'categorical'`, `'date'`, or `'boolean'`.
- **Semantic Roles**: Classifies columns as `'identifier'`, `'metric'`, `'dimension'`, `'date'`, `'geographic'`, or `'text'`.
- **Completeness Metrics**: Counts valid rows, missing cells, and missing percentages.
- **Cardinality Metrics**: Evaluates unique distinct counts and unique ratios.
- **Distribution Measures (Numeric Columns)**: Minimum, Maximum, Arithmetic Mean, Standard Deviation ($\sigma$), Sum, Median (50th percentile), First Quartile ($Q_1$), Third Quartile ($Q_3$), and Interquartile Range ($\text{IQR}$).

---

## 12. Data Quality

The quality audit engine (`src/utils/dataQuality.ts`) establishes an objective cleanliness benchmark:
- **Weighted Quality Score**: Evaluated from 0 to 100 based on missing cell penalties (40%), duplicate row penalties (25%), outlier frequency (20%), and empty/constant column penalties (15%).
- **Quality Grade**: Maps score to `A+` ($\ge 95$), `A` ($\ge 85$), `B` ($\ge 75$), `C` ($\ge 65$), `D` ($\ge 50$), and `F` ($< 50$).
- **Duplicate Detection**: Identifies exact duplicate rows across all non-identifier attributes.
- **Outlier Tagging**: Identifies values exceeding Tukey's Fences ($[Q_1 - 1.5 \times \text{IQR},\, Q_3 + 1.5 \times \text{IQR}]$).
- **Cleanup Actions**: Allows users to filter out rows with missing required fields or remove duplicate records in memory.

---

## 13. AI Analysis

SBMA COMMAND ZONE integrates artificial intelligence exclusively as a **grounded narrative interpreter**:
- AI does not calculate sums, averages, or counts.
- AI receives pre-calculated numbers, formula definitions, and column metadata.
- AI explains trends, contextualizes statistical anomalies, and suggests operational directives.

---

## 14. AI Analyst

The natural-language query interface (`src/components/analyst/AnalystView.tsx`) enables users to ask questions in plain business English:
- **Semantic Query Planning**: The Query Planner extracts analytical intent, detects required measures, preserves requested metric counts, and identifies grouping dimensions.
- **Deterministic Execution**: The analytics engine executes exact mathematical operations over in-memory rows.
- **AI Response Generation**: Pre-calculated metrics are forwarded to the server proxy, where Gemini crafts an executive summary referencing only the executed numbers.
- **Visual Chart Suggestion**: Automatically renders a corresponding native SVG chart matching the query structure.

---

## 15. Visualizations

The platform includes a zero-dependency visualization system (`src/components/charts/InteractiveChart.tsx`):
- **Supported Chart Types**: Bar Charts, Line Charts, Area Charts, Donut Charts, and Heatmaps.
- **Implementation**: Built directly with native Scalable Vector Graphics (SVG), eliminating heavy third-party canvas or charting bundle overhead.
- **Styling**: Uses responsive viewBox coordinates, hover tooltip states, and brand-consistent neon accents.

---

## 16. AI Insights

The Insights engine (`src/components/insights/InsightsView.tsx`) generates five structured strategic takeaways across distinct categories:
- **Categories**: `TREND`, `ANOMALY`, `PERFORMANCE`, `COMPARISON`, and `DATA QUALITY`.
- **Domain Containment**: Prompts enforce domain isolation rules (Healthcare, Aviation, HR, E-Commerce).
- **Formula Audit Trails**: Each insight card displays the exact supporting metric and mathematical formula basis.

---

## 17. Reports and Export

The reporting system (`src/components/reports/ReportsView.tsx` and `src/utils/dataExporter.ts`) enables comprehensive data sharing:
- **CSV Data Export**: Triggers a client-side download of normalized active records (`exportDatasetToCSV`).
- **JSON Audit Dossier Export**: Packages dataset metadata, column distributions, quality metrics, and calculated KPIs into a formatted JSON audit object (`exportDatasetToJSON`).
- **Print / PDF Dossier**: Includes native `@media print` CSS rules for high-contrast paper and PDF printing.

---

## 18. Alerts Feed

The alerts module (`src/components/alerts/AlertsView.tsx`) evaluates active dataset health and surfaces operational alerts:
- Flags columns with high missingness ratios ($>10\%$).
- Warns of statistical outliers detected in critical operational measures.
- Surfaces duplicate record warnings that could skew analytical aggregations.

---

## 19. System Monitor

The system monitor (`src/components/monitor/SystemMonitorView.tsx`) provides transparent operational telemetry:
- **Memory Consumption**: Dynamically estimates JavaScript heap allocation based on active dataset size.
- **Server Health Probe**: Real-time status check against `/api/health` displaying active model tier and environment mode.
- **Self-Test Runner**: Interactive button that triggers the 11-point deterministic diagnostic suite directly in the browser and displays live pass/fail results.

---

## 20. Settings

The settings module (`src/components/settings/SettingsView.tsx`) allows users to manage active workspace parameters:
- View dataset metadata (filename, file size, ingestion timestamp, total row count).
- Clear active dataset memory and return to the data intake screen.
- Configure missing value placeholder labels (e.g., `"Unknown"`, `"N/A"`).

---

## 21. AI + Deterministic Analytics Relationship

```
┌───────────────────────────────────────┐
│     DETERMINISTIC ANALYTICS LAYER     │
│   (TypeScript Engine in Memory)       │
│                                       │
│  - Exact Row Counting (COUNT(*))      │
│  - Conditional Counts & Rates         │
│  - Sums, Averages, Medians, Quartiles │
│  - Tukey Outlier Filtering            │
│  - Pearson Correlation Coefficients   │
└──────────────────┬────────────────────┘
                   │
                   │ Aggregates & Formulas Only
                   │ (Raw Rows NEVER Sent)
                   ▼
┌───────────────────────────────────────┐
│       AI INTERPRETATION LAYER         │
│       (Gemini via Server Proxy)       │
│                                       │
│  - Executive Narrative Summaries      │
│  - Anomaly Contextualization          │
│  - Strategic Domain Recommendations   │
│  - Plain-English Query Answering      │
└───────────────────────────────────────┘
```

Deterministic analytical calculations are executed separately from probabilistic language generation. This guarantees that mathematical metrics are exact and reproducible while retaining the narrative synthesis and accessibility of generative AI.

---

## 22. User Value Proposition

1. **Analytical Integrity**: Eliminates arithmetic guesswork and dimensional hallucinations common in pure LLM chat interfaces.
2. **Data Confidentiality**: Sensitive individual row records remain client-side in memory; only aggregate metrics are passed over the network.
3. **Operational Speed**: Instantaneous data profiling and aggregation execution ($<15\text{ ms}$ for 8,000 rows).
4. **Graceful Fault Tolerance**: Third-party AI outages never block an analyst from viewing exact data calculations.

---

## 23. Current Product Capabilities

- Ingestion of CSV, multi-sheet Excel (`.xlsx`, `.xls`), and JSON files.
- Complete data profiling with quantiles, standard deviations, and semantic role inference.
- Objective data quality scoring (0–100) and letter grading (A+ to F).
- 100% deterministic mathematical execution for counts, rates, sums, averages, medians, and correlations.
- Semantic query planning preserving user-requested metric counts.
- Grounded AI commentary using `gemini-3.8-flash` with automatic fallback to `gemini-3.1-flash-lite`.
- Native SVG charting and export to formatted CSV and JSON dossiers.

---

## 24. Current Product Limitations

- **In-Memory Heap Volatility**: Datasets are held in the client browser heap; refreshing resets uploaded data.
- **No Persistent Database**: Does not connect to an external PostgreSQL, Cloud SQL, or SQLite database. *(PLANNED / NOT CURRENTLY IMPLEMENTED)*
- **Single-User Workspace**: No user authentication, login screens, or role-based access control. *(PLANNED / NOT CURRENTLY IMPLEMENTED)*
- **No Multi-User Collaboration**: Live shared dashboards or simultaneous multi-user editing are not supported. *(PLANNED / NOT CURRENTLY IMPLEMENTED)*
- **No Streaming WebSockets**: Backend communications use standard HTTP REST request/response endpoints. *(PLANNED / NOT CURRENTLY IMPLEMENTED)*
- **Tabular Volume Boundary**: Optimized for exploratory datasets up to ~100,000 records. Multi-million row enterprise warehouses are not currently supported in-browser. *(PLANNED / NOT CURRENTLY IMPLEMENTED)*
- **No Automated Email / Webhook Alerts**: Export is limited to on-demand browser downloads and native print view. *(PLANNED / NOT CURRENTLY IMPLEMENTED)*

---

## 25. Planned Product Evolution

- **Phase 2 (Near-Term)**: Relational database persistence (PostgreSQL / Cloud SQL), user authentication, and Server-Sent Events (SSE) streaming tokens. *(PLANNED / NOT CURRENTLY IMPLEMENTED)*
- **Phase 3 (Medium-Term)**: Direct database query connectors (PostgreSQL, Snowflake, BigQuery, Google Sheets) and automated KPI anomaly email/webhook alerts. *(PLANNED / NOT CURRENTLY IMPLEMENTED)*
- **Phase 4 (Long-Term)**: Real-time collaborative multi-user command canvases and local LLM runtime support (Ollama / vLLM). *(PLANNED / NOT CURRENTLY IMPLEMENTED)*

---

## 26. Portfolio / Business Value

SBMA COMMAND ZONE serves as an advanced portfolio demonstration of applied full-stack software and data engineering:
- **Full-Stack Competency**: Demonstrates clean integration of React 19, TypeScript 5.8, Express 4, and Tailwind CSS v4.
- **Algorithmic Rigor**: Implements pure TypeScript algorithms for distribution quantiles, Tukey outlier filtering, and Pearson correlation.
- **AI Safety & Architectural Discipline**: Solves the AI hallucination challenge through a decoupled architecture that enforces deterministic mathematical execution.

---

## Documentation Status

- **Current Implementation**: Complete and verified across all 12 frontend command modules and server proxy routes.
- **Verified Evidence**: 11/11 automated regression tests passing; 8,000-row aviation benchmark dynamically verified; zero client-side API secrets.
- **Known Limitations**: Single-session in-memory storage; no persistent database; no multi-user authentication.
- **Future Work**: Cloud SQL/PostgreSQL persistence, user authentication, live database connectors, and streaming response tokens.
