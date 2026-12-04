import json
import os
import random
import uuid
import httpx
from pydantic import BaseModel, Field

OLLAMA_URL = os.getenv("OLLAMA_URL", "http://127.0.0.1:11434/api/chat")
DEFAULT_MODEL = os.getenv("OLLAMA_MODEL", "llama3.2")


class GeneratedQuestion(BaseModel):
    prompt: str
    options: list[str] = Field(min_length=4, max_length=4)
    answerIndex: int = Field(ge=0, le=3)
    difficulty: str = "medium"
    explanation: str = ""
    sourceReference: str = ""


async def generate_quiz_questions(
    chunks: list[dict],
    num_questions: int = 10,
    difficulty: str = "medium",
    model: str = DEFAULT_MODEL,
) -> list[dict]:
    if not chunks:
        return []

    tagged_sections = [f"[{c['source']}]\n{c['text']}" for c in chunks]
    combined_material = "\n\n---\n\n".join(tagged_sections)[:3500]

    system_prompt = (
        "You create concise classroom multiple-choice questions strictly from the provided text. "
        "Return ONLY valid JSON with a 'questions' array of objects: "
        "{prompt: string, options: [4 short strings], answerIndex: 0-3, "
        "difficulty: 'easy'|'medium'|'hard', explanation: string (1 short sentence), sourceReference: string}."
    )

    user_prompt = (
        f"Generate {num_questions} '{difficulty}' multiple-choice questions from:\n\n"
        f"{combined_material}"
    )
    print(f"[Generator] Sending {len(combined_material)} chars to {model} for {num_questions} questions...")
    
    async with httpx.AsyncClient(timeout=httpx.Timeout(180.0, connect=10.0)) as client:
        response = await client.post(
            OLLAMA_URL,
            json={
                "model": model,
                "messages": [
                    {"role": "system", "content": system_prompt},
                    {"role": "user", "content": user_prompt},
                ],
                "format": "json",
                "stream": False,
                "options": {
                    "temperature": 0.3,
                    "num_ctx": 4096,
                    "num_predict": 1400,
                },
            },
        )
        response.raise_for_status()
        raw_content = response.json()["message"]["content"]
        parsed = json.loads(raw_content)

    validated_questions = []
    for item in parsed.get("questions", [])[:num_questions]:
        try:
            q = GeneratedQuestion(**item)
            correct_text = q.options[q.answerIndex]
            shuffled = list(q.options)
            random.shuffle(shuffled)

            validated_questions.append(
                {
                    "id": str(uuid.uuid4()),
                    "prompt": q.prompt,
                    "options": shuffled,
                    "answerIndex": shuffled.index(correct_text),
                    "difficulty": q.difficulty,
                    "explanation": q.explanation,
                    "sourceReference": q.sourceReference,
                }
            )
        except Exception:
            continue

    return validated_questions