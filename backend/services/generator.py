import json
import os
import random
import uuid
import httpx
from pydantic import BaseModel, Field

GROQ_API_KEY = os.getenv("GROQ_API_KEY", "").strip()
GROQ_URL = "https://api.groq.com/openai/v1/chat/completions"
GROQ_MODEL = os.getenv("GROQ_MODEL", "openai/gpt-oss-20b")

OLLAMA_URL = os.getenv("OLLAMA_URL", "http://127.0.0.1:11434/api/chat")
OLLAMA_MODEL = os.getenv("OLLAMA_MODEL", "llama3.2")


class GeneratedQuestion(BaseModel):
    prompt: str
    options: list[str] = Field(min_length=4, max_length=4)
    answerIndex: int = Field(ge=0, le=3)
    difficulty: str = "medium"
    explanation: str = ""
    sourceReference: str = ""


def build_role_system_prompt(role: str, difficulty: str) -> str:
    json_contract = (
        "Return ONLY valid JSON with a 'questions' array of objects: "
        "{prompt: string, options: [4 short strings], answerIndex: 0-3, "
        "difficulty: 'easy'|'medium'|'hard', explanation: string (1 short sentence), sourceReference: string}."
    )

    if role == "teacher":
        return (
            "You are a university assessment designer creating formal classroom exam questions strictly from the provided text. "
            f"Target difficulty: {difficulty}. Focus on analytical application, multi-concept synthesis, "
            f"and rigorous, plausible distractors. {json_contract}"
        )

    return (
        "You are an interactive study tutor creating self-practice review questions for a student strictly from the provided text. "
        f"Target difficulty: {difficulty}. Focus on foundational concept checks, cause-and-effect intuition, "
        "and worked self-test prompts with clear explanations—avoid formal exam phrasing and vary the angle of inquiry. "
        f"{json_contract}"
    )


async def generate_quiz_questions(
    chunks: list[dict],
    num_questions: int = 10,
    difficulty: str = "medium",
    role: str = "teacher",
) -> list[dict]:
    if not chunks:
        return []

    tagged_sections = [f"[{c['source']}]\n{c['text']}" for c in chunks]
    combined_material = "\n\n---\n\n".join(tagged_sections)[:6000 if GROQ_API_KEY else 3500]

    system_prompt = build_role_system_prompt(role=role, difficulty=difficulty)
    temperature = 0.3 if role == "teacher" else 0.8

    audience_label = "formal classroom assessment" if role == "teacher" else "student self-study practice"
    user_prompt = (
        f"Generate {num_questions} '{difficulty}' multiple-choice questions for {audience_label} from:\n\n"
        f"{combined_material}"
    )

    async with httpx.AsyncClient(timeout=httpx.Timeout(180.0, connect=10.0)) as client:
        if GROQ_API_KEY:
            response = await client.post(
                GROQ_URL,
                headers={
                    "Authorization": f"Bearer {GROQ_API_KEY}",
                    "Content-Type": "application/json",
                },
                json={
                    "model": GROQ_MODEL,
                    "messages": [
                        {"role": "system", "content": system_prompt},
                        {"role": "user", "content": user_prompt},
                    ],
                    "response_format": {"type": "json_object"},
                    "temperature": temperature,
                },
            )
            response.raise_for_status()
            raw_content = response.json()["choices"][0]["message"]["content"]
        else:
            response = await client.post(
                OLLAMA_URL,
                json={
                    "model": OLLAMA_MODEL,
                    "messages": [
                        {"role": "system", "content": system_prompt},
                        {"role": "user", "content": user_prompt},
                    ],
                    "format": "json",
                    "stream": False,
                    "options": {
                        "temperature": temperature,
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