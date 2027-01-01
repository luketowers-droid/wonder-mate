export interface PixelArtSpec {
  grid: string[];
  palette: Record<string, string>;
  scale?: number;
}

// Shared retro 16-bit Aussie color shorthand
const BASE_PALETTE: Record<string, string> = {
  '.': 'transparent',
  K: '#14121d', // Deep outline black
  W: '#f8fafc', // Crisp white
  S: '#f7c59f', // Warm skin
  s: '#d99970', // Shaded skin
  G: '#15803d', // Aussie green
  g: '#0f5132', // Dark Aussie green
  Y: '#facc15', // Aussie gold
  y: '#ca8a04', // Dark gold
  B: '#2563eb', // Royal blue
  b: '#1d4ed8', // Deep blue
  C: '#38bdf8', // Sky / Heeler light blue
  c: '#0284c7', // Heeler mid blue
  R: '#ef4444', // Bright red
  r: '#b91c1c', // Dark red
  O: '#f97316', // Ochre / orange
  o: '#c2410c', // Deep rust orange
  H: '#92400e', // Akubra / bark brown
  h: '#6b2f0a', // Dark brown
  T: '#d6b98c', // Khaki / sand
  t: '#a6895b', // Dark khaki
  P: '#a855f7', // Purple / jacaranda / bunyip
  p: '#6b21a8', // Dark purple
  M: '#64748b', // Steel / slate grey
  m: '#334155', // Dark slate
  L: '#84cc16', // Lime green
  l: '#4d7c0f', // Olive green
  E: '#22d3ee', // Cyan electric glow
  D: '#fef08a', // Cream / pale yellow
  N: '#f472b6', // Pink
};

export function pal(overrides: Record<string, string> = {}): Record<string, string> {
  return { ...BASE_PALETTE, ...overrides };
}

// ---------- HEROES: JACKO & MATILDA (14x16 @ scale 2 = 28x32) ----------

function makeHeroGrid(
  hatType: 'cork' | 'akubra',
  hairChar: string,
  pose: 'idle' | 'run0' | 'run1' | 'jump' | 'throw' | 'surf' | 'hurt',
): string[] {
  const h = hairChar;
  const hatTop =
    hatType === 'cork'
      ? ['....KKKKKK....', '...KHHHHHHK...', '..KHHHHHHHHK..', '.KYYYYYYYYYYK.', '.K.h.KSSK.h.K.']
      : ['....KKKKKK....', '...KTTTTTTK...', '..KTTTTTTTTK..', '.KRRRRRRRRRRK.', '..K..KSSK..K..'];

  const face =
    pose === 'hurt'
      ? [`..${h}KSRSRK${h}..`, `...KSSSSK${h}...`]
      : [`..${h}KSKSKK${h}..`, `...KSSSSK${h}...`];

  const torso =
    pose === 'throw'
      ? ['..KKGGGGGGKKK.', '.KSSGYYYYGYYYK', '..KKGGGGGGKK..', '...KTTTTTTK...']
      : pose === 'surf'
        ? ['..KKGGGGGGKK..', '.KSSGYYYYGSSK.', '..KKGGGGGGKK..', '...KTTTTTTK...']
        : ['...KGGGGGGK...', '..KSGYYYYGSK..', '..KKGGGGGGKK..', '...KTTTTTTK...'];

  let legs: string[];
  switch (pose) {
    case 'run0':
      legs = ['..KTTK..KTTK..', '.KSSK....KSSK.', '.KYYK....KYYK.', '..KK......KK..'];
      break;
    case 'run1':
      legs = ['...KTTKKTTK...', '...KSSKKSSK...', '...KYYKKYYK...', '....KK..KK....'];
      break;
    case 'jump':
      legs = ['..KTTK..KTTK..', '.KSSK....KSSK.', '.KYYK....KYYK.', '..............'];
      break;
    case 'surf':
      legs = ['..KTTK..KTTK..', '..KYYK..KYYK..', 'KYYYYYYYYYYYYK', '.KRRRRRRRRRRK.'];
      break;
    case 'hurt':
      legs = ['..KTTK..KTTK..', '.KSSK....KSSK.', '..KK......KK..', '..............'];
      break;
    default:
      legs = ['...KTTKKTTK...', '...KSSKKSSK...', '..KYYK..KYYK..', '..KKK....KKK..'];
      break;
  }

  return [...hatTop, ...face, ...torso, ...legs];
}

// ---------- REGIONAL CAMEO BUDDIES (14x14 @ scale 2 = 28x28) ----------

export const PIXEL_SPECS: Record<string, PixelArtSpec> = {
  // JACKO
  'hero-jacko-idle': { grid: makeHeroGrid('cork', 'Y', 'idle'), palette: pal(), scale: 2 },
  'hero-jacko-run-0': { grid: makeHeroGrid('cork', 'Y', 'run0'), palette: pal(), scale: 2 },
  'hero-jacko-run-1': { grid: makeHeroGrid('cork', 'Y', 'run1'), palette: pal(), scale: 2 },
  'hero-jacko-jump': { grid: makeHeroGrid('cork', 'Y', 'jump'), palette: pal(), scale: 2 },
  'hero-jacko-throw': { grid: makeHeroGrid('cork', 'Y', 'throw'), palette: pal(), scale: 2 },
  'hero-jacko-surf': { grid: makeHeroGrid('cork', 'Y', 'surf'), palette: pal(), scale: 2 },
  'hero-jacko-hurt': { grid: makeHeroGrid('cork', 'Y', 'hurt'), palette: pal(), scale: 2 },

  // MATILDA
  'hero-matilda-idle': {
    grid: makeHeroGrid('akubra', 'O', 'idle'),
    palette: pal({ T: '#b45309', G: '#10b981', Y: '#fde047' }),
    scale: 2,
  },
  'hero-matilda-run-0': {
    grid: makeHeroGrid('akubra', 'O', 'run0'),
    palette: pal({ T: '#b45309', G: '#10b981', Y: '#fde047' }),
    scale: 2,
  },
  'hero-matilda-run-1': {
    grid: makeHeroGrid('akubra', 'O', 'run1'),
    palette: pal({ T: '#b45309', G: '#10b981', Y: '#fde047' }),
    scale: 2,
  },
  'hero-matilda-jump': {
    grid: makeHeroGrid('akubra', 'O', 'jump'),
    palette: pal({ T: '#b45309', G: '#10b981', Y: '#fde047' }),
    scale: 2,
  },
  'hero-matilda-throw': {
    grid: makeHeroGrid('akubra', 'O', 'throw'),
    palette: pal({ T: '#b45309', G: '#10b981', Y: '#fde047' }),
    scale: 2,
  },
  'hero-matilda-surf': {
    grid: makeHeroGrid('akubra', 'O', 'surf'),
    palette: pal({ T: '#b45309', G: '#10b981', Y: '#fde047' }),
    scale: 2,
  },
  'hero-matilda-hurt': {
    grid: makeHeroGrid('akubra', 'O', 'hurt'),
    palette: pal({ T: '#b45309', G: '#10b981', Y: '#fde047' }),
    scale: 2,
  },

  // BUDDY 1: HOPO (Bondi Lifeguard)
  'buddy-hopo-0': {
    grid: [
      '...KKKKKKKK...',
      '..KRRRYYRRRK..',
      '..KYYYYYYYYK..',
      '..KSSKWWKSSK..',
      '...KSSWWSSK...',
      '..KYYYYYYYYK..',
      '.KSYYRRRRYYKK.',
      '.K.KYYYYYYKRK.',
      '...KRRRRRRKRK.',
      '...KRRKKRRKK..',
      '...KSSKKSSK...',
      '...KBBKKBBK...',
    ],
    palette: pal(),
    scale: 2,
  },
  'buddy-hopo-1': {
    grid: [
      '...KKKKKKKK...',
      '..KRRRYYRRRK..',
      '..KYYYYYYYYK..',
      '..KSSKWWKSSK..',
      '...KSSWWSSK...',
      '.KKYYYYYYYYKK.',
      'KSKYYRRRRYYKSK',
      '...KYYYYYYK...',
      '...KRRRRRRK...',
      '..KRRK..KRRK..',
      '..KSSK..KSSK..',
      '..KBBK..KBBK..',
    ],
    palette: pal(),
    scale: 2,
  },

  // BUDDY 2: BAZZA THE BLUE HEELER PUP (Affectionate Bluey homage + Keepy-Uppy Balloon!)
  'buddy-bazza-0': {
    grid: [
      '.....KKKK.....',
      '....KRRRRK....',
      '....KRWRRK....',
      '.....KKKK.....',
      '..KK..K...KK..',
      '.KbbK.K..KbbK.',
      '.KbCKKKKKKCbK.',
      '.KCCKWKWKCCCK.',
      '.KbbKTTTTKbbK.',
      '..KCCKTTKCCK..',
      '..KCCCCCCCCK..',
      '..KCbCCCCbCK..',
      '...KCCKKCCK...',
      '...KTTKKTTK...',
    ],
    palette: pal({ T: '#f5cfa0', C: '#60a5fa', b: '#1e3a8a' }),
    scale: 2,
  },
  'buddy-bazza-1': {
    grid: [
      '....KKKK......',
      '...KRRRRK.....',
      '...KRWRRK.....',
      '....KKKK......',
      '..KK..K...KK..',
      '.KbbK.K..KbbK.',
      '.KbCKKKKKKCbK.',
      '.KCCKWKWKCCCK.',
      '.KbbKTTTTKbbK.',
      '..KCCKTTKCCK..',
      '.KCCCCCCCCCCK.',
      '.K.KCbCCbCK.K.',
      '..KCCK..KCCK..',
      '..KTTK..KTTK..',
    ],
    palette: pal({ T: '#f5cfa0', C: '#60a5fa', b: '#1e3a8a' }),
    scale: 2,
  },

  // BUDDY 3: MACCA THE BARISTA (Melbourne)
  'buddy-macca-0': {
    grid: [
      '...KKKKKKKK...',
      '..KmmmmmmmmK..',
      '..KMMMMMMMMK..',
      '..KSSKSKSSSK..',
      '...KShhhhSK...',
      '..KmmmmmmmmK..',
      '.KSmmWWWWmmKK.',
      '...KmmmmmmKWK.',
      '...KmmHHmmKHK.',
      '...KmmmmmmKK..',
      '...KmmKKmmK...',
      '...KHHKKHHK...',
    ],
    palette: pal(),
    scale: 2,
  },
  'buddy-macca-1': {
    grid: [
      '...KKKKKKKK...',
      '..KmmmmmmmmK..',
      '..KMMMMMMMMK..',
      '..KSSKSKSSSK..',
      '...KShhhhSK...',
      '..KmmmmmmmmKK.',
      '.KSmmWWWWmmKWK',
      '...KmmmmmmKHK.',
      '...KmmHHmmKK..',
      '..KmmK..KmmK..',
      '..KmmK..KmmK..',
      '..KHHK..KHHK..',
    ],
    palette: pal(),
    scale: 2,
  },

  // BUDDY 4: CRIKEY STEVE (Outback Wildlife Ranger homage!)
  'buddy-crikey-steve-0': {
    grid: [
      '...KKKKKKKK...',
      '..KYYYYYYYYK..',
      '.KYYYYYYYYYYK.',
      '..KSSKSKSSSK..',
      '...KSSWWSSK...',
      '..KTTTTTTTTK..',
      '.KSTTttttTTSK.',
      '.K.KTTTTTTK.K.',
      '...KttttttK...',
      '...KTTKKTTK...',
      '...KSSKKSSK...',
      '...KHHKKHHK...',
    ],
    palette: pal({ T: '#d6c18a', t: '#8f7b4c', Y: '#fde047' }),
    scale: 2,
  },
  'buddy-crikey-steve-1': {
    grid: [
      '...KKKKKKKK...',
      '..KYYYYYYYYK..',
      '.KYYYYYYYYYYK.',
      '..KSSKSKSSSK..',
      '...KSSWWSSK...',
      '.KKTTTTTTTTKK.',
      'KSKTTttttTTKSK',
      '...KTTTTTTK...',
      '...KttttttK...',
      '..KTTK..KTTK..',
      '..KSSK..KSSK..',
      '..KHHK..KHHK..',
    ],
    palette: pal({ T: '#d6c18a', t: '#8f7b4c', Y: '#fde047' }),
    scale: 2,
  },

  // BUDDY 5: BUSHIE TREV (Red Centre)
  'buddy-bushie-trev-0': {
    grid: [
      '...KKKKKKKK...',
      '..KHHHHHHHHK..',
      '.KHHHHHHHHHHK.',
      '..KSSKSKSSSK..',
      '...KSMMMMSK...',
      '..KRRRRRRRRK..',
      '.KSRKRRRRKRSK.',
      '...KRKRRKRK...',
      '...KBBBBBBK...',
      '...KBBKKBBK...',
      '...KHHKKHHK...',
      '...KKKKKKK....',
    ],
    palette: pal(),
    scale: 2,
  },
  'buddy-bushie-trev-1': {
    grid: [
      '...KKKKKKKK...',
      '..KHHHHHHHHK..',
      '.KHHHHHHHHHHK.',
      '..KSSKSKSSSK..',
      '...KSMMMMSK...',
      '.KKRRRRRRRRKK.',
      'KSKRKRRRRKRKSK',
      '...KRKRRKRK...',
      '...KBBBBBBK...',
      '..KBBK..KBBK..',
      '..KHHK..KHHK..',
      '..KKKK..KKKK..',
    ],
    palette: pal(),
    scale: 2,
  },

  // BUDDY 6: WEDGE THE EAGLE + TILLY QUOKKA (Tasmania)
  'buddy-wedge-0': {
    grid: [
      '.....KKKK.....',
      '....KTKKTK....',
      'KK..KTTTTK..KK',
      'KHK.KHHHHK.KHK',
      'KHHKKHHHHKKHHK',
      '.KHHHHHHHHHHK.',
      '..KHHYYYYHHK..',
      '...KHHHHHHK...',
      '....KYYKKK....',
      '.....KK.......',
    ],
    palette: pal({ H: '#78350f', T: '#d6b98c' }),
    scale: 2,
  },
  'buddy-wedge-1': {
    grid: [
      '.....KKKK.....',
      '....KTKKTK....',
      '....KTTTTK....',
      '..KKKHHHHKKK..',
      '.KHHHHHHHHHHK.',
      'KHHKHHYYHHKHHK',
      'KHK.KHHHHK.KHK',
      'KK...KYYK...KK',
      '......KK......',
      '..............',
    ],
    palette: pal({ H: '#78350f', T: '#d6b98c' }),
    scale: 2,
  },

  // ---------- ENEMIES (12x12 or 14x12 @ scale 2) ----------

  'enemy-bin-chicken-0': {
    grid: [
      '......KKKK..',
      '.....KKKKKK.',
      '....KKWKK.KK',
      '.....KKK...K',
      '..KKKKWWK...',
      '.KWWWWWWWK..',
      'KWWWWWWWWK..',
      '.KWWWWWWK...',
      '...K..K.....',
      '..KK..KK....',
    ],
    palette: pal(),
    scale: 2,
  },
  'enemy-bin-chicken-1': {
    grid: [
      '......KKKK..',
      '.....KKKKKK.',
      '....KKWKK.KK',
      '.....KKK...K',
      '..KKKKWWK...',
      '.KWWWWWWWK..',
      'KWWMMMMWWK..',
      '.KWWWWWWK...',
      '....KK......',
      '...K..K.....',
    ],
    palette: pal(),
    scale: 2,
  },

  'enemy-magpie-0': {
    grid: [
      'KK........KK',
      'KMK..KK..KMK',
      '.KWWKKKKWWK.',
      '..KKKWKKKK..',
      '...KRRRRK...',
      '....KYYK....',
    ],
    palette: pal({ R: '#1e293b' }),
    scale: 2,
  },
  'enemy-magpie-1': {
    grid: [
      '....KKKK....',
      '...KKWKKK...',
      '..KWWKKWWK..',
      'KKMKRRRRKMKK',
      'KMK..YY..KMK',
      'KK........KK',
    ],
    palette: pal({ R: '#1e293b' }),
    scale: 2,
  },

  'enemy-bluebottle-0': {
    grid: [
      '...KKKKKK...',
      '..KEEEEEEEK.',
      '.KEWWEEEEEEK',
      '.KEEEEEEEEK.',
      '..KKKKKKKK..',
      '..K.K..K.K..',
      '.K..K..K..K.',
      '..K..KK..K..',
    ],
    palette: pal(),
    scale: 2,
  },
  'enemy-bluebottle-1': {
    grid: [
      '...KKKKKK...',
      '..KEEEEEEEK.',
      '.KEEEWWEEEEK',
      '.KEEEEEEEEK.',
      '..KKKKKKKK..',
      '.K.K....K.K.',
      '..K..KK..K..',
      '.K..K..K..K.',
    ],
    palette: pal(),
    scale: 2,
  },

  'enemy-cane-toad-0': {
    grid: [
      '..KK....KK..',
      '.KYKK..KKYK.',
      'KllllKKllllK',
      'KlhllllllhlK',
      'KllDDDDDDllK',
      'KllllllllllK',
      '.KllK..KllK.',
      'KKKK....KKKK',
    ],
    palette: pal({ l: '#6b7030', h: '#4b4e1e' }),
    scale: 2,
  },
  'enemy-cane-toad-1': {
    grid: [
      '..KK....KK..',
      '.KYKK..KKYK.',
      'KllllKKllllK',
      'KlhllllllhlK',
      'KllDDDDDDllK',
      '.KllllllllK.',
      '..Kll..llK..',
      '.KKK....KKK.',
    ],
    palette: pal({ l: '#6b7030', h: '#4b4e1e' }),
    scale: 2,
  },

  'enemy-brush-turkey-0': {
    grid: [
      '.......KKK..',
      '......KRRRK.',
      '......KRWKK.',
      '......KYYK..',
      '.KKKKKmmKK..',
      'KmmmmmmmmK..',
      'KmmmmmmmmK..',
      '.KmmmmmmK...',
      '...K..K.....',
      '..KK..KK....',
    ],
    palette: pal({ m: '#1f2937' }),
    scale: 2,
  },
  'enemy-brush-turkey-1': {
    grid: [
      '.......KKK..',
      '......KRRRK.',
      '......KRWKK.',
      '......KYYK..',
      '.KKKKKmmKK..',
      'KmmMMMMmmK..',
      'KmmmmmmmmK..',
      '.KmmmmmmK...',
      '....KK......',
      '...K..K.....',
    ],
    palette: pal({ m: '#1f2937' }),
    scale: 2,
  },

  'enemy-possum-0': {
    grid: [
      '.KK......KK.',
      'KMNK....KNMK',
      '.KMMMMMMMMK.',
      '.KMKWKKWKMK.',
      '.KMMNNNNMMK.',
      '..KMMMMMMK..',
      'KK.KMMMMK...',
      'K...K..K....',
    ],
    palette: pal(),
    scale: 2,
  },
  'enemy-possum-1': {
    grid: [
      '.KK......KK.',
      'KMNK....KNMK',
      '.KMMMMMMMMK.',
      '.KMKWKKWKMK.',
      '.KMMNNNNMMK.',
      '..KMMMMMMK..',
      '.KKKMMMMK...',
      '....K..K....',
    ],
    palette: pal(),
    scale: 2,
  },

  'enemy-coffee-cart-0': {
    grid: [
      '..KKKKKKKK..',
      '.KWWWWWWWWK.',
      '.KHHWWWWWHK.',
      '.KHHHHHHHHK.',
      '.KHYYYYYYHK.',
      '.KHHHHHHHHK.',
      '..KK....KK..',
      '.KMK....KMK.',
    ],
    palette: pal(),
    scale: 2,
  },
  'enemy-coffee-cart-1': {
    grid: [
      '..KKKKKKKK..',
      '.KWWWWWWWWK.',
      '.KWWWHHWWWK.',
      '.KHHHHHHHHK.',
      '.KHYYYYYYHK.',
      '.KHHHHHHHHK.',
      '..KK....KK..',
      '.KKM....KKM.',
    ],
    palette: pal(),
    scale: 2,
  },

  'enemy-seagull-0': {
    grid: [
      'KK........KK',
      'KWWK.KK.KWWK',
      '.KWWKWWKWWK.',
      '...KWKKWK...',
      '....KOOOK...',
      '.....KK.....',
    ],
    palette: pal(),
    scale: 2,
  },
  'enemy-seagull-1': {
    grid: [
      '....KKKK....',
      '...KWKKWK...',
      '.KKWWOOOWWKK',
      'KWWK.KK.KWWK',
      'KK........KK',
      '............',
    ],
    palette: pal(),
    scale: 2,
  },

  'enemy-posh-pigeon-0': {
    grid: [
      '.....KKKK...',
      '....KMMWKK..',
      '....KRRRRK..',
      '..KKKMMMMK..',
      '.KMMMMMMMK..',
      '.KMMmmmmMK..',
      '...K..K.....',
      '..KK..KK....',
    ],
    palette: pal(),
    scale: 2,
  },
  'enemy-posh-pigeon-1': {
    grid: [
      '.....KKKK...',
      '....KMMWKK..',
      '....KRRRRK..',
      '..KKKMMMMK..',
      '.KMMMMMMMK..',
      '.KmmMMMMmK..',
      '....KK......',
      '...K..K.....',
    ],
    palette: pal(),
    scale: 2,
  },

  'enemy-saltie-0': {
    grid: [
      '........KKKK..',
      '..KKKKKKGYGK..',
      '.KGGGGGGGGGGGK',
      'KGGgGGgGGWWWWK',
      'KGGGGGGGGGGGGK',
      '.KGGK....KGGK.',
      '..KK......KK..',
    ],
    palette: pal({ G: '#3f6212', g: '#1a2e05' }),
    scale: 2,
  },
  'enemy-saltie-1': {
    grid: [
      '........KKKK..',
      '..KKKKKKGYGK..',
      '.KGGGGGGGGGGGK',
      'KGGgGGgGGWWWWK',
      'KGGGGGGGGKKKK.',
      '..KGGK..KGGK..',
      '...KK....KK...',
    ],
    palette: pal({ G: '#3f6212', g: '#1a2e05' }),
    scale: 2,
  },

  'enemy-cassowary-0': {
    grid: [
      '......KKKK..',
      '.....KHHHHK.',
      '.....KCBWKK.',
      '.....KRRBK..',
      '.KKKKKmmK...',
      'KmmmmmmmmK..',
      'KmmmmmmmmK..',
      '..KmmK.KmK..',
      '..K..K..K...',
      '.KK..K..KK..',
    ],
    palette: pal({ m: '#18181b' }),
    scale: 2,
  },
  'enemy-cassowary-1': {
    grid: [
      '......KKKK..',
      '.....KHHHHK.',
      '.....KCBWKK.',
      '.....KRRBK..',
      '.KKKKKmmK...',
      'KmmMMMMmmK..',
      'KmmmmmmmmK..',
      '...KmmKmK...',
      '...K...K....',
      '..KK...KK...',
    ],
    palette: pal({ m: '#18181b' }),
    scale: 2,
  },

  'enemy-box-stinger-0': {
    grid: [
      '..KKKKKKKK..',
      '.KPEEEEEEKP.',
      '.KEWWEEWWEK.',
      '.KPEEEEEEKP.',
      '..KKKKKKKK..',
      '..K.K..K.K..',
      '..K..KK..K..',
      '.K..K..K..K.',
    ],
    palette: pal(),
    scale: 2,
  },
  'enemy-box-stinger-1': {
    grid: [
      '..KKKKKKKK..',
      '.KPEEEEEEKP.',
      '.KEEEWWEWEK.',
      '.KPEEEEEEKP.',
      '..KKKKKKKK..',
      '.K..K..K..K.',
      '..K.K..K.K..',
      '...K....K...',
    ],
    palette: pal(),
    scale: 2,
  },

  'enemy-boxing-roo-0': {
    grid: [
      '.....KK.KK..',
      '....KOOKOOK.',
      '....KOOWOK..',
      '....KOOOOOK.',
      '...KOOOKRRK.',
      '.KKOOOTKRRK.',
      'KOOOOOTKK...',
      '.KKOOK.KOK..',
      '...K..K..K..',
      '..KKK..KKK..',
    ],
    palette: pal({ O: '#c2410c', T: '#fed7aa' }),
    scale: 2,
  },
  'enemy-boxing-roo-1': {
    grid: [
      '.....KK.KK..',
      '....KOOKOOK.',
      '....KOOWOK..',
      '....KOOOOOK.',
      '...KOOOKKRRK',
      '.KKOOOTKKRRK',
      'KOOOOOTK....',
      '..KOOK.KOK..',
      '..K...K..K..',
      '.KKK...KKK..',
    ],
    palette: pal({ O: '#c2410c', T: '#fed7aa' }),
    scale: 2,
  },

  'enemy-drop-bear-0': {
    grid: [
      'KK........KK',
      'KMMKKKKKKMMK',
      'KMMMMMMMMMMK',
      '.KMRKMMKRMK.',
      '.KMMKKKKMMK.',
      '.KMMWMMWMMK.',
      '..KMMMMMMK..',
      '.KMMK..KMMK.',
      '.KWK....KWK.',
    ],
    palette: pal(),
    scale: 2,
  },
  'enemy-drop-bear-1': {
    grid: [
      'KK........KK',
      'KMMKKKKKKMMK',
      'KMMMMMMMMMMK',
      '.KMRKMMKRMK.',
      '.KMMKKKKMMK.',
      '.KMMWWWWMMK.',
      '.KMMMMMMMMK.',
      'KWK......KWK',
      '............',
    ],
    palette: pal(),
    scale: 2,
  },

  'enemy-redback-0': {
    grid: [
      'K..KKKKKK..K',
      '.KKmmRRmmKK.',
      'K.KmmRRmmK.K',
      '.KKmmmmmmKK.',
      'K..KWRRWK..K',
      '...KmmmmK...',
      '..K......K..',
    ],
    palette: pal({ m: '#111827' }),
    scale: 2,
  },
  'enemy-redback-1': {
    grid: [
      '.K.KKKKKK.K.',
      'K.KmmRRmmK.K',
      '.KKmmRRmmKK.',
      'K.KmmmmmmK.K',
      '..KKWRRWKK..',
      '.K.KmmmmK.K.',
      '............',
    ],
    palette: pal({ m: '#111827' }),
    scale: 2,
  },

  'enemy-tassie-devil-0': {
    grid: [
      '.KK......KK.',
      'KmmKKKKKKmmK',
      '.KmmRmmRmmK.',
      '.KmmWWWWmmK.',
      '.KmmWWWWmmK.',
      '..KmmmmmmK..',
      '.KmmK..KmmK.',
      '..KK....KK..',
    ],
    palette: pal({ m: '#18181b' }),
    scale: 2,
  },
  'enemy-tassie-devil-1': {
    grid: [
      '..KKKKKKKK..',
      '.KmmWWWWmmK.',
      'KmmmRRRRmmmK',
      'KWWmmmmmmWWK',
      '.KmmWWWWmmK.',
      '..KKKKKKKK..',
      '.K........K.',
      '............',
    ],
    palette: pal({ m: '#18181b' }),
    scale: 2,
  },

  'enemy-tiger-snake-0': {
    grid: [
      '........KKKK',
      '.......KYRK.',
      '..KKKK.KYYK.',
      '.KYYKKKYYK..',
      'KYYKKYYKK...',
      '.KKKKKK.....',
    ],
    palette: pal(),
    scale: 2,
  },
  'enemy-tiger-snake-1': {
    grid: [
      '........KKKK',
      '.......KYRK.',
      '...KKKKKYYK.',
      '..KYYKKYYK..',
      '.KYYKKYYK...',
      '..KKKKKK....',
    ],
    palette: pal(),
    scale: 2,
  },

  // ---------- 6 REGIONAL BOSSES (scale 3 -> chunky 42-54px arcade bosses!) ----------

  'boss-swoopzilla-0': {
    grid: [
      '.....KYYK......',
      '....KYYYYK.....',
      '....KKKKKK.....',
      '...KKRKKRKK....',
      '...KKKKKKKKKK..',
      'KK..KWWWWK..KK.',
      'KWWKKWWWWKKWWK.',
      'KWWWWWWWWWWWWK.',
      '.KWWMMMMMMWWK..',
      '..KWWWWWWWWK...',
      '....KYYKYYK....',
      '...KKK..KKK....',
    ],
    palette: pal(),
    scale: 3,
  },
  'boss-swoopzilla-1': {
    grid: [
      '.....KYYK......',
      '....KYYYYK.....',
      '....KKKKKK.....',
      '...KKRKKRKK....',
      '...KKKKKKKKKK..',
      '....KWWWWK..KK.',
      '.KKKWWWWWWKKK..',
      'KWWKWWWWWWKWWK.',
      'KWWKMMMMMMKWWK.',
      'KK..KWWWWK..KK.',
      '....KYYKYYK....',
      '....KK..KK.....',
    ],
    palette: pal(),
    scale: 3,
  },

  'boss-big-bruce-0': {
    grid: [
      '.....KYYK......',
      '....KYYYYK.....',
      '..KKKllllKKK...',
      '.KYKKllllKKYK..',
      'KlllhlhllhlhllK',
      'KlllDDDDDDDDllK',
      'KllDDYYYYYYDDlK',
      'KlllllllllllllK',
      '.KlllK....KlllK',
      'KKKKK......KKKK',
    ],
    palette: pal({ l: '#5d6b24', h: '#3a4215' }),
    scale: 3,
  },
  'boss-big-bruce-1': {
    grid: [
      '.....KYYK......',
      '....KYYYYK.....',
      '..KKKllllKKK...',
      '.KRKKllllKKRK..',
      'KlllhlhllhlhllK',
      'KllDDDDDDDDDDlK',
      'KllDYYYYYYYYDlK',
      'KlllllllllllllK',
      '..KlllK..KlllK.',
      '.KKKKK....KKKK.',
    ],
    palette: pal({ l: '#5d6b24', h: '#3a4215' }),
    scale: 3,
  },

  'boss-mega-tram-0': {
    grid: [
      '.....KMMK......',
      '....K....K.....',
      '..KKKKKKKKKKK..',
      '.KGGGGGGGGGGGK.',
      'KGGCCGGCCGGCCGK',
      'KGGCCGGCCGGCCGK',
      'KYYYYYYYYYYYYYK',
      'KGRGGGGGGGGGRGK',
      'KGGGGGGGGGGGGGK',
      '.KMMK.KMMK.KMMK',
      '..KK...KK...KK.',
    ],
    palette: pal(),
    scale: 3,
  },
  'boss-mega-tram-1': {
    grid: [
      '....KYYYYK.....',
      '....K....K.....',
      '..KKKKKKKKKKK..',
      '.KGGGGGGGGGGGK.',
      'KGGEEGGEEGGEEGK',
      'KGGCCGGCCGGCCGK',
      'KYYYYYYYYYYYYYK',
      'KGYGGGGGGGGGYGK',
      'KGGGGGGGGGGGGGK',
      '.KKMK.KKMK.KKMK',
      '..KK...KK...KK.',
    ],
    palette: pal(),
    scale: 3,
  },

  'boss-chomper-0': {
    grid: [
      '..........KKKKK.',
      '..KKKKKKKKGYRGK.',
      '.KGGgGGgGGGGGGGK',
      'KGGGGGGGGWWWWWWK',
      'KGGgGGgGGWWWWWWK',
      'KGGGGGGGGGGGGGGK',
      '.KGGGK.....KGGGK',
      '..KKKK......KKKK',
    ],
    palette: pal({ G: '#365314', g: '#1a2e05' }),
    scale: 3,
  },
  'boss-chomper-1': {
    grid: [
      '..........KKKKK.',
      '..KKKKKKKKGYRGK.',
      '.KGGgGGgGGGGGGGK',
      'KGGGGGGGGWWWWWWK',
      'KGGgGGgGGKKKKKK.',
      'KGGGGGGGGWWWWWWK',
      '..KGGGK...KGGGK.',
      '...KKKK....KKKK.',
    ],
    palette: pal({ G: '#365314', g: '#1a2e05' }),
    scale: 3,
  },

  'boss-bazza-claw-0': {
    grid: [
      'KK..........KK.',
      'KMMKKKKKKKKMMK.',
      'KMRRRRRRRRRRMK.',
      '.KMMRKMMKRMMK..',
      '.KMMMWWWWWWMMK.',
      'KMMMMMMMMMMMMMK',
      'KMMMYYYYYYMMMMK',
      '.KMMMMMMMMMMMK.',
      '.KMMK....KMMK..',
      '.KWK......KWK..',
    ],
    palette: pal(),
    scale: 3,
  },
  'boss-bazza-claw-1': {
    grid: [
      'KK..........KK.',
      'KMMKKKKKKKKMMK.',
      'KMRRRRRRRRRRMK.',
      '.KMMRKMMKRMMK..',
      '.KMMWWWWWWWWKM.',
      'KMMMMMMMMMMMMMK',
      'KMMYYYYYYYYMMMK',
      'KMWK......KWMMK',
      '.KK........KK..',
      '...............',
    ],
    palette: pal(),
    scale: 3,
  },

  'boss-bunyip-0': {
    grid: [
      '..KK........KK..',
      '.KYYK.KKKK.KYYK.',
      '..KPPKPPPPKPPK..',
      '.KPPPPPPPPPPPPK.',
      '.KPPEEPPPPEEPPK.',
      '.KPPPPWWWWPPPPK.',
      'KPPPPWPPPPWPPPPK',
      'KPPPEEEEEEEEPPPK',
      '.KPPPPPPPPPPPPK.',
      '..KPPPK..KPPPK..',
      '..KYYK....KYYK..',
    ],
    palette: pal({ P: '#0d9488', p: '#115e59', E: '#facc15' }),
    scale: 3,
  },
  'boss-bunyip-1': {
    grid: [
      '..KK........KK..',
      '.KYYK.KKKK.KYYK.',
      '..KPPKPPPPKPPK..',
      '.KPPPPPPPPPPPPK.',
      '.KPPRRPPPPRRPPK.',
      '.KPPPWWWWWWPPPK.',
      'KPPPEEEEEEEEPPPK',
      'KPPPPPPPPPPPPPPK',
      '.KPPPPPPPPPPPPK.',
      '.KPPPK....KPPPK.',
      '.KYYK......KYYK.',
    ],
    palette: pal({ P: '#0d9488', p: '#115e59', E: '#facc15' }),
    scale: 3,
  },

  // ---------- STORY: DIGGER THE KELPIE & GOLDEN MEAT PIE ----------

  'digger-kelpie-0': {
    grid: [
      '.KK......KK.',
      'KmmK....KmmK',
      '.KmmmmmmmmK.',
      '.KmWmKKmWmK.',
      '.KmmOOOOmmK.',
      '..KmmOOmmK..',
      '..KmmmmmmKK.',
      '..KmOOOOmmK.',
      '...KmmKmmK..',
      '...KOOKOOK..',
    ],
    palette: pal({ m: '#1f2937', O: '#d97706' }),
    scale: 2,
  },
  'digger-kelpie-1': {
    grid: [
      '.KK......KK.',
      'KmmK....KmmK',
      '.KmmmmmmmmK.',
      '.KmWmKKmWmK.',
      '.KmmOOOOmmK.',
      '..KmmOOmmK..',
      '.KKmmmmmmK..',
      '..KmOOOOmmK.',
      '..KmmK..KmK.',
      '..KOOK..KOK.',
    ],
    palette: pal({ m: '#1f2937', O: '#d97706' }),
    scale: 2,
  },

  'golden-meat-pie': {
    grid: [
      '....KKKKKK....',
      '..KKYYYYYYKK..',
      '.KYYWWWWYYYYK.',
      'KYYYYRRRRYYYYK',
      'KYYYRYYYYRYYYK',
      'KYYYYYYYYYYYYK',
      '.KyyyyyyyyyyK.',
      '..KKKKKKKKKK..',
    ],
    palette: pal(),
    scale: 2,
  },

  // ---------- GIANT EMU EGGS (12x14 @ scale 2 = 24x28) ----------

  'egg-spotted': {
    grid: [
      '....KKKK....',
      '..KKWWWWKK..',
      '.KWWGWWGWWK.',
      '.KWWGWWWWWK.',
      'KWWWWWWGGWWK',
      'KWWGGWWGGWWK',
      'KWWWWWWWWWWK',
      'KWWWWGGWWWWK',
      '.KWWWWWWWWK.',
      '..KKWWWWKK..',
      '....KKKK....',
    ],
    palette: pal(),
    scale: 2,
  },
  'egg-cracked': {
    grid: [
      '....KKKK....',
      '..KKWWWWKK..',
      '.KWWKWWGWWK.',
      '.KWWWKWWWWK.',
      'KWWWWKWWKWWK',
      'KWWKKWWKKWWK',
      'KWWWKWWWWWWK',
      'KWWWWGGWWWWK',
      '.KWWWWWWWWK.',
      '..KKWWWWKK..',
      '....KKKK....',
    ],
    palette: pal(),
    scale: 2,
  },
  'egg-golden': {
    grid: [
      '....KKKK....',
      '..KKYYYYKK..',
      '.KYYWYYWYYK.',
      '.KYYWYYYYYK.',
      'KYYYYYOOYYYK',
      'KYYOOYOOYYYK',
      'KYYYYYYYYYYK',
      'KYYYYOOYYYYK',
      '.KYYYYYYYYK.',
      '..KKYYYYKK..',
      '....KKKK....',
    ],
    palette: pal(),
    scale: 2,
  },
  'egg-vegemite': {
    grid: [
      '....KKKK....',
      '..KKYYYYKK..',
      '.KYYKKKKYYK.',
      '.KYYRRRRYYK.',
      'KYYRYYYYRYYK',
      'KYYRRRRRRYYK',
      'KYYKKKKKKYYK',
      'KYYYYYYYYYYK',
      '.KYYYYYYYYK.',
      '..KKYYYYKK..',
      '....KKKK....',
    ],
    palette: pal(),
    scale: 2,
  },
  'egg-rotten': {
    grid: [
      '....KKKK....',
      '..KKPPPPKK..',
      '.KPPLPPLPPK.',
      '.KPPLPPPPPK.',
      'KPPPPPllPPPK',
      'KPPllPllPPPK',
      'KPPPPPPPPPPK',
      'KPPPPllPPPPK',
      '.KPPPPPPPPK.',
      '..KKPPPPKK..',
      '....KKKK....',
    ],
    palette: pal(),
    scale: 2,
  },

  // ---------- BOOMERANGS & PROJECTILES ----------

  'boomerang-0': {
    grid: [
      '..KKKKKK..',
      '.KOOYYOOK.',
      'KOOOKKKKK.',
      'KOOK......',
      'KYYK......',
      'KKK.......',
    ],
    palette: pal(),
    scale: 2,
  },
  'boomerang-1': {
    grid: [
      'KKKKKK....',
      'KOOYYOOK..',
      '.KKKKOOOK.',
      '.....KOOK.',
      '.....KYYK.',
      '......KKK.',
    ],
    palette: pal(),
    scale: 2,
  },
  'boomerang-steel-0': {
    grid: [
      '..KKKKKK..',
      '.KMMWWMMK.',
      'KMEEKKKKK.',
      'KMMK......',
      'KWWK......',
      'KKK.......',
    ],
    palette: pal(),
    scale: 2,
  },
  'boomerang-steel-1': {
    grid: [
      'KKKKKK....',
      'KMMWWMMK..',
      '.KKKKEEMK.',
      '.....KMMK.',
      '.....KWWK.',
      '......KKK.',
    ],
    palette: pal(),
    scale: 2,
  },

  'item-surfboard': {
    grid: [
      '..KKKKKKKKKK..',
      '.KYYYYYYYYYYK.',
      'KYYRRRRRRRRYYK',
      'KYYYYYYYYYYYYK',
      '.KKKKKKKKKKKK.',
    ],
    palette: pal(),
    scale: 2,
  },
  'item-buoy': {
    grid: [
      '..KKKK..',
      '.KRRRRK.',
      'KRWKKWRK',
      'KRWKKWRK',
      '.KRRRRK.',
      '..KKKK..',
    ],
    palette: pal(),
    scale: 2,
  },
  'item-balloon': {
    grid: [
      '..KKKK..',
      '.KRRRRK.',
      'KRWRRRRK',
      'KRRRRRRK',
      '.KRRRRK.',
      '..KKKK..',
      '...K....',
      '...K....',
    ],
    palette: pal(),
    scale: 2,
  },
  'item-boulder': {
    grid: [
      '..KKKKKK..',
      '.KHHhhHHK.',
      'KHhHHHHhHK',
      'KHHhHHhHHK',
      'KHhHHHHhHK',
      '.KHHhhHHK.',
      '..KKKKKK..',
    ],
    palette: pal({ H: '#a16207', h: '#713f12' }),
    scale: 2,
  },

  // ---------- AUSSIE SNACKS ----------

  'snack-meat-pie': {
    grid: [
      '..KKKKKK..',
      '.KOOOOOOK.',
      'KOORRRROOK',
      'KOOOOOOOOK',
      '.KHHHHHHK.',
      '..KKKKKK..',
    ],
    palette: pal({ O: '#d97706' }),
    scale: 2,
  },
  'snack-vegemite-toast': {
    grid: [
      '.KKKKKKKK.',
      'KTTTTTTTTK',
      'KThhhhhhTK',
      'KThhhhhhTK',
      'KThhhhhhTK',
      'KTTTTTTTTK',
      '.KKKKKKKK.',
    ],
    palette: pal({ h: '#26140c' }),
    scale: 2,
  },
  'snack-tim-tam': {
    grid: [
      '.KKKKKKKK.',
      'KHHHHHHHHK',
      'KhhhhhhhhK',
      'KHHHHHHHHK',
      '.KKKKKKKK.',
    ],
    palette: pal({ H: '#5c2d16', h: '#3b1c0e' }),
    scale: 2,
  },
  'snack-mango': {
    grid: [
      '....KKG...',
      '..KKYYKK..',
      '.KYYOOYYK.',
      '.KYROOYYK.',
      '..KYYYYK..',
      '...KKKK...',
    ],
    palette: pal(),
    scale: 2,
  },
  'snack-lamington': {
    grid: [
      '.KKKKKKKK.',
      'KWhWhWhWhK',
      'KhWhWhWhWK',
      'KWhWWWWWhK',
      'KhWhWhWhWK',
      '.KKKKKKKK.',
    ],
    palette: pal({ h: '#3b1c0e' }),
    scale: 2,
  },
  'snack-snag': {
    grid: [
      '..KKKKKK..',
      '.KWWWWWWK.',
      'KWWRRRWWWK',
      'KWWYYYWWWK',
      'KWWWWWWWWK',
      '.KKKKKKKK.',
    ],
    palette: pal({ R: '#991b1b' }),
    scale: 2,
  },
  'snack-pavlova': {
    grid: [
      '..KRKKGK..',
      '.KWWWWWWK.',
      'KWWWWWWWWK',
      'KWWDDDDWWK',
      '.KKKKKKKK.',
    ],
    palette: pal(),
    scale: 2,
  },

  // ---------- DOLLARYDOO COIN ----------

  'coin-dollarydoo-0': {
    grid: [
      '..KKKK..',
      '.KYYYYK.',
      'KYYWWYYK',
      'KYWYYWYK',
      'KYYYYYYK',
      '.KyyyyK.',
      '..KKKK..',
    ],
    palette: pal(),
    scale: 2,
  },
  'coin-dollarydoo-1': {
    grid: [
      '...KK...',
      '..KYYK..',
      '..KYWK..',
      '..KYYK..',
      '..KyyK..',
      '...KK...',
    ],
    palette: pal(),
    scale: 2,
  },

  // ---------- WORLD PROPS & SERVO ICONS ----------

  'prop-checkpoint-off': {
    grid: [
      '..KKKKKK..',
      '.KMMMMMMK.',
      '.KMYYYYMK.',
      '.KMMMMMMK.',
      '..KKHHKK..',
      '....HH....',
      '....HH....',
      '...KKKK...',
    ],
    palette: pal(),
    scale: 2,
  },
  'prop-checkpoint-on': {
    grid: [
      '..KKKKKK..',
      '.KGGGGGGK.',
      '.KGYYYYGK.',
      '.KGGGGGGK.',
      '..KKHHKK..',
      '....HH....',
      '....HH....',
      '...KKKK...',
    ],
    palette: pal(),
    scale: 2,
  },
  'prop-signpost': {
    grid: [
      '....KK....',
      '...KYYK...',
      '..KYYYYK..',
      '.KYYKKYYK.',
      '..KYYYYK..',
      '...KYYK...',
      '....HH....',
      '....HH....',
      '...KKKK...',
    ],
    palette: pal(),
    scale: 2,
  },
  'prop-spring': {
    grid: [
      'KKKKKKKKKKKK',
      'KGGGGGGGGGGK',
      '..KKMMMMKK..',
      '....KMMK....',
      '..KKMMMMKK..',
      'KKKKKKKKKKKK',
    ],
    palette: pal(),
    scale: 2,
  },
  'prop-spikes': {
    grid: [
      '..K....K....K..',
      '.KMK..KMK..KMK.',
      'KMWMKMWMKMWMK..',
      'KKKKKKKKKKKKK..',
    ],
    palette: pal(),
    scale: 2,
  },
  'prop-rotten-cloud': {
    grid: [
      '..KKKKKK..',
      '.KPPPPPPK.',
      'KPRKPPKRPK',
      'KPPWWWWPPK',
      '.KPPPPPPK.',
      '..K.KK.K..',
    ],
    palette: pal(),
    scale: 2,
  },

  'icon-pluggers': {
    grid: [
      '..KKKK....',
      '.KGGGGK...',
      'KGGYYGGK..',
      'KGGYYGGK..',
      '.KGGGGK...',
      '..KKKK....',
    ],
    palette: pal(),
    scale: 2,
  },
  'icon-esky': {
    grid: [
      '.KKKKKKKK.',
      'KWWWWWWWWK',
      'KBBBBBBBBK',
      'KBBWWWWBBK',
      'KBBBBBBBBK',
      '.KKKKKKKK.',
    ],
    palette: pal(),
    scale: 2,
  },
  'icon-steel-boomerang': {
    grid: [
      '..KKKKKK..',
      '.KMMWWMMK.',
      'KMEEKKKKK.',
      'KMMK......',
      'KWWK......',
      'KKK.......',
    ],
    palette: pal(),
    scale: 2,
  },
  'icon-armour': {
    grid: [
      '...KKKK...',
      '..KHHHHK..',
      '.KHHHHHHK.',
      'KYYYYYYYYK',
      '.KGGGGGGK.',
      '..KKKKKK..',
    ],
    palette: pal(),
    scale: 2,
  },
};
