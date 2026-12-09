import json
import urllib.request
from collections import Counter
from pathlib import Path

QUESTIONS_PATH = Path("src/data/questions.json")
BACKUP_PATH = Path("src/data/questions.pre_region_gen.backup.json")
OLLAMA_URL = "http://localhost:11434/api/generate"
MODEL = "llama3.2"
TARGET_PER_REGION = 40

# All 7 continents + every sub-region in src/data/geographyRegions.js
REGIONS_TO_FILL = [
    # Asia
    ("asia", "asia_general", "General Asia (pan-Asian geography, major mountain chains, deserts, seas, and cross-regional landmarks)"),
    ("asia", "south_asia", "South Asia (India, Bhutan, Nepal, Bangladesh, Sri Lanka, Pakistan, Maldives, Afghanistan)"),
    ("asia", "southeast_asia", "Southeast Asia (Thailand, Vietnam, Cambodia, Laos, Myanmar, Malaysia, Singapore, Indonesia, Philippines, Brunei, Timor-Leste)"),
    ("asia", "east_asia", "East Asia (China, Japan, South Korea, North Korea, Taiwan, Mongolia)"),
    ("asia", "northeast_asia", "Northeast Asia (Siberia, Manchuria, Korean Peninsula, Kuril Islands, Sakhalin, Sea of Okhotsk)"),
    ("asia", "central_asia", "Central Asia (Kazakhstan, Uzbekistan, Turkmenistan, Kyrgyzstan, Tajikistan, Pamir and Tian Shan mountains)"),
    ("asia", "west_asia", "West Asia / Middle East (Saudi Arabia, Iran, Iraq, Turkey, UAE, Jordan, Oman, Yemen, Kuwait, Qatar, Armenia, Georgia, Azerbaijan)"),

    # Europe
    ("europe", "europe_general", "General Europe (pan-European geography, major transboundary rivers, mountain systems, and seas)"),
    ("europe", "western_europe", "Western Europe (France, Germany, United Kingdom, Ireland, Netherlands, Belgium, Switzerland, Austria, Luxembourg)"),
    ("europe", "northern_europe", "Northern Europe (Sweden, Norway, Finland, Denmark, Iceland, Estonia, Latvia, Lithuania)"),
    ("europe", "southern_europe", "Southern Europe (Italy, Spain, Portugal, Greece, Croatia, Serbia, Albania, Malta, Slovenia)"),
    ("europe", "eastern_europe", "Eastern Europe (Poland, Ukraine, Romania, Hungary, Czechia, Bulgaria, Belarus, Moldova, European Russia)"),
    ("europe", "central_europe", "Central Europe (Slovakia, Slovenia, Liechtenstein, Czechia, Hungary, Austria, Poland, Switzerland)"),

    # Africa
    ("africa", "africa_general", "General Africa (pan-African geography, Great Rift Valley, major basins, deserts, and straits)"),
    ("africa", "north_africa", "North Africa (Egypt, Morocco, Algeria, Tunisia, Libya, Sudan, Sahara Desert, Atlas Mountains)"),
    ("africa", "west_africa", "West Africa (Nigeria, Ghana, Senegal, Mali, Ivory Coast, Guinea, Burkina Faso, Niger, Sierra Leone)"),
    ("africa", "east_africa", "East Africa (Kenya, Tanzania, Ethiopia, Uganda, Rwanda, Somalia, Djibouti, Eritrea, Lake Victoria)"),
    ("africa", "central_africa", "Central Africa (Democratic Republic of the Congo, Republic of the Congo, Cameroon, Gabon, Chad, Central African Republic, Equatorial Guinea)"),
    ("africa", "southern_africa", "Southern Africa (South Africa, Namibia, Botswana, Zimbabwe, Zambia, Mozambique, Madagascar, Lesotho, Eswatini)"),

    # South America
    ("south_america", "south_america_general", "General South America (pan-South American geography, Amazon basin, Andes, Orinoco, and coastal features)"),
    ("south_america", "andean_states", "Andean States (Peru, Colombia, Ecuador, Bolivia, Venezuela, Lake Titicaca, Altiplano)"),
    ("south_america", "southern_cone", "Southern Cone (Argentina, Chile, Uruguay, Paraguay, Patagonia, Atacama Desert, Pampas)"),
    ("south_america", "brazil_guianas", "Brazil & The Guianas (Brazil, Guyana, Suriname, French Guiana, Pantanal, Guiana Highlands)"),

    # North America
    ("north_america", "north_america_general", "General North America (pan-North American geography, Great Lakes, Continental Divide, Gulf of Mexico, Bering Strait)"),
    ("north_america", "northern_america", "US & Canada (United States, Canada, Alaska, Rocky Mountains, Canadian Shield, Appalachian Mountains)"),
    ("north_america", "central_america", "Central America (Mexico, Guatemala, Costa Rica, Panama, Honduras, Nicaragua, Belize, El Salvador)"),
    ("north_america", "caribbean", "The Caribbean (Cuba, Jamaica, Haiti, Dominican Republic, Puerto Rico, Bahamas, Barbados, Lesser Antilles)"),

    # Antarctica
    ("antarctica", "antarctica_general", "General Antarctica (Antarctic continent, South Pole, Antarctic Treaty zones, ice shelves, Southern Ocean)"),
    ("antarctica", "east_antarctica", "East Antarctica (Greater Antarctica, Vostok Station, Wilkes Land, Queen Maud Land, Lambert Glacier)"),
    ("antarctica", "west_antarctica", "West Antarctica & Peninsula (Lesser Antarctica, Antarctic Peninsula, Ross Sea, Weddell Sea, Marie Byrd Land, Ellsworth Mountains)"),
    ("antarctica", "sub_antarctic_islands", "Sub-Antarctic Islands (South Georgia, South Sandwich Islands, Kerguelen Islands, Macquarie Island, Heard Island, Bouvet Island)"),

    # Australia & Oceania
    ("australia", "australia_general", "General Australia & Oceania (pan-Oceania geography, Coral Sea, Tasman Sea, Pacific Ring of Fire, Great Barrier Reef)"),
    ("australia", "australia_mainland", "Australia & New Zealand (Australia states/territories, Australian Outback, Murray-Darling Basin, New Zealand North and South Islands, Southern Alps)"),
    ("australia", "melanesia", "Melanesia (Fiji, Papua New Guinea, Solomon Islands, Vanuatu, New Caledonia)"),
    ("australia", "micronesia", "Micronesia (Guam, Palau, Federated States of Micronesia, Marshall Islands, Kiribati, Nauru, Northern Mariana Islands)"),
    ("australia", "polynesia", "Polynesia (Samoa, Tonga, French Polynesia / Tahiti, Hawaii, Tuvalu, Cook Islands, Easter Island / Rapa Nui)"),
]

DIFFICULTIES = ["easy", "medium", "hard", "genius"]


def _extract_dicts(obj) -> list[dict]:
    if isinstance(obj, dict):
        if "prompt" in obj and "options" in obj:
            return [obj]
        found = []
        for v in obj.values():
            found.extend(_extract_dicts(v))
        return found
    if isinstance(obj, list):
        found = []
        for elem in obj:
            found.extend(_extract_dicts(elem))
        return found
    return []


def ask_ollama(region_desc: str, difficulty: str, existing_sample: list[str]) -> list[dict]:
    avoid_clause = ""
    if existing_sample:
        avoid_clause = "\nDo NOT repeat or closely paraphrase any of these existing questions:\n- " + "\n- ".join(existing_sample[-12:])

    prompt = f"""Generate 2 unique, factually accurate multiple-choice geography trivia questions specifically about {region_desc} at '{difficulty}' difficulty.{avoid_clause}

Return ONLY a valid JSON object with a "questions" key containing an array of objects, each with:
- "prompt": string (clear trivia question)
- "options": array of exactly 4 distinct strings
- "answerIndex": integer (0, 1, 2, or 3)
- "explanation": short 1-sentence factual explanation
"""
    payload = json.dumps({
        "model": MODEL,
        "prompt": prompt,
        "stream": False,
        "format": "json",
    }).encode("utf-8")

    req = urllib.request.Request(
        OLLAMA_URL,
        data=payload,
        headers={"Content-Type": "application/json"},
    )
    with urllib.request.urlopen(req, timeout=120) as resp:
        raw = json.loads(resp.read().decode("utf-8"))["response"]

    try:
        parsed = json.loads(raw)
    except json.JSONDecodeError:
        return []

    return _extract_dicts(parsed)


def main():
    questions = json.loads(QUESTIONS_PATH.read_text(encoding="utf-8"))
    if not BACKUP_PATH.exists():
        BACKUP_PATH.write_text(json.dumps(questions, indent=2, ensure_ascii=False), encoding="utf-8")
    existing_prompts = {q.get("prompt", "").strip().lower() for q in questions}
    counts = Counter(
        (q.get("subGenreId"), q.get("regionId"))
        for q in questions
        if q.get("genreId") == "geography"
    )

    total_added = 0

    for continent, region_id, desc in REGIONS_TO_FILL:
        current = counts[(continent, region_id)]
        needed = max(0, TARGET_PER_REGION - current)
        if needed == 0:
            print(f"[SKIP] {continent} -> {region_id} already has {current} questions.")
            continue

        print(f"[FILL] {continent} -> {region_id}: {current}/{TARGET_PER_REGION} (generating {needed})...")
        region_prompts = [
            q.get("prompt", "")
            for q in questions
            if q.get("genreId") == "geography" and q.get("regionId") == region_id
        ]

        attempts = 0
        added_here = 0
        while added_here < needed and attempts < needed * 3:
            diff = DIFFICULTIES[(current + added_here) % len(DIFFICULTIES)]
            attempts += 1
            try:
                batch = ask_ollama(desc, diff, region_prompts)
            except Exception as exc:
                print(f"  ! Ollama request failed ({exc}); saving progress so far...")
                QUESTIONS_PATH.write_text(json.dumps(questions, indent=2, ensure_ascii=False), encoding="utf-8")
                return

            for item in batch:
                if added_here >= needed:
                    break
                if not isinstance(item, dict):
                    continue
                p = str(item.get("prompt", "")).strip()
                opts = item.get("options", [])
                ans_idx = item.get("answerIndex", 0)
                if (
                    not p
                    or not isinstance(opts, list)
                    or len(opts) != 4
                    or not isinstance(ans_idx, int)
                    or not (0 <= ans_idx <= 3)
                    or p.lower() in existing_prompts
                ):
                    continue

                questions.append({
                    "id": f"geo-{region_id}-{len(questions) + 1}",
                    "genreId": "geography",
                    "subGenreId": continent,
                    "regionId": region_id,
                    "difficulty": diff,
                    "prompt": p,
                    "options": [str(o).strip() for o in opts],
                    "answerIndex": ans_idx,
                    "explanation": str(item.get("explanation", "")).strip(),
                })
                existing_prompts.add(p.lower())
                region_prompts.append(p)
                added_here += 1
                total_added += 1

        QUESTIONS_PATH.write_text(json.dumps(questions, indent=2, ensure_ascii=False), encoding="utf-8")
        print(f"  -> Saved {added_here} new questions for {region_id} (now {current + added_here}).")

    print(f"\nComplete! Added {total_added} total questions across all 7 continents.")


if __name__ == "__main__":
    main()