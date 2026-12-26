# Jakriborg 3D

A first draft of Jakriborg in Hjärup, Sweden, that you can walk through in a web browser.

![The square in the 3D draft](preview-square.png)

Double-click `Start Jakriborg.bat`, or run `python -m http.server 8140 --bind 127.0.0.1` here and open http://127.0.0.1:8140/. Nothing is loaded from the internet.

Drag to look, W A S D to walk, left and right arrows to turn, Shift to run, F to fly (E up, Q down).

## What is real and what is guessed
- Real: the position and outline of every building, street, town wall and railway track, from OpenStreetMap.
- From photographs: the red, cream and white houses on the square, the steep gables, tiles, arched ground floors, lanterns and setts.
- Guessed: most colours, heights and window positions, how wide blocks are split into gables, and the trees, benches and lamp posts.

## Files
- `build_map.py` turns `data/osm.json` into `src/map.js`.
- `src/houses.js` builds houses, windows and doors; `src/textures.js` loads the pictures in `art/textures` and paints the other surfaces; `src/main.js` holds light, ground, trees and walking.
- `test.html` runs the checks (open it through the same server). `shots.sh` takes one picture per viewpoint.

## Credits
Cobbles, plaster, lawn, roof tiles and leaves (`art/textures`) are AI-generated with ChatGPT and edited to tile.
Map data © OpenStreetMap contributors, ODbL. three.js r187, MIT (`vendor/THREE-LICENSE`).
Reference only, no picture is included: photographs on Wikimedia Commons by Patrik Nylin, Johan Jönsson (Julle) and Gube1.
