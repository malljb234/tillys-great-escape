// Tuning, zones, palette and text for Tilly's Great Escape. One clear job:
// every number the game balances on lives here, so the rest of the code
// reads like the design instead of a pile of literals.
export const VIEW = { width: 960, height: 540 };
export const GROUND_Y = 470;
export const GOAL_METRES = 1500;
export const DINNER_SECONDS = 150;
export const PX_PER_METRE = 12;

export const PLAYER = {
  x: 220,
  width: 62,
  height: 66,
  cruise: 230,
  slow: 130,
  boost: 330,
  dash: 400,
  jumpVelocity: 820,
  gravity: 2350,
};

export const FARMER = {
  gapStart: 55,
  gapMax: 90,
  hitLoss: 18,
  driftSlow: -7,
  driftCruise: 0,
  driftBoost: 2.5,
  searchSeconds: 2.2,
  searchBonus: 8,
};

export const SCORE = {
  corn: 25,
  feather: 50,
  pantry: 300,
  escape: 500,
  perMetre: 1,
};

// Three stages: the run grows harder from the farmyard to the kitchen.
export const ZONES = [
  {
    id: 'farmyard',
    name: 'The Farmyard',
    from: 0,
    to: 500,
    sky: ['#f7b267', '#f4845f'],
    ground: '#8a5a3b',
    grass: '#c98f4e',
    accent: '#e76f51',
    hazards: ['fence', 'haybale', 'mud'],
    density: 1.0,
    speed: 1.0,
    banner: 'The Farmyard — run, Tilly, run!',
  },
  {
    id: 'barn',
    name: 'The Old Barn',
    from: 500,
    to: 1000,
    sky: ['#7d5a4f', '#4e342e'],
    ground: '#6d4c41',
    grass: '#a1887f',
    accent: '#ffca28',
    hazards: ['crate', 'pumpkin', 'mud', 'pitchfork'],
    density: 1.25,
    speed: 1.12,
    banner: 'The Old Barn — hide in the hay!',
  },
  {
    id: 'kitchen',
    name: 'The Kitchen',
    from: 1000,
    to: 1500,
    sky: ['#37474f', '#263238'],
    ground: '#546e7a',
    grass: '#90a4ae',
    accent: '#ff7043',
    hazards: ['oven', 'knife', 'crate', 'pumpkin'],
    density: 1.45,
    speed: 1.22,
    banner: 'The Kitchen — dodge the oven!',
  },
];

export const PALETTE = {
  turkeyBody: '#8d6e63',
  turkeyBreast: '#f5e6c8',
  turkeyTail: '#6d4c41',
  tailEye: '#2e7d32',
  wattle: '#d32f2f',
  beak: '#f9a825',
  farmerCoat: '#37474f',
  farmerHat: '#6d4c41',
  farmerSkin: '#ffcc9e',
  corn: '#fdd835',
  feather: '#ffd54f',
  pepper: '#e53935',
  key: '#ffee58',
  hay: '#e6c87a',
  ink: '#2b1a12',
  cream: '#fff8e1',
};

// Lines the hint bar cycles through, in the order a new player needs them.
export const HINTS = [
  'Arrow keys / A D to run — hold Right to sprint!',
  'Space / Up to jump the fences. Down to duck into a haystack!',
  'Grab corn to charge your dash. 4 corn = dash ready!',
  'Pepper + dash together (E) makes a SNEEZE BOMB that stops the farmer!',
  'A brass key opens the pantry door at each stage gate. Big bonus inside!',
  'Watch the knife shadows — and never stand in an oven flame!',
  'Golden feathers: find all 5 for the legendary ending!',
  'Hiding costs dinner time. Run clean and the farmer falls behind!',
];

export const ENDINGS = {
  escaped: {
    title: 'ESCAPED!',
    colour: '#2e7d32',
    lines: [
      'Tilly bursts through the forest gate as the dinner bell rings.',
      'Farmer Bram is left holding an empty apron. Thanksgiving is saved!',
    ],
  },
  legend: {
    title: 'FEATHERED LEGEND!',
    colour: '#f9a825',
    lines: [
      'Tilly escapes with all five golden feathers!',
      'The forest sings her name. No turkey has ever run so well.',
    ],
  },
  caught: {
    title: 'CAUGHT!',
    colour: '#b71c1c',
    lines: [
      'Farmer Bram scoops Tilly up just short of the gate.',
      'The oven timer keeps ticking… better luck next run!',
    ],
  },
  dinner: {
    title: 'DINNER IS SERVED!',
    colour: '#e65100',
    lines: [
      'The dinner bell rings while Tilly is still in the kitchen.',
      'So close! A faster, cleaner run will make it to the gate.',
    ],
  },
};
