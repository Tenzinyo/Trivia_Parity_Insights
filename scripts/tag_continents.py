import json
import re
from collections import Counter
from pathlib import Path

QUESTIONS_PATH = Path("src/data/questions.json")

REGION_PATTERNS = [
    # Asia
    ("asia", "south_asia", [r"\bbhutan\b", r"\bindia\b", r"\bnepal\b", r"\bbangladesh\b", r"\bsri lanka\b", r"\bpakistan\b", r"\bmaldives\b", r"\bafghanistan\b", r"\bthimphu\b", r"\bnew delhi\b", r"\bkathmandu\b", r"\bdhaka\b", r"\bhimalayas\b"],r"\bKabul\b" ,r"\bIslamabad\b", r"\bSri Jayawardenepura Kotte\b" ),
    ("asia", "southeast_asia", [r"\bthailand\b", r"\bvietnam\b", r"\bcambodia\b", r"\blaos\b", r"\bmyanmar\b", r"\bmalaysia\b", r"\bsingapore\b", r"\bindonesia\b", r"\bphilippines\b", r"\bbrunei\b", r"\btimor\b", r"\bbangkok\b", r"\bphnom penh\b", r"\bjakarta\b", r"\bmanila\b", r"\bmekong\b"]),
    ("asia", "east_asia", [r"\bchina\b", r"\bjapan\b", r"\bsouth korea\b", r"\bnorth korea\b", r"\btaiwan\b", r"\bmongolia\b", r"\bbeijing\b", r"\btokyo\b", r"\bseoul\b", r"\btaipei\b", r"\byangtze\b"]),
    ("asia", "northeast_asia", [r"\bsiberia\b", r"\bmanchuria\b", r"\bkorean peninsula\b", r"\bkuril\b", r"\bsakhalin\b", r"\bvladivostok\b"]),
    ("asia", "central_asia", [r"\bkazakhstan\b", r"\buzbekistan\b", r"\bturkmenistan\b", r"\bkyrgyzstan\b", r"\btajikistan\b", r"\bastana\b", r"\btashkent\b", r"\baral sea\b"]),
    ("asia", "west_asia", [r"\bsaudi arabia\b", r"\biran\b", r"\biraq\b", r"\bturkey\b", r"\btürkiye\b", r"\bisrael\b", r"\bjordan\b", r"\blebanon\b", r"\bsyria\b", r"\buae\b", r"\bqatar\b", r"\boman\b", r"\byemen\b", r"\bkuwait\b", r"\barmenia\b", r"\bgeorgia\b", r"\bazerbaijan\b", r"\bistanbul\b", r"\btehran\b", r"\briyadh\b"]),
    # Europe
    ("europe", "western_europe", [r"\bfrance\b", r"\bgermany\b", r"\bunited kingdom\b", r"\buk\b", r"\bengland\b", r"\bireland\b", r"\bnetherlands\b", r"\bbelgium\b", r"\bswitzerland\b", r"\baustria\b", r"\bparis\b", r"\bberlin\b", r"\blondon\b", r"\bamsterdam\b"]),
    ("europe", "northern_europe", [r"\bsweden\b", r"\bnorway\b", r"\bfinland\b", r"\bdenmark\b", r"\biceland\b", r"\bestonia\b", r"\blatvia\b", r"\blithuania\b", r"\bstockholm\b", r"\boslo\b", r"\bhelsinki\b", r"\bcopenhagen\b"]),
    ("europe", "southern_europe", [r"\bitaly\b", r"\bspain\b", r"\bportugal\b", r"\bgreece\b", r"\bcroatia\b", r"\bserbia\b", r"\brome\b", r"\bmadrid\b", r"\bathens\b", r"\blisbon\b"]),
    ("europe", "eastern_europe", [r"\bpoland\b", r"\bukraine\b", r"\bromania\b", r"\bhungary\b", r"\bczech\b", r"\bbulgaria\b", r"\brussia\b", r"\bwarsaw\b", r"\bkyiv\b", r"\bbudapest\b", r"\bprague\b"]),
    ("europe", "central_europe", [r"\bslovakia\b", r"\bslovenia\b", r"\bliechtenstein\b", r"\bbratislava\b", r"\bljubljana\b", r"\bvienna\b"]),
    # Africa
    ("africa", "north_africa", [r"\begypt\b", r"\bmorocco\b", r"\balgeria\b", r"\btunisia\b", r"\blibya\b", r"\bsudan\b", r"\bcairo\b", r"\bsahara\b", r"\bnile\b"]),
    ("africa", "west_africa", [r"\bnigeria\b", r"\bghana\b", r"\bsenegal\b", r"\bmali\b", r"\bivory coast\b", r"\blagos\b", r"\baccra\b", r"\bdakar\b"]),
    ("africa", "east_africa", [r"\bkenya\b", r"\btanzania\b", r"\bethiopia\b", r"\buganda\b", r"\brwanda\b", r"\bsomalia\b", r"\bnairobi\b", r"\baddis ababa\b", r"\bkilimanjaro\b"]),
    ("africa", "central_africa", [r"\bcongo\b", r"\bcameroon\b", r"\bgabon\b", r"\bchad\b", r"\bcentral african republic\b", r"\bkinshasa\b"]),
    ("africa", "southern_africa", [r"\bsouth africa\b", r"\bnamibia\b", r"\bbotswana\b", r"\bzimbabwe\b", r"\bzambia\b", r"\bmozambique\b", r"\bmadagascar\b", r"\bcape town\b", r"\bkalahari\b"]),
    # Americas, Oceania & Antarctica
    ("north_america", "northern_america", [r"\bunited states\b", r"\busa\b", r"\bcanada\b", r"\balaska\b", r"\bmississippi\b", r"\brockies\b", r"\bottawa\b", r"\bwashington\b"]),
    ("north_america", "central_america", [r"\bmexico\b", r"\bguatemala\b", r"\bcosta rica\b", r"\bpanama\b", r"\bhonduras\b", r"\bnicaragua\b", r"\bbelize\b", r"\bel salvador\b"]),
    ("north_america", "caribbean", [r"\bcuba\b", r"\bjamaica\b", r"\bhaiti\b", r"\bdominican republic\b", r"\bpuerto rico\b", r"\bbahamas\b", r"\bbarbados\b"]),
    ("south_america", "andean_states", [r"\bperu\b", r"\bcolombia\b", r"\becuador\b", r"\bbolivia\b", r"\bvenezuela\b", r"\bandes\b", r"\blima\b", r"\bbogota\b", r"\bquito\b"]),
    ("south_america", "southern_cone", [r"\bargentina\b", r"\bchile\b", r"\buruguay\b", r"\bparaguay\b", r"\bbuenos aires\b", r"\bsantiago\b", r"\bpatagonia\b"]),
    ("south_america", "brazil_guianas", [r"\bbrazil\b", r"\bguyana\b", r"\bsuriname\b", r"\bamazon\b", r"\bbrasilia\b", r"\brio de janeiro\b"]),
    ("australia", "australia_mainland", [r"\baustralia\b", r"\bnew zealand\b", r"\bcanberra\b", r"\bsydney\b", r"\bmelbourne\b", r"\bwellington\b", r"\boutback\b"]),
    ("australia", "melanesia", [r"\bfiji\b", r"\bpapua new guinea\b", r"\bsolomon islands\b", r"\bvanuatu\b"]),
    ("australia", "micronesia", [r"\bguam\b", r"\bpalau\b", r"\bmicronesia\b", r"\bmarshall islands\b", r"\bkiribati\b"]),
    ("australia", "polynesia", [r"\bsamoa\b", r"\btonga\b", r"\btahiti\b", r"\bhawaii\b", r"\btuvalu\b"]),
    ("antarctica", "east_antarctica", [r"\beast antarctica\b", r"\bvostok\b", r"\btransantarctic\b"]),
    ("antarctica", "west_antarctica", [r"\bwest antarctica\b", r"\bantarctic peninsula\b", r"\bross sea\b", r"\bweddell sea\b"]),
    ("antarctica", "sub_antarctic_islands", [r"\bsouth georgia\b", r"\bfalkland\b", r"\bkerguelen\b", r"\bmacquarie\b"]),
    ("antarctica", "antarctica_general", [r"\bantarctica\b", r"\bsouth pole\b", r"\bmcmurdo\b"]),
]


def detect_continent_region(text: str):
    best = (None, None)
    best_score = 0
    for continent, region, patterns in REGION_PATTERNS:
        score = sum(1 for p in patterns if re.search(p, text))
        if score > best_score:
            best_score = score
            best = (continent, region)
    return best


def main():
    questions = json.loads(QUESTIONS_PATH.read_text(encoding="utf-8"))
    counts = Counter()

    for q in questions:
        if q.get("genreId") != "geography" or q.get("subGenreId") == "rivers_seas":
            continue
        blob = f"{q.get('prompt', '')} {' '.join(q.get('options', []))}".lower()
        continent, region = detect_continent_region(blob)
        if continent:
            q["subGenreId"] = continent
            q["regionId"] = region
            counts[(continent, region)] += 1

    QUESTIONS_PATH.write_text(json.dumps(questions, indent=2, ensure_ascii=False), encoding="utf-8")
    for k, v in sorted(counts.items()):
        print(f"{k[0]} -> {k[1]}: {v} questions")


if __name__ == "__main__":
    main()