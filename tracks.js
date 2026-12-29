// Everything that differs between tracks: data files, scenery, car figures, starting points.
const TRACKS = {
  hill: {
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
    name: 'Island Rally', key: 'island-', data: 'island.json', terrain: 'island-terrain.json', loop: false, rally: true,
    lead: 'A 10.4 km rally stage from one side of a mountainous Atlantic island to the other: up to the pass, down into the next valley. Narrow road, real corners. The reference run (7:51) is approximate.',
    loading: 'Loading the island…', ref: 471.2, z0: 300, near: .12,
    sectors: [2300, 4300, 7300],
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
    name: 'Bike Trial', key: 'bike-', data: 'bike.json', terrain: 'bike-terrain.json', loop: false, bike: true,
    lead: 'A 2.5 km enduro loop through the woods: fast dirt road, single track, a muddy stream bed and three steep climbs. Chase the reference run of 6 minutes. The layout is an approximation.',
    loading: 'Loading the woods…', ref: 359.5, z0: 540, near: .08,
    sectors: [790, 1390, 1930],
    starts: [['Start line', 0], ['Single track', 790], ['Stream', 1040], ['First climb', 1370], ['Last climb', 2150]],
    sky: 0xa3b0bb, haze: 0xc6cdd1, fog: [30, 620], chartMax: 16, marks: [0, 20, 40],
    colors: { pine: 0x5b5b3a, grass: 0x4c6433, dirt: 0x73553c, rock: 0x7b6a55, scree: 0x57693a, verge: 0x6a5538 },
    asphalt: '#7a6650', centreLine: false, rocks: 0, forest: 2600, half: 1.5, shoulder: 2,
    car: { // two-stroke enduro bike. Each surface: grip, drag (m/s²), roughness, and the pace (m/s) it can take before the bike starts to shake
      model: 'bike', wb: 1.48, a: .74, b: .74, kz2: 1, mu: .8, aero: 0, B: 10, C: 1.4, vmax: 21, gmax: 1.2, loose: .55,
      surface: [{ mu: .84, drag: .25, rough: .18, pace: 13.8 }, { mu: .8, drag: .45, rough: .35, pace: 9.2 }, { mu: .62, drag: 1.5, rough: .8, pace: 5.2 }, { mu: .8, drag: .7, rough: .6, pace: 6.8 }, { mu: .68, drag: .6, rough: .7, pace: 7.2 }],
      ratio: [1150, 820, 620, 500, 420, 360], up: 8600, down: 5200, idle: 1700, clutch: 4600,
      full: [[0, .85], [4, .9], [8, .78], [12, .55], [16, .34], [20, .14], [24, -.05]],
      coast: v => .06 + .008 * v, brake: v => .8,
      eye: [0, 1.6, .3], nose: [0, 1.16, -.72], look: -.2,
      sound: { turbo: false, strokes: 2, backfire: false, orders: { low: [0,0.63,0,1,0,0.69,0,0.74,0,0.47,0,0.33,0,0.22,0,0.16,0,0.12,0,0.09,0,0.07,0,0.05,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0], high: [0,0.63,0.0,1.15,0.0,0.793,0.0,0.851,0.0,0.54,0.0,0.38,0.0,0.286,0.0,0.208,0.0,0.156,0.0,0.117,0.0,0.091,0.0,0.065,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0], off: [0.0,0.504,0.0,0.8,0.0,0.38,0.0,0.407,0.0,0.259,0.0,0.182,0.0,0.121,0.0,0.088,0.0,0.066,0.0,0.05,0.0,0.039,0.0,0.028,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0] } }
    }
  }
};
