# SyncFit API

A Next.js API for user accounts, job listings, saved jobs, and job applications. The API is rooted at `/api/v1` and uses MongoDB for persistence.

## Run locally

Requirements: Node.js/npm and a running MongoDB instance (local or Atlas).

1. Install dependencies:

   ```powershell
   npm install
   ```

2. Create `.env.local` from the example:

   ```powershell
   Copy-Item .env.example .env.local
   ```

   Set `MONGODB_URI` to your MongoDB connection string and replace `JWT_SECRET` with a long random value. For example, generate one with:

   ```powershell
   node -e "console.log(require('crypto').randomBytes(48).toString('base64'))"
   ```

   `SESSION_DAYS` is optional and defaults to `7`.

3. Start the development server:

   ```powershell
   npm run dev
   ```

The API is available at `http://localhost:3000/api/v1`.

## Authentication

Signup and login return a `token` and also set an HTTP-only `syncfit_token` cookie. For scripts and API clients, send the token as a bearer token:

```http
Authorization: Bearer <token>
```

In a browser, the cookie can authenticate requests automatically. Routes marked **Auth required** below require a valid session.

## API reference

All request and response bodies use JSON unless a route returns `204 No Content`.

| Method | Path | Auth | Purpose |
| --- | --- | --- | --- |
| `POST` | `/auth/signup` | No | Create an account and start a session. Required: `fullName`, `email`, `password` (8–128 characters). |
| `POST` | `/auth/login` | No | Start a session. Required: `email`, `password`. |
| `POST` | `/auth/logout` | Yes | End the current session. Returns `204`. |
| `GET` | `/users/me` | Yes | Get the signed-in user's profile. |
| `PATCH` | `/users/me` | Yes | Update profile fields: `fullName`, `professionalTitle`, `university`, `department`, `bio`, and/or `skills`. Skills can be an array or comma-separated string. |
| `GET` | `/jobs` | No | List jobs. Optional filters: `query`, `type`, `mode`, and `openOnly`. `openOnly` defaults to `true`; set it to `false` to include expired jobs. |
| `POST` | `/jobs` | Yes | Create a job listing. Required: `title`, `company`, `mode`, `type`, and future `deadline` (`YYYY-MM-DD`). Optional: `hours`, `pay`, `shift`, `skills`. |
| `GET` | `/users/me/jobs` | Yes | List jobs created by the signed-in user. |
| `GET` | `/users/me/saved-jobs` | Yes | List the signed-in user's saved jobs. |
| `PUT` | `/users/me/saved-jobs/{jobId}` | Yes | Save a job. Returns `204`; safe to repeat. |
| `DELETE` | `/users/me/saved-jobs/{jobId}` | Yes | Unsave a job. Returns `204`. |
| `GET` | `/users/me/applications` | Yes | List the signed-in user's applications, including job details. |
| `POST` | `/jobs/{jobId}/applications` | Yes | Apply to an open job. Required: `coverLetter`. Optional: `resumeUrl` (must be an HTTP(S) URL). |
| `GET` | `/jobs/{jobId}/applications` | Yes, job owner | List applications for a job. |
| `PATCH` | `/applications/{applicationId}/status` | Yes, job owner | Set application `status` to `ACCEPTED` or `REJECTED`. New applications start as `PENDING`. |

### Use the API from a UI

Set the API base URL to the deployed backend origin plus `/api/v1`. This helper handles JSON requests, bearer-token authentication, empty `204` responses, and API error messages:

```js
const API_BASE = "https://your-domain.com/api/v1";

async function apiFetch(path, { token, ...options } = {}) {
  const headers = new Headers(options.headers);
  if (options.body && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }
  if (token) headers.set("Authorization", `Bearer ${token}`);

  const response = await fetch(`${API_BASE}${path}`, { ...options, headers });
  if (response.status === 204) return null;

  const data = await response.json();
  if (!response.ok) throw new Error(data.message || "Request failed");
  return data;
}
```

Example calls:

```js
const jobs = await apiFetch("/jobs?openOnly=true");

const session = await apiFetch("/auth/login", {
  method: "POST",
  body: JSON.stringify({ email, password }),
});

const profile = await apiFetch("/users/me", { token: session.token });
```

The API returns errors as `{ "code": "...", "message": "..." }`. Use `message` to show a useful error in the UI.

The website's **Download for Windows** link opens the project's [GitHub Releases](https://github.com/nosibbiswas22/SyncFit-app/releases). Publish a release and attach the generated `SyncFit-1.0.0.exe` installer there to make it available to visitors.

Job `mode`, `type`, and `skills` are free-form strings. A user cannot apply to their own job, and can apply only once per job.

Errors use this JSON shape:

```json
{
  "code": "VALIDATION_ERROR",
  "message": "A human-readable explanation"
}
```

Common status codes are `400` (invalid input), `401` (missing/invalid session), `403` (not the job owner), `404` (not found), and `409` (duplicate email or application).

## Thunder Client request bodies

For each request, set the method and URL shown below. For JSON requests, add the header `Content-Type: application/json`. For authenticated routes, add `Authorization: Bearer <token>` using the `token` returned by signup or login. Create one employer account and one candidate account; use a different email if you repeat signup.

### Sign up

`POST http://localhost:3000/api/v1/auth/signup`

```json
{
  "fullName": "SyncFit Employer",
  "email": "employer@example.com",
  "password": "EmployerPass123"
}
```

Create another account for the candidate, for example with `fullName` set to `"Jordan Candidate"` and `email` set to `"candidate@example.com"`. Passwords must be 8–128 characters.

### Log in

`POST http://localhost:3000/api/v1/auth/login`

```json
{
  "email": "employer@example.com",
  "password": "EmployerPass123"
}
```

### Create a job

`POST http://localhost:3000/api/v1/jobs` — use the employer token. Change `deadline` to a future date in `YYYY-MM-DD` format.

```json
{
  "title": "Junior Backend Developer",
  "company": "SyncFit Labs",
  "mode": "Remote",
  "type": "Internship",
  "hours": "20 hours/week",
  "pay": "25 USD/hour",
  "shift": "Flexible",
  "deadline": "2099-12-31",
  "skills": ["Node.js", "MongoDB", "REST APIs"]
}
```

### Update your profile

`PATCH http://localhost:3000/api/v1/users/me` — use the signed-in user's token. All fields are optional; send only the fields to change.

```json
{
  "professionalTitle": "Computer Science Student",
  "university": "Example University",
  "department": "Computer Science",
  "bio": "Interested in backend engineering and developer tools.",
  "skills": ["Node.js", "MongoDB", "JavaScript"]
}
```

### Apply to a job

`POST http://localhost:3000/api/v1/jobs/{jobId}/applications` — replace `{jobId}` with the job's `id`, and use the candidate token. The candidate must not own the job.

```json
{
  "coverLetter": "I have built REST APIs with Node.js and MongoDB and would love to contribute to your team.",
  "resumeUrl": "https://example.com/jordan-candidate-resume.pdf"
}
```

### Update an application status

`PATCH http://localhost:3000/api/v1/applications/{applicationId}/status` — replace `{applicationId}` with the application `id`, and use the job owner's token.

```json
{
  "status": "ACCEPTED"
}
```

Use `"REJECTED"` instead to reject the application. New applications start with `"PENDING"`.

`POST /auth/logout` takes no JSON body. GET, PUT, and DELETE requests in this API also do not require a JSON body. To test the full flow, create the job as the employer, apply as the candidate, then review and update the application as the employer.

## Test the complete API with PowerShell

Run these commands in PowerShell while the server and MongoDB are running. The workflow creates two users, creates a job as the employer, tests profile and job search, saves and unsaves the job, applies as the candidate, updates the application as the employer, and logs out.

Set the base URL:

```powershell
$base = "http://localhost:3000/api/v1"
```

### 1. Create an employer account and test login

```powershell
$ownerSignup = Invoke-RestMethod -Uri "$base/auth/signup" -Method Post `
  -ContentType "application/json" `
  -Body (@{
    fullName = "SyncFit Employer"
    email = "employer@example.com"
    password = "EmployerPass123"
  } | ConvertTo-Json)

$ownerLogin = Invoke-RestMethod -Uri "$base/auth/login" -Method Post `
  -ContentType "application/json" `
  -Body (@{
    email = "employer@example.com"
    password = "EmployerPass123"
  } | ConvertTo-Json)

$ownerToken = $ownerLogin.token
$ownerHeaders = @{ Authorization = "Bearer $ownerToken" }
```

### 2. Create and find a job as the employer

The deadline below is generated 30 days in the future so it remains valid whenever you run the example.

```powershell
$deadline = (Get-Date).AddDays(30).ToString("yyyy-MM-dd")

$job = Invoke-RestMethod -Uri "$base/jobs" -Method Post `
  -Headers $ownerHeaders -ContentType "application/json" `
  -Body (@{
    title = "Junior Backend Developer"
    company = "SyncFit Labs"
    mode = "Remote"
    type = "Internship"
    hours = "20 hours/week"
    pay = "25 USD/hour"
    shift = "Flexible"
    deadline = $deadline
    skills = @("Node.js", "MongoDB", "REST APIs")
  } | ConvertTo-Json)

$jobId = $job.id

# Public search; all filters are optional.
$jobs = Invoke-RestMethod -Uri "$base/jobs?query=backend&type=Internship&mode=Remote" -Method Get

# List jobs created by the signed-in employer.
$myJobs = Invoke-RestMethod -Uri "$base/users/me/jobs" -Method Get -Headers $ownerHeaders
```

### 3. Create a candidate, update the profile, and save the job

```powershell
$candidateSignup = Invoke-RestMethod -Uri "$base/auth/signup" -Method Post `
  -ContentType "application/json" `
  -Body (@{
    fullName = "Jordan Candidate"
    email = "candidate@example.com"
    password = "CandidatePass123"
  } | ConvertTo-Json)

$candidateToken = $candidateSignup.token
$candidateHeaders = @{ Authorization = "Bearer $candidateToken" }

# Read and update the candidate profile.
$profile = Invoke-RestMethod -Uri "$base/users/me" -Method Get -Headers $candidateHeaders
$profile = Invoke-RestMethod -Uri "$base/users/me" -Method Patch `
  -Headers $candidateHeaders -ContentType "application/json" `
  -Body (@{
    professionalTitle = "Computer Science Student"
    university = "Example University"
    department = "Computer Science"
    bio = "Interested in backend engineering and developer tools."
    skills = @("Node.js", "MongoDB", "JavaScript")
  } | ConvertTo-Json)

# Save, list, and then unsave the job.
Invoke-RestMethod -Uri "$base/users/me/saved-jobs/$jobId" -Method Put -Headers $candidateHeaders
$savedJobs = Invoke-RestMethod -Uri "$base/users/me/saved-jobs" -Method Get -Headers $candidateHeaders
Invoke-RestMethod -Uri "$base/users/me/saved-jobs/$jobId" -Method Delete -Headers $candidateHeaders
```

### 4. Apply for the job and review the application as the employer

```powershell
$application = Invoke-RestMethod -Uri "$base/jobs/$jobId/applications" -Method Post `
  -Headers $candidateHeaders -ContentType "application/json" `
  -Body (@{
    coverLetter = "I have built REST APIs with Node.js and MongoDB and would love to contribute to your team."
    resumeUrl = "https://example.com/jordan-candidate-resume.pdf"
  } | ConvertTo-Json)

$applicationId = $application.id

# Candidate can see their own applications.
$myApplications = Invoke-RestMethod -Uri "$base/users/me/applications" -Method Get -Headers $candidateHeaders

# Only the owner of this job can list applicants or change their status.
$applicants = Invoke-RestMethod -Uri "$base/jobs/$jobId/applications" -Method Get -Headers $ownerHeaders
$updatedApplication = Invoke-RestMethod -Uri "$base/applications/$applicationId/status" -Method Patch `
  -Headers $ownerHeaders -ContentType "application/json" `
  -Body (@{ status = "ACCEPTED" } | ConvertTo-Json)
```

### 5. Log out

```powershell
Invoke-RestMethod -Uri "$base/auth/logout" -Method Post -Headers $candidateHeaders
```

Signup and login return user data and a token. Job and application responses include an `id` field; use those IDs in the URL path parameters shown above.
