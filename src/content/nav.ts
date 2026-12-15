/** Header navigation: one list for the desktop bar and the small-screen menu. */
export interface NavItem {
  label: string;
  /** Section id on the landing page. */
  id: string;
}

export const navItems: NavItem[] = [
  { label: 'Work', id: 'work' },
  { label: 'Clients', id: 'who' },
  { label: 'Services', id: 'services' },
  { label: 'Pricing', id: 'pricing' },
  { label: 'About', id: 'about' },
  { label: 'FAQ', id: 'faq' },
];
