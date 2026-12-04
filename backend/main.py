import uuid
from typing import Optional
from fastapi import FastAPI, File, Form, HTTPException, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from services.parser import extract_chunks
from services.generator import generate_quiz_questions
from fastapi import Depends, FastAPI, File, Form, HTTPException, UploadFile
from auth import require_teacher

app = FastAPI(title="Parity Insights AI Trivia Studio")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://127.0.0.1:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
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
    teacher: dict = Depends(require_teacher),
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

    questions = await generate_quiz_questions(
        chunks=chunks,
        num_questions=max(1, min(num_questions, 25)),
        difficulty=difficulty,
        model=model,
    )

    if not questions:
        raise HTTPException(status_code=502, detail="Ollama returned no valid questions. Check that Ollama is running.")

    return {
        "quizId": str(uuid.uuid4()),
        "title": title,
        "sourceFilename": source_name,
        "chunkCount": len(chunks),
        "questions": questions,
    }