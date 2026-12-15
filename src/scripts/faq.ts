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

  // Reserve the height of the tallest topic with its longest answer open, so switching tabs or opening a
  // question never moves the content below. Closed rows are measured from their summaries; answers are
  // measured from off-screen copies, because a closed <details> lays nothing out.
  const reserve = () => {
    panel.style.minHeight = '';
    const probe = document.createElement('div');
    probe.setAttribute('aria-hidden', 'true');
    probe.style.cssText = `position:absolute;visibility:hidden;display:flow-root;width:${panel.clientWidth}px`;
    panel.append(probe);
    const answerH = (item: HTMLDetailsElement) => {
      const a = item.querySelector('.faq__a');
      if (!a) return 0;
      probe.replaceChildren(a.cloneNode(true));
      return probe.offsetHeight;
    };
    const rowH = (item: HTMLDetailsElement) => {
      const q = item.querySelector('summary');
      const cs = getComputedStyle(item);
      return (
        (q?.offsetHeight ?? 0) +
        parseFloat(cs.paddingTop) +
        parseFloat(cs.paddingBottom) +
        parseFloat(cs.borderBottomWidth)
      );
    };
    const edge = parseFloat(getComputedStyle(panel).borderTopWidth);
    // A hidden row lays nothing out, so show every row for the measurement and restore straight after
    // (all in one task, so nothing paints in between).
    const wasHidden = items.map((i) => i.hidden);
    for (const i of items) i.hidden = false;
    let max = 0;
    for (const tab of tabs) {
      const group = items.filter((i) => i.dataset.topic === tab.dataset.topic);
      const rows = group.reduce((h, i) => h + rowH(i), edge);
      max = Math.max(max, rows + Math.max(0, ...group.map(answerH)));
    }
    items.forEach((i, k) => (i.hidden = wasHidden[k]!));
    probe.remove();
    panel.style.minHeight = `${Math.ceil(max)}px`;
  };

  const current = () => tabs.find((t) => t.getAttribute('aria-selected') === 'true') ?? tabs[0];
  select(current(), false);
  // Re-measure once the web fonts land and on resize (tab widths change with both).
  reserve();
  document.fonts?.ready.then(() => {
    moveBar(current());
    reserve();
  });
  window.addEventListener('resize', () => {
    moveBar(current());
    reserve();
  });
}
