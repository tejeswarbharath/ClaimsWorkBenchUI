# ClaimsWorkBenchUI

Angular 21 + Tailwind CSS v4 frontend for the **ProtectYou Insurance Claims Workbench**, backed by `ClaimsWorkBenchApi`.

## Features

- **JWT Authentication & ProtectYou Shell:** Login view with Admin (`admin@protectyou.insure`) and Contributor (`contributor@protectyou.insure`) sign-in support, route guards, Bearer token interceptor with unified `401`/`403`/`409`/`412` handling, header menu (`Dashboard`, `New Claim`, user dropdown with `User Profile` and `Logout`), and footer credits.
- **Dashboard & Exposure Metrics:** Open claim counts and liability exposure cards comparing Estimated Repair Costs vs. Total Insured Sum per market currency (`US`/`USD`, `UK`/`GBP`, `EU`/`EUR`, `IN`/`INR`, `SG`/`SGD`, `AU`/`AUD`), plus filterable (`search`, `status`, `market`, `asset`, `adjuster`), sortable, paginated claims table.
- **25-Field Claim Detail Form & Shared Workbench Visibility:** Full claimant, policy, incident/authority, approval contacts, financial amounts, and partner repairer details with market-to-currency syncing, **mandatory supporting document attachment before clicking Submit Claim**, optimistic locking (`ETag` / `If-Match`) with automatic `409 Conflict` / `412 Precondition Failed` reload recovery banners (`ClaimFormPage` & `ClaimWorkflowPanelComponent`), and shared visibility across Admin and Contributor (Admin can edit, upload, and act on Contributor claims in any status; Contributor has view-only access to Admin claims and edits their own claims only while `Submitted`).
- **Supporting Documents Panel (Phase 4):** `ClaimDocumentsApiService` and `ClaimDocumentsComponent` with drag-and-drop or file picker upload (`pdf`, `png`, `jpg`, `jpeg`, `webp`, `txt`, `csv`, `doc`, `docx`, `xlsx`), `gs://...` storage URI and Cloud Console links, authenticated binary download, inline preview modal for PDFs, images, and text/CSV files, and view-only enforcement for Contributor on Admin claims.
- **Workflow Review & Audit Timeline Panels (Phase 4):** `ClaimWorkflowApiService`, `ClaimWorkflowPanelComponent` (5-stage stepper, `Submit to Director` requiring >= 1 uploaded document, `Director Approve/Reject`, `Finance Approve/Reject`, mandatory rejection comments, `Denied` banner, partner repair dispatch notice + `Mark Claim Complete`, completion summary, `?action=director-review` / `?action=finance-review` link highlight), and `ClaimAuditTimelineComponent` rendering chronological `ClaimEvent` history.

## Project Structure

```text
src/
├── app/
│   ├── core/
│   │   ├── auth/          # AuthService, auth.guard.ts, jwt-auth.interceptor.ts
│   │   ├── http/          # api.config.ts, MetaService, NotificationService
│   │   ├── layout/        # AppShellComponent
│   │   └── models/        # Shared API, auth, and metadata interfaces
│   ├── shared/
│   │   ├── components/    # Reusable status badge & shared UI widgets
│   │   ├── directives/    # AutoFocusDirective
│   │   ├── pipes/         # CurrencyFormatPipe
│   │   └── utils/         # Currency formatters & claim document validators
│   ├── features/
│   │   ├── auth/          # LoginPage + auth.routes.ts
│   │   ├── claims/        # components/, pages/ (ClaimFormPage), data-access/, models/, claims.routes.ts
│   │   ├── dashboard/     # components/, pages/ (DashboardPage), data-access/ (DashboardFacade), dashboard.routes.ts
│   │   └── profile/       # ProfilePage + profile.routes.ts
│   ├── app.component.ts   # Root shell component
│   ├── app.config.ts      # Global providers (Router, HttpClient + JWT interceptor)
│   └── app.routes.ts      # Top-level lazy feature routes
├── environments/          # environment.ts, environment.development.ts, environment.prod.ts
├── public/                # Static assets (favicon, Netlify _redirects)
├── index.html
├── main.ts
└── styles.scss            # Global styles and Tailwind CSS v4 entrypoint
```

## Running Locally with `ClaimsWorkBenchApi`

1. Start Kafka & Mailpit (`ClaimsWorkBenchApi/`):
   ```bash
   docker compose up -d
   ```
2. Start `ClaimsWorkBenchApi` (`ClaimsWorkBenchApi/` with local PostgreSQL running):
   ```powershell
   .\mvnw.cmd -pl api-app -am spring-boot:run "-Dspring-boot.run.profiles=local"
   ```
3. Start Angular dev server (`ClaimsWorkBenchUI/`):
   ```bash
   npm start
   ```
   Open `http://localhost:4200/` (requests to `/api/**` are proxied to `http://localhost:8080` via `proxy.conf.json`). Inspect dispatched workflow emails in Mailpit at `http://localhost:8025`.

## Build & Test Commands

Run inside `ClaimsWorkBenchUI/`:

```bash
# Run full Vitest unit and component test suite once
npm test -- --watch=false

# Build production bundle (dist/claims-workbench-ui)
npm run build
```
