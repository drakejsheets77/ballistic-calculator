/* Point-mass ballistic solver (G1 / G7 drag models).
   Internal units: feet, seconds, grains, inches for small sizes, °F, inHg.
   Frame: x horizontal downrange, y vertical up, z to the shooter's right. */
(function (root) {
  const G1 = [[0,.2629],[.05,.2558],[.1,.2487],[.15,.2413],[.2,.2344],[.25,.2278],[.3,.2214],[.35,.2155],[.4,.2104],[.45,.2061],[.5,.2032],[.55,.202],[.6,.2034],[.7,.2165],[.725,.223],[.75,.2313],[.775,.2417],[.8,.2546],[.825,.2706],[.85,.2901],[.875,.3136],[.9,.3415],[.925,.3734],[.95,.4084],[.975,.4448],[1,.4805],[1.025,.5136],[1.05,.5427],[1.075,.5677],[1.1,.5883],[1.125,.6053],[1.15,.6191],[1.2,.6393],[1.25,.6518],[1.3,.6589],[1.35,.6621],[1.4,.6625],[1.45,.6607],[1.5,.6573],[1.55,.6528],[1.6,.6474],[1.65,.6413],[1.7,.6347],[1.75,.628],[1.8,.621],[1.85,.6141],[1.9,.6072],[1.95,.6003],[2,.5934],[2.05,.5867],[2.1,.5804],[2.15,.5743],[2.2,.5685],[2.25,.563],[2.3,.5577],[2.35,.5527],[2.4,.5481],[2.45,.5438],[2.5,.5397],[2.6,.5325],[2.7,.5264],[2.8,.5211],[2.9,.5168],[3,.5133],[3.1,.5105],[3.2,.5084],[3.3,.5067],[3.4,.5054],[3.5,.504],[3.6,.503],[3.7,.5022],[3.8,.5016],[3.9,.501],[4,.5006],[4.2,.4998],[4.4,.4995],[4.6,.4992],[4.8,.499],[5,.4988]];
  const G7 = [[0,.1198],[.05,.1197],[.1,.1196],[.15,.1194],[.2,.1193],[.25,.1194],[.3,.1194],[.35,.1194],[.4,.1193],[.45,.1193],[.5,.1194],[.55,.1193],[.6,.1194],[.65,.1197],[.7,.1202],[.725,.1207],[.75,.1215],[.775,.1226],[.8,.1242],[.825,.1266],[.85,.1306],[.875,.1368],[.9,.1464],[.925,.166],[.95,.2054],[.975,.2993],[1,.3803],[1.025,.4015],[1.05,.4043],[1.075,.4034],[1.1,.4014],[1.125,.3987],[1.15,.3955],[1.2,.3884],[1.25,.381],[1.3,.3732],[1.35,.3657],[1.4,.358],[1.5,.344],[1.55,.3376],[1.6,.3315],[1.65,.326],[1.7,.3209],[1.75,.316],[1.8,.3117],[1.85,.3078],[1.9,.3042],[1.95,.301],[2,.298],[2.05,.2951],[2.1,.2922],[2.15,.2892],[2.2,.2864],[2.25,.2835],[2.3,.2807],[2.35,.2779],[2.4,.2752],[2.45,.2725],[2.5,.2697],[2.55,.267],[2.6,.2643],[2.65,.2615],[2.7,.2588],[2.75,.2561],[2.8,.2533],[2.85,.2506],[2.9,.2479],[2.95,.2451],[3,.2424],[3.1,.2368],[3.2,.2313],[3.3,.2258],[3.4,.2205],[3.5,.2154],[3.6,.2106],[3.7,.206],[3.8,.2017],[3.9,.1975],[4,.1935],[4.2,.1861],[4.4,.1793],[4.6,.173],[4.8,.1672],[5,.1618]];

  /* Monotone cubic (PCHIP) interpolation of Cd against Mach. */
  function pchip(tab) {
    const n = tab.length, x = tab.map(r => r[0]), y = tab.map(r => r[1]);
    const h = [], d = [], m = new Array(n);
    for (let i = 0; i < n - 1; i++) { h[i] = x[i + 1] - x[i]; d[i] = (y[i + 1] - y[i]) / h[i]; }
    m[0] = d[0]; m[n - 1] = d[n - 2];
    for (let i = 1; i < n - 1; i++) {
      if (d[i - 1] * d[i] <= 0) m[i] = 0;
      else { const w1 = 2 * h[i] + h[i - 1], w2 = h[i] + 2 * h[i - 1]; m[i] = (w1 + w2) / (w1 / d[i - 1] + w2 / d[i]); }
    }
    return M => {
      if (M <= x[0]) return y[0];
      if (M >= x[n - 1]) return y[n - 1];
      let lo = 0, hi = n - 1;
      while (hi - lo > 1) { const mid = (lo + hi) >> 1; if (x[mid] > M) hi = mid; else lo = mid; }
      const t = (M - x[lo]) / h[lo], t2 = t * t, t3 = t2 * t;
      return (2 * t3 - 3 * t2 + 1) * y[lo] + (t3 - 2 * t2 + t) * h[lo] * m[lo] + (-2 * t3 + 3 * t2) * y[hi] + (t3 - t2) * h[lo] * m[hi];
    };
  }
  const CD = { G1: pchip(G1), G7: pchip(G7) };

  const GRAV = 32.17405, OMEGA = 7.292115e-5, K = 2.08551e-4;

  /* Air density ratio (vs ICAO 1.2250 kg/m³) and speed of sound (ft/s). */
  function atmosphere(tempF, pressInHg, humidity) {
    const Tc = (tempF - 32) * 5 / 9, Tk = Tc + 273.15, P = pressInHg * 3386.389;
    const es = 610.78 * Math.pow(10, 7.5 * Tc / (Tc + 237.3));
    const Pv = Math.max(0, Math.min(100, humidity || 0)) / 100 * es, Pd = P - Pv;
    const rho = Pd / (287.058 * Tk) + Pv / (461.495 * Tk);
    return { densityRatio: rho / 1.225, sound: 49.0223 * Math.sqrt(tempF + 459.67) };
  }

  /* Pressure at altitude from a sea-level (weather report) value. */
  function stationPressure(seaLevelInHg, altFt) {
    return seaLevelInHg * Math.pow(1 - 6.8754e-6 * altFt, 5.2559);
  }
  function standardPressure(altFt) { return stationPressure(29.92, altFt); }

  /* Miller stability. */
  function stability(p) {
    if (!(p.diameter > 0 && p.length > 0 && p.twist > 0 && p.weight > 0)) return null;
    const t = p.twist / p.diameter, l = p.length / p.diameter;
    let sg = 30 * p.weight / (t * t * Math.pow(p.diameter, 3) * l * (1 + l * l));
    sg *= Math.cbrt(p.mv / 2800) * ((p.tempF + 460) / 519) * (29.92 / p.pressure);
    return sg;
  }

  /* Integrate one trajectory. sample(s) is called with slant distances (ft) wanted, ascending. */
  function fly(cfg, bore, stops, wantPath) {
    const { cd, bc, mv, alpha, sh, wind, cor, tempF } = cfg;
    const T0 = tempF + 459.67;
    let ratio = cfg.ratio, sound = cfg.sound;
    const ca = Math.cos(alpha), sa = Math.sin(alpha), el = alpha + bore;
    let x = sh * sa, y = -sh * ca, z = 0;
    let vx = mv * Math.cos(el), vy = mv * Math.sin(el), vz = 0, t = 0;
    const out = [], maxS = stops.length ? stops[stops.length - 1] : 0;
    let si = 0, trans = null, sub = null;
    const acc = (vx, vy, vz) => {
      const rx = vx - wind[0], rz = vz - wind[2], v = Math.sqrt(rx * rx + vy * vy + rz * rz);
      const k = ratio * cd(v / sound) * K / bc * v;
      let ax = -k * rx, ay = -k * vy - GRAV, az = -k * rz;
      if (cor) { // a = -2 Ω × v ; Ω in (downrange, up, right)
        const [ox, oy, oz] = cor;
        ax += -2 * (oy * vz - oz * vy); ay += -2 * (oz * vx - ox * vz); az += -2 * (ox * vy - oy * vx);
      }
      return [ax, ay, az];
    };
    let prev = null;
    const dt0 = 0.0005;
    while (si < stops.length && t < 30) {
      // air thins / cools as the bullet climbs (standard lapse rate)
      const TR = T0 - 0.0035662 * y;
      ratio = cfg.ratio * Math.pow(TR / T0, 4.2559); sound = 49.0223 * Math.sqrt(TR);
      const sNow = x * ca + y * sa;
      const v = Math.hypot(vx, vy, vz);
      if (!(v >= 40)) break; // also stops on NaN input
      const cur = { s: sNow, h: -x * sa + y * ca, z, t, v };
      if (trans === null && v / sound < 1.2) trans = sNow;
      if (sub === null && v / sound < 1.0) sub = sNow;
      if (prev) {
        while (si < stops.length && stops[si] <= cur.s) {
          const f = (stops[si] - prev.s) / (cur.s - prev.s || 1);
          out.push({ s: stops[si], h: prev.h + (cur.h - prev.h) * f, z: prev.z + (cur.z - prev.z) * f,
            t: prev.t + (cur.t - prev.t) * f, v: prev.v + (cur.v - prev.v) * f });
          si++;
        }
      } else {
        while (si < stops.length && stops[si] <= 0) { out.push({ ...cur, s: stops[si] }); si++; }
      }
      prev = cur;
      if (cur.s > maxS) break;
      // RK4 step; step size shrinks the faster the bullet goes
      const dt = Math.min(dt0, 0.5 / v);
      const k1v = acc(vx, vy, vz);
      const k2v = acc(vx + k1v[0] * dt / 2, vy + k1v[1] * dt / 2, vz + k1v[2] * dt / 2);
      const k3v = acc(vx + k2v[0] * dt / 2, vy + k2v[1] * dt / 2, vz + k2v[2] * dt / 2);
      const k4v = acc(vx + k3v[0] * dt, vy + k3v[1] * dt, vz + k3v[2] * dt);
      const nvx = vx + dt / 6 * (k1v[0] + 2 * k2v[0] + 2 * k3v[0] + k4v[0]);
      const nvy = vy + dt / 6 * (k1v[1] + 2 * k2v[1] + 2 * k3v[1] + k4v[1]);
      const nvz = vz + dt / 6 * (k1v[2] + 2 * k2v[2] + 2 * k3v[2] + k4v[2]);
      x += dt / 6 * (vx + 2 * (vx + k1v[0] * dt / 2) + 2 * (vx + k2v[0] * dt / 2) + (vx + k3v[0] * dt));
      y += dt / 6 * (vy + 2 * (vy + k1v[1] * dt / 2) + 2 * (vy + k2v[1] * dt / 2) + (vy + k3v[1] * dt));
      z += dt / 6 * (vz + 2 * (vz + k1v[2] * dt / 2) + 2 * (vz + k2v[2] * dt / 2) + (vz + k3v[2] * dt));
      vx = nvx; vy = nvy; vz = nvz; t += dt;
    }
    return { pts: out, trans, sub };
  }

  /* p: see defaults in the page. Distances in yards, returns inches / radians / fps / ft-lb / s. */
  function solve(p) {
    const cd = CD[p.model] || CD.G7;
    const mvAdj = p.mv + (p.tempSens || 0) * (p.tempF - (p.mvTemp ?? p.tempF));
    const atm = atmosphere(p.tempF, p.pressure, p.humidity);
    const sh = p.sightHeight / 12;
    const base = { cd, bc: p.bc, mv: mvAdj, ratio: atm.densityRatio, sound: atm.sound, sh, tempF: p.tempF };

    // Zero: level shot, no wind, current air
    const zr = p.zeroRange * 3;
    const zc = { ...base, alpha: 0, wind: [0, 0, 0], cor: null };
    // zero range 0 = not zeroed yet: scope parallel to the bore, no zero angle
    let bore = 0, ok = !(zr > 0);
    if (zr > 0) bore = sh / zr;
    for (let i = 0; zr > 0 && i < 12; i++) {
      const r = fly(zc, bore, [zr]).pts[0];
      if (!r) break;
      const err = r.h;
      bore -= err / zr;
      if (Math.abs(err) < 1e-5) { ok = true; break; }
    }

    // Shot
    const alpha = (p.angle || 0) * Math.PI / 180;
    const th = (p.windClock || 0) * Math.PI / 6, W = (p.windMph || 0) * 5280 / 3600;
    const wind = [-W * Math.cos(th), 0, -W * Math.sin(th)];
    let cor = null;
    if (p.coriolis && isFinite(p.latitude) && isFinite(p.azimuth)) {
      const lat = p.latitude * Math.PI / 180, az = p.azimuth * Math.PI / 180;
      cor = [OMEGA * Math.cos(lat) * Math.cos(az), OMEGA * Math.sin(lat), -OMEGA * Math.cos(lat) * Math.sin(az)];
    }
    const yds = [...new Set(p.ranges.map(r => Math.max(0, +r)))].sort((a, b) => a - b);
    const run = fly({ ...base, alpha, wind, cor }, bore, yds.map(r => r * 3), true);

    const sg = stability({ ...p, mv: mvAdj });
    const twistSign = p.twistDir === 'L' ? -1 : 1;
    const lead = (p.targetMph || 0) * 5280 / 3600 * 12; // in/s
    const rows = run.pts.map(q => {
      const yd = q.s / 3, inch = q.s * 12;
      const spin = sg ? twistSign * 1.25 * (sg + 1.2) * Math.pow(q.t, 1.83) : 0;
      const lat = q.z * 12 + spin;
      const drop = q.h * 12;
      return {
        range: yd, drop, drift: lat, spin,
        elev: inch > 0 ? -Math.atan2(drop, inch) : 0,
        wind: inch > 0 ? -Math.atan2(lat, inch) : 0,
        lead: inch > 0 ? Math.atan2(lead * q.t, inch) : 0,
        vel: q.v, mach: q.v / atm.sound, energy: p.weight * q.v * q.v / 450436, tof: q.t,
      };
    });
    return {
      rows, zeroOk: ok, bore, sg, mv: mvAdj,
      densityRatio: atm.densityRatio, sound: atm.sound,
      transonic: run.trans === null ? null : run.trans / 3,
      subsonic: run.sub === null ? null : run.sub / 3,
    };
  }

  const api = { solve, atmosphere, stationPressure, standardPressure, stability, cd: CD };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.Ballistics = api;
})(typeof self !== 'undefined' ? self : this);
