# SBMA COMMAND ZONE — UI/UX Documentation
### AI-POWERED BUSINESS INTELLIGENCE COMMAND CENTER

---

## 1. UI/UX Philosophy

The user experience of **SBMA COMMAND ZONE** is built upon the concept of a high-density, mission-critical operational command center. 

Unlike traditional business intelligence tools that present sterile white spreadsheets or cluttered dashboard widgets, SBMA COMMAND ZONE employs an industrial **Dark Luxury** aesthetic. The interface is designed to evoke the cockpit of an advanced aerospace or cybersecurity operations center: dark, low-fatigue backgrounds, crisp monospace data readouts, subtle neon glows, and clear visual hierarchy. Every visual element serves an operational purpose.

---

## 2. Design Goals

1. **High Information Density Without Clutter**: Maximizing visible telemetry and data points while maintaining clear spacing and readable contrast.
2. **Deterministic Clarity**: Visually distinguishing verified mathematical outputs from AI narrative interpretations so analysts immediately know the source of every number.
3. **Immediate Operational Responsiveness**: In-memory calculations execute in milliseconds, providing instant feedback without full-page reloads.
4. **Focused Ergonomics**: A consistent layout with persistent navigation, global search and action bars, and slide-over contextual panels that do not disorient the user.

---

## 3. Visual Design Language

The visual system is implemented using **Tailwind CSS v4** with custom styling extensions in `src/index.css`:

- **Surface Palette**:
  - Root Canvas: `#050811` (Deep space obsidian)
  - Secondary Containers: `#070b16` (Deep navy midnight)
  - Card & Modal Surfaces: `#090e1f` / `#0d1527` (Command glass)
  - Border Accents: `rgba(255, 255, 255, 0.08)` to `rgba(255, 255, 255, 0.15)`
- **Accent & Status Colors**:
  - Primary Command: Electric Violet (`#9333ea`, `#a855f7`)
  - Telemetry & Data: Cyber Cyan (`#06b6d4`, `#22d3ee`)
  - Success & Validated: Emerald (`#10b981`)
  - Warnings & Fallbacks: Amber (`#f59e0b`)
  - Anomalies & Critical: Rose (`#f43f5e`)
- **Atmospheric Effects**:
  - Background Grid: Subtle SVG coordinate grid overlay (`bg-command-grid`).
  - Glassmorphism: Backdrop blur (`backdrop-blur-md`) with semi-transparent panel fills.
  - Neon Glow: Soft box shadows (`shadow-purple-600/20`, `shadow-cyan-500/20`) indicating active operational states.

---

## 4. SBMA COMMAND ZONE Brand System

- **Logotype**: Monospace capitalized badges (`SBMA COMMAND ZONE`, `SBMA AI`).
- **Telemetry Indicators**: Monospace pill tags displaying system states (`FROZEN IN-MEMORY`, `ENGINE READY`, `ONLINE`).
- **Iconography**: Clean, 1.5px stroke vector icons from `lucide-react` (0.546.0).
- **Tone**: Rigorous, authoritative, and technical.

---

## 5. Navigation Architecture

The workspace is organized into a persistent three-zone layout:
1. **Left Navigation Sidebar**: Persistent or collapsible drawer housing all 12 operational modules.
2. **Top Global Command Bar (`Header`)**: Global dataset metrics, active telemetry status, quick actions, and mobile drawer triggers.
3. **Main Content View**: Dynamic scrollable viewport rendering the active module.
4. **Right Contextual AI Core Drawer (`AiCorePanel`)**: Slide-over panel accessible from anywhere in the app providing grounded AI controls and high-level KPIs.

---

## 6. Sidebar Information Architecture

The sidebar (`src/components/layout/Sidebar.tsx`) organizes the application into functional categories:

- **Command Center**:
  - `Dashboard`: Executive KPI grid, trends, and quick actions.
  - `Intake / Upload`: File ingestion pipeline and benchmark selectors.
- **Data Intelligence**:
  - `Data Profile`: Column schema, distributions, and quantiles.
  - `Data Quality`: Quality score, letter grade, and outlier audits.
  - `Explore`: Pivot tables, multi-column filters, and quantile analysis.
  - `Visualizations`: Custom SVG chart generation studio.
- **AI Operations**:
  - `AI Analyst`: Grounded natural-language query interface.
  - `AI Insights`: Strategic domain-constrained insight cards.
- **Governance & Admin**:
  - `Reports`: Audit dossier presentation and file export.
  - `Workflows`: Data pipeline execution stage audit.
  - `Alerts`: Data quality anomaly and threshold warnings.
  - `System Monitor`: Memory consumption and 11-point diagnostic suite.
  - `Settings`: Active dataset parameters and session reset.

---

## 7. Top Command Bar

The Header (`src/components/layout/Header.tsx`) maintains operational situational awareness:
- **Active Dataset Badges**: Shows dataset name, row count, column count, and file size.
- **Engine Status Indicator**: Live status pill (`FROZEN IN-MEMORY` / `READY` in emerald; `PROCESSING` in amber).
- **AI Readiness Badge**: Live status indicator (`AI ENGINE ONLINE` vs. `Deterministic Analytics Active`).
- **Contextual Actions**: Quick trigger for AI Insights generation and the `SBMA AI CORE` slide-over drawer toggle.

---

## 8. Executive Command Dashboard

The dashboard (`src/components/dashboard/DashboardView.tsx`) serves as the operational home:
- **Top Metric Cards**: High-contrast cards displaying primary dataset measures (e.g., Total Records, Delay Rate, Quality Grade) with percentage trends.
- **Quick Action Ribbon**: One-click actions to jump to the AI Analyst, Data Intake, or Quality Audit.
- **Interactive SVG Trend Chart**: Area chart showing record distributions or primary time-series metrics.
- **Sample Benchmark Switcher**: Fast loading cards for the Aviation (8K), E-Commerce (5K), and HR (1.4K) benchmark datasets.

---

## 9. Data Intake Experience

The ingestion view (`src/components/upload/UploadView.tsx`):
- **Drag-and-Drop Dropzone**: Bordered with a dashed cyber-cyan glow, accepting `.csv`, `.xlsx`, `.xls`, and `.json`.
- **Validation Ladder**: Displays a multi-stage loading animation during ingestion (Validating Structure $\rightarrow$ Profiling Schema $\rightarrow$ Calculating Quality $\rightarrow$ Synthesizing Insights).
- **Multi-Sheet Modal**: If an Excel workbook contains multiple worksheets, opens an interactive modal allowing the user to select the target sheet before processing.

---

## 10. Data Profile Experience

The profile view (`src/components/profile/ProfileView.tsx`):
- **Column Schema Table**: Displays every column name, semantic role tag (`metric`, `dimension`, `identifier`), inferred data type, and completeness bar.
- **Statistical Drawer**: Inspecting a numeric column reveals min, max, mean, standard deviation ($\sigma$), median, first quartile ($Q_1$), third quartile ($Q_3$), and interquartile range ($\text{IQR}$).
- **Categorical Cardinality**: Shows distinct unique counts and sample values for string columns.

---

## 11. Data Quality Experience

The quality view (`src/components/quality/QualityView.tsx`):
- **Hero Quality Badge**: Large circular letter grade (`A+`, `A`, `B`, `C`, `D`, `F`) and numeric score (0–100).
- **Pillar Audit Cards**: Dedicated metrics for Missing Cell Ratio, Duplicate Row Count, and Statistical Outlier Frequency.
- **Column Quality Roster**: High-density table highlighting columns with missing data or extreme variance.
- **In-Memory Remediation**: Action buttons allowing users to filter out rows with missing required fields.

---

## 12. AI Analysis Experience

The AI operations workflow provides transparent, step-by-step analytical reasoning:
- Displays the translated query plan before presenting the answer.
- Binds every AI narrative to a verified numerical result table.
- Provides an explicit formula tag showing the mathematical formula used.

---

## 13. AI Analyst Experience

The natural-language query interface (`src/components/analyst/AnalystView.tsx`):
- **Prompt Input Console**: Styled like a developer command terminal with sample query prompt chips.
- **Structured Answer Card**:
  - Executive Narrative: Gemini-generated business summary.
  - Formula Badge: Exact mathematical formula executed (e.g., `COUNT(Status = 'Delayed') / COUNT(*) * 100`).
  - Execution Result Table: Formatted grid of calculated values.
  - Contextual Chart: Native SVG chart visually representing the answer.

---

## 14. Visualizations Experience

The visualization studio (`src/components/visualizations/VisualizationsView.tsx`):
- **Chart Palette**: Bar, Line, Area, Donut, and Heatmap components.
- **Axis Selectors**: Dropdown controls allowing users to select measures and dimensions.
- **Native SVG Canvas**: Fast rendering with hover tooltips and dynamic scaling.

---

## 15. AI Insights Experience

The insights module (`src/components/insights/InsightsView.tsx`):
- **Card Grid**: Five cards categorized by `TREND`, `ANOMALY`, `PERFORMANCE`, `COMPARISON`, and `DATA QUALITY`.
- **Formula Footers**: Each card details the supporting metric and calculation basis.
- **Impact Badges**: Tagged with High, Medium, or Low operational impact.

---

## 16. Reports Experience

The reporting module (`src/components/reports/ReportsView.tsx`):
- **Executive Dossier**: Clean, publication-ready summary combining dataset statistics, KPIs, quality grades, and strategic insights.
- **Print Optimization**: Uses `@media print` CSS rules to format high-contrast, black-and-white pages for physical or PDF printing.
- **Export Triggers**: Buttons to trigger formatted CSV downloads and JSON audit files.

---

## 17. Alerts Experience

The alerts feed (`src/components/alerts/AlertsView.tsx`):
- Categorized notification cards flagging data anomalies, missing cell thresholds, and outlier spikes.
- Direct navigation links redirecting the user to the corresponding module for investigation.

---

## 18. System Monitor Experience

The monitor view (`src/components/monitor/SystemMonitorView.tsx`):
- **Telemetry Readouts**: Heap memory allocation, active model tier, and server health.
- **Diagnostic Test Runner**: Interactive button that triggers the 11 regression self-tests and renders live status badges (`[PASS]` / `[FAIL]`) for each test.

---

## 19. Settings Experience

The settings interface (`src/components/settings/SettingsView.tsx`):
- Displays dataset file properties (name, size, timestamp, row count).
- Workspace reset button that clears memory and redirects to intake.
- Missing value label configuration input.

---

## 20. Responsive Design

- **Desktop (1440px+)**: Full expanded sidebar, multi-column metric grids, and persistent slide-over drawers.
- **Laptop / Tablet (768px – 1024px)**: Collapsible icon-only sidebar, two-column metric cards, and horizontal scroll tables.
- **Mobile (<768px)**: Off-canvas mobile navigation drawer triggered by the hamburger icon, single-column metric stacks, and responsive table wrappers (`overflow-x-auto`).

---

## 21. Accessibility Considerations

- **Contrast Ratios**: Body text utilizes `#f1f5f9` (Slate 100) and `#94a3b8` (Slate 400) against dark surfaces, meeting WCAG AA contrast standards.
- **Semantic HTML**: Proper use of `<header>`, `<main>`, `<aside>`, `<table>`, and `<button>` elements.
- **Keyboard Navigation**: Interactive elements include visible focus rings (`focus:ring-2 focus:ring-purple-500`).
- *Note: Formal WCAG AAA compliance certification has not been performed.*

---

## 22. Interaction Design & Micro-Interactions

- **Button States**: Hover brightness shifts, subtle active scale taps, and glow shadows.
- **Smooth Transitions**: View transitions and drawer toggles utilize lightweight CSS and Motion (`motion` 12.23.24) transitions.
- **Tooltips**: Custom floating tooltips for SVG chart coordinates and truncated text.

---

## 23. Loading & Processing States

- **Intake Progress**: Staged validation ladder with rotating spinner icons.
- **AI Generation**: Pulsing violet badge and skeleton card loaders during server proxy calls.
- **Engine Processing**: Amber header status pill (`PROCESSING`) indicating array iteration.

---

## 24. Error States

- **File Parsing Errors**: Informative red alert banner explaining invalid CSV or unsupported sheet structures.
- **Query Failures**: Helpful suggestions when an inquiry references a missing column (e.g., *"Cannot calculate Sales: column does not exist"*).
- **Network Errors**: Explicit notifications if the Express server is unreachable.

---

## 25. AI Availability States

- **Online**: Header displays emerald `AI ENGINE ONLINE` badge; natural language answers render full executive narratives.
- **Offline / Degraded**: Header switches to amber `Deterministic Analytics Active` badge; queries display exact mathematical calculation tables and formula badges with an honest notice:
  > *"AI explanation is temporarily unavailable. Deterministic calculations are still available."*

---

## 26. Empty States

If a user navigates to an analytical module before uploading a dataset:
- The screen renders an empty state illustration.
- A concise message informs the user that a dataset is required.
- A prominent button redirects the user directly to the Data Intake screen (`UploadView`).

---

## 27. Data Visualization Principles

1. **Zero Library Bloat**: Pure native SVG components without heavy external charting bundles.
2. **True Numerical Scale**: Charts map coordinates directly from verified calculation outputs.
3. **Identifier Rejection**: Identifier columns are barred from chart aggregation axes.
4. **Color Semantics**: Chart series utilize brand-aligned neon palettes (violet, cyan, emerald).

---

## 28. Design Consistency

All 12 modules adhere to a unified token system:
- Card radius: `rounded-2xl` / `rounded-xl`.
- Padding standards: `p-6` for primary view containers, `p-4` for interior cards.
- Border standards: `border border-white/10`.
- Font hierarchy: Sans-serif (`font-sans`) for structural labels and prose; Monospace (`font-mono`) for metrics, formulas, and telemetry readouts.

---

## 29. Performance Considerations

- **Virtual DOM Efficiency**: View rendering is isolated to the active tab, preventing background re-renders.
- **In-Memory Speed**: Sub-15ms calculations eliminate server round-trip latency for mathematical operations.
- **Lightweight Assets**: No heavy font bundles or raster image bloat; styling is pure Tailwind CSS v4.

---

## 30. UI/UX Limitations

- **DOM Table Limits**: Tabular views render preview slices (first 50–100 rows) with pagination to prevent browser DOM freezing when handling $>50,000$ records.
- **Touch Gestures**: While mobile responsive, complex SVG pinch-to-zoom is not implemented.
- **Single-Theme Enforcement**: The interface is strictly dark luxury command center; light mode is not implemented.

---

## 31. Future UX Improvements

- **Interactive Drag-and-Drop Pivot Builder**: Visual canvas for arranging measures and dimensions. *(PLANNED / NOT CURRENTLY IMPLEMENTED)*
- **Customizable Dashboard Layouts**: User-resizable and re-orderable KPI widgets. *(PLANNED / NOT CURRENTLY IMPLEMENTED)*
- **Streaming Response Typography**: Typewriter-style token streaming for AI narratives via Server-Sent Events. *(PLANNED / NOT CURRENTLY IMPLEMENTED)*

---

## Documentation Status

- **Current Implementation**: Complete and verified across all UI components and styling tokens.
- **Verified Evidence**: Tailwind CSS v4 setup verified in `src/index.css`; native SVG charting verified in `src/components/charts/InteractiveChart.tsx`; responsive breakpoints verified.
- **Known Limitations**: Dark theme only; table DOM pagination required for large row volumes.
- **Future Work**: User-customizable dashboard widgets and streaming token animations.
