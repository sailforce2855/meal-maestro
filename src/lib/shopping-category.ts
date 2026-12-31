import { getProductKey } from "@/lib/shopping-merge";

/** Categories of the shopping list, in the order of the shop. */
export const SHOPPING_CATEGORIES = [
  "vegetables",
  "fruit",
  "meat",
  "fish",
  "coldCuts",
  "cheese",
  "dairy",
  "bakery",
  "glutenFree",
  "snacks",
  "pasta",
  "asian",
  "soups",
  "sweets",
  "breakfast",
  "bars",
  "frozen",
  "coffee",
  "softDrinks",
  "alcohol",
  "other",
] as const;

export type ShoppingCategory = (typeof SHOPPING_CATEGORIES)[number];

export function isShoppingCategory(value: string): value is ShoppingCategory {
  return (SHOPPING_CATEGORIES as readonly string[]).includes(value);
}

/** Categories the user chose, by product key. */
export type CategoryChoices = Record<string, ShoppingCategory>;

/**
 * Dutch words that tell where a product is found. The longest word in a name
 * wins ("kokosmelk" over "melk"), and first of all a word that ends with it:
 * "tomatensoep" is soup. Words of up to three letters must stand alone.
 */
const KEYWORDS: Partial<Record<ShoppingCategory, string>> = {
  vegetables:
    "ui uien uitjes bosui sjalot knoflook wortel wortelen wortels bospeen prei " +
    "selderij bleekselderij knolselderij pastinaak biet bieten bietjes radijs " +
    "aardappel aardappels aardappelen krieltjes pompoen broccoli bloemkool kool spitskool boerenkool " +
    "spruitjes paksoi witlof venkel spinazie andijvie rucola sla veldsla " +
    "komkommer tomaat tomaten tomaatjes paprika puntpaprika rode_peper groene_peper chilipeper aubergine " +
    "courgette asperge champignon paddenstoel paddenstoelen shiitake shitake " +
    "oesterzwam sperziebonen snijbonen peultjes sugarsnaps doperwten taugé mais " +
    "artisjok artisjokken avocado gember taro cress tuinkers peterselie munt " +
    "bladpeterselie basilicum koriander dille bieslook dragon tijm rozemarijn " +
    "salie salieblaadjes kervel eetbare_bloemen spaanse_peper jalapeno jalepeno " +
    "zilveruitjes muntblaadjes mosterdcress bonen winterpeen waspeen",
  fruit:
    "appel appels peer peren banaan bananen citroen limoen sinaasappel " +
    "mandarijn grapefruit mango kiwi ananas meloen druif druiven aardbei " +
    "framboos frambozen braam bramen bosbes bosbessen bessen bosvruchten kers " +
    "kersen pruim pruimen perzik nectarine abrikoos abrikozen vijg vijgen " +
    "granaatappel passievrucht citroensap limoensap citroenrasp limoenrasp " +
    "verse_sap fruit",
  meat:
    "vlees gehakt kip kipfilet kippen kippenbouten kippendij biefstuk " +
    "ossenhaas riblappen runderlappen sukade entrecote varkenshaas " +
    "varkensfilet speklap lam lams lamsvlees konijn konijnenvlees parelhoen " +
    "eend eendenborst kalkoen kalfs wild worst braadworst hamburger spareribs " +
    "shoarma",
  fish:
    "vis zalm zalmfilet tonijn kabeljauw schol tong zeebaars dorade forel haring " +
    "makreel garnaal garnalen gamba mosselen inktvis krab kreeft rivierkreeft " +
    "coquille coquilles jakobsschelp jakobsschelpen oester zwaardvis surimi",
  coldCuts:
    "ham spek ontbijtspek bacon pancetta salami salamiworst chorizo prosciutto " +
    "carpaccio rookvlees filet_americain pate paté leverworst mortadella " +
    "vleeswaren",
  cheese:
    "kaas feta mozzarella parmezaan parmezaanse parmigiano grana padano " +
    "taleggio ricotta mascarpone monchou roomkaas geitenkaas brie camembert " +
    "gorgonzola roquefort halloumi burrata pecorino philadelphia cheddar " +
    "gruyère",
  dairy:
    "melk karnemelk boter roomboter margarine room slagroom kookroom kwark " +
    "yoghurt yoghurtdrank vla vanillevla ei eieren scharreleieren eiwit eiwitten eidooier " +
    "eidooiers crème_fraîche creme_fraiche zure_room skyr",
  bakery:
    "brood boterham boterhammen stokbrood bolletjes croissant bagel wraps " +
    "tortilla beschuit bloem tarwebloem broodmeel havermeel rijstmeel " +
    "amandelmeel meel gist bakpoeder baking_soda suiker kristalsuiker " +
    "poedersuiker basterdsuiker bloesemsuiker geleisuiker vanillesuiker " +
    "maizena maïzena gelatine glucose vanille amandelextract biscuitdeeg " +
    "bladerdeeg deeg taart klopfix psyllium cacao cacaopoeder nougatine " +
    "vlaaifruit vlaai_fruit bladgoud blini kikkererwtenwafels pannenkoekenmix maanzaad",
  snacks:
    "chips borrelnoot borrelnootjes noot noten nootjes cashew amandel amandelen " +
    "pinda pinda's pistache walnoot pijnboompitten olijven toast toastjes " +
    "cracker crackers popcorn hummus",
  pasta:
    "pasta spaghetti penne macaroni tagliatelle fusilli lasagne lasagnebladen " +
    "gnocchi ravioli tortelli tortellini pastadeeg pastabloem rijst risotto " +
    "risottorijst quinoa couscous bulgur polenta taco tacos",
  asian:
    "sojasaus ketjap ponzu mirin sushi sushirijst sushiazijn rijstazijn " +
    "rijst(sushi)azijn wasabi miso misopasta nori zeewier konbu bonito " +
    "bonitovlokken dashi dahsi dahsi_poeder sushi_azijn kokosmelk kokoscream kokos_cream kokosroom " +
    "currypasta sambal kroepoek noedels mie mihoen udon ramen sesamolie " +
    "sesamzaadjes sesamzaad vissaus oestersaus hoisin tofu tempeh pandanblad " +
    "pandan kleefrijst citroengras tahoe betelblad betelbladeren",
  soups:
    "soep bouillon fond wildfond saus tomatensaus tomatenpuree pasata passata " +
    "ketchup mayonaise mosterd dijonmosterd mostarda azijn wijnazijn " +
    "appelazijn balsamicoazijn olie olijfolie zonnebloemolie truffelolie zout peper " +
    "zwarte_peper witte_peper peper_en_zout zout_en_peper zout/peper " +
    "peper,_zout peper_zwart cayennepeper kruiden italiaanse_kruiden " +
    "paprikapoeder chilivlokken kaneel komijn komijnzaad komijnpoeder " +
    "korianderpoeder koriander_gemalen kurkuma nootmuskaat oregano laurier " +
    "laurierblaadjes saffraan venkelzaad kruidnagel curry kerrie harissa " +
    "rozenharissa pesto kappertjes ansjovis anjovis kikkererwten linzen " +
    "kidneybonen bruine_bonen witte_bonen roze_bonen augurk geroosterde_paprika " +
    "geroosterde_rode_paprika tabasco steranijs gemberpoeder peperbessen",
  sweets:
    "koek koekjes chocolade chocoladelint chocola snoep drop bonbon marsepein " +
    "speculaas speculaasjes amaretti stroopwafel lange_vingers oaties macarons",
  breakfast:
    "havermout muesli cruesli granola cornflakes jam honing pindakaas " +
    "hagelslag stroop siroop gembersiroop appelstroop lemoncurd chocopasta " +
    "kokossnippers havervlokken",
  bars: "rozijnen dadel dadels medjouldadels mueslireep fruitreep rijstwafel",
  frozen: "diepvries ijs roomijs ijsblokjes vissticks frites patat",
  coffee: "koffie espresso cappuccino thee",
  softDrinks:
    "water bronwater cola frisdrank limonade tonic sinas appelsap " +
    "sinaasappelsap vruchtensap",
  alcohol:
    "wijn kookwijn bier champagne prosecco cava rum wodka gin whisky cognac " +
    "likeur koffielikeur limoncello pernod pastis port sherry marsala vermout " +
    "aperol campari cointreau calvados sake",
};

/** Products that shops also sell gluten free, on a shelf of their own. */
const GLUTEN_FREE_SHELF = new Set<ShoppingCategory>([
  "bakery",
  "pasta",
  "sweets",
  "breakfast",
  "other",
]);

const WORDS = Object.entries(KEYWORDS).flatMap(([category, words]) =>
  words.split(" ").map((word) => ({
    word: word.replaceAll("_", " "),
    category: category as ShoppingCategory,
  }))
);

/** How well a word fits, or 0. The end of a Dutch word tells what it is. */
function scoreWord(text: string, word: string): number {
  let score = 0;
  for (let at = text.indexOf(word); at >= 0; at = text.indexOf(word, at + 1)) {
    const startsWord = !/[\p{L}']/u.test(text[at - 1] ?? " ");
    const endsWord = !/[\p{L}']/u.test(text[at + word.length] ?? " ");
    if (word.length <= 3 && !(startsWord && endsWord)) continue;
    if (word.length === 4 && !endsWord) continue;
    // The position only decides between words of equal length
    score = (endsWord ? 1000 : 0) + word.length + at / 1000;
  }
  return score;
}

function matchCategory(text: string): ShoppingCategory {
  let best = { score: 0, category: "other" as ShoppingCategory };
  for (const { word, category } of WORDS) {
    const score = scoreWord(text, word);
    if (score > best.score) best = { score, category };
  }
  return best.category;
}

/** The category that fits the name best. */
export function guessShoppingCategory(
  name: string,
  notes?: string | null
): ShoppingCategory {
  const full = `${name} ${notes ?? ""}`.toLowerCase();
  if (/diepvries/.test(full)) return "frozen";

  const category = matchCategory(getProductKey(name));
  const isGlutenFree = /glutenvrij|\bgv\b|\bschar\b|\bschär(?=\s|$)/.test(full);
  return isGlutenFree && GLUTEN_FREE_SHELF.has(category)
    ? "glutenFree"
    : category;
}

/** The user's own choice for this product, or else the best guess. */
export function getShoppingCategory(
  item: { name: string; notes?: string | null },
  choices: CategoryChoices = {}
): ShoppingCategory {
  return (
    choices[getProductKey(item.name)] ??
    guessShoppingCategory(item.name, item.notes)
  );
}
