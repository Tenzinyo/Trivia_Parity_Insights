import uuid
from typing import Optional
from dotenv import load_dotenv
from fastapi import Depends, FastAPI, File, Form, HTTPException, Request, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from services.parser import extract_chunks
from services.generator import generate_quiz_questions
from auth import require_user

load_dotenv()

app = FastAPI(title="Parity Insights AI Trivia Studio")

ALLOWED_ORIGINS = [
    "http://localhost:5173",
    "http://127.0.0.1:5173",
    "http://localhost:5175",
    "http://127.0.0.1:5175",
    "https://tenzinyo.github.io",
]

app.add_middleware(
    CORSMiddleware,
    allow_origins=ALLOWED_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.exception_handler(Exception)
async def unhandled_exception_handler(request: Request, exc: Exception):
    origin = request.headers.get("origin", "")
    headers = {}
    if origin in ALLOWED_ORIGINS:
        headers["Access-Control-Allow-Origin"] = origin
        headers["Access-Control-Allow-Credentials"] = "true"
    return JSONResponse(
        status_code=500,
        content={"detail": f"Backend error: {type(exc).__name__}: {exc}"},
        headers=headers,
    )


@app.get("/api/health")
async def health_check():
    return {"status": "ok"}


@app.post("/api/quizzes/generate")
async def create_quiz_from_content(
    title: str = Form("Untitled Classroom Quiz"),
    num_questions: int = Form(10),
    difficulty: str = Form("medium"),
    model: str = Form("llama3.2"),
    raw_text: Optional[str] = Form(None),
    file: Optional[UploadFile] = File(None),
    user: dict = Depends(require_user),
):
    if not file and not (raw_text and raw_text.strip()):
        raise HTTPException(status_code=400, detail="Upload a file or paste study text.")

    if file:
        file_bytes = await file.read()
        chunks = extract_chunks(file.filename or "upload.txt", file_bytes)
        source_name = file.filename
    else:
        chunks = extract_chunks("notes.txt", raw_text.encode("utf-8"))
        source_name = "Pasted Notes"

    if not chunks:
        raise HTTPException(status_code=422, detail="Could not extract readable text from that content.")

    role = user.get("role", "student")
    max_allowed = 25 if role == "teacher" else 15

    questions = await generate_quiz_questions(
        chunks=chunks,
        num_questions=max(1, min(num_questions, max_allowed)),
        difficulty=difficulty,
        role=role,
    )

    if not questions:
        raise HTTPException(status_code=502, detail="LLM returned no valid questions. Check API key or Ollama status.")

    return {
        "quizId": str(uuid.uuid4()),
        "title": title,
        "sourceFilename": source_name,
        "chunkCount": len(chunks),
        "audienceRole": role,
        "questions": questions,
    }