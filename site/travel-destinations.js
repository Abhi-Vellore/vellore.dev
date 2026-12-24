import { travelStops } from './travel-data.js';

// Editorial destinations, not a catalogue of photo geotags. The original place
// index stays intact so older links and browser notes can still be recovered.
const collections = [
  ['new-jersey', 'New Jersey', (p) => p.area === 'New Jersey'],
  [
    'bay-area',
    'San Francisco & the Bay',
    (p) => ['san-francisco', 'san-mateo', 'san-ramon', 'sausalito', 'tiburon'].includes(p.id),
  ],
  [
    'los-angeles',
    'Los Angeles',
    (p) => ['los-angeles', 'santa-monica', 'beverly-hills', 'glendale'].includes(p.id),
  ],
  ['central-coast', 'California coast', (p) => ['morro-bay', 'pleasure-point'].includes(p.id)],
  [
    'redwoods',
    'Redwoods & Northern California',
    (p) => ['shasta-lake', 'big-bar', 'crescent-city', 'orick'].includes(p.id),
  ],
  [
    'tokyo',
    'Tokyo',
    (p) =>
      [
        'chuo-city',
        'shibuya',
        'taito-city',
        'chiyoda-city',
        'shinjuku-city',
        'koto-city',
        'sumida-city',
      ].includes(p.id),
  ],
  [
    'fuji-hakone',
    'Fuji & Hakone',
    (p) => ['hakone', 'oshino', 'fujikawaguchiko', 'fujiyoshida', 'fuji'].includes(p.id),
  ],
  ['hiroshima', 'Hiroshima & Miyajima', (p) => ['hiroshima', 'hatsukaichi'].includes(p.id)],
  ['canadian-rockies', 'Canadian Rockies', (p) => p.countryCode === 'CA'],
  ['baltimore-region', 'Baltimore & Maryland', (p) => p.area === 'Maryland'],
  ['washington', 'Washington, D.C.', (p) => ['washington', 'brambleton'].includes(p.id)],
  ['acadia', 'Acadia & the Maine coast', (p) => p.area === 'Maine'],
  [
    'big-island',
    'Hawaiʻi · Big Island',
    (p) => ['kailua-kona', 'volcano', 'kalaoa'].includes(p.id),
  ],
  ['maui', 'Maui', (p) => ['kihei', 'wailea-makena', 'hana', 'haiku-pauwela'].includes(p.id)],
  ['kauai', 'Kauaʻi', (p) => ['wailua-homesteads', 'wailua'].includes(p.id)],
  ['oslo', 'Oslo', (p) => ['oslo', 'brums-verk'].includes(p.id)],
  ['orlando', 'Orlando', (p) => p.area === 'Florida'],
  [
    'catskills',
    'Catskills & Hudson Valley',
    (p) => ['poughkeepsie', 'haines-falls', 'hunter'].includes(p.id),
  ],
  ['mount-rainier', 'Mount Rainier', (p) => ['packwood', 'ashford'].includes(p.id)],
  ['boston', 'Boston & Cambridge', (p) => p.id === 'cambridge'],
  [
    'philadelphia',
    'Philadelphia & the Brandywine Valley',
    (p) => ['philadelphia', 'kennett-square', 'swarthmore'].includes(p.id),
  ],
  ['madison', 'Madison', (p) => ['middleton', 'madison'].includes(p.id)],
  ['tulum', 'Tulum', (p) => ['tulum', 'crucero-de-las-ruinas-de-tulum'].includes(p.id)],
  [
    'chennai',
    'Chennai & the coast',
    (p) => ['chennai', 'tamaraipakkam', 'karanai', 'mahabalipuram'].includes(p.id),
  ],
  [
    'andhra-pradesh',
    'Tirupati & Andhra Pradesh',
    (p) => ['tirupati', 'srikalahasti', 'ramapuram', 'gurivindapudi', 'kasumuru'].includes(p.id),
  ],
  [
    'tamil-nadu',
    'Tamil Nadu',
    (p) =>
      [
        'tiruchirappalli',
        'thiruttani',
        'chidambaram',
        'kumbakonam',
        'thanjavur',
        'tiruvannamalai',
      ].includes(p.id),
  ],
  ['norwegian-highlands', 'Norwegian highlands', (p) => p.id === 'ustaoset'],
  ['kings-canyon', 'Kings Canyon', (p) => p.id === 'grant-grove'],
  ['olympic', 'Olympic Peninsula', (p) => p.id === 'port-angeles'],
  ['oregon-coast', 'Oregon coast', (p) => p.id === 'florence'],
];
const buckets = new Map();
for (const place of travelStops) {
  const [id, label] = collections.find(([, , matches]) => matches(place)) || [
    place.id,
    place.label,
  ];
  if (!buckets.has(id)) buckets.set(id, { ...place, id, label, sources: [] });
  buckets.get(id).sources.push(place);
}
export const travelDestinations = [...buckets.values()].map((p) => ({
  ...p,
  coordinates: [0, 1].map(
    (axis) => p.sources.reduce((sum, s) => sum + s.coordinates[axis], 0) / p.sources.length,
  ),
  description: `${p.label} · ${p.country}`,
}));
export const destinationFor = (id) =>
  travelDestinations.find((p) => p.id === id || p.sources.some((s) => s.id === id));
