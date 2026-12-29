// Everything that differs between tracks: data files, scenery, car figures, starting points.
const TRACKS = {
  hill: {
    kind: 'Hill climb, 19.3 km', art: 'art/hill.webp',
    outline: 'M4,11 7,12 7,15 8,17 10,19 10,21 12,23 14,25 16,27 17,29 20,30 20,32 22,33 22,36 24,38 27,38 29,37 30,36 32,38 32,40 33,41 34,41 36,43 37,45 38,45 41,45 43,45 44,46 46,46 46,47 48,47 51,47 53,48 54,49 54,46 53,45 52,43 52,41 53,43 56,43 58,42 58,42 59,41 61,40 61,41 62,41 62,42 63,45 64,44 66,44 69,44 71,43 73,41 75,41 78,41 80,40 83,40 83,37 82,34 84,34 86,33 87,31 89,31 92,31 95,30 96,28 96,26 94,28 91,28 93,27', // the course seen from above, for the menu
    name: 'Mountain climb', key: '', data: 'track.json', terrain: 'terrain.json', loop: false,
    lead: 'A 19.3 km mountain climb with 1,440 m of elevation gain. The translucent blue car replays the 8:29.497 reference run.',
    loading: 'Loading the mountain…', ref: 509.497, z0: 2800, near: .4,
    sectors: [4000, 8247, 13255], // the ends of sectors 2 and 3 are the reference run's own split points
    starts: [['Start line', 0], ['Hairpins, km 9', 8950], ['Above the trees, km 13', 12900], ['Final stretch, km 17', 16700]],
    sky: 0x1f5fb4, haze: 0x9cc3ea, fog: [900, 8000], chartMax: 75, marks: [0, 100, 200],
    colors: { pine: 0x33512f, grass: 0x68763d, dirt: 0x9a6a4e, rock: 0x8a5f4f, scree: 0x7d6a60, verge: 0x9a6a4e },
    asphalt: '#8d8782', centreLine: true, rocks: .12,
    car: {
      model: 'single-seater', wb: 2.7, a: 1.38, b: 1.32, kz2: 1.45, mu: 1.68, aero: .0001, B: 17, C: 1.4, vmax: 80, gmax: 2.4,
      ratio: [392.2, 303.1, 248, 207.6, 176.1, 153], up: 10900, down: 8900, idle: 4200, clutch: 7600, // rpm per m/s, per gear
      full: [[0, .75], [10, .85], [20, .98], [30, .98], [40, .88], [50, .69], [60, .53], [70, .36], [80, .1], [90, -.2]], // net G at full throttle
      coast: v => .16 + .0032 * v, brake: v => 1.05 + .02 * v,
      eye: [0, 1.42, .75], nose: [0, .92, -1.1], look: [.45, .75]
    }
  },
  loop: {
    kind: 'Circuit, 20.8 km', art: 'art/loop.webp',
    outline: 'M41,55 38,54 36,56 33,55 30,54 28,53 26,50 23,48 22,46 22,42 22,39 21,36 20,33 17,32 20,30 22,28 24,26 25,22 26,20 29,18 31,15 29,13 28,11 30,8 33,8 35,9 38,9 40,7 43,6 46,5 49,4 49,7 50,10 53,11 56,11 60,12 62,14 65,13 68,11 70,12 68,14 70,13 73,12 74,9 77,9 79,11 81,13 82,15 83,18 80,18 78,21 78,24 76,26 74,29 71,30 68,31 65,31 66,33 68,35 67,37 64,39 61,41 58,42 55,44 53,46 50,47 47,49 45,52 43,54 41,56Z', // the course seen from above, for the menu
    name: 'Hill Loop', key: 'loop-', data: 'loop.json', terrain: 'loop-terrain.json', loop: true,
    lead: 'A 20.8 km forest circuit with over 300 m between its lowest and highest points. Lap after lap, against a 5:19.546 reference run.',
    loading: 'Loading the forest…', ref: 319.546, z0: 280, near: .3,
    sectors: [5000, 10500, 16000],
    starts: [['Start line', 0], ['Valley, km 7', 6900], ['Carousel, km 12', 11700], ['Long straight, km 17', 17100]],
    sky: 0x2a68b8, haze: 0xb4cde2, fog: [500, 6000], chartMax: 108, marks: [0, 100, 200, 300],
    colors: { pine: 0x2c4a26, grass: 0x56782f, dirt: 0x6f7a3a, rock: 0x6a6d4a, scree: 0x6a6d4a, verge: 0x64843a },
    asphalt: '#5f6064', tone: 70, centreLine: false, rocks: .015,
    carousel: [12105, 12215], bridge: 4042, vertical: .6, // share of crest and dip G-forces that reaches the tyres
    car: { // figures measured from the reference run
      model: 'hypercar', wb: 2.95, a: 1.5, b: 1.45, kz2: 1.6, mu: 2.05, aero: .00016, B: 17, C: 1.4, vmax: 104, gmax: 3.4,
      ratio: [352, 255, 199, 160, 128.6, 107, 88], up: 8900, down: 8000, idle: 3400, clutch: 6400,
      full: [[0, 1.1], [10, 1.28], [28, 1.32], [46, 1.24], [54, .76], [60, .62], [68, .53], [76, .36], [84, .2], [92, .09], [102, 0], [110, -.2]],
      coast: v => .15 + .0045 * v, brake: v => 1.25 + .021 * v,
      eye: [0, .97, .12], nose: [0, .74, -1.75], look: [.5, .55]
    }
  },
  island: {
    kind: 'Rally stage, 10.4 km', art: 'art/island.webp',
    outline: 'M6,25 4,27 4,28 6,28 8,29 10,28 11,27 14,26 16,27 18,27 20,26 22,26 24,26 26,27 28,28 30,26 32,26 33,25 35,26 38,27 40,26 41,28 43,28 44,30 44,33 45,31 45,33 46,35 46,38 46,40 47,42 47,41 49,39 51,38 53,39 55,39 55,37 57,37 57,40 59,40 60,38 60,35 60,33 61,32 63,31 64,30 64,28 63,26 63,24 65,23 67,21 67,21 68,22 67,24 70,24 72,24 74,23 76,23 78,24 80,24 82,23 85,23 87,22 89,21 91,20 94,20 96,18 96,18 94,18 91,18', // the course seen from above, for the menu
    name: 'Island Rally', key: 'island-', data: 'island.json', terrain: 'island-terrain.json', loop: false, rally: true,
    lead: 'A 10.4 km rally stage from one side of a mountainous Atlantic island to the other: up to the pass, down into the next valley. Narrow road, real corners. The reference run (7:51) is approximate.',
    loading: 'Loading the island…', ref: 471.2, z0: 300, near: .12,
    sectors: [2300, 4300, 7300],
    directions: ['South to north', 'North to south'],
    reverse: { // the same road driven the other way; its own reference run and best times
      key: 'island-rev-', ref: 474.2, sectors: [3050, 6050, 8050],
      starts: [['Start line', 0], ['Mid-climb, km 3', 3350], ['Mountain pass, km 6', 5950], ['Descent, km 8', 8350]],
      lead: 'The island stage the other way round: a longer climb to the pass, then the steep valley road down to the south. The reference run (7:54) is an estimate.'
    },
    starts: [['Start line', 0], ['Mid-climb, km 2', 2000], ['Mountain pass, km 4', 3950], ['Descent, km 7', 7000]],
    sky: 0x6f93b4, haze: 0xc9d5da, fog: [250, 4200], mist: [800, 975, 420], chartMax: 45, marks: [0, 50, 100, 150], // mist: from, to (altitude, m), visibility
    colors: { pine: 0x2f5a2a, grass: 0x44662d, dirt: 0x75593f, rock: 0x6b5d50, scree: 0x4a7030, verge: 0x5b6b3c },
    asphalt: '#56585c', tone: 66, centreLine: false, rocks: .05, houses: 26,
    half: 3.3, shoulder: 4.35, soft: 3.9, wall: 3.75, edge: 4.75, // road cross-section, m from the centre line
    car: { // about 200 hp and 800 kg, rear-wheel drive, no turbo. rwd and loose set how easily the tail comes round
      model: 'hatch', wb: 2.3, a: 1.12, b: 1.18, kz2: 1.1, mu: 1.21, aero: .00001, B: 13, C: 1.4, vmax: 48, gmax: 1.8,
      rwd: .62, loose: .74, damp: 1.9,
      ratio: [560, 430, 349, 296, 252, 216], up: 8500, down: 6300, idle: 2600, clutch: 6200,
      full: [[0, .58], [10, .6], [15, .6], [20, .55], [25, .46], [30, .37], [35, .29], [40, .2], [45, .12], [50, .04], [55, -.05]],
      coast: v => .1 + .004 * v, brake: v => .98,
      eye: [-.32, 1.1, .16], nose: [0, .98, -1.05], look: [.72, .5],
      sound: { turbo: false, orders: { low: [.001,.003,.008,.183,.082,.144,.135,1.0,.299,.037,.166,.758,.299,.251,.264,.614,.303,.175,.133,.263,.14,.056,.045,.113,.068,.106,.127,.174,.138,.123,.132,.156,.098,.066,.089,.102,.06,.024,.066,.084,.064,.046,.04,.042,.02,.019,.052,.04], high: [.002,.005,.023,.717,.26,.38,.058,1.0,.536,.083,.429,.763,.349,.285,.1,.378,.156,.065,.195,.28,.194,.178,.135,.221,.123,.086,.106,.184,.138,.095,.074,.094,.073,.029,.029,.07,.058,.044,.077,.105,.095,.059,.049,.067,.052,.026,.026,.041], off: [.002,.006,.022,.651,.218,.393,.058,1.0,.564,.085,.431,.892,.39,.21,.255,.537,.233,.079,.183,.339,.242,.186,.161,.215,.122,.086,.145,.187,.133,.107,.108,.13,.091,.053,.065,.085,.046,.047,.071,.084,.078,.062,.056,.062,.043,.029,.044,.043] } } // naturally aspirated four-cylinder
    }
  },
  bike: {
    kind: 'Enduro, 2.5 km', art: 'art/bike.webp',
    outline: 'M42,17 43,15 44,12 46,11 49,10 51,10 54,9 56,9 57,7 58,5 61,4 63,5 64,7 63,10 65,12 67,12 69,15 69,17 70,20 72,22 73,25 72,27 69,27 67,29 66,31 68,33 69,36 68,38 68,40 69,43 69,46 69,49 69,51 68,54 65,54 62,54 60,55 58,56 56,55 53,54 51,52 50,51 48,49 46,48 43,49 40,50 38,52 36,53 33,54 31,56 29,54 28,52 29,49 29,46 28,44 27,42 29,40 31,39 34,39 35,36 37,35 37,32 37,29 36,27 38,25 38,22 38,20 39,18 41,15 42,13', // the course seen from above, for the menu
    name: 'Bike Trial', key: 'bike-', data: 'bike.json', terrain: 'bike-terrain.json', loop: false, bike: true,
    lead: 'A 2.5 km enduro loop through the woods: fast dirt road, single track, a muddy stream bed and three steep climbs. Chase the reference run of 3:15. The layout is an approximation.',
    loading: 'Loading the woods…', ref: 195, z0: 540, near: .08,
    sectors: [790, 1390, 1930],
    starts: [['Start line', 0], ['Single track', 790], ['Stream', 1040], ['First climb', 1370], ['Last climb', 2150]],
    sky: 0xa3b0bb, haze: 0xc6cdd1, fog: [30, 620], chartMax: 16, marks: [0, 20, 40],
    colors: { pine: 0x5b5b3a, grass: 0x4c6433, dirt: 0x73553c, rock: 0x7b6a55, scree: 0x57693a, verge: 0x6a5538 },
    asphalt: '#7a6650', centreLine: false, rocks: 0, forest: 2600, half: 1.5, shoulder: 2,
    car: { // two-stroke enduro bike. Each surface: grip, drag (m/s²), roughness, and the pace (m/s) it can take before the bike starts to shake
      model: 'bike', wb: 1.48, a: .74, b: .74, kz2: 1, mu: .8, aero: 0, B: 10, C: 1.4, vmax: 21, gmax: 1.2, loose: .55,
      surface: [{ mu: .9, drag: .2, rough: .18, pace: 15.5 }, { mu: .85, drag: .3, rough: .3, pace: 11.5 }, { mu: .76, drag: .4, rough: .55, pace: 8.5 }, { mu: .84, drag: .5, rough: .5, pace: 9 }, { mu: .75, drag: .45, rough: .6, pace: 9 }],
      ratio: [1150, 820, 620, 500, 420, 360], up: 8600, down: 5200, idle: 1700, clutch: 4600,
      full: [[0, .95], [4, 1], [8, .92], [12, .7], [16, .47], [20, .24], [24, .02]],
      coast: v => .06 + .008 * v, brake: v => .8,
      eye: [0, 1.6, .3], nose: [0, 1.16, -.72], look: -.2,
      sound: { turbo: false, strokes: 2, backfire: false, orders: { low: [0,0.63,0,1,0,0.69,0,0.74,0,0.47,0,0.33,0,0.22,0,0.16,0,0.12,0,0.09,0,0.07,0,0.05,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0], high: [0,0.63,0.0,1.15,0.0,0.793,0.0,0.851,0.0,0.54,0.0,0.38,0.0,0.286,0.0,0.208,0.0,0.156,0.0,0.117,0.0,0.091,0.0,0.065,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0], off: [0.0,0.504,0.0,0.8,0.0,0.38,0.0,0.407,0.0,0.259,0.0,0.182,0.0,0.121,0.0,0.088,0.0,0.066,0.0,0.05,0.0,0.039,0.0,0.028,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0] } }
    }
  }
};
