/**
 * FAQ tabs (ARIA tabs pattern). Shows the tab list, filters the questions by topic, and moves the underline.
 * Keys: Left and Right move between tabs (wrapping), Home and End jump to the first and last; selection follows focus.
 */
export function initFaq(): void {
  const list = document.querySelector<HTMLElement>('[data-faq-tabs]');
  const panel = document.querySelector<HTMLElement>('[data-faq-panel]');
  if (!list || !panel) return;
  const tabs = Array.from(list.querySelectorAll<HTMLButtonElement>('[role="tab"]'));
  const bar = list.querySelector<HTMLElement>('.ftabs__bar');
  const items = Array.from(panel.querySelectorAll<HTMLDetailsElement>('details[data-topic]'));

  list.hidden = false;
  panel.setAttribute('role', 'tabpanel');

  const moveBar = (tab: HTMLElement) => {
    if (!bar) return;
    list.style.setProperty('--bl', `${tab.offsetLeft}px`);
    list.style.setProperty('--bw', `${tab.offsetWidth}px`);
  };

  // The list fits the active topic. When the topic changes, its height eases from the old size to the new one
  // (clipped meanwhile, so a taller topic never spills over the section below); reduced motion jumps straight there.
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let resizing: Animation | undefined;
  const ms = (time: string) => parseFloat(time) * (time.trim().endsWith('ms') ? 1 : 1000);
  const easeHeight = (change: () => void) => {
    const from = panel.getBoundingClientRect().height;
    resizing?.cancel();
    change();
    const to = panel.getBoundingClientRect().height;
    if (reduced.matches || Math.abs(to - from) < 1) return;
    const cs = getComputedStyle(panel);
    resizing = panel.animate(
      { height: [`${from}px`, `${to}px`], overflow: ['clip', 'clip'] },
      {
        duration: ms(cs.getPropertyValue('--motion-base')) || 280,
        easing: cs.getPropertyValue('--motion-ease').trim() || 'ease',
      },
    );
  };

  const select = (tab: HTMLButtonElement, focus: boolean, animate = false) => {
    for (const t of tabs) {
      const on = t === tab;
      t.setAttribute('aria-selected', String(on));
      t.tabIndex = on ? 0 : -1;
      t.classList.toggle('is-on', on);
    }
    panel.setAttribute('aria-labelledby', tab.id);
    const filter = () => {
      for (const item of items) {
        const show = item.dataset.topic === tab.dataset.topic;
        item.hidden = !show;
        if (!show) item.open = false;
      }
    };
    if (animate) easeHeight(filter);
    else filter();
    moveBar(tab);
    if (focus) tab.focus();
  };

  list.addEventListener('click', (e) => {
    const tab = (e.target as Element).closest<HTMLButtonElement>('[role="tab"]');
    if (tab && tab.getAttribute('aria-selected') !== 'true') select(tab, false, true);
  });
  list.addEventListener('keydown', (e) => {
    const i = tabs.indexOf(document.activeElement as HTMLButtonElement);
    if (i < 0) return;
    let next = -1;
    if (e.key === 'ArrowRight') next = (i + 1) % tabs.length;
    else if (e.key === 'ArrowLeft') next = (i - 1 + tabs.length) % tabs.length;
    else if (e.key === 'Home') next = 0;
    else if (e.key === 'End') next = tabs.length - 1;
    if (next < 0) return;
    e.preventDefault();
    if (next !== i) select(tabs[next], true, true);
    else tabs[next].focus();
  });

  const current = () => tabs.find((t) => t.getAttribute('aria-selected') === 'true') ?? tabs[0];
  select(current(), false);
  // Re-place the underline once the web fonts land and when the FAQ's width changes (tab widths change with both).
  // A height-only resize, like a phone's URL bar showing or hiding, can't change them, so it's skipped.
  const remeasure = () => moveBar(current());
  document.fonts?.ready.then(remeasure);
  let width = -1;
  new ResizeObserver((entries) => {
    const w = entries[0]!.contentRect.width;
    if (w === width) return;
    width = w;
    remeasure();
  }).observe(panel);
}
