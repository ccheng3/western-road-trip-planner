(function (root, factory) {
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = factory();
  } else {
    root.TripData = factory();
  }
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const PROJECTION_BOUNDS = {
    lonMin: -125.9,
    lonMax: -101.2,
    latMin: 30.4,
    latMax: 49.9,
    cosLat: Math.cos((40.2 * Math.PI) / 180)
  };

  const STATES = [
    { code: 'WA', label: [-120.5, 47.4], pts: [[-124.73,48.38],[-123.1,48.15],[-122.75,48.12],[-122.42,47.55],[-122.48,48.5],[-122.76,49.0],[-117.04,49.0],[-117.04,46.0],[-118.99,46.0],[-120.8,45.66],[-122.2,45.6],[-122.76,45.64],[-123.38,46.16],[-123.96,46.27],[-124.16,46.96],[-124.73,48.38]] },
    { code: 'OR', label: [-120.6, 44.0], pts: [[-124.21,42.0],[-117.02,42.0],[-117.02,43.8],[-117.24,44.4],[-116.82,45.0],[-116.47,45.58],[-116.92,46.0],[-118.99,46.0],[-120.8,45.66],[-122.2,45.6],[-122.76,45.64],[-123.38,46.16],[-123.96,46.27],[-124.02,45.5],[-124.07,44.63],[-124.56,42.84],[-124.21,42.0]] },
    { code: 'CA', label: [-120.2, 37.2], pts: [[-124.21,42.0],[-120.0,42.0],[-120.0,39.0],[-114.63,35.0],[-114.57,34.25],[-114.72,33.42],[-114.72,32.72],[-117.12,32.53],[-117.26,32.72],[-117.83,33.62],[-118.42,33.92],[-119.22,34.25],[-120.47,34.45],[-120.86,35.37],[-121.95,36.60],[-122.42,37.75],[-123.02,38.00],[-123.80,39.31],[-124.41,40.44],[-124.16,41.75],[-124.21,42.0]] },
    { code: 'NV', label: [-116.9, 39.4], pts: [[-120.0,42.0],[-114.04,42.0],[-114.04,36.15],[-114.70,36.05],[-114.63,35.0],[-120.0,39.0],[-120.0,42.0]] },
    { code: 'ID', label: [-114.5, 44.3], pts: [[-117.04,49.0],[-116.05,49.0],[-116.05,48.0],[-115.65,47.3],[-114.6,46.7],[-114.0,45.6],[-113.4,44.6],[-112.1,44.5],[-111.05,44.5],[-111.05,42.0],[-117.02,42.0],[-117.02,43.8],[-117.24,44.4],[-116.82,45.0],[-116.47,45.58],[-116.92,46.0],[-117.04,46.0],[-117.04,49.0]] },
    { code: 'MT', label: [-109.7, 46.9], pts: [[-116.05,49.0],[-104.04,49.0],[-104.04,45.0],[-111.05,45.0],[-111.05,44.5],[-112.1,44.5],[-113.4,44.6],[-114.0,45.6],[-114.6,46.7],[-115.65,47.3],[-116.05,48.0],[-116.05,49.0]] },
    { code: 'WY', label: [-107.6, 43.0], pts: [[-111.05,45.0],[-104.05,45.0],[-104.05,41.0],[-111.05,41.0],[-111.05,45.0]] },
    { code: 'UT', label: [-111.6, 39.4], pts: [[-114.04,42.0],[-111.05,42.0],[-111.05,41.0],[-109.05,41.0],[-109.05,37.0],[-114.04,37.0],[-114.04,42.0]] },
    { code: 'AZ', label: [-111.7, 34.3], pts: [[-114.04,37.0],[-109.05,37.0],[-109.05,31.33],[-111.07,31.33],[-114.81,32.50],[-114.72,32.72],[-114.72,33.42],[-114.57,34.25],[-114.63,35.0],[-114.70,36.05],[-114.04,36.15],[-114.04,37.0]] },
    { code: 'CO', label: [-105.5, 39.0], pts: [[-109.05,41.0],[-102.05,41.0],[-102.05,37.0],[-109.05,37.0],[-109.05,41.0]] },
    { code: 'NM', label: [-106.0, 34.4], pts: [[-109.05,37.0],[-103.00,37.0],[-103.00,32.0],[-106.62,32.0],[-106.53,31.78],[-108.21,31.78],[-108.21,31.33],[-109.05,31.33],[-109.05,37.0]] },
    { code: 'TX', label: [-104.2, 31.1], pts: [[-106.62,32.0],[-103.00,32.0],[-103.00,30.4],[-105.2,30.4],[-106.53,31.78],[-106.62,32.0]], subtle: true }
  ];

  const NODES = {
    // Origin
    irvine:     { name: 'Irvine', state: 'CA', lon: -117.83, lat: 33.68, major: true, origin: true, dx: 12, dy: 4, anchor: 'start' },

    // Major Western Interstate Cities
    sandiego:   { name: 'San Diego', state: 'CA', lon: -117.16, lat: 32.72, major: true, dx: -10, dy: 14, anchor: 'end' },
    la:         { name: 'Los Angeles', state: 'CA', lon: -118.24, lat: 34.05, major: true, dx: -11, dy: 2, anchor: 'end' },
    sf:         { name: 'San Francisco', state: 'CA', lon: -122.42, lat: 37.77, major: true, dx: -11, dy: 4, anchor: 'end' },
    sacramento: { name: 'Sacramento', state: 'CA', lon: -121.49, lat: 38.58, major: true, dx: 10, dy: -6, anchor: 'start' },
    reno:       { name: 'Reno', state: 'NV', lon: -119.81, lat: 39.53, major: true, dx: 10, dy: -5, anchor: 'start' },
    vegas:      { name: 'Las Vegas', state: 'NV', lon: -115.14, lat: 36.17, major: true, dx: -10, dy: -7, anchor: 'end' },
    phoenix:    { name: 'Phoenix', state: 'AZ', lon: -112.07, lat: 33.45, major: true, dx: -10, dy: 14, anchor: 'end' },
    tucson:     { name: 'Tucson', state: 'AZ', lon: -110.97, lat: 32.22, major: true, dx: 9, dy: 13, anchor: 'start' },
    flagstaff:  { name: 'Flagstaff', state: 'AZ', lon: -111.65, lat: 35.20, major: true, dx: 10, dy: -5, anchor: 'start' },
    slc:        { name: 'Salt Lake City', state: 'UT', lon: -111.89, lat: 40.76, major: true, dx: 10, dy: -6, anchor: 'start' },
    denver:     { name: 'Denver', state: 'CO', lon: -104.99, lat: 39.74, major: true, dx: 10, dy: 3, anchor: 'start' },
    albuq:      { name: 'Albuquerque', state: 'NM', lon: -106.65, lat: 35.08, major: true, dx: 10, dy: 11, anchor: 'start' },
    santafe:    { name: 'Santa Fe', state: 'NM', lon: -105.94, lat: 35.69, major: true, dx: 10, dy: -4, anchor: 'start' },
    elpaso:     { name: 'El Paso', state: 'TX', lon: -106.49, lat: 31.76, major: true, dx: 10, dy: 4, anchor: 'start' },
    cheyenne:   { name: 'Cheyenne', state: 'WY', lon: -104.82, lat: 41.14, major: true, dx: 10, dy: 4, anchor: 'start' },
    boise:      { name: 'Boise', state: 'ID', lon: -116.20, lat: 43.62, major: true, dx: 9, dy: -6, anchor: 'start' },
    portland:   { name: 'Portland', state: 'OR', lon: -122.68, lat: 45.52, major: true, dx: -10, dy: 4, anchor: 'end' },
    seattle:    { name: 'Seattle', state: 'WA', lon: -122.33, lat: 47.61, major: true, dx: -10, dy: 4, anchor: 'end' },
    spokane:    { name: 'Spokane', state: 'WA', lon: -117.43, lat: 47.66, major: true, dx: 9, dy: -6, anchor: 'start' },
    billings:   { name: 'Billings', state: 'MT', lon: -108.50, lat: 45.78, major: true, dx: 10, dy: 4, anchor: 'start' },
    eugene:     { name: 'Eugene', state: 'OR', lon: -123.09, lat: 44.05, major: true, dx: -10, dy: 4, anchor: 'end' },

    // Interstate Highway Junctions
    sb:         { name: 'San Bernardino', state: 'CA', lon: -117.29, lat: 34.11, major: false },
    ps:         { name: 'Palm Springs', state: 'CA', lon: -116.54, lat: 33.83, major: false },
    yuma:       { name: 'Yuma', state: 'AZ', lon: -114.62, lat: 32.69, major: false },
    barstow:    { name: 'Barstow', state: 'CA', lon: -117.02, lat: 34.90, major: false },
    kingman:    { name: 'Kingman', state: 'AZ', lon: -114.05, lat: 35.19, major: false },
    stgeorge:   { name: 'St. George', state: 'UT', lon: -113.56, lat: 37.10, major: false },
    covefort:   { name: 'Cove Fort', state: 'UT', lon: -112.59, lat: 38.60, major: false },
    gj:         { name: 'Grand Junction', state: 'CO', lon: -108.55, lat: 39.06, major: false },
    cosprings:  { name: 'Colorado Springs', state: 'CO', lon: -104.82, lat: 38.83, major: false },
    lascruces:  { name: 'Las Cruces', state: 'NM', lon: -106.78, lat: 32.32, major: false },
    bakersfield:{ name: 'Bakersfield', state: 'CA', lon: -119.02, lat: 35.37, major: false },
    tracy:      { name: 'Tracy (I-580)', state: 'CA', lon: -121.43, lat: 37.74, major: false },
    redding:    { name: 'Redding', state: 'CA', lon: -122.39, lat: 40.59, major: false },
    twinfalls:  { name: 'Twin Falls', state: 'ID', lon: -114.46, lat: 42.56, major: false },
    butte:      { name: 'Butte', state: 'MT', lon: -112.53, lat: 46.00, major: false },
    missoula:   { name: 'Missoula', state: 'MT', lon: -114.00, lat: 46.87, major: false }
  };

  // [from, to, approxMiles, highway]
  const EDGES = [
    ['irvine', 'la', 42, 'I-5'],
    ['irvine', 'sandiego', 85, 'I-5'],
    ['irvine', 'sb', 48, 'I-15'],
    ['la', 'sb', 60, 'I-10'],

    ['sb', 'ps', 55, 'I-10'],
    ['ps', 'phoenix', 270, 'I-10'],
    ['sandiego', 'yuma', 170, 'I-8'],
    ['yuma', 'phoenix', 185, 'I-8'],
    ['phoenix', 'tucson', 115, 'I-10'],
    ['tucson', 'lascruces', 275, 'I-10'],
    ['lascruces', 'elpaso', 45, 'I-10'],

    ['sb', 'barstow', 70, 'I-15'],
    ['barstow', 'vegas', 155, 'I-15'],
    ['barstow', 'kingman', 210, 'I-40'],
    ['kingman', 'flagstaff', 145, 'I-40'],
    ['phoenix', 'flagstaff', 145, 'I-17'],
    ['flagstaff', 'albuq', 325, 'I-40'],
    ['vegas', 'stgeorge', 120, 'I-15'],
    ['stgeorge', 'covefort', 125, 'I-15'],
    ['covefort', 'slc', 175, 'I-15'],

    ['covefort', 'gj', 295, 'I-70'],
    ['gj', 'denver', 245, 'I-70'],
    ['lascruces', 'albuq', 225, 'I-25'],
    ['albuq', 'santafe', 65, 'I-25'],
    ['santafe', 'cosprings', 315, 'I-25'],
    ['cosprings', 'denver', 70, 'I-25'],
    ['denver', 'cheyenne', 102, 'I-25'],

    ['sf', 'sacramento', 88, 'I-80'],
    ['sacramento', 'reno', 132, 'I-80'],
    ['reno', 'slc', 520, 'I-80'],
    ['slc', 'cheyenne', 440, 'I-80'],

    ['la', 'bakersfield', 110, 'I-5'],
    ['bakersfield', 'tracy', 215, 'I-5'],
    ['tracy', 'sf', 60, 'I-580'],
    ['tracy', 'sacramento', 65, 'I-5'],
    ['sacramento', 'redding', 162, 'I-5'],
    ['redding', 'eugene', 315, 'I-5'],
    ['eugene', 'portland', 110, 'I-5'],
    ['portland', 'seattle', 174, 'I-5'],

    ['slc', 'twinfalls', 218, 'I-84'],
    ['twinfalls', 'boise', 128, 'I-84'],
    ['boise', 'portland', 430, 'I-84'],
    ['slc', 'butte', 415, 'I-15'],
    ['cheyenne', 'billings', 455, 'I-90'],
    ['butte', 'billings', 230, 'I-90'],
    ['butte', 'missoula', 120, 'I-90'],
    ['missoula', 'spokane', 200, 'I-90'],
    ['spokane', 'seattle', 280, 'I-90']
  ];

  const SHIELDS = [
    [-121.1, 36.8, 'I-5'],
    [-122.4, 42.3, 'I-5'],
    [-114.6, 33.7, 'I-10'],
    [-108.9, 32.3, 'I-10'],
    [-115.8, 35.4, 'I-15'],
    [-112.1, 43.3, 'I-15'],
    [-115.3, 34.9, 'I-40'],
    [-109.1, 35.1, 'I-40'],
    [-110.5, 39.0, 'I-70'],
    [-116.8, 40.7, 'I-80'],
    [-108.0, 41.4, 'I-80'],
    [-118.9, 44.8, 'I-84'],
    [-119.8, 47.4, 'I-90'],
    [-106.2, 43.7, 'I-90'],
    [-105.0, 37.3, 'I-25'],
    [-115.8, 32.7, 'I-8'],
    [-111.9, 34.3, 'I-17']
  ];

  const PRESETS = {
    desert:  ['sandiego', 'phoenix', 'tucson', 'flagstaff', 'vegas'],
    pacific: ['la', 'sf', 'sacramento', 'eugene', 'portland', 'seattle'],
    rockies: ['vegas', 'slc', 'denver', 'santafe', 'albuq', 'flagstaff'],
    grand:   ['la', 'sf', 'portland', 'seattle', 'spokane', 'billings', 'denver', 'albuq', 'phoenix']
  };

  return { PROJECTION_BOUNDS, STATES, NODES, EDGES, SHIELDS, PRESETS };
});
