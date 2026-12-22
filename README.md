# Ballistic calculator

A rifle ballistic calculator built for a phone. Set range, wind, shot angle and target speed, and it gives elevation and windage corrections in mils or MOA with turret clicks, a reticle hold picture, a trajectory chart and a range card you can copy.

## Files

- `index.html` – the whole app (layout, controls, chart, reticle, range card, saved rifles).
- `solver.js` – the ballistics solver, plain JavaScript with no dependencies. Works in the browser (`window.Ballistics`) and in Node (`require('./solver.js')`).

## IT Tools

- [`IT Tools/techflex-toolkit/`](IT%20Tools/techflex-toolkit/) – a local copy of the TechFlex Toolkit for Windows PCs, plus its web page in a dark academia theme. Separate from the calculator and under its own AGPL-3.0 licence.

## Running it

Open `index.html` in a browser, served from any static host. It needs no build step. If GitHub Pages is turned on for this repository, the app is at the Pages URL.

Settings and saved rifles are kept in the browser's local storage. When it runs as a Claude artifact, saved rifles also sync to the Claude account.

## How it calculates

- Point-mass solver using the standard G1 and G7 drag tables (monotone cubic interpolation), stepped with fourth-order Runge–Kutta in three dimensions.
- Air density from temperature, pressure and humidity, thinning with height along the path. Sea-level pressure is converted to station pressure using altitude.
- Range is line of sight. Uphill and downhill shots use the real gravity direction.
- Zero is found for a level shot in the current air. Spin drift uses Miller stability and the Litz formula. Coriolis uses the Earth's full rotation vector, including the vertical Eötvös effect.
- Muzzle velocity truing from an observed elevation at a known range.

Checked against [py-ballisticcalc](https://github.com/o-murphy/py_ballisticcalc): within 0.1 in at 1,000 yd for G1 and G7 loads, level and 20° uphill.

The built-in loads use typical published muzzle velocities and BCs. Use your own chronograph velocity and confirm against real drops before relying on the output.
