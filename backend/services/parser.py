import io
from pypdf import PdfReader
from pptx import Presentation
from docx import Document


def extract_chunks(filename: str, raw_bytes: bytes) -> list[dict]:
    ext = filename.lower().rsplit(".", 1)[-1] if "." in filename else ""
    chunks: list[dict] = []

    if ext == "pdf":
        reader = PdfReader(io.BytesIO(raw_bytes))
        for idx, page in enumerate(reader.pages, start=1):
            text = (page.extract_text() or "").strip()
            if len(text) >= 40:
                chunks.append({"source": f"Page {idx}", "text": text})

    elif ext == "pptx":
        prs = Presentation(io.BytesIO(raw_bytes))
        for idx, slide in enumerate(prs.slides, start=1):
            parts = []
            for shape in slide.shapes:
                if shape.has_text_frame:
                    parts.append(shape.text_frame.text.strip())
            if slide.has_notes_slide and slide.notes_slide.notes_text_frame:
                notes = slide.notes_slide.notes_text_frame.text.strip()
                if notes:
                    parts.append(f"Notes: {notes}")
            text = "\n".join(p for p in parts if p)
            if len(text) >= 40:
                chunks.append({"source": f"Slide {idx}", "text": text})

    elif ext == "docx":
        doc = Document(io.BytesIO(raw_bytes))
        paragraphs = [p.text.strip() for p in doc.paragraphs if p.text.strip()]
        chunks.extend(_chunk_plain_text("\n".join(paragraphs)))

    else:
        # Fallback for .txt, .md, or pasted notes
        text = raw_bytes.decode("utf-8", errors="ignore").strip()
        chunks.extend(_chunk_plain_text(text))

    return chunks


def _chunk_plain_text(text: str, words_per_chunk: int = 400) -> list[dict]:
    words = text.split()
    chunks = []
    for i in range(0, len(words), words_per_chunk):
        segment = " ".join(words[i : i + words_per_chunk]).strip()
        if len(segment) >= 40:
            chunks.append({"source": f"Section {len(chunks) + 1}", "text": segment})
    return chunks