/** Shop sections, in the order the household walks round Asda. */
export const AISLES = [
  { id: 'fruit', label: 'Fruit' },
  { id: 'veg', label: 'Veg & salad' },
  { id: 'herbs', label: 'Fresh herbs, garlic & chilli' },
  { id: 'meat', label: 'Raw meat & fish' },
  { id: 'deli', label: 'Deli & cooked meats' },
  { id: 'chilled', label: 'Dairy, eggs & chilled' },
  { id: 'bakery', label: 'Bakery & wraps' },
  { id: 'tins', label: 'Tins & jars' },
  { id: 'grains', label: 'Pasta, rice & noodles' },
  { id: 'world', label: 'World foods' },
  { id: 'sauces', label: 'Sauces & condiments' },
  { id: 'spices', label: 'Oils, spices, flour & stock' },
  { id: 'baking', label: 'Nuts, dried fruit & sugar' },
  { id: 'frozen', label: 'Frozen' },
  { id: 'alcohol', label: 'Wine & spirits' },
  { id: 'other', label: 'Everything else' },
] as const

export type AisleId = (typeof AISLES)[number]['id']

/** Every ingredient in the book, by section. A test checks none is missing. */
const ITEMS: Record<Exclude<AisleId, 'other'>, string> = {
  veg: `Asparagus | Avocado | Baby potatoes | Baby spinach | Beansprouts | Carrot |
    Celery sticks | Cherry tomatoes | Chestnut mushrooms | Chinese leaf cabbage |
    Cucumber | Green beans | Green pepper | Iceberg lettuce | Little gem lettuce |
    Mushrooms | Onion | Pak choi | Plum tomatoes | Potatoes | Red onion | Red pepper |
    Salad leaves | Shallots | Shiitake mushrooms | Spring onions | Tenderstem broccoli |
    Tomatillos or green tomatoes | Tomatoes`,
  fruit: 'Lemon | Lime | Orange | Pear | Pomegranate seeds',
  herbs: `Curry leaves | Fresh basil | Fresh chives | Fresh coriander | Fresh ginger |
    Fresh mint | Fresh parsley | Fresh rosemary | Fresh thyme | Galangal or ginger |
    Garlic | Green chilli | Jalapeño | Lemongrass stalks | Lime leaves | Red chilli |
    Rosemary sprigs | Sage sprigs | Scotch bonnet chilli | Thyme sprigs`,
  bakery: `Chapati | Corn tortillas | Crusty bread | Flatbreads | Large wraps | Naan |
    Small flour tortillas`,
  meat: `Beef stir-fry strips | Chicken breast | Chicken legs, bone-in |
    Chicken thighs, bone-in | Chicken thighs, boneless |
    Lamb neck fillet | Lean beef mince (5% fat) | Lean lamb mince (10% fat) |
    Lean pork mince (5% fat) | Pork loin | Pork sausages |
    Pork shoulder, boneless | Raw king prawns | Salmon fillets | Smoked bacon rashers |
    Thin-cut beef steak | White fish fillets`,
  deli: 'Chorizo | Coleslaw | Cooked chicken | Pancetta | Prosciutto',
  chilled: `Cheddar | Double cream | Egg fried rice (ready-made) | Eggs | Feta |
    Firm tofu | Fresh gnocchi | Fresh lasagne sheets | Garlic bread | Greek yoghurt |
    Light cream cheese | Milk | Mozzarella | Natural yoghurt | Orange juice | Parmesan |
    Semi-skimmed milk | Silken tofu | Single cream | Soured cream | Unsalted butter`,
  tins: `Black beans | Chargrilled aubergines (jar), drained | Chickpeas | Chopped tomatoes |
    Coconut milk | Green chillies (jar) | Kidney beans | Kidney beans in chilli sauce |
    Passata | Pickled jalapeños | Sun-dried tomatoes, drained | Sweetcorn |
    Tikka masala sauce (450g jar) | Tomato purée | White lasagne sauce (jar)`,
  grains: `Basmati rice (dry) | Couscous (dry) | Dried lasagne sheets | Egg noodles (dry) |
    Flat rice noodles (dry) | Giant couscous (dry) | Glass noodles (dry) |
    Jasmine rice (dry) | Long grain rice (dry) | Orzo (dry) | Pasta (dry) | Penne (dry) |
    Quinoa (dry) | Ramen noodles (dry) | Red lentils (dry) | Small pasta (dry) |
    Spaghetti (dry) | Sweet potato glass noodles | Tagliatelle (dry) | Udon noodles (dry)`,
  world: `Balti curry paste | Chilli oil | Chipotle paste | Crispy onions |
    Dashi or light stock (no added salt) | Doubanjiang (chilli bean paste) | Fish sauce |
    Ghee | Gochujang | Harissa paste | Hoisin sauce | Japanese curry roux |
    Kecap manis (sweet soy sauce) | Kimchi | Kimchi juice | Korean BBQ spice sachets |
    Korma paste | Mexican taco spice sachets | Mirin | Oyster sauce | Panang curry paste |
    Pickled mustard greens | Preserved lemon skin | Ranch seasoning mix | Red miso |
    Rice vinegar | Rose harissa paste | Shaoxing rice wine | Tamarind paste |
    Thai chilli paste (nam prik pao) | Thai red curry paste | Thai yellow curry paste |
    Toasted rice powder | White miso`,
  sauces: `American mustard | Cider vinegar | Dijon mustard | Ketchup | Lemon juice |
    Lime juice | Mango chutney | Mayonnaise | Mustard | Peanut butter | Red wine vinegar |
    Salsa | Sriracha sauce | Sweet chilli sauce | Wholegrain mustard | Worcestershire sauce`,
  spices: `Bay leaves | Beef stock (no added salt) | Beef stock cube (no added salt) |
    Black mustard seeds | Black pepper | Cajun seasoning | Cardamom pods | Cayenne pepper |
    Chicken stock (no added salt) | Chicken stock cube (no added salt) |
    Chicken stock powder (no added salt) | Chilli flakes | Chinese five spice |
    Chipotle chilli powder | Cinnamon stick | Coconut oil | Cornflour | Cumin seeds |
    Curry powder | Dark soy sauce | Dried Italian herbs | Dried marjoram | Dried oregano |
    Dried red chillies | Dried sage | Dried thyme | Garam masala | Garlic powder |
    Ground allspice | Ground cardamom | Ground cinnamon | Ground cloves | Ground coriander |
    Ground cumin | Ground ginger | Ground nutmeg | Ground turmeric | Hot chilli powder |
    Lemon pepper seasoning | Low-salt soy sauce | Mild chilli powder | Oil spray | Olive oil |
    Onion powder | Paprika | Peppercorns | Peri peri seasoning | Plain flour | Salt |
    Sesame oil | Smoked paprika | Soy sauce | Star anise | Sumac | Sunflower oil |
    Taco seasoning | Vegetable oil | Vegetable oil (for frying) |
    Vegetable stock (no added salt) | Vegetable stock cube (no added salt) | White pepper |
    Whole cloves | Za'atar`,
  baking: `Black treacle | Brown sugar | Desiccated coconut | Dried apricots |
    Dried breadcrumbs | Flaked almonds | Ground almonds | Honey | Panko breadcrumbs |
    Pine nuts | Pistachios | Raisins | Roasted peanuts (unsalted) | Sesame seeds | Sugar`,
  frozen: 'Frozen edamame beans | Frozen peas',
  alcohol: 'Dry white wine | Red wine | Sake',
}

const AISLE_OF = new Map<string, AisleId>()
for (const [aisle, names] of Object.entries(ITEMS)) {
  for (const name of names.split('|')) {
    AISLE_OF.set(name.trim().replace(/\s+/g, ' ').toLowerCase(), aisle as AisleId)
  }
}

/** Meat swaps rename the meat ("Lean turkey mince"), so those match by cut. */
const SWAPPED_MEAT = /\b(mince|strips)\b/i

export function aisleFor(name: string): AisleId {
  const known = AISLE_OF.get(name.trim().toLowerCase())
  return known ?? (SWAPPED_MEAT.test(name) ? 'meat' : 'other')
}

/** Usually at home already (oils, spices, flour, soy, stock): check, then buy. */
export function isCupboardItem(name: string): boolean {
  return aisleFor(name) === 'spices'
}
