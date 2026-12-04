// Topics on Watch (added 2026-12-03, Kyle: Watch "feels like there's not much content when in
// reality there is"): kinds of dish and kinds of cooking, found in video titles. Each is a
// shelf on /watch/ (src/lib/watch.ts, at build time) and a "See all" at /watch/?topic=<id>
// (src/scripts/watch-search.ts, in the browser), so both read this one list.
//
// A title matches when one of `words` is in it as a whole word (accents off, any case), and
// none of `not`. A guess from titles, like everything else on Watch: a video called "Sunday
// Dinner" says nothing, and is only found by its cook or by search. Keep the list to things
// people cook; add `season` (months, 1 to 12) for a topic that only shows part of the year.

/** @type {{ id: string, name: string, words: string[], not?: string[], season?: number[] }[]} */
export const TOPICS = [
  { id: 'dumplings', name: 'Dumplings', words: ['dumpling', 'dumplings', 'gyoza', 'wonton', 'wontons', 'momo', 'momos', 'mandu', 'pierogi', 'potsticker', 'potstickers', 'xiao long bao', 'jiaozi', 'siu mai', 'shumai', 'har gow'] },
  { id: 'noodles', name: 'Noodles', words: ['noodle', 'noodles', 'ramen', 'udon', 'soba', 'lo mein', 'chow mein', 'pho', 'pad thai', 'pad see ew', 'japchae', 'pancit', 'laksa', 'dan dan', 'yakisoba', 'naengmyeon', 'chow fun'] },
  { id: 'curry', name: 'Curries', words: ['curry', 'curries', 'masala', 'korma', 'vindaloo', 'dal', 'daal', 'dhal', 'sambar', 'rendang'] },
  { id: 'soup', name: 'Soups and stews', words: ['soup', 'soups', 'stew', 'stews', 'chowder', 'jjigae', 'sinigang', 'tom yum', 'tom kha', 'pozole', 'gumbo', 'bisque', 'congee', 'jook', 'avgolemono'] },
  { id: 'rice', name: 'Rice', words: ['rice', 'biryani', 'pilaf', 'pulao', 'risotto', 'paella', 'onigiri', 'donburi', 'bibimbap', 'arroz', 'jollof', 'kimbap', 'gimbap', 'sushi'] },
  { id: 'stir-fry', name: 'Stir-fries', words: ['stir fry', 'stir fried', 'stir-fry', 'stir-fried', 'stirfry', 'wok'] },
  { id: 'bread', name: 'Bread', words: ['bread', 'breads', 'loaf', 'focaccia', 'sourdough', 'buns', 'naan', 'paratha', 'bagel', 'bagels', 'brioche', 'challah', 'pita', 'tortillas', 'flatbread', 'milk bread', 'pandesal', 'tsoureki'], not: ['bread pudding', 'breadcrumbs', 'spring rolls', 'egg rolls', 'cinnamon rolls'] },
  { id: 'cakes', name: 'Cakes', words: ['cake', 'cakes', 'cupcake', 'cupcakes', 'cheesecake', 'chiffon', 'pound cake', 'bundt'], not: ['pancake', 'pancakes', 'rice cake', 'rice cakes', 'fish cake', 'fish cakes', 'crab cakes'] },
  { id: 'cookies', name: 'Cookies and bars', words: ['cookie', 'cookies', 'brownie', 'brownies', 'blondies', 'biscotti', 'shortbread', 'bars', 'macarons', 'snickerdoodles'] },
  { id: 'pastry', name: 'Pies and pastry', words: ['pie', 'pies', 'tart', 'tarts', 'pastry', 'pastries', 'croissant', 'croissants', 'galette', 'puff pastry', 'danish', 'baklava', 'strudel', 'turnovers', 'empanada', 'empanadas', 'spanakopita'], not: ['shepherd’s pie', "shepherd's pie", 'cottage pie', 'pot pie'] },
  { id: 'desserts', name: 'Desserts', words: ['dessert', 'desserts', 'ice cream', 'pudding', 'mochi', 'custard', 'flan', 'halo halo', 'panna cotta', 'tiramisu', 'mousse', 'sorbet', 'leche flan', 'bingsu', 'daifuku', 'kheer', 'halwa'] },
  { id: 'grill', name: 'Grilling and barbecue', words: ['grill', 'grilled', 'grilling', 'bbq', 'barbecue', 'barbeque', 'kebab', 'kebabs', 'skewers', 'yakitori', 'satay', 'souvlaki', 'galbi', 'kalbi', 'inihaw', 'tandoori', 'smoked', 'smoker'] },
  { id: 'seafood', name: 'Fish and seafood', words: ['fish', 'shrimp', 'prawn', 'prawns', 'salmon', 'crab', 'squid', 'calamari', 'clams', 'mussels', 'scallops', 'seafood', 'tuna', 'cod', 'octopus', 'lobster', 'sardines', 'mackerel', 'halibut', 'tilapia', 'snapper', 'sea bass'], not: ['fish sauce'] },
  { id: 'tofu', name: 'Tofu', words: ['tofu', 'tempeh', 'yuba'] },
  { id: 'eggs', name: 'Eggs', words: ['egg', 'eggs', 'omelette', 'omelet', 'frittata', 'tamagoyaki', 'shakshuka', 'quiche', 'gyeran'], not: ['eggplant', 'eggplants', 'egg rolls', 'egg roll'] },
  { id: 'breakfast', name: 'Breakfast', words: ['breakfast', 'brunch', 'pancake', 'pancakes', 'waffle', 'waffles', 'french toast', 'granola', 'oatmeal', 'porridge', 'crepes', 'crêpes'] },
  { id: 'street-food', name: 'Street food', words: ['street food', 'street style', 'tteokbokki', 'takoyaki', 'okonomiyaki', 'tacos', 'pani puri', 'chaat', 'vada pav', 'banh mi', 'arepas'] },
  { id: 'pickles', name: 'Pickles and ferments', words: ['kimchi', 'pickle', 'pickles', 'pickled', 'ferment', 'fermented', 'fermenting', 'kombucha', 'sauerkraut', 'achar', 'tsukemono'] },
  { id: 'sauces', name: 'Sauces and dressings', words: ['sauce recipe', 'sauces', 'dressing', 'dressings', 'chutney', 'salsa', 'pesto', 'gravy', 'chili oil', 'chili crisp', 'vinaigrette', 'aioli', 'tzatziki', 'hummus', 'dip'] },
  { id: 'basics', name: 'Skills and basics', words: ['knife', 'knife skills', 'how to cut', 'how to chop', 'how to slice', 'how to dice', 'basics', 'beginner', 'beginners', '101', 'technique', 'techniques', 'tips', 'mistakes', 'explained', 'guide', 'the science', 'everything you need to know'] },
  { id: 'quick', name: 'Quick cooking', words: ['5 minute', '5 minutes', '5-minute', '10 minute', '10 minutes', '10-minute', '15 minute', '15 minutes', '15-minute', '20 minute', '20 minutes', '20-minute', '30 minute', '30 minutes', '30-minute', 'quick', 'weeknight', 'one pot', 'one-pot', 'one pan', 'sheet pan'] },
  { id: 'holiday', name: 'For the holidays', words: ['christmas', 'holiday', 'holidays', 'thanksgiving', 'gingerbread', 'new year', 'noche buena', 'hanukkah', 'latkes', 'eggnog', 'yule', 'stollen', 'panettone', 'fruitcake', 'turkey'], season: [11, 12] },
];

/** Lower case, accents off, curly quotes made straight, so titles and words compare. */
export function plain(text = '') {
  return String(text)
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[’‘]/g, "'")
    .toLowerCase();
}

const escape = (w) => w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
// One pattern per topic, each word whole ("pie" isn't "piece"). Built once; the words are
// plain strings, so the patterns hold no repeats that could stall.
const compiled = new Map(
  TOPICS.map((t) => [
    t.id,
    {
      yes: new RegExp(`(^|[^\\p{L}\\p{N}])(${t.words.map((w) => escape(plain(w))).join('|')})(?=$|[^\\p{L}\\p{N}])`, 'u'),
      no: t.not?.length ? new RegExp(`(^|[^\\p{L}\\p{N}])(${t.not.map((w) => escape(plain(w))).join('|')})(?=$|[^\\p{L}\\p{N}])`, 'u') : null,
    },
  ]),
);

/** Whether a video's title is about this topic. */
export function inTopic(id, title) {
  const c = compiled.get(id);
  if (!c) return false;
  const t = plain(title);
  return c.yes.test(t) && !(c.no && c.no.test(t));
}

/** The topics a video's title is about. */
export const topicsOf = (title) => TOPICS.filter((t) => inTopic(t.id, title)).map((t) => t.id);

/** Whether a topic is in season for a date ("2026-12-03"); topics with no season always are. */
export function inSeason(topic, date) {
  if (!topic.season) return true;
  const m = Number(String(date).slice(5, 7));
  return topic.season.includes(m);
}
