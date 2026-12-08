import json
import re
from collections import Counter
from pathlib import Path

QUESTIONS_PATH = Path("src/data/questions.json")
BACKUP_PATH = Path("src/data/questions.backup.json")

# Adjust these IDs to match the exact `id` and `subGenreId` values in src/data/genres.js
CLASSIFICATION_RULES = [
    # World Geography -> Rivers & Lakes
    {
        "genreId": "world-geography",
        "subGenreId": "rivers-lakes",
        "keywords": [
            r"\briver\b", r"\blake\b", r"\bsea\b", r"\bocean\b", r"\bstrait\b",
            r"\bcanal\b", r"\bdelta\b", r"\btributary\b", r"\bwaterfall\b",
            r"\bnile\b", r"\bamazon\b", r"\byangtze\b", r"\bdanube\b", r"\bmississippi\b",
            r"\bbaikal\b", r"\bsuperior\b", r"\bvictoria\b", r"\bcaspian\b", r"\bdead sea\b",
        ],
    },
    # World Geography -> Continents & Regions
    {
        "genreId": "world-geography",
        "subGenreId": "continents-regions",
        "keywords": [
            r"\bcontinent\b", r"\bcapital\b", r"\bcountry\b", r"\bcountries\b",
            r"\bborder\b", r"\bpeninsula\b", r"\barchipelago\b", r"\bhemisphere\b",
            r"\bdesert\b", r"\bmountain range\b", r"\bplateau\b", r"\bregion\b",
            r"\beurope\b", r"\basia\b", r"\bafrica\b", r"\bsouth america\b", r"\bnorth america\b",
            r"\boceania\b", r"\bantarctica\b", r"\bsahara\b", r"\bhimalayas\b", r"\bandes\b",
        ],
    },
    # Nature & Wildlife (keep biology/ecosystems/animals out of World Geography)
    {
        "genreId": "nature",
        "subGenreId": None,
        "keywords": [
            r"\bspecies\b", r"\bmammal\b", r"\breptile\b", r"\bamphibian\b", r"\bbird\b",
            r"\bplant\b", r"\btree\b", r"\bforest\b", r"\bbiome\b", r"\becosystem\b",
            r"\bhabitat\b", r"\bpredator\b", r"\bphotosynthesis\b", r"\bwildlife\b",
        ],
    },
    # Science & Technology
    {
        "genreId": "science",
        "subGenreId": None,
        "keywords": [
            r"\batom\b", r"\bmolecule\b", r"\belement\b", r"\bperiodic table\b",
            r"\bchemical\b", r"\bphysics\b", r"\bgravity\b", r"\bvelocity\b", r"\benergy\b",
            r"\bplanet\b", r"\bsolar system\b", r"\bgalaxy\b", r"\bcell\b", r"\bdna\b",
            r"\bprotein\b", r"\benzyme\b", r"\balgorithm\b", r"\bcomputer\b", r"\bsoftware\b",
        ],
    },
]


def classify_question(q: dict) -> tuple[str | None, str | None]:
    text = f"{q.get('prompt', '')} {' '.join(q.get('options', []))}".lower()
    best_match = (None, None)
    best_hits = 0

    for rule in CLASSIFICATION_RULES:
        hits = sum(1 for pat in rule["keywords"] if re.search(pat, text))
        if hits > best_hits:
            best_hits = hits
            best_match = (rule["genreId"], rule["subGenreId"])

    return best_match if best_hits > 0 else (None, None)


def main():
    questions = json.loads(QUESTIONS_PATH.read_text(encoding="utf-8"))
    BACKUP_PATH.write_text(json.dumps(questions, indent=2, ensure_ascii=False), encoding="utf-8")

    moved = 0
    subgenre_fixed = 0
    genre_counts = Counter()

    for q in questions:
        inferred_genre, inferred_sub = classify_question(q)

        # Fix cross-genre mismatches (e.g., Science questions sitting inside Geography or History)
        if inferred_genre and q.get("genreId") != inferred_genre:
            print(f"[GENRE FIX] {q.get('genreId')} -> {inferred_genre} | {q.get('prompt')[:75]}")
            q["genreId"] = inferred_genre
            if inferred_sub:
                q["subGenreId"] = inferred_sub
            moved += 1

        # Fix sub-genre mismatches inside the same genre (e.g., Rivers/Lakes inside Continents/Regions)
        elif inferred_sub and q.get("subGenreId") != inferred_sub:
            print(f"[SUBGENRE FIX] {q.get('subGenreId')} -> {inferred_sub} | {q.get('prompt')[:75]}")
            q["subGenreId"] = inferred_sub
            subgenre_fixed += 1

        genre_counts[(q.get("genreId"), q.get("subGenreId"))] += 1

    QUESTIONS_PATH.write_text(json.dumps(questions, indent=2, ensure_ascii=False), encoding="utf-8")

    print("\n--- Summary ---")
    print(f"Backup saved to: {BACKUP_PATH}")
    print(f"Cross-genre fixes: {moved} | Sub-genre fixes: {subgenre_fixed}")
    for (g, sg), count in sorted(genre_counts.items(), key=lambda x: str(x[0])):
        print(f"  {g} / {sg}: {count} questions")


if __name__ == "__main__":
    main()