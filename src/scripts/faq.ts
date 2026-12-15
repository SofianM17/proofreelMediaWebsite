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

  const select = (tab: HTMLButtonElement, focus: boolean) => {
    for (const t of tabs) {
      const on = t === tab;
      t.setAttribute('aria-selected', String(on));
      t.tabIndex = on ? 0 : -1;
      t.classList.toggle('is-on', on);
    }
    panel.setAttribute('aria-labelledby', tab.id);
    for (const item of items) {
      const show = item.dataset.topic === tab.dataset.topic;
      item.hidden = !show;
      if (!show) item.open = false;
    }
    moveBar(tab);
    if (focus) tab.focus();
  };

  list.addEventListener('click', (e) => {
    const tab = (e.target as Element).closest<HTMLButtonElement>('[role="tab"]');
    if (tab) select(tab, false);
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
    select(tabs[next], true);
  });

  const current = () => tabs.find((t) => t.getAttribute('aria-selected') === 'true') ?? tabs[0];
  select(current(), false);
  // Re-measure once the web fonts land and on resize (tab widths change with both).
  document.fonts?.ready.then(() => moveBar(current()));
  window.addEventListener('resize', () => moveBar(current()));
}
