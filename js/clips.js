// Game clips: loaded when they come near, playing only while they are on screen.
{
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches, small = matchMedia('(max-width: 760px)').matches;
  for (const clip of document.querySelectorAll('.clip')) {
    const v = clip.querySelector('video'), b = clip.querySelector('button');
    let held = still; if (still && v.dataset.still) v.poster = v.dataset.still;
    const say = () => { b.textContent = held ? 'Play' : 'Pause'; b.setAttribute('aria-label', b.textContent + ' the clip'); };
    const load = () => { if (!v.src) v.src = `video/${v.dataset.clip}${small ? '-phone' : ''}.mp4`; };
    let seen = false; const go = () => { if (seen && !held) { load(); v.play().catch(e => { if (e.name === 'NotAllowedError') { held = true; say(); } }); } else v.pause(); };
    b.hidden = false; say(); b.addEventListener('click', () => { held = !held; say(); go(); });
    new IntersectionObserver(e => { if (e[0].isIntersecting && !still) load(); }, {rootMargin: '80% 0px'}).observe(clip);
    new IntersectionObserver(e => { seen = e[0].intersectionRatio >= .35; go(); }, {threshold: [0, .35, .6]}).observe(clip);
  }
}
