// Desktop pass: same budgets as lighthouserc.cjs with Lighthouse's desktop preset.
// A separate file (not an env var) so the script also runs in Windows shells.
process.env.LH_FORM_FACTOR = 'desktop';
module.exports = require('./lighthouserc.cjs');
