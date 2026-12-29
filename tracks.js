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
    asphalt: '#5f6064', centreLine: false, rocks: .015,
    carousel: [12105, 12215], bridge: 4042, vertical: .6, // share of crest and dip G-forces that reaches the tyres
    car: { // figures measured from the reference run
      model: 'hypercar', wb: 2.95, a: 1.5, b: 1.45, kz2: 1.6, mu: 2.05, aero: .00016, B: 17, C: 1.4, vmax: 104, gmax: 3.4,
      ratio: [352, 255, 199, 160, 128.6, 107, 88], up: 8900, down: 8000, idle: 3400, clutch: 6400,
      full: [[0, 1.1], [10, 1.28], [28, 1.32], [46, 1.24], [54, .76], [60, .62], [68, .53], [76, .36], [84, .2], [92, .09], [102, 0], [110, -.2]],
      coast: v => .15 + .0045 * v, brake: v => 1.25 + .021 * v,
      eye: [0, .97, .12], nose: [0, .74, -1.75], look: [.5, .55]
    }
  }
};
