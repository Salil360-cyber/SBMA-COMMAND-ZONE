# SBMA COMMAND ZONE — Deployment & Operations Guide
### AI-POWERED BUSINESS INTELLIGENCE COMMAND CENTER

---

## 1. Deployment Overview

**SBMA COMMAND ZONE** is architected to run as a single full-stack Node.js process. In development, Express mounts Vite as internal middleware; in production, Vite compiles the React SPA to static assets in `dist/`, which are served directly by Express alongside the backend API routes.

This document details local development procedures, production build workflows, environment configuration, and operations guidelines.

---

## 2. Local Development Workflow

To run the application locally:
1. Ensure Node.js 20+ is installed.
2. Clone the repository and install dependencies (`npm install`).
3. Create a `.env` file containing your `GEMINI_API_KEY`.
4. Start the unified development server (`npm run dev`).
5. Open `http://localhost:3000` in your web browser.

---

## 3. Prerequisites

- **Node.js**: Version 20.x or higher (LTS recommended).
- **Package Manager**: npm 10.x or higher (or bun where supported).
- **Gemini API Key**: Obtainable from [Google AI Studio](https://aistudio.google.com/).

---

## 4. Node.js Requirements

The application uses ECMAScript Modules (`"type": "module"` in `package.json`) and native Node features (ESM `import.meta.url`, `fileURLToPath`). Ensure your environment supports modern Node 20+ syntax.

---

## 5. Dependency Installation

Install all verified production and development dependencies:
```bash
npm install
```

### Verified Dependency Manifest
- Core Dependencies: `@google/genai` (2.4.0), `express` (4.21.2), `react` (19.0.1), `papaparse` (5.7.0), `xlsx` (0.18.5), `lucide-react` (0.546.0), `motion` (12.23.24), `dotenv` (17.2.3).
- Build Tools: `vite` (8.3.0), `tsx` (4.21.0), `typescript` (7.0.2 / 5.8), `tailwindcss` (4.3.3).

---

## 6. Environment Variables

Create a `.env` file in the project root based on `.env.example`:

```bash
cp .env.example .env
```

### Supported Variables
| Variable | Required | Default | Description |
| :--- | :---: | :---: | :--- |
| `GEMINI_API_KEY` | Recommended | None | API key for Gemini model inference. |
| `PORT` | Optional | `3000` | Port on which the Express server listens. |
| `NODE_ENV` | Optional | `development` | Runtime mode (`production` or `development`). |
| `APP_URL` | Optional | Auto-detected | Canonical hosting URL (injected in Cloud Run). |

---

## 7. Gemini API Configuration

1. Generate an API key from Google AI Studio.
2. Add the key to `.env`:
   ```env
   GEMINI_API_KEY="AIzaSy..."
   ```
3. If `GEMINI_API_KEY` is not provided:
   - The server boots normally.
   - `/api/health` reports `hasApiKey: false`.
   - All deterministic mathematical calculations remain 100% operational.
   - The UI displays an honest status notice indicating that AI narratives are offline.

---

## 8. Development Server

Start the development server:
```bash
npm run dev
```

- **Command Execution**: Runs `tsx server.ts`.
- **Behavior**: Express starts on `http://0.0.0.0:3000` and attaches Vite's development middleware.
- **Hot Reloading**: Client code changes update dynamically in the browser.

---

## 9. Production Build

To prepare the application for production deployment:

```bash
# 1. Clean previous build artifacts
npm run clean

# 2. Compile static assets
npm run build

# 3. Launch production server
npm run start
```

---

## 10. Vite Build Mechanics

Running `npm run build` invokes `vite build`:
- Compiles React components and TypeScript files into optimized ESM bundles.
- Bundles Tailwind CSS v4 stylesheets into minified CSS files.
- Outputs production assets into the root `/dist` directory.

---

## 11. Express Runtime in Production

When `NODE_ENV=production`:
- Express bypasses Vite middleware.
- Static assets in `/dist` are served via `express.static(path.resolve(__dirname, 'dist'))`.
- A wildcard route (`app.get('*')`) redirects client-side navigation to `dist/index.html`.
- Express continues to serve API routes (`/api/health`, `/api/gemini/*`).

---

## 12. Cloud Run Deployment

In the Google Cloud Run / AI Studio hosting environment:
- The container or runtime starts the application via `npm run start` or `node server.ts`.
- Cloud Run automatically injects the `PORT` environment variable (typically `8080` or `3000`).
- The Express server dynamically reads `process.env.PORT` and binds to `0.0.0.0`.
- Health checks probe `GET /api/health` to confirm container liveness.

```mermaid
flowchart LR
    Client([User Browser]) -->|HTTPS| CloudRun[Google Cloud Run / Ingress]
    CloudRun -->|HTTP / PORT| Express[Express Server\nserver.ts]
    Express -->|Static Requests| Dist[dist/ SPA Assets]
    Express -->|/api/* Requests| API[API Handlers]
    API -->|Aggregates Only| Gemini[Google Gemini API]
```

---

## 13. Port Configuration

The server enforces port configuration in `server.ts`:
```typescript
const PORT = parseInt(process.env.PORT || '3000', 10);

app.listen(PORT, '0.0.0.0', () => {
  console.log(`[SBMA AI] Server running on http://0.0.0.0:${PORT}`);
});
```
Binding to `0.0.0.0` ensures the server is accessible within containerized networks.

---

## 14. Environment Configuration

- **Development**: Set `NODE_ENV=development`. Enables Vite middleware mode and detailed console debugging.
- **Production**: Set `NODE_ENV=production`. Serves compiled assets from `/dist` and enables production optimizations.

---

## 15. Secret Management

- Never commit `.env` files to source control (enforced by `.gitignore`).
- In Cloud Run or container platforms, inject `GEMINI_API_KEY` as a secure environment variable or Secret Manager secret.
- The client-side bundle is completely free of secrets.

---

## 16. Health Verification

Verify deployment health using `curl` or a browser:
```bash
curl -i http://localhost:3000/api/health
```

Expected HTTP `200 OK` response:
```json
{
  "status": "ok",
  "hasApiKey": true,
  "model": "gemini-3.8-flash",
  "environment": "production"
}
```

---

## 17. Smoke Testing Procedure

After deploying:
1. **Liveness**: Navigate to `/api/health` and verify `status: "ok"`.
2. **App Shell**: Open the root URL (`/`) and verify the Command Zone shell renders without console errors.
3. **Data Intake**: Click the **Commercial Aviation** sample card. Verify that 8,000 records load and top KPIs update (`Total Flights: 8,000`, `Delay Rate: 31.39%`).
4. **Self-Test Suite**: Navigate to `System Monitor` and click **Run Engine Diagnostics**. Verify all 11 tests pass.
5. **AI Connectivity**: In `AI Analyst`, submit a query. Confirm that the executive narrative and calculations table render.

---

## 18. Troubleshooting

| Symptom | Cause | Solution |
| :--- | :--- | :--- |
| **Server fails to start (`EADDRINUSE`)** | Port 3000 is occupied by another process. | Set a different port: `PORT=3001 npm run dev`. |
| **AI Analyst shows "AI explanation temporarily unavailable"** | Missing or invalid `GEMINI_API_KEY`. | Verify `.env` contains a valid key from Google AI Studio. |
| **Static assets return 404 in production** | Missing `/dist` directory. | Run `npm run build` before starting the production server. |
| **"Payload Too Large" (HTTP 413)** | Uploaded file payload exceeds 20MB. | Ensure uploaded file payloads stay within the 20MB limit. |

---

## 19. Common Deployment Errors

- **Missing Build Step**: Forgetting to run `npm run build` prior to starting the production server results in Express failing to find `dist/index.html`.
- **Localhost Binding**: Binding to `127.0.0.1` instead of `0.0.0.0` prevents external ingress in container environments (resolved by `server.ts` binding to `0.0.0.0`).

---

## 20. Security Considerations

- Terminate SSL/TLS at the reverse proxy or Cloud Run edge.
- Restrict server access if deploying on private corporate networks.
- Keep dependencies updated using `npm audit`.

---

## 21. Current Deployment Architecture

- **Topology**: Single-container or single-process deployment.
- **Storage**: In-memory JavaScript heap; no local disk persistence or external database dependencies.
- **Portability**: Runs on any environment supporting Node.js 20+ (Cloud Run, AWS ECS, Heroku, or local machine).

---

## 22. Deployment Limitations

- **No Multi-Region Database**: Because data is held in-memory, user datasets are not shared across distributed server instances.
- **Stateless Cloud Run Resets**: Container restarts or scale-to-zero events clear active server-side caches (client datasets remain in browser memory).

---

## 23. Future Production Hardening

- **Containerization**: Add formal production Dockerfile with multi-stage build. *(PLANNED)*
- **Persistent Database**: Provision Cloud SQL PostgreSQL instance for shared dataset persistence. *(PLANNED)*
- **Reverse Proxy**: Place behind Cloudflare or Nginx with rate limiting and DDoS protection. *(PLANNED)*

---

## 24. Deployment Checklist

- [ ] Node.js 20+ installed.
- [ ] Dependencies installed via `npm install`.
- [ ] TypeScript passes compilation (`npm run lint`).
- [ ] Production build succeeds (`npm run build`).
- [ ] `GEMINI_API_KEY` configured in environment.
- [ ] Server binds to `0.0.0.0` and listens on `PORT`.
- [ ] `/api/health` returns `status: "ok"`.
- [ ] 11/11 diagnostic tests pass in `System Monitor`.

---

## Documentation Status

- **Current Implementation**: Complete and verified against `package.json`, `server.ts`, and `.env.example`.
- **Verified Evidence**: All scripts (`dev`, `build`, `start`, `lint`, `clean`) verified in `package.json`.
- **Known Limitations**: Single-process in-memory architecture; no Dockerfile or Terraform scripts in repo.
- **Future Work**: Multi-stage Docker containerization and Cloud SQL database provisioning.
