export const places = {
  junction: {
    label: 'Princeton Jct.',
    title: 'West Windsor, New Jersey.',
    kicker: '01 / HOME TERRITORY',
    description: 'New Jersey roots, close to the Dinky and the Northeast Corridor.',
    section: '#about',
    link: 'A little more about me',
    point: [162, 486],
    labelPosition: 'below',
    region: 'corridor',
    chapter: 'West Windsor',
    note: 'NEW JERSEY ROOTS',
  },
  princeton: {
    label: 'Princeton',
    title: 'Princeton, New Jersey.',
    kicker: '02 / THE EDUCATION STOP',
    description:
      'Electrical and Computer Engineering, Class of 2025. Research, robotics, Bhangra, and Butler College.',
    section: '#about',
    link: 'Explore my background',
    point: [42, 486],
    labelPosition: 'above-right',
    region: 'corridor',
    chapter: 'Princeton',
    note: 'ECE · CLASS OF 2025',
  },
  sf: {
    label: 'San Francisco Bay Area',
    title: 'San Francisco Bay Area.',
    kicker: '03 / A WEST COAST CHAPTER',
    description:
      'Growth investing at WestBridge Capital, summer 2024. A chapter on the other coast.',
    section: '#work',
    link: 'Explore my work',
    coordinates: [-122.4194, 37.7749],
    region: 'us',
    chapter: 'The Bay Area',
    note: 'WESTBRIDGE · SUMMER 2024',
  },
  nyc: {
    label: 'New York Penn',
    title: 'New York, New York.',
    kicker: '04 / THE CURRENT STOP',
    description: 'Working in Applied Operations at Crosby. New Jersey roots, New York connections.',
    section: '#work',
    link: 'Explore my work',
    point: [495, 80],
    labelPosition: 'left',
    region: 'corridor',
    chapter: 'New York',
    note: 'CROSBY · NOW',
  },
  brunswick: {
    label: 'New Brunswick',
    title: 'Along the corridor.',
    kicker: 'A CONNECTION ALONG THE WAY',
    description:
      'One of the selected stops connecting Princeton Junction and New York on NJ Transit’s Northeast Corridor line.',
    section: '#detours',
    link: 'Take a worthwhile detour',
    point: [282, 393],
    labelPosition: 'left',
    region: 'corridor',
  },
  newark: {
    label: 'Newark Penn',
    title: 'Newark Penn Station.',
    kicker: 'A GOOD CONNECTION',
    description: 'Where the Northeast Corridor meets PATH. Different routes, shared destinations.',
    section: '#contact',
    link: 'Make a connection',
    point: [322, 314],
    labelPosition: 'left',
    region: 'corridor',
  },
  secaucus: {
    label: 'Secaucus Jct.',
    title: 'Secaucus Junction.',
    kicker: 'THE TRANSFER STOP',
    description:
      'A meeting point for New Jersey’s rail network, and one more connection before the Hudson.',
    section: '#detours',
    link: 'Explore my interests',
    point: [424, 206],
    labelPosition: 'left',
    region: 'corridor',
  },
};

export const chapters = ['junction', 'princeton', 'sf', 'nyc'];

// Owner-confirmed travel destinations belong only on the separate travel page.
// Each entry: { id, label, coordinates: [longitude, latitude], description }.
export const travelStops = [];

export const project = ([longitude, latitude]) => [
  ((longitude + 180) * 1000) / 360,
  ((90 - latitude) * 500) / 180,
];
