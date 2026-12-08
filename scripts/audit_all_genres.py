import json
import re
from collections import Counter
from pathlib import Path

QUESTIONS_PATH = Path("src/data/questions.json")
BACKUP_PATH = Path("src/data/questions.full_audit.backup.json")

# Cross-island reclassification rules matched to src/data/genres.js IDs
CROSS_GENRE_RULES = [
    ("geography", "rivers_seas", [
        r"\briver\b", r"\blake\b", r"\bstrait\b", r"\bcanal\b", r"\bdelta\b",
        r"\btributary\b", r"\bwaterfall\b", r"\bnile\b", r"\bamazon river\b",
        r"\byangtze\b", r"\bdanube\b", r"\bmississippi river\b", r"\bbaikal\b",
        r"\blake superior\b", r"\blake victoria\b", r"\bcaspian sea\b", r"\bdead sea\b",
    ]),
    ("nature_mountains", "peaks", [
        r"\bmountain range\b", r"\bsummit\b", r"\bpeak\b", r"\beverest\b",
        r"\bk2\b", r"\bkilimanjaro\b", r"\bdenali\b", r"\bmatterhorn\b", r"\bandes\b", r"\bhimalayas\b",
    ]),
    ("nature_mountains", "wildlife", [
        r"\bspecies\b", r"\bmammal\b", r"\breptile\b", r"\bamphibian\b",
        r"\becosystem\b", r"\bhabitat\b", r"\bpredator\b", r"\bwildlife\b", r"\bbiome\b",
    ]),
    ("science_technology", "physics_chem", [
        r"\batom\b", r"\bmolecule\b", r"\belement\b", r"\bperiodic table\b",
        r"\bchemical\b", r"\bphysics\b", r"\bgravity\b", r"\bvelocity\b", r"\bthermodynamics\b",
    ]),
    ("science_technology", "space", [
        r"\bplanet\b", r"\bsolar system\b", r"\bgalaxy\b", r"\basteroid\b",
        r"\bconstellation\b", r"\bsupernova\b", r"\bexoplanet\b", r"\bnebula\b",
    ]),
    ("science_technology", "biology", [
        r"\bcell\b", r"\bdna\b", r"\bprotein\b", r"\benzyme\b", r"\bphotosynthesis\b", r"\bchromosome\b",
    ]),
    ("science_technology", "computers", [
        r"\balgorithm\b", r"\bprogramming language\b", r"\bsoftware\b", r"\bmicroprocessor\b", r"\bartificial intelligence\b",
    ]),
]

GEO_KEEP_SUBGENRES = {"capitals", "rivers_seas", "landmarks", "flags_borders"}

REGION_PATTERNS = [
    ("asia", "south_asia", [r"\bbhutan\b", r"\bindia\b", r"\bnepal\b", r"\bbangladesh\b", r"\bsri lanka\b", r"\bpakistan\b", r"\bmaldives\b", r"\bafghanistan\b", r"\bthimphu\b", r"\bnew delhi\b", r"\bkathmandu\b", r"\bdhaka\b"]),
    ("asia", "southeast_asia", [r"\bthailand\b", r"\bvietnam\b", r"\bcambodia\b", r"\blaos\b", r"\bmyanmar\b", r"\bmalaysia\b", r"\bsingapore\b", r"\bindonesia\b", r"\bphilippines\b", r"\bbrunei\b", r"\btimor\b", r"\bbangkok\b", r"\bphnom penh\b", r"\bjakarta\b", r"\bmanila\b", r"\bmekong\b"]),
    ("asia", "east_asia", [r"\bchina\b", r"\bjapan\b", r"\bsouth korea\b", r"\bnorth korea\b", r"\btaiwan\b", r"\bmongolia\b", r"\bbeijing\b", r"\btokyo\b", r"\bseoul\b", r"\btaipei\b"]),
    ("asia", "northeast_asia", [r"\bsiberia\b", r"\bmanchuria\b", r"\bkorean peninsula\b", r"\bkuril\b", r"\bsakhalin\b", r"\bvladivostok\b"]),
    ("asia", "central_asia", [r"\bkazakhstan\b", r"\buzbekistan\b", r"\bturkmenistan\b", r"\bkyrgyzstan\b", r"\btajikistan\b", r"\bastana\b", r"\btashkent\b", r"\baral sea\b"]),
    ("asia", "west_asia", [r"\bsaudi arabia\b", r"\biran\b", r"\biraq\b", r"\bturkey\b", r"\btürkiye\b", r"\bisrael\b", r"\bjordan\b", r"\blebanon\b", r"\bsyria\b", r"\buae\b", r"\bqatar\b", r"\boman\b", r"\byemen\b", r"\bkuwait\b", r"\barmenia\b", r"\bgeorgia\b", r"\bazerbaijan\b", r"\bistanbul\b", r"\btehran\b", r"\briyadh\b"]),
    ("europe", "western_europe", [r"\bfrance\b", r"\bgermany\b", r"\bunited kingdom\b", r"\buk\b", r"\bengland\b", r"\bireland\b", r"\bnetherlands\b", r"\bbelgium\b", r"\bswitzerland\b", r"\baustria\b", r"\bparis\b", r"\bberlin\b", r"\blondon\b", r"\bamsterdam\b"]),
    ("europe", "northern_europe", [r"\bsweden\b", r"\bnorway\b", r"\bfinland\b", r"\bdenmark\b", r"\biceland\b", r"\bestonia\b", r"\blatvia\b", r"\blithuania\b", r"\bstockholm\b", r"\boslo\b", r"\bhelsinki\b", r"\bcopenhagen\b"]),
    ("europe", "southern_europe", [r"\bitaly\b", r"\bspain\b", r"\bportugal\b", r"\bgreece\b", r"\bcroatia\b", r"\bserbia\b", r"\brome\b", r"\bmadrid\b", r"\bathens\b", r"\blisbon\b"]),
    ("europe", "eastern_europe", [r"\bpoland\b", r"\bukraine\b", r"\bromania\b", r"\bhungary\b", r"\bczech\b", r"\bbulgaria\b", r"\brussia\b", r"\bwarsaw\b", r"\bkyiv\b", r"\bbudapest\b", r"\bprague\b"]),
    ("europe", "central_europe", [r"\bslovakia\b", r"\bslovenia\b", r"\bliechtenstein\b", r"\bbratislava\b", r"\bljubljana\b", r"\bvienna\b"]),
    ("africa", "north_africa", [r"\begypt\b", r"\bmorocco\b", r"\balgeria\b", r"\btunisia\b", r"\blibya\b", r"\bsudan\b", r"\bcairo\b", r"\bsahara\b"]),
    ("africa", "west_africa", [r"\bnigeria\b", r"\bghana\b", r"\bsenegal\b", r"\bmali\b", r"\bivory coast\b", r"\blagos\b", r"\baccra\b", r"\bdakar\b"]),
    ("africa", "east_africa", [r"\bkenya\b", r"\btanzania\b", r"\bethiopia\b", r"\buganda\b", r"\brwanda\b", r"\bsomalia\b", r"\bnairobi\b", r"\baddis ababa\b"]),
    ("africa", "central_africa", [r"\bcongo\b", r"\bcameroon\b", r"\bgabon\b", r"\bchad\b", r"\bcentral african republic\b", r"\bkinshasa\b"]),
    ("africa", "southern_africa", [r"\bsouth africa\b", r"\bnamibia\b", r"\bbotswana\b", r"\bzimbabwe\b", r"\bzambia\b", r"\bmozambique\b", r"\bmadagascar\b", r"\bcape town\b", r"\bkalahari\b"]),
    ("north_america", "northern_america", [r"\bunited states\b", r"\busa\b", r"\bcanada\b", r"\balaska\b", r"\brockies\b", r"\bottawa\b", r"\bwashington\b"]),
    ("north_america", "central_america", [r"\bmexico\b", r"\bguatemala\b", r"\bcosta rica\b", r"\bpanama\b", r"\bhonduras\b", r"\bnicaragua\b", r"\bbelize\b", r"\bel salvador\b"]),
    ("north_america", "caribbean", [r"\bcuba\b", r"\bjamaica\b", r"\bhaiti\b", r"\bdominican republic\b", r"\bpuerto rico\b", r"\bbahamas\b", r"\bbarbados\b"]),
    ("south_america", "andean_states", [r"\bperu\b", r"\bcolombia\b", r"\becuador\b", r"\bbolivia\b", r"\bvenezuela\b", r"\blima\b", r"\bbogota\b", r"\bquito\b"]),
    ("south_america", "southern_cone", [r"\bargentina\b", r"\bchile\b", r"\buruguay\b", r"\bparaguay\b", r"\bbuenos aires\b", r"\bsantiago\b", r"\bpatagonia\b"]),
    ("south_america", "brazil_guianas", [r"\bbrazil\b", r"\bguyana\b", r"\bsuriname\b", r"\bbrasilia\b", r"\brio de janeiro\b"]),
    ("australia", "australia_mainland", [r"\baustralia\b", r"\bnew zealand\b", r"\bcanberra\b", r"\bsydney\b", r"\bmelbourne\b", r"\bwellington\b", r"\boutback\b"]),
    ("australia", "melanesia", [r"\bfiji\b", r"\bpapua new guinea\b", r"\bsolomon islands\b", r"\bvanuatu\b"]),
    ("australia", "micronesia", [r"\bguam\b", r"\bpalau\b", r"\bmicronesia\b", r"\bmarshall islands\b", r"\bkiribati\b"]),
    ("australia", "polynesia", [r"\bsamoa\b", r"\btonga\b", r"\btahiti\b", r"\bhawaii\b", r"\btuvalu\b"]),
    ("antarctica", "east_antarctica", [r"\beast antarctica\b", r"\bvostok\b", r"\btransantarctic\b"]),
    ("antarctica", "west_antarctica", [r"\bwest antarctica\b", r"\bantarctic peninsula\b", r"\bross sea\b", r"\bweddell sea\b"]),
    ("antarctica", "sub_antarctic_islands", [r"\bsouth georgia\b", r"\bfalkland\b", r"\bkerguelen\b", r"\bmacquarie\b"]),
    ("antarctica", "antarctica_general", [r"\bantarctica\b", r"\bsouth pole\b", r"\bmcmurdo\b"]),
]


def best_match(text: str, rules: list[tuple[str, str, list[str]]]):
    best = (None, None)
    best_score = 0
    for a, b, patterns in rules:
        score = sum(1 for p in patterns if re.search(p, text))
        if score > best_score:
            best_score = score
            best = (a, b)
    return best


def main():
    questions = json.loads(QUESTIONS_PATH.read_text(encoding="utf-8"))
    BACKUP_PATH.write_text(json.dumps(questions, indent=2, ensure_ascii=False), encoding="utf-8")

    summary = Counter()
    for q in questions:
        blob = f"{q.get('prompt', '')} {' '.join(q.get('options', []))}".lower()

        # 1. Reclassify cross-genre mismatches
        g, sg = best_match(blob, CROSS_GENRE_RULES)
        if g and q.get("genreId") != g:
            q["genreId"] = g
            q["subGenreId"] = sg
        elif g == "geography" and sg == "rivers_seas" and q.get("genreId") == "geography":
            q["subGenreId"] = "rivers_seas"

        # 2. Tag continent & sub-region inside geography (preserving capitals/rivers_seas/landmarks/flags_borders)
        if q.get("genreId") == "geography" and q.get("subGenreId") not in GEO_KEEP_SUBGENRES:
            continent, region = best_match(blob, REGION_PATTERNS)
            if continent:
                q["subGenreId"] = continent
                q["regionId"] = region

        summary[(q.get("genreId"), q.get("subGenreId"), q.get("regionId"))] += 1

    QUESTIONS_PATH.write_text(json.dumps(questions, indent=2, ensure_ascii=False), encoding="utf-8")

    for (g, sg, reg), count in sorted(summary.items(), key=lambda x: str(x[0])):
        print(f"  {g} / {sg} / {reg}: {count}")


if __name__ == "__main__":
    main()