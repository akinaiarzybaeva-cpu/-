// Транслитерация названий в адреса страниц: «Ремонт крыш» → «remont-krysh»
const translit = Object.fromEntries(
  'а:a б:b в:v г:g д:d е:e ё:e ж:zh з:z и:i й:y к:k л:l м:m н:n о:o п:p р:r с:s т:t у:u ф:f х:h ц:ts ч:ch ш:sh щ:sch ъ: ы:y ь: э:e ю:yu я:ya ң:n ө:o ү:u'
    .split(' ')
    .map((pair) => pair.split(':')),
);

export const slugify = (text) =>
  text
    .toLowerCase()
    .replace(/[а-яёңөү]/g, (ch) => translit[ch] ?? '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 70);
