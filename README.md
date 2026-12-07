# SBMA COMMAND ZONE
### AI-POWERED BUSINESS INTELLIGENCE COMMAND CENTER

SBMA COMMAND ZONE is an enterprise-grade business intelligence platform that combines an in-memory deterministic analytics engine with Gemini-powered contextual interpretation. 

Unlike conventional conversational AI tools that attempt arithmetic calculations inside stochastic language models, SBMA COMMAND ZONE enforces a strict architectural boundary: **all mathematical calculations, filtering, and statistical aggregations are computed deterministically in TypeScript memory**, while Google's Gemini models are leveraged exclusively for narrative synthesis, executive summaries, and domain-grounded strategic recommendations.

---

## 2. Project Overview

### The Problem: Stochastic Hallucination in AI Analytics
Standard Large Language Models (LLMs) are probabilistic token generators, not calculation engines. When tasked with arithmetic operations over tabular datasets, LLMs frequently:
- Approximate sums and averages rather than computing exact numbers.
- Hallucinate metrics that do not exist in the source data.
- Silently fail when handling multi-condition filters or complex group-by aggregations.
- Expose confidential raw records by transmitting entire tabular files over external AI APIs.

### The Solution: Decoupled Dual-Layer Architecture
SBMA COMMAND ZONE decouples **Data Computation** from **AI Interpretation**:
- **Deterministic Analytics Layer (In-Memory TypeScript Engine)**: Ingests datasets into memory, profiles distributions, detects quality issues, and performs 100% exact mathematical operations (sums, counts, rates, medians, quartiles, Pearson correlations).
- **Grounded Narrative Layer (Gemini API via Server Proxy)**: Receives only pre-calculated metrics, mathematical formulas, and schema metadata—never raw tabular rows—to generate domain-specific executive insights, trend analyses, and recommended actions.

If the external AI service experiences latency or becomes unavailable, the core analytical engine remains operational, providing users with verified mathematical results without interruption.

---

## 3. Core Architecture

```mermaid
flowchart TD
    User([Analyst / User]) --> UI[SBMA Command Zone UI\nReact 19 + Tailwind CSS 4]
    
    subgraph Client [Client-Side In-Memory Workspace]
        UI --> Intake[Data Intake Pipeline\nCSV / XLSX / JSON]
        Intake --> Profiler[Data Profiling & Quality Audit\nMissingness, Outliers, Types]
        Profiler --> Planner[Semantic Query Planner\nNatural Language Intent Extraction]
        Planner --> Engine[Deterministic Analytics Engine\nFROZEN IN-MEMORY ENGINE]
        Engine --> Results[(Validated Analytical Results\n100% Mathematical Precision)]
        Results --> Visuals[Visualizations & Reports\nNative SVG Charts, Dossier Export]
    end

    subgraph Server [Node.js Express Server Proxy]
        Results -->|Aggregates & Formulas Only\nNo Raw Rows| Proxy[/api/gemini/analyst\n/api/gemini/insights]
        Proxy --> Fallback{Gemini Caller\n3 Retries + Backoff}
        Fallback -->|Primary| M1[gemini-3.8-flash]
        Fallback -->|Secondary| M2[gemini-3.1-flash-lite]
    end

    Server -->|Structured Narrative JSON| UI
```

---

## 4. Key Features

| Module / Feature | Implementation Status | Verified Behavior & Capabilities |
| :--- | :---: | :--- |
| **Data Intake** | **IMPLEMENTED** | Multi-format ingestion supporting CSV (via PapaParse), Excel workbooks (`.xlsx`, `.xls` via SheetJS), and JSON tabular arrays. |
| **Excel Sheet Selector** | **IMPLEMENTED** | Detects multi-sheet workbooks and prompts user to select target worksheet prior to profiling. |
| **Data Profiling** | **IMPLEMENTED** | Calculates column data types, missing value ratios, unique values, samples, min, max, mean, median, standard deviation, and quartiles ($Q_1, Q_3$). |
| **Data Quality Audit** | **IMPLEMENTED** | Calculates an aggregate Quality Score (0–100) and Letter Grade (A+ to F), audits duplicate records, and flags statistical outliers using Tukey's Fences ($1.5 \times \text{IQR}$). |
| **Deterministic Analytics** | **IMPLEMENTED** | Pure TypeScript mathematical execution engine operating directly on in-memory arrays. |
| **Query Planner** | **IMPLEMENTED** | Rule-based semantic parser mapping natural-language queries to exact column measures, dimensions, and filter conditions. |
| **AI Analyst** | **IMPLEMENTED** | Chat-based interface executing deterministic calculations first, then displaying Gemini-generated executive narratives. |
| **Grounded AI Insights** | **IMPLEMENTED** | Produces structured executive takeaways constrained by domain rules (Healthcare, Aviation, HR, E-Commerce). |
| **Interactive Visualizations** | **IMPLEMENTED** | Custom native SVG charting components (Bar, Line, Area, Donut, Heatmap) without heavy charting bundle dependencies. |
| **Executive Reports** | **IMPLEMENTED** | Formatted audit dossier view with native browser print stylesheet. |
| **Dossier Export** | **IMPLEMENTED** | Client-side export of validated records to CSV (`exportDatasetToCSV`) and executive JSON audit files (`exportDatasetToJSON`). |
| **System Monitor** | **IMPLEMENTED** | Memory consumption estimator, environment status, and real-time analytical engine self-test runner. |
| **Automated Diagnostics** | **IMPLEMENTED** | 11-point regression test suite runnable in-app or via command line. |
| **AI Fallback Circuit Breaker** | **IMPLEMENTED** | Graceful degradation displaying deterministic calculations when Gemini encounters 503, 429, or network timeouts. |
| **Persistent User Accounts** | **PLANNED** | User authentication, sessions, and saved workspaces across sessions (Not currently implemented). |
| **External SQL Database** | **PLANNED** | PostgreSQL / Cloud SQL persistence layer (Not currently implemented; current release executes in memory). |

---

## 5. Deterministic Analytics Engine

The deterministic engine (`src/utils/analyticalEngine.ts`) executes mathematical operations entirely in TypeScript memory. Key supported operations include:

- **Exact Row Counting**: Evaluates total dataset row cardinality without sampling limits.
- **Conditional Counting**: Computes counts satisfying strict filter criteria (e.g., `Status = 'Delayed'`).
- **Conditional Rate Calculation**: Computes ratios of filtered subsets against total population (e.g., `Delayed Flights / Total Flights * 100`).
- **Statistical Aggregations**: Supports `sum`, `avg`, `median`, `min`, and `max` on numeric columns.
- **Multi-Dimensional Grouping**: Aggregates metrics broken down by categorical dimensions (e.g., total distance by flight status).
- **Outlier Detection**: Detects values exceeding $[Q_1 - 1.5 \times \text{IQR},\, Q_3 + 1.5 \times \text{IQR}]$.
- **Pearson Correlation**: Computes correlation coefficient $r$ with automatic null-pair exclusion.

---

## 6. Natural Language AI Analyst

The AI Analyst allows users to query tabular data using standard business language.

### Query Resolution Workflow
1. **Intent Analysis**: The Query Planner (`src/utils/queryPlanner.ts`) inspects the input query against the profiled schema.
2. **Cardinality Preservation**: If a user asks for $N$ metrics (e.g., *"Calculate total flights, delayed flights, on-time flights and delay rate"*), the planner identifies exactly those 4 operations without injecting unrequested columns.
3. **Identifier Safeguards**: Column roles classified as identifiers (e.g., `Flight Number`, `Employee ID`) are barred from numeric aggregation.
4. **Deterministic Execution**: The analytical engine evaluates the query plan against in-memory records.
5. **Grounded Narrative Request**: The calculated result object and formula metadata are sent to the backend proxy, where Gemini crafts an executive summary referencing only the executed numbers.

---

## 7. Commercial Aviation Benchmark (8,000 Records)

The system includes a 16-column, 8,000-row commercial flight operations dataset (`src/utils/sampleDatasets.ts`) used as a formal validation benchmark.

### Benchmark Query
> *"Calculate exactly these 8 metrics from all 8,000 flight records: Total Flights, Delayed Flights, On-Time Flights, Cancelled Flights, Delay Rate, Average Delay Minutes, Average Flight Distance KM, Total Flight Distance KM."*

### Verified Analytical Results
| Metric # | Operational Measure | Calculated Value | Raw Value | Verification Status |
| :---: | :--- | :--- | :--- | :---: |
| 1 | **Total Flights** | `8,000` | `8000` | **PASS** |
| 2 | **Delayed Flights** | `2,511` | `2511` | **PASS** |
| 3 | **On-Time Flights** | `5,350` | `5350` | **PASS** |
| 4 | **Cancelled Flights** | `139` | `139` | **PASS** |
| 5 | **Delay Rate** | `31.39%` | `31.39` | **PASS** |
| 6 | **Average Delay Minutes** | `7.85` | `7.85` | **PASS** |
| 7 | **Average Flight Distance KM** | `1,029.16` | `1029.16` | **PASS** |
| 8 | **Total Flight Distance KM** | `8,233,283` | `8233283` | **PASS** |

*Note: These metrics are calculated dynamically at runtime by iterating over the 8,000 records. They are not hardcoded.*

---

## 8. Group-By Reconciliation Validation

### Validation Query
> *"Break down total flight distance by Status."*

### Verified Category Breakdown
| Flight Status Category | Record Count | Aggregated Total Distance (KM) |
| :--- | :---: | :---: |
| **On-Time** | 5,350 | 5,510,208 |
| **Delayed** | 2,511 | 2,581,318 |
| **Cancelled** | 139 | 141,757 |
| **Reconciled Total** | **8,000** | **8,233,283** |

$$\text{Reconciliation: } 5,510,208 + 2,581,318 + 141,757 = 8,233,283\text{ km}$$

The sum of all grouped categories reconciles exactly with the global total flight distance metric.

---

## 9. Reliability & Fallback Architecture

### Dual-Model Escalation
The backend (`server.ts`) implements a resilient caller for all Gemini operations:
- **Primary Model**: `gemini-3.8-flash`
- **Secondary Model**: `gemini-3.1-flash-lite`

### Bounded Retries & Exponential Backoff
- **Maximum Retries**: Capped at 3 attempts.
- **Backoff Algorithm**:
  $$\text{Delay (ms)} = \text{round}\left(400 \times 1.8^{(\text{attempt} - 1)} + \text{random}(0, 100)\right)$$
- **Transient Code Handling**: Detects HTTP `503` (Service Unavailable), `429` (Rate Limit / Resource Exhausted), `500`, `502`, and `504`. Permanent client errors (`400`, `401`, `403`) are surfaced immediately without retrying.

### Graceful Fallback
If Gemini remains unreachable after 3 attempts or times out:
1. The server catches the error and returns `{ aiAvailable: false, aiUnavailableReason: "AI explanation temporarily unavailable. Deterministic calculations are still available." }`.
2. The UI continues to render the verified calculation table, formula, and visual chart.
3. An honest amber notice informs the user that the AI narrative is unavailable while keeping the underlying data accessible.

---

## 10. Security Architecture

- **Server-Side API Key Isolation**: `GEMINI_API_KEY` is loaded in `server.ts` via `dotenv`. The client React application bundle contains zero API keys or external AI credentials.
- **Server Proxy Pattern**: All client requests route to local `/api/*` endpoints (`/api/health`, `/api/gemini/insights`, `/api/gemini/analyst`).
- **Data Privacy Firewall**: Raw tabular rows and individual customer/patient/employee data are **never transmitted** to Gemini. Only aggregate statistical summaries (means, medians, outlier counts) and column header lists are sent to generate narrative explanations.
- **Express Payload Limits**: JSON request body sizes are strictly restricted to `20mb` (`app.use(express.json({ limit: '20mb' }))`).
- **Code Execution Safety**: The application does not use `eval()`, dynamic JavaScript compilers, or unsafe inner HTML injection on user input strings.

*Compliance Notice: This application has not undergone formal SOC 2 or ISO 27001 third-party compliance certification.*

---

## 11. Testing & QA

### Static Type Safety
- **Linter / Type Checker**: `npm run lint` executes `tsc --noEmit`.
- **Validation Status**: **0 errors, 0 warnings** across all components and utility engines.

### Automated Diagnostic Test Suite
The codebase includes an integrated 11-point regression suite (`runAnalyticalEngineSelfTest`):
1. **Regression 1**: Exactly 2 metrics for *"Average Age and Average Monthly Income"*.
2. **Regression 2**: Total rows preservation for *"Total Employees"*.
3. **Regression 3**: Conditional binary counts for *"Over Time Yes and No"*.
4. **Regression 4**: Grouped Attrition Rate by Department across multiple groups.
5. **Test A**: Multi-metric grouping isolation (`groupBy = []`).
6. **Test B**: Categorical breakdown by Airline.
7. **Test C**: Categorical breakdown by Status.
8. **Test D**: Conditional count predicate detection (`Status = "Delayed"`).
9. **Test E**: Grouped numeric average (`AVG(DelayMinutes)` by Airline).
10. **Test F**: Metric preservation without auto-grouping injection.
11. **Aviation Benchmark**: 8-metric benchmark verification over 8,000 rows.

**Current Test Result**: **11 / 11 PASS**

*(End-to-end browser automation tools like Cypress or Playwright are not included in the current package setup).*

---

## 12. Tech Stack

- **Runtime & Language**: Node.js 20+, TypeScript 5.8
- **Frontend Framework**: React 19.0.1, React DOM 19.0.1
- **Styling**: Tailwind CSS 4.3.3 (Vite plugin `@tailwindcss/vite`)
- **Icons**: Lucide React (`lucide-react` 0.546.0)
- **UI Animation**: Motion (`motion` 12.23.24)
- **Bundler & Dev Server**: Vite 8.3.0
- **Backend Server**: Express 4.21.2
- **TypeScript Runner**: TSX 4.21.0
- **AI SDK**: `@google/genai` 2.4.0
- **Data Parsers**: PapaParse 5.7.0 (CSV), SheetJS `xlsx` 0.18.5 (Excel)
- **Visualization**: Custom Native SVG Rendering Engine

---

## 13. Data Flow

```mermaid
flowchart LR
    A[Upload File\nCSV / XLSX / JSON] --> B[Parse Records\nPapaParse / SheetJS]
    B --> C[Profile Schema\nTypes, Missingness, Cardinality]
    C --> D[Quality Audit\nScore, Grade, IQR Outliers]
    D --> E[User Query\nNatural Language]
    E --> F[Query Planner\nIntent & Measure Extraction]
    F --> G[Deterministic Engine\nIn-Memory TypeScript Math]
    G --> H[(Exact Calculated Result)]
    H --> I[Native SVG Visualizations]
    H --> J[Executive Audit Dossier Export]
    H --> K[Gemini Proxy\nNarrative Synthesis Only]
```

---

## 14. Project Structure

```
├── .env.example              # Environment variables template
├── metadata.json             # AI Studio applet manifest
├── package.json              # Dependencies and npm scripts
├── server.ts                 # Express proxy server & Gemini fallback logic
├── tsconfig.json             # TypeScript compiler configuration
├── vite.config.ts            # Vite build and plugin setup
├── index.html                # HTML entry point with SBMA title
└── src/
    ├── main.tsx              # React application root mount
    ├── App.tsx               # Primary shell, tab routing & global state
    ├── index.css             # Tailwind v4 import & custom command styling
    ├── types/
    │   └── dataset.ts        # Core TypeScript domain interfaces
    ├── components/
    │   ├── layout/           # Sidebar, Header, AiCorePanel
    │   ├── dashboard/        # Executive overview & quick KPIs
    │   ├── upload/           # Data intake drag-and-drop & sheet picker
    │   ├── profile/          # Column data profile & schema preview
    │   ├── quality/          # Data quality scoring & outlier audit
    │   ├── explore/          # Dynamic pivot tables & quantile inspect
    │   ├── visualizations/   # Multi-type chart configuration studio
    │   ├── analyst/          # Natural language AI query interface
    │   ├── insights/         # Grounded strategic takeaway cards
    │   ├── reports/          # Executive report view & export triggers
    │   ├── workflows/        # Multi-stage automated data pipeline audit
    │   ├── alerts/           # Data quality & anomaly alert feed
    │   ├── monitor/          # System telemetry & self-test suite
    │   ├── settings/         # Engine parameters & active dataset controls
    │   └── charts/           # Native SVG chart renderers
    └── utils/
        ├── analyticalEngine.ts # In-memory math engine & 11 self-tests
        ├── columnClassifier.ts # Semantic role & identifier detection
        ├── dataExporter.ts     # CSV & JSON audit file generation
        ├── dataParser.ts       # CSV, XLSX, and JSON normalizers
        ├── dataProfiler.ts     # Statistical summary & distribution math
        ├── dataQuality.ts      # Quality score & Tukey outlier rules
        ├── kpiDetector.ts      # Automated domain metric detection
        ├── localInsights.ts    # Deterministic narrative generator
        ├── queryPlanner.ts     # Natural language semantic query planner
        └── sampleDatasets.ts   # Aviation (8K), E-Commerce (5K), HR (1.4K)
```

---

## 15. Local Development Setup

### Prerequisites
- Node.js 20.x or higher
- npm 10.x or higher
- A Google Gemini API key ([Google AI Studio](https://aistudio.google.com/))

### Installation
1. Clone the repository and install dependencies:
   ```bash
   npm install
   ```

2. Configure environment variables:
   ```bash
   cp .env.example .env
   ```
   Add your Gemini API key inside `.env`:
   ```env
   GEMINI_API_KEY="your-gemini-api-key-here"
   PORT=3000
   ```

3. Launch development server:
   ```bash
   npm run dev
   ```
   Access the command center at `http://localhost:3000`.

### Available Scripts
- `npm run dev`: Starts Express server with Vite middleware in development mode.
- `npm run build`: Compiles production assets into `/dist`.
- `npm run start`: Runs the server entry point via `tsx server.ts`.
- `npm run lint`: Performs strict TypeScript verification (`tsc --noEmit`).
- `npm run preview`: Previews the production build locally with Vite preview.
- `npm run clean`: Cleans build artifacts (`dist` folder).

---

## 16. Current Limitations

- **In-Memory Volatility**: Datasets are held in the client's browser heap. Refreshing the browser or clearing the session resets uploaded data (sample datasets can be reloaded instantly).
- **No Persistent Database**: The current release does not connect to an external PostgreSQL, Cloud SQL, or SQLite database.
- **Single-User Architecture**: No user authentication, login screens, or multi-tenant role-based access control (RBAC).
- **Browser Memory Boundaries**: Optimized for tabular datasets up to ~100,000 records. Multi-million row enterprise warehouses require server-side streaming or WebAssembly compilation.
- **REST Polling**: Communications use standard HTTP REST `/api/*` endpoints rather than bidirectional WebSockets.
- **Local Downloads**: Reports are exported directly to local files (CSV, JSON, browser print) without automated SMTP/webhook dispatching.

---

## 17. Product Roadmap

### Phase 2: Persistence & Security *(Planned / Not Currently Implemented)*
- Relational database integration (PostgreSQL / Cloud SQL) for persistent dataset storage.
- User authentication and role-based access control (RBAC).
- Server-Sent Events (SSE) for streaming Gemini response tokens.

### Phase 3: Enterprise Connectors *(Planned / Not Currently Implemented)*
- Direct database query connectors (PostgreSQL, Snowflake, BigQuery, Google Sheets).
- Automated KPI anomaly email and webhook alerts.
- WebAssembly-compiled analytics engine for client processing of $>1,000,000$ rows.

### Phase 4: Collaborative Workspace *(Planned / Not Currently Implemented)*
- Real-time multi-user shared command center dashboards.
- Local LLM deployment support (Ollama / vLLM runtime endpoints).

---

## 18. Screenshots & Visual Interface

> Place verified UI screenshots in `/assets/screenshots/` to display previews in documentation.

- **Executive Command Dashboard**: `![Command Dashboard](/assets/screenshots/01-command-dashboard.png)`
- **Natural Language AI Analyst**: `![AI Analyst](/assets/screenshots/02-ai-analyst.png)`
- **Data Intake & Sheet Selector**: `![Data Intake](/assets/screenshots/03-data-intake.png)`
- **Data Quality & Outlier Audit**: `![Data Quality](/assets/screenshots/04-data-quality.png)`
- **Exploration & Quantile Analysis**: `![Data Exploration](/assets/screenshots/05-data-exploration.png)`
- **Executive Dossier & Export**: `![Reports](/assets/screenshots/06-reports.png)`
- **System Health & Diagnostic Suite**: `![System Monitor](/assets/screenshots/07-system-monitor.png)`

---

## 19. Portfolio Value & Engineering Highlights

SBMA COMMAND ZONE serves as a demonstration of applied full-stack software and data engineering:
- **Deterministic Analytics Engineering**: Implemented statistical distribution functions, quartile calculations, Tukey outlier detection, and Pearson correlation coefficients in pure TypeScript.
- **AI Safety & Zero-Hallucination Design**: Built an architectural barrier that prevents stochastic language models from performing arithmetic calculations on business data.
- **NLP Semantic Query Planning**: Designed intent extraction logic that translates unstructured English questions into exact column, aggregation, and grouping plans.
- **Resilient Full-Stack Architecture**: Structured an Express server proxy with dual-model fallback, bounded exponential backoff, and transparent circuit breaking.
- **High-Density Industrial UI/UX**: Designed a dark luxury command center interface utilizing glassmorphism, monospace telemetry badges, and native SVG charting without external charting libraries.

---

## 20. Author & Contact

- **Author**: [Salil Gokhale](https://github.com/Salil360-cyber)
- **GitHub**: [https://github.com/Salil360-cyber](https://github.com/Salil360-cyber)
- **LinkedIn**: [https://www.linkedin.com/in/salil-gokhale-analytics](https://www.linkedin.com/in/salil-gokhale-analytics)
- **Email**: `gokhalesalil28@gmail.com`
- **License**: Apache-2.0

---
*SBMA COMMAND ZONE — Deterministic Analytics with Grounded Intelligence.*
