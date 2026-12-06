// Aurelia Drift — sector layout, planet catalogue and upgrade prices.
// One clear job: the numbers and names every other module reads.

export const VIEW = { width: 1280, height: 720 };
export const WORLD = { width: 3800, height: 2600 };
export const CAMERA_ZOOM = 0.62;

// Nine original worlds. x/y are world units; r is the drawn radius.
// kind drives the surface palette and the resource a landing yields.
export const PLANETS = [
  { name: 'Verdara',   x: 760,  y: 620,  r: 118, kind: 'jungle',  hue: 145, resource: 'volatiles', yield: 34, hazard: 1,
    blurb: 'Rain forests under twin moons', site: 'Sunken greenhouse' },
  { name: 'Cindrel',   x: 1580, y: 430,  r: 96,  kind: 'ember',   hue: 18,  resource: 'alloy',     yield: 42, hazard: 3,
    blurb: 'Basalt seas, glass rain', site: 'Obsidian foundry' },
  { name: 'Nacre',     x: 2450, y: 660,  r: 132, kind: 'ocean',   hue: 195, resource: 'volatiles', yield: 38, hazard: 1,
    blurb: 'One shallow pearl ocean', site: 'Tide organ reef', ring: true },
  { name: 'Vesperine', x: 3260, y: 480,  r: 88,  kind: 'violet',  hue: 272, resource: 'data',      yield: 55, hazard: 2,
    blurb: 'Auroras that hum in chords', site: 'Listening spires' },
  { name: 'Ochrelune', x: 620,  y: 1500, r: 104, kind: 'desert',  hue: 38,  resource: 'alloy',     yield: 36, hazard: 2,
    blurb: 'Dune seas over buried rivers', site: 'Caravan wreck' },
  { name: 'Sable Ice', x: 1450, y: 1320, r: 122, kind: 'ice',     hue: 205, resource: 'volatiles', yield: 46, hazard: 2,
    blurb: 'Black ice, blue geysers', site: 'Frozen observatory' },
  { name: 'Threnody',  x: 2320, y: 1480, r: 92,  kind: 'violet',  hue: 318, resource: 'data',      yield: 68, hazard: 4,
    blurb: 'A world that echoes back', site: 'Echo vault' },
  { name: 'Gloamreach',x: 3180, y: 1420, r: 138, kind: 'ember',   hue: 262, resource: 'alloy',     yield: 74, hazard: 4,
    blurb: 'Storm giant, metal rain', site: 'Skyhook ruins', ring: true },
  { name: 'First Light',x: 1900, y: 2220, r: 110, kind: 'jungle', hue: 84,  resource: 'data',      yield: 90, hazard: 3,
    blurb: 'The far garden of the Drift', site: 'Seed ark' },
];

export const STATION = { name: 'Haven Spire', x: 1900, y: 1050, r: 86 };

// Bought at Haven Spire with the resource named; levels stack.
export const UPGRADES = [
  { id: 'engine',  key: '1', name: 'Ion Engine',    cost: 30, resource: 'alloy',     text: '+22% thrust, less fuel burn' },
  { id: 'scanner', key: '2', name: 'Deep Scanner',  cost: 25, resource: 'data',      text: 'Scan from farther, twice as fast' },
  { id: 'plating', key: '3', name: 'Hull Plating',  cost: 30, resource: 'alloy',     text: '+40 max hull, repair 40 now' },
  { id: 'tanks',   key: '4', name: 'Drop Tanks',    cost: 25, resource: 'volatiles', text: '+50 max fuel, refuel 50 now' },
  { id: 'cargo',   key: '5', name: 'Cargo Lattice', cost: 20, resource: 'data',      text: '+60 cargo hold' },
];

// Upgrade panel geometry, shared by the renderer and mouse handling.
export const PANEL = { x: 330, y: 150, w: 620, rowH: 64, top: 238 };

export const RESOURCE_LABEL = { alloy: 'ALLOY', volatiles: 'VOLATILES', data: 'SURVEY DATA' };
export const RESOURCE_ICON = { alloy: '◆', volatiles: '⬢', data: '✦' };
export const RESOURCE_COLOR = { alloy: '#ffb454', volatiles: '#4fe3c1', data: '#c792ff' };

export const GOAL = { planets: 9, relics: 3 };
export const START = { fuel: 100, hull: 100, cargoCap: 120 };
