# BriefReady

> **Clarify before you build.** BriefReady turns a vague client request into a clear, editable project brief, and shows exactly what is confirmed, unclear or missing.

**Team VELTRIX** | Hackathon Round 2 submission

**Live demo:**  https://briefready-pi-ten.vercel.app
**Repository:** https://github.com/NavZenNova/Briefready
Project:**      PDF	VELTRIX_BriefReady_Round2.pdf 

---

## Table of contents

1. [The problem](#1-the-problem)
2. [Our solution](#2-our-solution)
3. [Features](#3-features)
4. [How it works](#4-how-it-works)
5. [Tech stack](#5-tech-stack)
6. [Project structure](#6-project-structure)
7. [API reference](#7-api-reference)
8. [Run it locally](#8-run-it-locally)
9. [Environment variables](#9-environment-variables)
10. [Deployment](#10-deployment)
11. [Testing](#11-testing)
12. [Limitations and privacy](#12-limitations-and-privacy)
13. [Changes from the original plan](#13-changes-from-the-original-plan)
14. [Roadmap (Round 3)](#14-roadmap-round-3)
15. [Team](#15-team)

---

## 1. The problem

Clients often send requests like "I need a modern website for my bakery. Need it ASAP." Key details such as budget, deadline, content and style are vague or missing. Developers start building anyway, find the gaps late and redo work.

## 2. Our solution

BriefReady reads the client's message and sorts every point into three groups.

| Label | Meaning | Example |
|---|---|---|
| Confirmed | Clearly stated in the message | "a contact form" |
| Unclear | Mentioned, but too vague to build from | "modern", "ASAP" |
| Missing | Needed, but not mentioned | budget, text content |

For each point it shows proof from the original message. It also drafts the questions to send back to the client, with the most blocking ones first.

## 3. Features

### Analysis
- Paste a request, or use one of three built-in examples (bakery, gym with a conflict, very vague request).
- Confirmed, Unclear and Missing groups with quotes from the message.
- Summary counts and a confirmed-percentage readiness bar.
- Click a point to highlight its quote in the original message.

### Trust and safety checks
- **Evidence lock:** a point stays Confirmed only if its quote really appears in the message. This is plain code, not AI.
- **Conflict finder:** flags statements that cannot both be true, with both quotes. Example: "one-page site" with "separate About and Contact pages".
- **Keyword fallback:** a basic result if the AI is unavailable, so the site keeps working.
- No invented details. Unknowns are marked "To be confirmed".

### Output
- Editable brief.
- Checklist with tick boxes and editable items.
- Client questions, with blockers first.
- Copy buttons on each tab, and a Download all button.

### Interface
- Sticky navigation bar, feature cards and a short article section.
- Light and dark mode.
- Mobile-friendly layout.
- Loading animation, character counter and error and empty states.

## 4. How it works
Client request
|
v
Frontend (Next.js) --POST /analyze--> Backend (FastAPI)
|
v
Gemini AI extracts
points, labels, quotes, conflicts, questions
|
v
Evidence lock (code check)
Reject "Confirmed" if the quote is not in the text
|
(if the AI fails) --> Keyword fallback
|
v
Results shown on the page: user reviews and edits

text

1. The user pastes a request and clicks Analyze.
2. The frontend sends the text to the backend.
3. Gemini suggests points, labels, quotes, conflicts and questions.
4. The evidence lock checks every quote against the original text.
5. The page shows the results. The user edits, copies or downloads them.

The API key stays in the backend and is never sent to the browser.

## 5. Tech stack

| Layer | Technology |
|---|---|
| Frontend | Next.js, React, TypeScript |
| Backend | Python, FastAPI, Pydantic |
| AI | Google Gemini API |
| Hosting | Vercel (two projects: frontend and backend) |
| Version control | Git and GitHub |

## 6. Project structure
Briefready/
├── frontend/ Next.js web app (main page: app/page.tsx)
├── backend/ FastAPI server
│ ├── main.py API, AI call, evidence lock, fallback
│ ├── requirements.txt
│ └── .env.example
├── docs/
│ └── test-cases.md
├── .gitignore
└── README.md

text

## 7. API reference

### `GET /`
Health check. Returns a running message and whether the AI key is loaded (`ai_key_loaded`).

### `POST /analyze`

Request body:

```json
{ "text": "I need a modern website for my bakery..." }
```

- `text` is required, from 1 to 5000 characters.

The response contains the original message, the labelled points with quotes, any conflicts, the client questions, and notices such as "AI is unavailable" when the fallback was used. Field names may differ slightly from this summary, so see `backend/main.py` for the exact format.

Errors: empty input, input over 5000 characters, and AI limit or failure (the fallback result is returned).

Interactive docs are at `/docs` when the backend is running.

## 8. Run it locally

**Requirements:** Node.js (LTS), Python 3, and a free Gemini API key from https://aistudio.google.com/apikey.

### Backend

```powershell
cd backend
py -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
```

Create `backend/.env` with one line:
GEMINI_API_KEY=your-key-here

text

Start the server:

```powershell
uvicorn main:app --reload
```

Open http://127.0.0.1:8000. You should see `"ai_key_loaded": true`.

### Frontend

In a second terminal:

```powershell
cd frontend
npm install
npm run dev
```

Open http://localhost:3000.

## 9. Environment variables

| Variable | Project | Purpose |
|---|---|---|
| `GEMINI_API_KEY` | Backend | Access to the Gemini API |
| `FRONTEND_URL` | Backend | Lets the live frontend call the API (CORS) |
| `NEXT_PUBLIC_API_URL` | Frontend | Link to the live backend, with no trailing `/` |

Never commit `.env` files. Variables starting with `NEXT_PUBLIC_` are visible to visitors, so never put secrets in them.

## 10. Deployment

Create two Vercel projects from this repository.

1. **Backend:** Root Directory `backend`. Add `GEMINI_API_KEY`. Deploy, then open the link and check for `"ai_key_loaded": true`.
2. **Frontend:** Root Directory `frontend`. Add `NEXT_PUBLIC_API_URL` with the backend link. Deploy.
3. **Connect them:** add `FRONTEND_URL` (the frontend link) to the backend project and redeploy the backend.

After that, every `git push` redeploys automatically. If you change an environment variable, redeploy that project.

## 11. Testing

Test cases are in `docs/test-cases.md`. Main checks:

| Test input | Expected result | Status |
|---|---|---|
| Bakery request (menu page, contact form, "modern", "ASAP") | Features Confirmed, "modern" and "ASAP" Unclear, budget Missing, no conflict | Passed |
| Gym request (one-page site with separate About and Contact pages) | Conflict warning shown | Passed |
| Checklist ticking and editing | Works | Passed |
| Copy and Download all | Works | Passed |
| AI unavailable (key removed) | Fallback result with a notice | TODO |
| Very long input (over 5000 characters) | Clear error message | TODO |
| Empty input | Clear error message | TODO |
| Mobile view | Layout stacks properly | TODO |
| Click-to-highlight | Quote highlights | TODO |

## 12. Limitations and privacy

- The evidence lock checks that quoted words exist, not that the AI understood them. Users should always review the result.
- AI output can vary between runs.
- Requests are sent to Google's Gemini API, and free-tier content may be used to improve Google's products. Do not paste private client details.
- Dark mode resets on page refresh.

## 13. Changes from the original plan

- **Keyword fallback:** moved up from Round 3 to Round 2, so the site works even when the AI fails.
- **Simplified scope:** one main page with sections and a nav bar, with no login or accounts.
- **Merged features:** "priority questions" and "blockers first" are one feature.
- **Moved to Round 3:** collaboration and roles, version history, PDF export and project templates.

## 14. Roadmap (Round 3)

- **Collaborative editing:** shared briefs for a team.
- **Client reply merge:** paste the client's answers and update the brief.
- **Multi-language support:** analyze requests in other languages.

## 15. Team

**Team VELTRIX**

| Abhinav | Backend, AI and integration |
| Khushi  | Frontend |
| Vicky   | Testing And Documents |

---

*BriefReady helps developers ask the right questions before they start building.*
