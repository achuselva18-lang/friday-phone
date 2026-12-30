// Friday's opening. The hologram plays the film itself (src/hologram.src.js); this adds her name, the sound, and brings the home screen in at the end.
(() => {
  const root = document.documentElement, box = document.getElementById('intro'), word = box.querySelector('b'), hi = box.querySelector('p');
  const calm = matchMedia('(prefers-reduced-motion:reduce)').matches, holo = () => document.getElementById('holo');
  // An iPhone lets a web app make sound only after a touch, so there the opening waits a moment for one.
  const phone = matchMedia('(pointer:coarse)').matches;
  let on = false, begun = false, late = 0, from = 0, hold = phone && !calm, loaded = false, touched = 0, patience = 0;
  word.replaceChildren(...[...'FRIDAY'].map((c, i) => { const s = document.createElement('span'); s.textContent = c; s.style.setProperty('--i', i); return s }));
  // One player for the film's sound: once a touch has let it play, an iPhone lets the same player play again later.
  const au = new Audio(), notes = []; au.preload = 'auto'; au.src = 'intro.mp3'; try { au.volume = phone ? 1 : .55 } catch {}
  const note = x => window.intro && window.intro.tell ? window.intro.tell(x) : notes.push(x);
  let heard = false;
  function sound(rate, by) { // -> resolves when it is heard, or when it wasn't allowed
    const src = rate > 1 ? 'intro2.mp3' : 'intro.mp3', gone = begun ? (performance.now() - from) / 1000 : 0; if (!au.src.endsWith(src)) au.src = src;
    try { au.muted = false; if (gone > .4 || au.currentTime) au.currentTime = gone > .4 ? gone : 0 } catch {}
    return Promise.resolve(au.play()).then(() => { heard = true; note({sound: 'playing', by, late: +gone.toFixed(1)}) }, e => { heard = false; note({sound: 'blocked', by, why: e.name + ': ' + e.message}) });
  }
  function start(rate) { begun = true; from = performance.now(); box.classList.remove('ask'); clearTimeout(late); box.classList.add('film'); box.style.setProperty('--r', 1 / rate); if (!heard) sound(rate, 'start'); else if (au.currentTime > .3) try { au.currentTime = 0 } catch {} }
  function arrive() { if (!root.classList.contains('intro')) return; root.classList.remove('intro'); root.classList.add('arrive'); box.classList.add('leave'); setTimeout(() => root.classList.remove('arrive'), 1300) }
  function end() { if (!on) return; arrive(); on = false; setTimeout(() => { if (!on) heard = false }, 1500); setTimeout(() => { if (!on) { box.hidden = true; box.className = '' } }, 500); removeEventListener('keydown', skip, true) }
  function skip() { if (!on) return; au.pause(); if (begun) holo().contentWindow.postMessage({intro: 'skip'}, location.origin); else end() }
  let rate = 1; document.addEventListener('visibilitychange', () => { if (document.hidden) au.pause() });
  const go = () => { if (hold && loaded && (touched === 2 || !touched && patience === 2)) { hold = window.intro.hold = false; holo().contentWindow.postMessage({intro: 'play', rate: 1}, location.origin) } };
  function wait() { on = true; begun = heard = false; box.hidden = false; box.className = ''; root.classList.add('intro'); addEventListener('keydown', skip, true); clearTimeout(late); late = setTimeout(end, matchMedia('(pointer:coarse)').matches ? 20000 : 9000) }
  addEventListener('message', e => {
    if (hold && holo() && e.source === holo().contentWindow && e.data === 'ready') { loaded = true; if (!touched) { box.classList.add('ask'); clearTimeout(patience); setTimeout(() => { patience = 2; go() }, 3000) } go(); return }
    if (!holo() || e.source !== holo().contentWindow || !e.data || !e.data.intro || !on) return;
    const k = e.data.intro; if (k === 'start') start(rate); else if (k === 'name') box.classList.add('name'); else if (k === 'home') arrive(); else if (k === 'end') end();
  });
  box.onclick = () => {
    if (hold) { box.classList.remove('ask'); if (touched === 1) return; touched = 1; Promise.race([sound(1, 'touch'), new Promise(r => setTimeout(r, 1500))]).then(() => { touched = 2; go() }) }
    else if (phone && !heard) sound(rate, 'touch'); // it began in silence: the first touch brings the sound in, the next one skips
    else skip();
  };
  window.intro = {
    hold, notes,
    play() { if (on) return; if (calm) return gentle(); rate = 1.3; wait(); holo().contentWindow.postMessage({intro: 'play', rate}, location.origin) },
    ready(name) { const h = new Date().getHours(); hi.textContent = `Good ${h < 12 ? 'morning' : h < 17 ? 'afternoon' : 'evening'}${name ? ', ' + name : ''}` }
  };
  function gentle() { on = true; box.hidden = false; box.className = 'calm'; root.classList.add('intro'); setTimeout(() => box.classList.add('name'), 250); setTimeout(end, 2100) }
  if (calm) gentle(); else wait();
})();
