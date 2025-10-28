# FactoryTrack — Desktop production tracking for multi-factory frozen-veg processing

Local view — quick steps
Option A — Docker (fastest)
1) Prereqs: Node 18+, Docker Desktop, .NET 8 SDK
2) From repo root: `docker compose up -d`
3) Desktop shell: `cd client-electron && npm i && npm run dev`
4) In-app Config → Internal API URL: `http://localhost:5000` → Save
5) Login: `admin / Password123!`

Option B — Local MSSQL (no Docker)
1) Ensure SQL Server is running and TCP/IP enabled
2) Configure `server-dotnet/appsettings.json`:
   - Windows Auth (default): `Server=localhost;Database=FactoryTrack;Trusted_Connection=True;TrustServerCertificate=True;`
   - Or SQL Auth: use `Default_SqlAuth_Template` and replace `<login>/<password>`
3) DB migrate/run API:
   - `cd server-dotnet && dotnet ef database update`
   - `dotnet run` (Swagger: `http://localhost:5000/swagger`)
4) Desktop shell: `cd client-electron && npm i && npm run dev`
5) In-app Config → Internal API URL: `http://localhost:5000` → Save
6) Login with a seed user

Optional: view renderer in browser only
- `cd client-electron && npm run dev:renderer` → `http://localhost:5173`

Troubleshooting
- Vite modules missing in editor: `cd client-electron && npm i -D vite @vitejs/plugin-react @types/node`
- SQL named instance: use `localhost\SQLEXPRESS` or specify port `localhost,1433`
- API in Docker but SQL on host: use `Server=host.docker.internal,1433` (ensure SQL listens on TCP)
- SQL error 2 / Named Pipes Provider, error 40:
  - Enable TCP/IP: SQL Server Configuration Manager → Protocols → enable TCP/IP → restart service.
  - Force TCP in connection string:
    - `Server=tcp:localhost,1433;Database=FactoryTrack;Trusted_Connection=True;Encrypt=True;TrustServerCertificate=True;`
  - Named instance (e.g., SQLEXPRESS):
    - Either start “SQL Server Browser” service, or set a fixed TCP port (e.g., 1433) in TCP/IP settings and connect via `tcp:localhost\SQLEXPRESS,1433`.
  - Firewall: allow inbound TCP on the SQL port (e.g., 1433).
  - Test:
    - SSMS: Server = `tcp:localhost,1433`
    - sqlcmd: `sqlcmd -S tcp:localhost,1433 -Q "SELECT 1"`
  - Then: `cd server-dotnet && dotnet ef database update && dotnet run`

Troubleshooting: Build fails with duplicate assembly attributes (CS0579)
- Cause: Both SDK and a manual Properties/AssemblyInfo.cs define assembly attributes (and TargetFramework).
- Fix in `server-dotnet/FactoryTrack.Api.csproj`:
  - Set `<GenerateAssemblyInfo>false</GenerateAssemblyInfo>`
  - Set `<GenerateTargetFrameworkAttribute>false</GenerateTargetFrameworkAttribute>`
  - Optionally exclude tests from API: `<Compile Remove="Tests\**\*.cs" />`
- Then: delete `obj` and `bin`, run `dotnet restore && dotnet build`, and retry `dotnet ef database update`.

Troubleshooting: SQL 10061 “actively refused” (TCP)
1) Verify SQL is listening
   - SQL Server Configuration Manager → Protocols → TCP/IP = Enabled
   - TCP/IP → Properties → IPAll → set a fixed port (e.g., 1433) or note the dynamic port.
   - Restart the SQL Server service.
2) Named instance (e.g., SQLEXPRESS)
   - Start “SQL Server Browser” service, and use:
     - `Server=localhost\SQLEXPRESS;Trusted_Connection=True;Encrypt=True;TrustServerCertificate=True;`
   - Or assign a fixed port and connect via:
     - `Server=tcp:localhost,1433;...`
3) Firewall
   - Allow inbound TCP on your SQL port (e.g., 1433).
4) Test
   - PowerShell: `Test-NetConnection localhost -Port 1433`
   - sqlcmd: `sqlcmd -S tcp:localhost,1433 -Q "SELECT 1"` (or use `localhost\SQLEXPRESS` if not using a fixed port)
5) Apply migrations
   - `cd server-dotnet && dotnet ef database update && dotnet run`

Troubleshooting: Login says “Failed to reach http://localhost:5000”
- Ensure the API is running:
  - Docker: docker compose up -d, then open http://localhost:5000/swagger
  - Local: cd server-dotnet && dotnet run (Swagger at http://localhost:5000/swagger)
- In the Login screen, click Config → try Detect or set Internal API URL manually (e.g., http://localhost:5000), then Save.
- Test connectivity with the Test button. It should show “OK: http://localhost:5000”.
- If using HTTPS dev URL, try https://localhost:5001 and accept the certificate in your browser first.
- Still failing?
  - Check port binding: PowerShell → Test-NetConnection localhost -Port 5000
  - Check Docker logs: docker compose logs -f api
  - Verify firewall isn’t blocking the port.

---

First-time local view (5–10 min)
1) Install prereqs: Node 18+, Docker Desktop, .NET 8 SDK
2) From repo root:
   - `docker compose up -d`
3) Verify services:
   - API: http://localhost:5000/swagger
   - Renderer (browser): http://localhost:5173
4) Desktop shell (optional during dev):
   - `cd client-electron && npm i && npm run dev`
5) In the app, open Config and set Internal API URL to `http://localhost:5000`, then Save.
6) Log in with a seed user (e.g., `admin` / `Password123!`).

Tech:
- Desktop client: Electron + React + TypeScript (offline-first via SQLite, auto-sync, SignalR updates)
- API: ASP.NET Core Web API + EF Core (MSSQL), JWT auth + roles (admin, operator, viewer), SignalR hub
- Optional alternative server: Node.js (Express + Socket.IO + Knex) in `server-node` (API-compatible skeleton)

Key entities: Factories, Products, ProductStages, Batches, StageMeasurements, AuditLog, Users, ClientNodes.

UI screens (renderer):
- Login
- Factory selection
- Product & staging flow (visual workflow)
- Create/Start Batch
- Enter stage parameters (temp, final_yield, operator note, start/end times)
- Audit/history per batch
- Config dialog (set internal API URL; top and bottom bars are blue)

Offline-first:
- Local SQLite stores batches and measurements in queue until API reachable
- Sync service retries and uses SignalR for live updates

Internal hosting:
- Configure the internal API URL (pointing to your on-prem server connected to MSSQL) via the config dialog.

Prereqs:
- Node 18+ / PNPM or NPM / Yarn
- .NET 8 SDK
- Docker Desktop (for local MSSQL + API)
- MSSQL (if running API without Docker)

Quick start (local dev via Docker)
1) From repo root:
   - `docker compose up -d` (starts MSSQL, API, and renderer dev server at http://localhost:5173)
2) Electron desktop during dev:
   - `cd client-electron`
   - `npm i`
   - `npm run dev` (opens Electron; renderer served from Vite dev URL)
3) API Swagger:
   - http://localhost:5000/swagger

Run API locally (no Docker)
- `cd server-dotnet`
- `dotnet restore`
- Update `appsettings.Development.json` with MSSQL connection string
- `dotnet ef database update`
- `dotnet run` (Swagger at http://localhost:5000/swagger)

Using locally installed MSSQL (no Docker)
- Ensure SQL Server is running and TCP/IP is enabled (SQL Server Configuration Manager → enable TCP/IP, restart service).
- Update `server-dotnet/appsettings.json`:
  - Default instance (Windows auth): `Server=localhost;Database=FactoryTrack;Trusted_Connection=True;TrustServerCertificate=True;`
  - Named instance (Windows auth): `Server=localhost\SQLEXPRESS;Database=FactoryTrack;Trusted_Connection=True;TrustServerCertificate=True;`
  - SQL auth: `Server=localhost;Database=FactoryTrack;User Id=<user>;Password=<pass>;TrustServerCertificate=True;`
- Then: `cd server-dotnet && dotnet ef database update && dotnet run`
- Client: set API URL to `http://localhost:5000` in Config.
- If API runs in Docker but SQL is on host, use `Server=host.docker.internal,1433` (ensure SQL listens on a fixed TCP port).

Build desktop installers
- Windows: `cd client-electron && npm run dist:win` -> dist/*.exe
- Debian:  `cd client-electron && npm run dist:deb` -> dist/*.deb

Default seed login users (dev only; change in production)
- admin / Password123!
- operator / Password123!
- viewer / Password123!

Testing
- API tests: `cd server-dotnet && dotnet test`
- Client tests: `cd client-electron && npm test`

OpenAPI/Swagger
- Served by API at /swagger
- Use "Authorize" button in Swagger UI with `Bearer <token>`

Repo structure
- server-dotnet/       ASP.NET Core Web API + EF Core + SignalR
- client-electron/     Electron + React + TS app (renderer via Vite)
- server-node/         Optional Node.js API skeleton (Express + Socket.IO + Knex)
- scripts/             Sample SQL scripts
- openapi/             (Optional) exported OpenAPI json (use Swagger UI live)

Security notes
- JWT with role-based authorization
- Passwords hashed (PBKDF2 via ASP.NET Core Identity hasher)

Tasks checklist (1–10 prioritized)
1) Solidify DB schema with your ops team; adjust entities/fields
2) Harden JWT (token lifetimes, refresh tokens, HTTPS-only in production)
3) Implement full sync conflict resolution policies
4) Expand server unit tests (controllers, services, migrations)
5) Add granular audit events and immutable event store strategy
6) Implement role-based UI gating and row-level security if needed
7) Integrate dashboards with Power BI connected to MSSQL; add export endpoints if needed
8) Package and sign installers; set up auto-update (electron-updater, internal feed)
9) CI/CD (GitHub Actions) for API, client build artifacts, and migrations
10) SSO integration (AD/LDAP) if required

Commands reference

Docker dev:
- `docker compose up -d`
- `docker compose logs -f api`
- `docker compose down -v`

API:
- `dotnet ef migrations add <Name>`
- `dotnet ef database update`

Client:
- `npm run dev` (Electron app)
- `npm run dev:renderer` (Vite only)
- `npm run dist:win`
- `npm run dist:deb`

Notes on MSSQL configuration from the desktop app
- The desktop app does not connect directly to MSSQL. Configure the internal API URL (which connects to MSSQL) using the Config button in the top bar.

Troubleshooting (IDE): TS2307 “Cannot find module 'vite' or '@vitejs/plugin-react'”
- Install dev deps in client-electron:
  - `cd client-electron && npm i -D vite @vitejs/plugin-react @types/node`
- Restart VS Code TS server (Command Palette → “TypeScript: Restart TS server”).
- Quick unblock (optional): add `// @ts-nocheck` to the top of `client-electron/vite.config.ts`.

Database login (SSMS/API)
- Windows Authentication (current setup in appsettings):  
  - SSMS: Authentication = Windows Authentication; Server = `localhost` (or `localhost\SQLEXPRESS` if named instance).  
  - Login used = your Windows user (DOMAIN\User). Ensure it can create DB or has db_owner on `FactoryTrack`.
- SQL Server Authentication (alternative):  
  - Enable Mixed Mode in SQL Server, create a login (e.g., `factorytrack_app`) and grant db_owner on `FactoryTrack`.  
  - Update `server-dotnet/appsettings.json` connection string to:  
    - `Server=localhost;Database=FactoryTrack;User Id=<login>;Password=<password>;TrustServerCertificate=True;`
- Tips:
  - Default instance: use `localhost` (TCP 1433).  
  - Named instance: use `localhost\SQLEXPRESS` (ensure TCP/IP enabled).  
  - SSMS “Login” values: Windows Auth → no username; SQL Auth → `sa` or your created login.

Installed MSSQL (no Docker) — exact steps
1) SQL Server setup
   - Ensure the SQL Server service is running.
   - Enable TCP/IP (SQL Server Configuration Manager → SQL Server Network Configuration → Protocols → enable TCP/IP → restart service).
2) Configure the API connection string (server-dotnet/appsettings.json → ConnectionStrings:Default)
   - Default instance (Windows Auth):
     - Server=localhost;Database=FactoryTrack;Trusted_Connection=True;TrustServerCertificate=True;
   - Named instance (Windows Auth):
     - Server=localhost\SQLEXPRESS;Database=FactoryTrack;Trusted_Connection=True;TrustServerCertificate=True;
   - SQL Auth (Mixed Mode):
     - Server=localhost;Database=FactoryTrack;User Id=<login>;Password=<password>;TrustServerCertificate=True;
3) Migrate and run API
   - cd server-dotnet
   - dotnet restore
   - dotnet ef database update
   - dotnet run  (Swagger: http://localhost:5000/swagger)
4) Run desktop app
   - cd client-electron
   - npm i
   - npm run dev
5) In-app Config
   - Internal API URL: http://localhost:5000 → Save
   - Login: admin / Password123!

Notes
- SSMS connection: Server=localhost (or localhost\SQLEXPRESS), Authentication=Windows (or SQL with your login).
- If a named instance doesn’t resolve via port, set a fixed TCP port and use Server=localhost,1433.

## Database schema (per-factory tables + shared Weigh Bridge/Grading Rejection)

Recommended (normalized): prefer one table with FactoryId/FactoryName instead of per-factory tables. If you must use per-factory tables, use the following MSSQL DDL.

Shared first-stage table (Weigh Bridge / Grading Rejection):
```sql
CREATE TABLE dbo.GradingRejections (
  Id UNIQUEIDENTIFIER NOT NULL DEFAULT NEWID() PRIMARY KEY,
  Factory NVARCHAR(64) NOT NULL,
  TimestampUtc DATETIME2(3) NOT NULL,
  ReceivedDate DATE NULL,
  ProductName NVARCHAR(100) NULL,
  RawMaterial NVARCHAR(100) NULL,
  LotNumber NVARCHAR(100) NULL,
  Variety NVARCHAR(100) NULL,
  WeightBeforeOff DECIMAL(18,3) NULL,
  WeightAfterOff DECIMAL(18,3) NULL,
  ProductionQty DECIMAL(18,3) NULL,
  SupplierName NVARCHAR(200) NULL,
  CreatedUtc DATETIME2(3) NOT NULL DEFAULT SYSUTCDATETIME()
);
```

Per-factory stage records table template (copy for each factory 1..6):
```sql
-- Factory 1
CREATE TABLE dbo.Factory1_Records (
  Id UNIQUEIDENTIFIER NOT NULL DEFAULT NEWID() PRIMARY KEY,
  GradingRejectionId UNIQUEIDENTIFIER NULL,
  Product NVARCHAR(100) NOT NULL,
  StageName NVARCHAR(100) NOT NULL,
  StartAt DATETIME2(3) NULL,
  EndAt DATETIME2(3) NULL,
  TempC DECIMAL(18,3) NULL,
  FinalYieldKg DECIMAL(18,3) NULL,
  Note NVARCHAR(MAX) NULL,
  RecordedAtUtc DATETIME2(3) NOT NULL DEFAULT SYSUTCDATETIME(),
  CONSTRAINT FK_F1_GradingRej FOREIGN KEY (GradingRejectionId) REFERENCES dbo.GradingRejections(Id)
);
CREATE INDEX IX_F1_RecordedAt ON dbo.Factory1_Records (RecordedAtUtc DESC);

-- Repeat for Factory2_Records ... Factory6_Records
```

Optional: convenience view to “VLOOKUP” WB fields into stage rows:
```sql
CREATE VIEW dbo.Factory1_RecordsWithWB
AS
SELECT r.*, g.ProductName AS WB_ProductName, g.RawMaterial AS WB_RawMaterial, g.SupplierName AS WB_SupplierName,
       g.WeightBeforeOff, g.WeightAfterOff, g.ProductionQty, g.ReceivedDate
FROM dbo.Factory1_Records r
LEFT JOIN dbo.GradingRejections g ON g.Id = r.GradingRejectionId;
```

API endpoints (example patterns expected by the client):
- POST /api/factories/{factory-slug}/weigh-bridge → insert into GradingRejections; return { id }
- POST /api/factories/{factory-slug}/records → insert each stage record into the matching FactoryX_Records table

Factory slug examples:
- "factory 1" → factory-1
- "factory 3" → factory-3

## Quick checklist: API running and reachable

1) Start the API
   - Docker: from repo root → `docker compose up -d` (API at http://localhost:5000)
   - Local: `cd server-dotnet && dotnet restore && dotnet ef database update && dotnet run`
2) Verify in a browser
   - Open http://localhost:5000/swagger (or https://localhost:5001/swagger if HTTPS)
   - Should load Swagger UI without errors
3) Check port is listening
   - PowerShell: `Test-NetConnection localhost -Port 5000`
   - Expect TcpTestSucceeded: True
4) Configure the desktop app
   - In Login → Config, set Internal API URL to the working URL (e.g., http://localhost:5000), click Save, then Test
   - If HTTPS dev (5001), use https://localhost:5001 and click Test (accept cert in a browser first)
5) Inspect failures
   - The Test button now shows the exact URL tried, status code, and any server/body error
   - If status 404 on /api/health, try /health or Swagger endpoints; ensure the URL path is correct
6) Still failing?
   - Docker logs: `docker compose logs -f api`
   - Local logs: check the console output from `dotnet run`
   - Firewall: ensure inbound TCP on port 5000 (or your chosen port)
   - Retry Detect in Login → Config to auto-find the API

## Fix: EF Core error “Invalid object name 'Factories'” (API won’t start)

This means your DB schema wasn’t created in the database the API is using.

1) Verify the API is pointing to the right database (not master)
   - Edit server-dotnet/appsettings.Development.json (or appsettings.json):
     - Windows Auth:
       - Server=localhost;Database=FactoryTrack;Trusted_Connection=True;TrustServerCertificate=True;
     - SQL Auth:
       - Server=localhost;Database=FactoryTrack;User Id=<user>;Password=<pass>;TrustServerCertificate=True;
   - Ensure Database=FactoryTrack (or your chosen DB name), not master.
   - If using a named instance: Server=localhost\SQLEXPRESS;...

2) Check if the “Factories” table exists in that DB
   - SSMS > New Query:
     - SELECT name FROM sys.tables WHERE name = 'Factories';
     - If no rows, the schema was never applied.

3) Ensure migrations exist and apply them
   - Install EF tools: dotnet tool install -g dotnet-ef (once)
   - cd server-dotnet
   - dotnet ef migrations list
     - If no migrations are listed:
       - dotnet ef migrations add InitialCreate
       - dotnet ef database update
     - If migrations exist but schema is missing:
       - dotnet ef database update

4) If EF says “database is already up to date” but tables are missing
   - You likely pointed to the wrong DB earlier. Fix the connection string (step 1), then:
     - Option A: create a fresh DB name to avoid clashes:
       - Update connection string Database=FactoryTrackDev (new name)
       - dotnet ef database update
     - Option B: reset the current DB (destructive!):
       - DROP DATABASE FactoryTrack;  (or use SSMS)
       - dotnet ef database update

5) Optional: recreate migrations if they’re out of sync
   - cd server-dotnet
   - dotnet ef migrations list
   - If needed, remove the last migration:
     - dotnet ef migrations remove  (repeat until the broken head is gone)
   - Recreate:
     - dotnet ef migrations add InitialCreate
     - dotnet ef database update

6) Run the API
   - cd server-dotnet && dotnet run
   - Open http://localhost:5000/swagger → it should load without the “Invalid object name” error.

7) Try the desktop app
   - In Login → Config:
     - Set Internal API URL to http://localhost:5000, Save
     - Click Test (should show OK)
     - Click DB Test (should show DB OK)
   - Log in with: admin / Password123!

Notes
- If using HTTPS dev (5001), set https://localhost:5001 and accept the cert in your browser once.
- Named instances: enable TCP/IP in SQL Server Configuration Manager and/or specify a fixed port.
