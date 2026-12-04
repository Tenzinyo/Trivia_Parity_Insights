import json
import os
import random
import uuid
import httpx
from pydantic import BaseModel, Field

GROQ_API_KEY = os.getenv("GROQ_API_KEY", "")
LLM_API_URL = (
    "https://api.groq.com/openai/v1/chat/completions"
    if GROQ_API_KEY
    else os.getenv("LLM_API_URL", "http://localhost:11434/v1/chat/completions")
)
LLM_MODEL = (
    os.getenv("LLM_MODEL", "openai/gpt-oss-20b")
    if GROQ_API_KEY
    else os.getenv("LLM_MODEL", "llama3.2")
)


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
) -> list[dict]:
    if not chunks:
        return []

    tagged_sections = [f"[{c['source']}]\n{c['text']}" for c in chunks]
    combined_material = "\n\n---\n\n".join(tagged_sections)[:12000]

    system_prompt = (
        "You are a curriculum assessment designer creating classroom trivia questions. "
        "Generate multiple-choice questions grounded STRICTLY in the provided study text. "
        "Make the 3 wrong options plausible distractors based on concepts in the text. "
        "Return ONLY valid JSON with a 'questions' key containing an array of objects with exact fields: "
        "{prompt: string, options: [4 strings], answerIndex: integer (0-3), "
        "difficulty: 'easy'|'medium'|'hard', explanation: string, sourceReference: string}."
    )

    headers = {"Content-Type": "application/json"}
    if GROQ_API_KEY:
        headers["Authorization"] = f"Bearer {GROQ_API_KEY}"

    async with httpx.AsyncClient(timeout=90.0) as client:
        response = await client.post(
            LLM_API_URL,
            headers=headers,
            json={
                "model": LLM_MODEL,
                "response_format": {"type": "json_object"},
                "temperature": 0.25,
                "messages": [
                    {"role": "system", "content": system_prompt},
                    {
                        "role": "user",
                        "content": f"Create {num_questions} '{difficulty}' questions from this material:\n\n{combined_material}",
                    },
                ],
            },
        )
        response.raise_for_status()
        raw_content = response.json()["choices"][0]["message"]["content"]
        parsed = json.loads(raw_content)

    validated = []
    for item in parsed.get("questions", [])[:num_questions]:
        try:
            q = GeneratedQuestion(**item)
            correct_text = q.options[q.answerIndex]
            shuffled = list(q.options)
            random.shuffle(shuffled)
            validated.append(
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

    return validated