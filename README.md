# SpeedTrack

A 3D racing prototype that runs in the browser, with four tracks and a ghost car to chase on each:

- **Mountain climb:** 19.3 km, 1,440 m of elevation gain, in a single-seater
- **Hill Loop:** a 20.8 km forest circuit, lap after lap, in a hypercar with a transparent cockpit
- **Island Rally:** a 10.4 km stage over a mountain pass, in a rear-wheel-drive 80s rally hatch, with pace notes and a handbrake. It can be driven in both directions
- **Bike Trial:** a 2.5 km enduro loop through the woods on a two-stroke bike: single track, a muddy stream bed, jumps and three steep climbs. Upright, the bike rolls over most things; leaning, even a small rock, log or mud can bring it down

## Controls

- Touch: drag your left thumb to steer; brake and gas on the right
- Keyboard: arrow keys or WASD, C camera, R return to the road, P pause; in Island Rally, Space is the handbrake; in Bike Trial, gas and brake tilt the bike in the air
- Gamepad: left stick and triggers, if the browser allows it

## Running it

The site is static. Serve the folder with any web server (for example `python3 -m http.server`) or use GitHub Pages. Opening `index.html` straight from disk will not work, because the game loads its data files with `fetch`.

## Installing it

SpeedTrack is a progressive web app. Open the published site in Chrome and press **Install app** in the menu, or use the install icon in the address bar. After the first visit it also works offline.

## Credits

Built with three.js r128 (MIT licence, bundled in `vendor/`).

The Island Rally road is derived from map data © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), available under the Open Database License (ODbL); so is `island.json`. Its reference run is approximate.

The Bike Trial layout is an artistic approximation. Its hills use EU-DEM elevation data, produced using Copernicus data and information funded by the European Union.

Unofficial, non-commercial fan project. Not affiliated with or endorsed by the channel, any driver, team or event. The road is approximate and the distant terrain is invented.
