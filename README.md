# SyncFit Desktop

SyncFit is a JavaFX desktop app for finding work and hiring from one account. The interface supports remote, hybrid, and on-site roles; part-time, internship, and full-time job types; saved jobs; application tracking; job deadlines; applicant decisions; and profile editing.

The desktop app uses `HttpSyncFitApi` to connect to the Next.js API in `backend/`. Accounts, jobs, saved jobs, applications, and profile updates are persisted by the backend in MongoDB. `DemoSyncFitApi` remains available for tests and local service-level development.

## Requirements

- JDK 23 or newer (including `jpackage` on `PATH`)
- Maven 3.9 or newer
- Node.js/npm and MongoDB (local or Atlas) to run the backend
- Windows 10/11 to create the Windows `.exe` installer
- WiX Toolset 3.x (`candle.exe` and `light.exe` on `PATH`) to build a Windows installer

## Run the backend and application

First configure and start the backend, following [backend/README.md](backend/README.md). In PowerShell:

```powershell
Set-Location backend
npm install
Copy-Item .env.example .env.local
npm run dev
```

Set `MONGODB_URI` and a strong `JWT_SECRET` in `backend/.env.local`. Keep the backend running at `http://localhost:3000`.

In a second PowerShell window, run the desktop app from its Maven project folder:

```powershell
Set-Location frontend
mvn clean javafx:run
```

Create an account on the sign-in screen; one account can both apply for and post jobs. The client defaults to `http://localhost:3000/api/v1`. To use another API URL, set `SYNCFIT_API_URL` (or the Java system property `syncfit.api.baseUrl`) to the full API base URL before launching.

## Test and build

Run the frontend unit tests from `frontend/`:

```powershell
mvn test
```

Build the application JAR:

```powershell
mvn clean package
```

## Create a Windows EXE installer

Run these commands from `frontend/` in PowerShell:

1. Build the application and copy its runtime dependencies:

   ```powershell
   mvn clean package dependency:copy-dependencies -DincludeScope=runtime -DoutputDirectory=target\app-modules
   ```

2. Create a jpackage application image. This is separate from the `target\syncfit` runtime image created by `javafx:jlink`:

   ```powershell
   jpackage --type app-image --name SyncFit --app-version 1.0.0 --icon src\main\resources\assets\favion.ico --module-path "target\classes;target\app-modules" --module com.syncfit/com.syncfit.Main --dest target\jpackage-out
   ```

   Use `target\jpackage-out\SyncFit\SyncFit.exe` for the icon-enabled launcher. The launcher inside `target\syncfit` is the raw jlink output and does not use this custom icon.

3. Package that generated app image as a Windows installer:

   ```powershell
   jpackage --type exe --name SyncFit --app-version 1.0.0 --icon src\main\resources\assets\favion.ico --app-image target\jpackage-out\SyncFit --dest dist --win-shortcut --win-menu
   ```

4. Find `SyncFit-1.0.0.exe` under `dist\`.

If `jpackage` reports that WiX is missing, install WiX Toolset 3.x and add its `bin` folder to `PATH` (for example, `C:\Program Files (x86)\WiX Toolset v3.11\bin`), then rerun step 3. The `.exe` installer is platform-specific and must be generated on Windows.

## Project structure

```text
backend/
  src/app/api/v1/     Next.js REST routes
  src/lib/            MongoDB, authentication, and API helpers
frontend/
  src/main/java/      JavaFX UI, API client, and models
  src/main/resources/ UI resources and demo fixtures
  src/test/java/      Frontend unit tests
```

## Frontend data models

- `UserAccount`: `id`, `fullName`, `email`, `professionalTitle`, `university`, `department`, `skills`, `bio`
- `Job`: `id`, `ownerId`, `title`, `company`, `mode`, `type`, `hours`, `pay`, `shift`, `deadline`, `skills`
- `Candidate`: `id`, `name`, `headline`, `email`, `skills`
- `Applicant`: `id`, `jobId`, `candidate`, `appliedAt`, `coverLetter`, `resumeUrl`, `status`
- `ApplicationStatus`: `PENDING`, `ACCEPTED`, `REJECTED`

`HttpSyncFitApi` maps the backend's JSON responses to these frontend models. Skills are converted between the frontend's comma-separated text and the backend's string arrays; job hours are converted to and from the backend's text field. The `DemoSyncFitApi` fixtures remain under `frontend/src/main/resources/data/` and are used by tests.

## Connected REST API

The desktop client calls the backend API at `/api/v1`. Authenticated requests send the bearer token returned by signup or login. The backend derives the user identity from that session; it does not trust a user ID from the desktop client.

| Method | Endpoint | Purpose |
| --- | --- | --- |
| `POST` | `/api/v1/auth/signup` | Create an account with `fullName`, `email`, and `password` |
| `POST` | `/api/v1/auth/login` | Authenticate and return the user/session |
| `POST` | `/api/v1/auth/logout` | Revoke the current session |
| `GET` | `/api/v1/users/me` | Load the current account |
| `PATCH` | `/api/v1/users/me` | Update profile fields |
| `GET` | `/api/v1/jobs?query=&type=&mode=&openOnly=true` | Search open job listings |
| `POST` | `/api/v1/jobs` | Create a listing with an ISO `deadline` (`YYYY-MM-DD`) |
| `GET` | `/api/v1/users/me/jobs` | List jobs posted by the current user |
| `GET` | `/api/v1/users/me/saved-jobs` | List saved jobs |
| `PUT` | `/api/v1/users/me/saved-jobs/{jobId}` | Save a job (idempotent) |
| `DELETE` | `/api/v1/users/me/saved-jobs/{jobId}` | Remove a saved job |
| `GET` | `/api/v1/users/me/applications` | List the current user's applications and statuses |
| `POST` | `/api/v1/jobs/{jobId}/applications` | Apply with `coverLetter` and optional `resumeUrl` |
| `GET` | `/api/v1/jobs/{jobId}/applications` | List applicants for a job owned by the current user |
| `PATCH` | `/api/v1/applications/{applicationId}/status` | Set status to `ACCEPTED` or `REJECTED` |

The full backend setup, endpoint details, request examples, and error response format are documented in [backend/README.md](backend/README.md).
