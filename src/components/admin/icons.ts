/**
 * Inner SVG markup per admin nav icon — one consistent stroke style
 * (viewBox 0 0 24 24, stroke-width 1.8, round caps/joins), rendered via
 * set:html in AdminNav.astro. These are fixed, author-written constants
 * (never user input), so set:html is safe here.
 */
export const adminIcons: Record<string, string> = {
  dashboard:
    '<rect x="3" y="3" width="8" height="8" rx="2"/><rect x="13" y="3" width="8" height="8" rx="2"/><rect x="3" y="13" width="8" height="8" rx="2"/><rect x="13" y="13" width="8" height="8" rx="2"/>',
  settings:
    '<path d="M4 6h10M18 6h2M4 12h2M8 12h12M4 18h14M20 18h0" stroke-linecap="round"/><circle cx="16" cy="6" r="2"/><circle cx="6" cy="12" r="2"/><circle cx="18" cy="18" r="2"/>',
  pricing:
    '<path d="M20 12 12 20a2 2 0 0 1-2.8 0l-6.2-6.2a2 2 0 0 1 0-2.8L11 3h9v9Z" stroke-linejoin="round"/><circle cx="15.5" cy="7.5" r="1.5"/>',
  toys:
    '<path d="M12 2 21 7v10l-9 5-9-5V7Z" stroke-linejoin="round"/><path d="M3 7l9 5 9-5M12 12v10" stroke-linecap="round" stroke-linejoin="round"/>',
  categories:
    '<path d="M3 6a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6Z" stroke-linejoin="round"/>',
  packages:
    '<rect x="3" y="8" width="18" height="13" rx="1"/><path d="M3 12h18M12 8v13M8 8a2.5 2.5 0 0 1 0-5c1.5 0 3 2 4 5M16 8a2.5 2.5 0 0 0 0-5c-1.5 0-3 2-4 5" stroke-linecap="round" stroke-linejoin="round"/>',
  events: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 9h18M8 3v4M16 3v4" stroke-linecap="round"/>',
  gallery:
    '<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="9" cy="10" r="1.75"/><path d="m4 18 5-5 4 4 3-3 4 4" stroke-linecap="round" stroke-linejoin="round"/>',
  reviews: '<path d="M12 3 14.6 8.6 20.5 9.4l-4.4 4.1 1.1 6-5.2-3-5.2 3 1.1-6-4.4-4.1L9.4 8.6Z" stroke-linejoin="round"/>',
  "view-site":
    '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a15 15 0 0 1 0 18 15 15 0 0 1 0-18Z"/>',
  logout:
    '<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" stroke-linecap="round" stroke-linejoin="round"/><path d="m16 17 5-5-5-5M21 12H9" stroke-linecap="round" stroke-linejoin="round"/>',
  menu: '<path d="M4 7h16M4 12h16M4 17h16" stroke-linecap="round"/>',
  close: '<path d="m6 6 12 12M18 6 6 18" stroke-linecap="round"/>',
};
