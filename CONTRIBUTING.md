# Contributing to SBMA COMMAND ZONE

Welcome! Thank you for your interest in contributing to **SBMA COMMAND ZONE**. 

This document outlines our development principles, code change standards, testing requirements, and contribution workflows.

---

## 1. Welcome

SBMA COMMAND ZONE is an exploratory business intelligence command center that combines deterministic in-memory analytics with Gemini-powered contextual interpretation. We welcome pull requests, bug reports, and architectural improvements that align with our core mission of verifiable analytical accuracy.

---

## 2. Project Overview

The central architectural foundation of this project is the **strict separation between mathematical computation and AI narrative synthesis**:
- All counts, sums, rates, medians, quartiles, and correlations are computed deterministically in TypeScript memory.
- Google's Gemini models are used exclusively for executive narrative summaries, anomaly contextualization, and domain recommendations.

Any contribution that compromises this boundary by delegating arithmetic calculations to an LLM will be rejected.

---

## 3. Development Principles

1. **Deterministic Accuracy**: Mathematical operations must be 100% exact and reproducible.
2. **Data Minimization**: Raw tabular records must never be forwarded to external AI APIs.
3. **Graceful Fault Tolerance**: External API outages must never prevent users from accessing deterministic calculations.
4. **Zero Client Secrets**: API keys must remain strictly on the backend server.
5. **High-Density Ergonomics**: Maintain our dark luxury industrial command center aesthetic.

---

## 4. Repository Structure

```
├── .env.example              # Template for environment configuration
├── package.json              # Dependencies and verified npm scripts
├── server.ts                 # Express proxy server & Gemini fallback logic
├── tsconfig.json             # TypeScript compiler settings
├── vite.config.ts            # Vite bundler and plugin configuration
├── docs/                     # Comprehensive architectural documentation
└── src/
    ├── main.tsx              # React application entry point
    ├── App.tsx               # Root component and state orchestrator
    ├── types/                # Domain TypeScript interfaces
    ├── components/           # 12 UI modules, layout, and SVG charts
    └── utils/                # In-memory analytics, profiler, and query planner
```

---

## 5. Local Development Workflow

To set up a local development environment:
1. Ensure Node.js 20+ is installed.
2. Clone the repository and install dependencies (`npm install`).
3. Copy `.env.example` to `.env` and insert your `GEMINI_API_KEY`.
4. Run `npm run dev` and open `http://localhost:3000`.

---

## 6. Prerequisites

- **Node.js**: Version 20.x or higher (LTS recommended).
- **npm**: Version 10.x or higher.
- **Gemini API Key**: Obtainable from [Google AI Studio](https://aistudio.google.com/).

---

## 7. Installation

```bash
npm install
```

---

## 8. Environment Variables

Create `.env` from `.env.example`:
```bash
cp .env.example .env
```

Configure:
```env
GEMINI_API_KEY="your-gemini-api-key"
PORT=3000
NODE_ENV=development
```

---

## 9. Running the Application

- **Development Server**:
  ```bash
  npm run dev
  ```
  Starts Express with Vite development middleware at `http://localhost:3000`.

- **Production Server**:
  ```bash
  npm run build
  npm run start
  ```

---

## 10. Running Validation

Before submitting any code changes, ensure all verification steps pass locally:
1. Run static TypeScript checks: `npm run lint`.
2. Run production build: `npm run build`.
3. Open `System Monitor` in the app and run the 11-point diagnostic suite.

---

## 11. TypeScript Checks

We enforce strict TypeScript typing. Run the compiler check:
```bash
npm run lint
```
Your code must pass with **0 errors and 0 warnings**.

---

## 12. Production Build Verification

Verify that static assets compile cleanly:
```bash
npm run build
```
Ensure that no broken imports, circular references, or missing assets fail the Vite build.

---

## 13. Testing Philosophy

- **Deterministic Tests are Non-Negotiable**: Calculations must produce identical numerical outputs on every run.
- **Regression Preservation**: All 11 diagnostic test cases in `runAnalyticalEngineSelfTest` must pass.
- **Benchmark Stability**: The 8,000-row aviation benchmark metrics must remain exact.

---

## 14. Documentation Standards

- Any new feature or module must be documented in the corresponding file in `/docs/`.
- Maintain technical precision; avoid marketing hyperbole (never use phrases like "zero hallucination").
- Distinguish between **CURRENT / IMPLEMENTED** and **PLANNED** functionality.

---

## 15. Code Change Guidelines

- Write clean, functional TypeScript code with descriptive variable names.
- Avoid external charting libraries; use or extend native SVG components in `src/components/charts/`.
- Avoid heavy third-party state managers; maintain state via React hooks in `App.tsx` or module-level state.

---

## 16. Analytics Engine Change Guidelines (`analyticalEngine.ts`)

When modifying the analytical engine:
- Never approximate mathematical formulas.
- Maintain pairwise null exclusion in correlation and distribution metrics.
- Ensure group-by subtotals reconcile with global totals.
- Update or add corresponding unit test cases in `runAnalyticalEngineSelfTest`.

---

## 17. Query Planner Change Guidelines (`queryPlanner.ts`)

When extending query planning logic:
- Preserve metric cardinality: requesting $N$ metrics must generate an execution plan with exactly $N$ calculations.
- Never inject an unrequested `GROUP BY` clause.
- Ensure identifier columns are barred from numeric aggregation.

---

## 18. AI Integration Change Guidelines (`server.ts`)

When modifying AI endpoints:
- Never send raw tabular rows to Gemini.
- Preserve the 3-attempt retry cap and exponential backoff logic.
- Ensure the offline fallback path remains functional if the AI API fails.
- Enforce strict JSON response schemas via the `@google/genai` SDK.

---

## 19. Security Guidelines

- **Never Commit Secrets**: Never commit `.env` files, API keys, passwords, or personal credentials.
- **Client Isolation**: Keep all AI API keys in `server.ts`; never introduce `VITE_` API key prefixes.
- **Payload Limits**: Ensure request bodies comply with the 20MB Express limit.

---

## 20. Pull Request Guidelines

1. Fork the repository and create a feature branch (`git checkout -b feature/your-feature-name`).
2. Implement your changes following our coding and security standards.
3. Verify that `npm run lint` and `npm run build` pass cleanly.
4. Verify that all 11 diagnostic tests pass in the System Monitor.
5. Submit a concise Pull Request describing what was changed and why.

---

## 21. Commit Guidelines

Use clear, descriptive commit messages adhering to standard conventional prefixes:
- `feat:` New user-facing feature or analytical capability.
- `fix:` Bug fix in calculation, query planning, or UI rendering.
- `docs:` Documentation additions or updates in `/docs/` or `README.md`.
- `refactor:` Code refactoring that preserves existing behavior.
- `test:` Adding or updating regression test cases.

---

## 22. Issue Reporting

When reporting a bug or calculation discrepancy:
1. Provide the exact dataset name or a sanitized CSV sample.
2. Provide the natural-language query or action that triggered the issue.
3. State the expected mathematical output vs. the observed output.
4. Include any relevant browser console or terminal logs.

---

## 23. Documentation Contributions

We actively welcome improvements to our documentation:
- Clarifying technical architectures in `/docs/`.
- Adding deployment instructions for specific container or cloud platforms.
- Correcting typographical errors or outdated descriptions.

---

## 24. Contribution Checklist

Before submitting a Pull Request, confirm:
- [ ] Code follows existing TypeScript and Tailwind CSS patterns.
- [ ] No raw dataset records are transmitted to external AI endpoints.
- [ ] `npm run lint` passes with 0 errors.
- [ ] `npm run build` succeeds without warnings.
- [ ] All 11 diagnostic self-tests pass in `System Monitor`.
- [ ] No API keys, credentials, or `.env` files are included.
- [ ] Relevant documentation in `/docs/` has been updated.
