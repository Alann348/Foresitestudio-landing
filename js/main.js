/* Foresite Studio – tulossa pian -sivun animaatiot
 *
 * 1. Dekoodaus: FORESITE-sana sekoittuu satunnaisiksi merkeiksi ja lukittuu
 *    kirjain kerrallaan (32 askelta × 50 ms ≈ 1,6 s).
 * 2. Hero-logo: vieritettäessä alas RGB-siirtymä kasvaa, logo nykii vaakasuunnassa,
 *    pienenee, nousee ja häipyy. Kaikki kulkee vierityksen mukana, joten ylös
 *    vieritettäessä efekti kulkee takaperin.
 * 3. Yläpalkki: kun iso logo on lähes kadonnut (t ≥ 0.92), pieni logo dekoodautuu
 *    yläpalkkiin. Ylös palattaessa iso logo dekoodautuu takaisin. Vain yksi dekoodaus
 *    on käynnissä kerrallaan.
 * 4. Etenemispalkki yläpalkin alla näyttää, kuinka pitkällä sivulla ollaan.
 * Animaatiot ohitetaan, jos käyttäjä on vähentänyt liikettä laitteessaan.
 */
(() => {
  const WORD = 'FORESITE';
  const POOL = '#%&@!?/<>01$';
  const STEPS = 32;          // dekoodauksen askeleet (4 askelta per kirjain)
  const STEP_MS = 50;
  const DOCK_AT = 0.92;      // missä vaiheessa logo siirtyy yläpalkkiin
  const HERO_RANGE = 0.55;   // kuinka suuren osan hero-osion korkeudesta efekti kestää

  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

  const hero = document.getElementById('hero');
  const heroLogo = document.getElementById('heroLogo');
  const heroWord = document.getElementById('heroWord');
  const hint = document.getElementById('hint');
  const bar = document.getElementById('bar');
  const barLogo = document.getElementById('barLogo');
  const barWord = document.getElementById('barWord');
  const progress = document.getElementById('progress');

  /* ---------- Dekoodaus ---------- */
  const timers = new WeakMap();

  function scrambled(step) {
    const locked = Math.floor(step / 4);
    let out = '';
    for (let i = 0; i < WORD.length; i++) {
      out += i < locked ? WORD[i] : POOL[(i * 7 + step * 3) % POOL.length];
    }
    return out;
  }

  function decode(el) {
    clearInterval(timers.get(el));
    if (reduce.matches) { el.textContent = WORD; return; }
    let step = 0;
    el.textContent = scrambled(step);
    const id = setInterval(() => {
      step++;
      el.textContent = scrambled(step);
      if (step >= STEPS) { clearInterval(id); el.textContent = WORD; }
    }, STEP_MS);
    timers.set(el, id);
  }

  /* ---------- Vieritys ---------- */
  let docked = false;
  let ticking = false;

  function frame() {
    ticking = false;
    const y = window.scrollY;
    const max = document.documentElement.scrollHeight - window.innerHeight;
    const g = clamp(y / (hero.offsetHeight * HERO_RANGE), 0, 1); // 0 = alussa, 1 = logo poissa

    // Etenemispalkki
    progress.style.width = (max > 0 ? clamp(y / max, 0, 1) * 100 : 0) + '%';

    // Hero-logon glitch-poistuminen
    const split = 1.5 + 16 * g;
    const jitter = g > 0.12 ? ((Math.floor(y / 9) % 3) - 1) * 10 * g : 0;
    const opacity = g < 0.55 ? 1 : Math.max(0, 1 - (g - 0.55) / 0.4);
    heroWord.style.setProperty('--split', split.toFixed(1) + 'px');
    heroWord.style.setProperty('--jx', reduce.matches ? '0px' : jitter.toFixed(1) + 'px');
    heroLogo.style.transform = `translateY(${(-30 * g).toFixed(1)}px) scale(${(1 - 0.12 * g).toFixed(3)})`;
    heroLogo.style.opacity = opacity.toFixed(2);
    hint.style.opacity = opacity.toFixed(2);

    // Yläpalkin lasipinta
    const e = Math.min(1, g / 0.9);
    bar.style.setProperty('--bar-a', (0.45 * e).toFixed(2));
    bar.style.setProperty('--bar-b', (0.1 * e).toFixed(2));

    // Logon siirto yläpalkkiin ja takaisin
    const shouldDock = g >= DOCK_AT;
    if (shouldDock && !docked) {
      docked = true;
      barLogo.classList.add('is-visible');
      barLogo.tabIndex = 0;
      decode(barWord);
    } else if (!shouldDock && docked) {
      docked = false;
      barLogo.classList.remove('is-visible');
      barLogo.tabIndex = -1;
      decode(heroWord);
    }
  }

  function requestFrame() {
    if (!ticking) { ticking = true; requestAnimationFrame(frame); }
  }

  window.addEventListener('scroll', requestFrame, { passive: true });
  window.addEventListener('resize', requestFrame);

  /* ---------- Painikkeet ---------- */
  barLogo.addEventListener('click', () => {
    window.scrollTo({ top: 0, behavior: reduce.matches ? 'auto' : 'smooth' });
  });

  /* ---------- Käynnistys ---------- */
  decode(heroWord);
  frame();
})();
