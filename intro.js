// Friday's opening. The hologram plays the film itself (src/hologram.src.js); this adds her name, the sound, and brings the home screen in at the end.
(() => {
  const root = document.documentElement, box = document.getElementById('intro'), word = box.querySelector('b'), hi = box.querySelector('p');
  const calm = matchMedia('(prefers-reduced-motion:reduce)').matches, holo = () => document.getElementById('holo');
  // An iPhone lets a web app make sound only after a touch, so there the opening waits a moment for one.
  const phone = matchMedia('(pointer:coarse)').matches;
  let on = false, begun = false, late = 0, from = 0, hold = phone && !calm, loaded = false, touched = 0, patience = 0;
  word.replaceChildren(...[...'FRIDAY'].map((c, i) => { const s = document.createElement('span'); s.textContent = c; s.style.setProperty('--i', i); return s }));
  // The film's sound goes the same way as Friday's voice. It is fetched before the touch, so the touch itself only has to start it.
  const files = ['intro.mp3', 'intro2.mp3'].map(u => fetch(u).then(r => r.ok ? r.arrayBuffer() : Promise.reject(Error('sound file ' + r.status))).catch(e => e)), ready = [];
  const note = x => { window.introSound = x };
  let heard = false, ac = null, src = null;
  function quiet() { try { src && src.stop() } catch {} src = null }
  function unlock() { // must run inside the touch itself
    try { if (navigator.audioSession) navigator.audioSession.type = 'playback' } catch {}
    if (!ac || ac.state === 'closed' || ac.state === 'interrupted') { try { ac && ac.close() } catch {} ac = new (window.AudioContext || window.webkitAudioContext)() }
    const b = ac.createBufferSource(); b.buffer = ac.createBuffer(1, 1, 22050); b.connect(ac.destination); b.start(); return ac.resume();
  }
  async function load(n) { if (!ready[n]) { const f = await files[n]; if (f instanceof Error) throw f; ready[n] = await new Promise((ok, no) => { const p = ac.decodeAudioData(f.slice(0), ok, no); p && p.then && p.then(ok, no) }) } return ready[n] }
  async function sound(rate, by) { // -> true when it is heard
    try {
      const up = unlock(), b = await load(rate > 1 ? 1 : 0); await Promise.race([up, new Promise(r => setTimeout(r, 1200))]);
      if (ac.state !== 'running') throw Error('the phone kept the sound off (' + ac.state + ')');
      if (by === 'touch' && !begun) return true; // start() plays it, together with the first picture
      const gone = begun ? (performance.now() - from) / 1000 : 0; if (by !== 'test' && (!on || gone > b.duration - .5)) return false;
      quiet(); src = ac.createBufferSource(); const g = ac.createGain(); g.gain.value = phone ? 1 : .55; src.buffer = b; src.connect(g); g.connect(ac.destination); src.start(0, by === 'test' ? 0 : gone); heard = true; note('Played, ' + by); return true;
    } catch (e) { note('Not played: ' + (e && e.message || e)); return false }
  }
  function start(rate) { begun = true; from = performance.now(); box.classList.remove('ask'); clearTimeout(late); box.classList.add('film'); box.style.setProperty('--r', 1 / rate); sound(rate, 'start') }
  function arrive() { if (!root.classList.contains('intro')) return; root.classList.remove('intro'); root.classList.add('arrive'); box.classList.add('leave'); setTimeout(() => root.classList.remove('arrive'), 1300) }
  function end() { if (!on) return; arrive(); on = false; setTimeout(() => { if (!on) heard = false }, 1500); setTimeout(() => { if (!on) { box.hidden = true; box.className = '' } }, 500); removeEventListener('keydown', skip, true) }
  function skip() { if (!on) return; quiet(); if (begun) holo().contentWindow.postMessage({intro: 'skip'}, location.origin); else end() }
  let rate = 1; document.addEventListener('visibilitychange', () => { if (document.hidden) quiet() });
  const go = () => { if (hold && loaded && (touched === 2 || !touched && patience === 2)) { hold = window.intro.hold = false; holo().contentWindow.postMessage({intro: 'play', rate: 1}, location.origin) } };
  function wait() { on = true; begun = heard = false; box.hidden = false; box.className = ''; root.classList.add('intro'); addEventListener('keydown', skip, true); clearTimeout(late); late = setTimeout(end, matchMedia('(pointer:coarse)').matches ? 20000 : 9000) }
  addEventListener('message', e => {
    if (hold && holo() && e.source === holo().contentWindow && e.data === 'ready') { loaded = true; if (!touched) { box.classList.add('ask'); clearTimeout(patience); setTimeout(() => { patience = 2; go() }, 3000) } go(); return }
    if (!holo() || e.source !== holo().contentWindow || !e.data || !e.data.intro || !on) return;
    const k = e.data.intro; if (k === 'start') start(rate); else if (k === 'name') box.classList.add('name'); else if (k === 'home') arrive(); else if (k === 'end') end();
  });
  box.onclick = () => {
    if (hold) { box.classList.remove('ask'); if (touched === 1) return; touched = 1; Promise.race([sound(1, 'touch'), new Promise(r => setTimeout(r, 2500))]).then(() => { touched = 2; go() }) }
    else if (phone && !heard) sound(rate, 'touch'); // it began in silence: the first touch brings the sound in, the next one skips
    else skip();
  };
  window.intro = {
    hold, test: () => sound(1, 'test'),
    play() { if (on) return; if (calm) return gentle(); rate = 1.3; wait(); holo().contentWindow.postMessage({intro: 'play', rate}, location.origin) },
    ready(name) { const h = new Date().getHours(); hi.textContent = `Good ${h < 12 ? 'morning' : h < 17 ? 'afternoon' : 'evening'}${name ? ', ' + name : ''}` }
  };
  function gentle() { on = true; box.hidden = false; box.className = 'calm'; root.classList.add('intro'); setTimeout(() => box.classList.add('name'), 250); setTimeout(end, 2100) }
  if (calm) gentle(); else wait();
})();
