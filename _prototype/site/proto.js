// PROTOTYPE (issue #11). Throwaway: variant switcher + icon injector. Not production code.
(function () {
  const icons = {
    mail: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/>',
    doc: '<path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5"/>',
    slides: '<rect x="3" y="4" width="18" height="12" rx="1.5"/><path d="M12 16v4"/><path d="M8 20h8"/>',
    download: '<path d="M12 4v11"/><path d="m7 10 5 5 5-5"/><path d="M5 20h14"/>',
    right: '<path d="M5 12h14"/><path d="m13 6 6 6-6 6"/>',
    left: '<path d="M19 12H5"/><path d="m11 18-6-6 6-6"/>',
    ext: '<path d="M7 17 17 7"/><path d="M8 7h9v9"/>',
  };
  document.querySelectorAll('i[data-icon]').forEach((el) => {
    const sm = el.hasAttribute('data-sm');
    el.outerHTML = `<svg class="bd-icon${sm ? ' bd-icon--sm' : ''}" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${sm ? 2.25 : 2}" stroke-linecap="round" stroke-linejoin="round">${icons[el.dataset.icon]}</svg>`;
  });

  const variants = [...document.querySelectorAll('[data-variant]')];
  const keys = variants.map((v) => v.dataset.variant);
  const params = new URLSearchParams(location.search);
  let cur = keys.includes(params.get('variant')) ? params.get('variant') : keys[0];

  const bar = document.createElement('div');
  bar.style.cssText = 'position:fixed;left:50%;bottom:20px;transform:translateX(-50%);z-index:999;display:flex;align-items:center;gap:6px;padding:6px;border-radius:999px;background:#111;color:#fff;font:600 14px/1 system-ui,sans-serif;box-shadow:0 6px 24px rgba(0,0,0,.35)';
  const btn = (t) => { const b = document.createElement('button'); b.textContent = t; b.style.cssText = 'all:unset;cursor:pointer;width:36px;height:36px;display:grid;place-items:center;border-radius:999px;background:#333'; return b; };
  const prev = btn('←'), next = btn('→');
  const label = document.createElement('span'); label.style.cssText = 'padding:0 10px;white-space:nowrap';
  bar.append(prev, label, next);
  document.body.append(bar);

  function show(k) {
    cur = k;
    variants.forEach((v) => (v.hidden = v.dataset.variant !== k));
    const v = variants.find((x) => x.dataset.variant === k);
    label.textContent = `PROTOTYPE · ${k} (${v.dataset.name})`;
    const p = new URLSearchParams(location.search); p.set('variant', k);
    try { history.replaceState(null, '', '?' + p.toString()); } catch (e) {}
  }
  const step = (d) => show(keys[(keys.indexOf(cur) + d + keys.length) % keys.length]);
  prev.onclick = () => step(-1); next.onclick = () => step(1);
  document.addEventListener('keydown', (e) => {
    const t = e.target; if (t.closest && t.closest('input,textarea,[contenteditable]')) return;
    if (e.key === 'ArrowLeft') step(-1); if (e.key === 'ArrowRight') step(1);
  });
  show(cur);
})();
