# Trivia Archipelago — Parity Insights Classroom & 3D Trivia Platform

https://tenzinyo.github.io/Trivia_Parity_Insights/

An interactive 3D trivia world and real-time multiplayer classroom assessment platform built by **Parity Insights LLC**. Students can sail across genre islands in a 3D archipelago for solo practice or join live PIN-hosted classroom games, while teachers can upload lecture slides (`.pptx`), PDFs, or study notes to auto-generate cited multiple-choice quizzes using local or cloud LLMs.

---

## Key Features

### 1. 3D Archipelago Exploration (Solo Mode)
* **Interactive 3D World:** Built with React Three Fiber (`@react-three/fiber` and `@react-three/drei`), featuring seven themed genre islands (Globe, Pillar, Stadium, Mountain, Theater, Laboratory, Museum) and a navigable sailing rig.
* **Difficulty Tiers & Instant Feedback:** Select difficulty levels on any island with immediate explanation cards.

### 2. AI Teacher Studio (Document-to-Quiz Pipeline)
* **Multi-Format Document Ingestion:** Parses `.pptx` slide decks, `.pdf` documents, and raw pasted study notes into structured, source-tagged chunks (`[Slide X]` / `[Page X]`).
* **Local-First & Cloud LLM Generation:** Generates structured 4-option multiple-choice questions via local **Ollama** (`llama3.2`) for zero-cost local development, with support for cloud API endpoints (e.g., Groq) in production.
* **Review & Edit Workflow:** Teachers can inspect source references, edit prompts/answers/explanations, adjust difficulty, and save curated decks directly to Supabase PostgreSQL.

### 3. Real-Time Multiplayer Classroom (Kahoot-Style Live Rooms)
* **Role-Based Authentication:** Supabase Auth with `teacher` and `student` roles stored in the `profiles` table.
* **6-Digit Room PIN Lobbies:** Teachers host any saved quiz deck to generate a live room PIN; students join from laptops or mobile browsers without complex setup.
* **Live Synchronization & Podium:** Powered by Supabase Realtime (`postgres_changes` and broadcast channels) for synchronized question reveals, speed-weighted scoring, streak tracking, and an end-of-game podium.

---

## Tech Stack

| Layer | Technologies |
| :--- | :--- |
| **Frontend** | React, Vite, Three.js, `@react-three/fiber`, `@react-three/drei`, `@supabase/supabase-js` |
| **Backend API** | Python 3, FastAPI, Uvicorn, Pydantic, `httpx`, `python-pptx`, `pypdf` |
| **AI Inference** | Local Ollama (`llama3.2`) / OpenAI-compatible cloud LLM API |
| **Database & Realtime** | Supabase (PostgreSQL, Row-Level Security, Auth, Realtime) |
| **Hosting & CI/CD** | GitHub Pages (Frontend via GitHub Actions), Render (FastAPI Backend) |

---

## Project Structure

```text
trivia/
├── .github/workflows/          # GitHub Pages build & deployment workflow
├── backend/
│   ├── services/
│   │   ├── parser.py           # Extracts Slide/Page-tagged text chunks from PPTX, PDF, TXT
│   │   └── generator.py        # Calls Ollama / LLM API and validates JSON trivia output
│   ├── auth.py                 # Verifies Supabase JWT and enforces teacher role
│   ├── main.py                 # FastAPI app, CORS configuration, and /api/quizzes/generate
│   └── requirements.txt        # Python backend dependencies
├── src/
│   ├── components/
│   │   ├── auth/
│   │   │   └── AuthModal.jsx   # Teacher & Student sign-up / sign-in modal
│   │   ├── host/
│   │   │   └── TeacherLiveHost.jsx  # Live PIN lobby, question progression, leaderboard
│   │   ├── player/
│   │   │   └── StudentLivePad.jsx   # Student PIN join screen & live answer pad
│   │   ├── studio/
│   │   │   └── TeacherStudio.jsx    # File upload, AI quiz generator, deck editor
│   │   └── ui/                 # 3D HUD overlays, GenreBoardHub, TriviaCard
│   ├── lib/
│   │   └── supabase.js         # Supabase browser client initialization
│   ├── services/
│   │   ├── quizApi.js          # Calls FastAPI quiz generator & saves decks to Supabase
│   │   └── liveRoomService.js  # Manages rooms, participants, answers, and Realtime subscriptions
│   └── App.jsx                 # Main 3D canvas, auth session state, and mode routing
├── .env                        # Frontend environment variables (gitignored)
├── package.json
└── vite.config.js
