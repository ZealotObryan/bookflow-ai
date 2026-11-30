# BookFlow AI

**AI-powered booking and business management for service businesses and client-work teams.**

BookFlow AI is a multi-tenant SaaS platform for salons, nail technicians, barbers, photographers, event planners, designers, tailors, consultants and other businesses. It brings together bookings, clients, projects, work pipelines, payment tracking and customer communications through WhatsApp and a responsive web dashboard.

## Product direction

- **WhatsApp:** customer booking conversations and owner operations, powered by an AI assistant.
- **Calendar:** reliable scheduling with Google Calendar integration.
- **Web dashboard:** business setup, services, staff, bookings, customers, projects, payments and reporting.
- **Projects and work:** track client jobs from enquiry and quotation through production, review, delivery and payment.
- **Booking engine:** the authoritative source for availability, holds and confirmed appointments.
- **Payments:** provider-backed payment status and reconciliation; screenshots are never treated as proof of payment.

The initial market is Malawi, with a design that supports expansion across Africa and multiple time zones.

## Technology direction

- Web: Next.js, React and TypeScript
- API: Python and FastAPI
- Data: PostgreSQL, SQLAlchemy and Alembic
- Background work: a durable worker/queue when asynchronous workflows are introduced
- Integrations: Meta WhatsApp Business Platform, Google Calendar and payment-provider adapters
- AI: tool-calling model behind validated backend operations

The first release is a **modular monolith**, not a collection of microservices.

## Repository layout

```text
apps/
  web/       Next.js dashboard (Vercel root directory)
  api/       FastAPI application and migrations
  mobile/    React Native + Expo apps for Android and iOS
docs/
  decisions/ architecture decision records
docker-compose.yml
```

## Local development

### Requirements

- Node.js 22+
- npm 10+
- Python 3.12+
- uv
- Docker Engine/Desktop with Compose

### Configure environment and PostgreSQL

From the repository root:

```bash
cp .env.example .env
docker compose up -d db
```

The local PostgreSQL instance is exposed on port 5432 by default. Change the example password before using this setup beyond a disposable local environment.

### Web application

```bash
cd apps/web
npm install
npm run dev
```

Open http://localhost:3000.

### API and database migrations

```bash
cd apps/api
uv sync
uv run alembic upgrade head
uv run uvicorn app.main:app --reload --port 8000
```

- Health check: http://localhost:8000/health
- API docs: http://localhost:8000/docs

Run backend checks:

```bash
uv run pytest
uv run ruff check .
```

## Native mobile application

A dedicated Android and iOS application is being developed in `apps/mobile` using React Native, Expo SDK 57, TypeScript and Expo Router. It is a real native client, not a WebView wrapper, and will share the existing FastAPI API and PostgreSQL data with the web application.

- Mobile architecture: [docs/MOBILE_ARCHITECTURE.md](docs/MOBILE_ARCHITECTURE.md)
- Development setup: [docs/DEVELOPMENT_SETUP.md](docs/DEVELOPMENT_SETUP.md)
- Local app commands: `cd apps/mobile && npm install && npx expo start`
- Native auth uses dedicated rotating refresh-token endpoints; these API changes must be deployed before mobile login can work against a hosted API.

The mobile app is under active development and is not yet a store-ready release. Do not use it for production operations until the security, device QA and store-release gates are complete.

## Engineering principles

1. PostgreSQL is authoritative for bookings, customers and payment records.
2. AI may interpret requests and call approved tools; it cannot independently confirm availability, bookings or payments.
3. Tenant isolation and authorization are enforced server-side on every tenant-owned operation.
4. Booking conflicts are prevented by database-backed concurrency controls, not UI checks alone.
5. Service items can run sequentially or simultaneously; each item reserves its own employee and required shared resources for its exact time interval.
6. External integrations are idempotent, observable and recoverable.
7. Secrets and real customer data never belong in source control.

## Project documentation

- [Product specification](docs/PRODUCT_SPEC.md)
- [Architecture](docs/ARCHITECTURE.md)
- [Initial data model](docs/DATA_MODEL.md)
- [Development workflow](docs/DEVELOPMENT.md)
- [Scheduling model decision](docs/decisions/ADR-001-scheduling-model.md)

## Current implementation status

**Production web app:** [https://bookflow-ai-sigma.vercel.app/](https://bookflow-ai-sigma.vercel.app/)

The Next.js web application is deployed to Vercel production. The latest production deployment includes the returning-user routing and dashboard-loading fixes; its CI checks (lint, TypeScript and production build) passed.

Implemented foundations include identity and tenant-aware business onboarding, business profile management, service catalogue, employee and resource management, service scheduling configuration, booking/scheduling foundations, and project/work tracking foundations.

The following are **not yet production-ready integrations** and must not be presented as connected: Meta WhatsApp Business account onboarding and inbound webhook workflows, live WhatsApp booking conversations, Google Calendar sync, and PayChangu payment processing. WhatsApp click-to-chat and manual payment recording are not substitutes for those provider integrations.

Some dashboard areas and end-to-end workflows still require a production-data and functional audit. A successful frontend deployment does not by itself certify the API, database configuration, external integrations or complete booking lifecycle for production use.