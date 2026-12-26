# Ballistic calculator

A rifle ballistic calculator built for a phone, installable to the home screen and usable with no signal. Set range, wind, shot angle and target speed, and it gives elevation and windage corrections in mils or MOA with turret clicks, a reticle hold picture, a trajectory chart and a range card you can copy.

## Install it on a phone

1. Turn on GitHub Pages: repository **Settings → Pages → Build and deployment → Deploy from a branch → `main` / `(root)` → Save**. On a free GitHub plan the repository must be public for Pages to work.
2. After a minute, open **https://drakejsheets77.github.io/ballistic-calculator/** on the phone.
3. Add it to the home screen:
   - **iPhone:** in Safari, tap Share, then **Add to Home Screen**.
   - **Android:** in Chrome, tap the ⋮ menu, then **Install app** (or **Add to Home screen**).

It then opens from its own icon, full screen, and works offline. Updates download in the background and show up the next time it opens.

Saved rifles in the installed app stay on the phone. To move rifles from the Claude version, use **Copy backup** there and **Restore from backup** in the app. Keeping a pasted backup in Notes protects against losing the phone.

## Updates

The installed app checks for a new version whenever it opens or comes back from recent apps, and reloads into it (your settings are saved first). The version number is at the bottom of the page. With no signal it opens the saved copy.

## Using it

Results update as you change things. The red **Calculate** button at the bottom re-reads every field on screen, closes the keyboard and recalculates right away, with a short buzz. The keyboard's action key, labeled **Go**, does the same. A zero range under 10 yards is treated as a typo and outlined in red. If a field isn't a usable number, the button outlines it in red and scrolls to it.

## Files

- `index.html` – the whole app (layout, controls, chart, reticle, range card, saved rifles, backup).
- `solver.js` – the ballistics solver, plain JavaScript with no dependencies. Works in the browser (`window.Ballistics`) and in Node (`require('./solver.js')`).
- `manifest.webmanifest`, `icons/` – app name and home-screen icons.
- `sw.js` – offline support (caches the app's files on the phone).
- `fonts/` – Barlow and Barlow Condensed (SIL Open Font License, see `fonts/OFL.txt`), bundled so nothing loads from outside.

No build step: any static host can serve the folder. Settings and saved rifles live in the browser's storage. When it runs as a Claude artifact, saved rifles and the current setup also sync to the Claude account.

## How it calculates

- Point-mass solver using the standard G1 and G7 drag tables (monotone cubic interpolation), stepped with fourth-order Runge–Kutta in three dimensions.
- Air density from temperature, pressure and humidity, thinning with height along the path. Sea-level pressure is converted to station pressure using altitude.
- Range is line of sight. Uphill and downhill shots use the real gravity direction.
- Zero is found for a level shot in the current air. Spin drift uses Miller stability and the Litz formula. Coriolis uses the Earth's full rotation vector, including the vertical Eötvös effect.
- Muzzle velocity truing from an observed elevation at a known range.

Checked against [py-ballisticcalc](https://github.com/o-murphy/py_ballisticcalc): within 0.1 in at 1,000 yd for G1 and G7 loads, level and 20° uphill.

The built-in loads use typical published muzzle velocities and BCs. Use your own chronograph velocity and confirm against real drops before relying on the output.
