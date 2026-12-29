// Date format for screens, reports and prints.
// Company › Date Format: "auto" follows the PC (Windows: Region › Short date; Linux/macOS: the system locale), or a fixed pattern.
const { execFileSync } = require('child_process');
const C = require('./core');
const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const MONL = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const CHOICES = ['auto', 'DD-MM-YYYY', 'DD/MM/YYYY', 'DD.MM.YYYY', 'MM/DD/YYYY', 'YYYY-MM-DD', 'DD MMM YYYY', 'DD-MMM-YYYY'];
let PC = null;
// the PC's own short date pattern, as tokens DD D MM M MMM MMMM YYYY YY
function pcPattern() {
  if (PC) return PC;
  let p = '';
  try {
    if (process.platform === 'win32') {
      const out = execFileSync('reg', ['query', 'HKCU\\Control Panel\\International', '/v', 'sShortDate'], { encoding: 'utf8', timeout: 4000, windowsHide: true });
      const m = out.match(/sShortDate\s+REG_SZ\s+(.+)/); if (m) p = m[1].trim().replace(/dddd|ddd/g, '').replace(/^[\s,]+|[\s,]+$/g, '').replace(/d/g, 'D').replace(/y+/g, t => t.length >= 3 ? 'YYYY' : 'YY').replace(/M{5,}/g, 'MMMM');
    }
  } catch (e) { }
  if (!/D/.test(p) || !/M/.test(p) || !/Y/.test(p)) {
    try { // system locale (also used on Linux and macOS)
      const parts = new Intl.DateTimeFormat(undefined, { year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(new Date(2026, 10, 25));
      p = parts.map(x => x.type === 'day' ? 'DD' : x.type === 'month' ? 'MM' : x.type === 'year' ? 'YYYY' : x.value).join('');
    } catch (e) { p = ''; }
  }
  PC = /D/.test(p) && /M/.test(p) && /Y/.test(p) ? p : 'DD-MM-YYYY';
  return PC;
}
const pattern = () => { const f = String(C.getSingle('company').date_format || 'auto'); return f === 'auto' || !CHOICES.includes(f) ? pcPattern() : f; };
function format(iso, pat) {
  const m = /^(\d{4})-(\d\d)-(\d\d)/.exec(String(iso || '')); if (!m) return iso;
  const [, y, mo, d] = m;
  return (pat || pattern()).replace(/YYYY|YY|MMMM|MMM|MM|M|DD|D/g, t => ({ YYYY: y, YY: y.slice(2), MMMM: MONL[+mo - 1], MMM: MON[+mo - 1], MM: mo, M: String(+mo), DD: d, D: String(+d) })[t]);
}
module.exports = { CHOICES, pattern, pcPattern, format };
