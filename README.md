# NSCT AI Prompt Evaluator
Generates new NSCT Part B scenarios and marks students' prompts with the official rubric.

## Run (Node 22+)
    npm install
    cp .env.example .env      # add ANTHROPIC_API_KEY
    npm run dev               # open http://localhost:5173
    npm run build && npm start   # production, http://localhost:3001
Without a key the app runs in a labelled demonstration mode and gives no marks.

## Test
    npm test        # scoring rules, evidence checks, flags (no API)
    npm run live    # official anchors + five domains (uses API credit)

## Structure
    src/                React UI
    server/index.ts     API, sessions, locking, rate limit
    server/scenario.ts  generation, coverage check, task instructions
    server/judge.ts     two runs, evidence check, comparison, flags, report
    server/scoring.ts   levels, marks, bands (no AI)
    server/llm.ts       Anthropic calls, Zod validation, retries
    data/official.json  rubric, sample and anchors copied from the PDF (scripts/extract.py)

## Decisions to know
- The model only marks indicators present or absent. Levels, marks, bands, GAs and copied share are computed in code.
- Averaged levels stay fractional. When runs differ by more than one level the average is shown as uncertain and flagged.
- "Next level down" for a missing required indicator repeats until that level's conditions are met.

## Before formal use
Sessions are held in memory (lost on restart) and there is no login, so students can generate any number of
problems and nothing is kept for moderators. Add authentication, a database, a server-enforced time limit and
a review queue, and calibrate against 30-50 hand-marked scripts (section 3.2.5.3).
