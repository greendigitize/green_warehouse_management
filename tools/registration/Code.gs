/**
 * Green Digitize – Registrations
 * One Google Sheet for every Green app (Green Warehouse Management, Green Finance Flow, Green Education, Green Order Print …).
 *
 * Each registration from an app:
 *   • is written to the "Registrations" tab: one row per app per computer. The same Licence ID, or the same app on the same
 *     Machine ID (a reinstall), updates that row instead of adding a new one, so nothing is listed twice,
 *   • sends you an e-mail (to the Google account that owns this script) for a new copy or changed details; a repeat with
 *     the same details is skipped,
 *   • is counted on the "Overview" tab: totals, copies by country, by app and by month, with charts.
 *
 * Set up once: see README.md next to this file.
 */
const SHEET = 'Registrations';
const OVERVIEW = 'Overview';
const HEAD = ['Licence ID', 'App', 'Version', 'Company', 'E-mail', 'Mobile', 'Country', 'Address', 'Currency', 'Time zone', 'OS', 'Machine ID',
  'First seen', 'Last seen', 'Updates', 'Last reason', 'Month'];

function doPost(e) {
  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    const p = JSON.parse((e && e.postData && e.postData.contents) || '{}');
    const lic = String(p.licence_id || '').slice(0, 40);
    if (!/^[A-Z]{2,5}-[A-Z0-9]{4}-[A-Z0-9]{4}-[A-Z0-9]{4}$/.test(lic)) return out({ ok: 0, error: 'bad licence id' });
    const ss = book(), sh = ss.getSheetByName(SHEET), now = new Date();
    const clean = v => String(v == null ? '' : v).replace(/^[=+\-@]/, "'$&").slice(0, 200);
    const rows = sh.getLastRow() > 1 ? sh.getRange(2, 1, sh.getLastRow() - 1, HEAD.length).getValues() : [];
    const mid = String(p.machine_id || ''), app = String(p.app || '');
    let at = rows.findIndex(r => r[0] === lic);
    if (at < 0 && mid) at = rows.findIndex(r => String(r[11]) === mid && String(r[1]) === app);
    const row = [lic, clean(p.app), clean(p.version), clean(p.company), clean(p.email), clean(p.mobile), clean(p.country || 'Unknown'), clean(p.address),
      clean(p.currency), clean(p.timezone), clean(p.os), clean(p.machine_id)];
    let isNew = at < 0, first = now, count = 1, changed = true;
    if (!isNew) {
      const old = rows[at];
      first = old[12] || now; count = (+old[14] || 1) + 1;
      changed = [1, 2, 3, 4, 5, 6, 7, 8].some(i => String(old[i]) !== String(row[i]));
    }
    const full = row.concat([first, now, count, clean(p.reason), Utilities.formatDate(first, Session.getScriptTimeZone(), 'yyyy-MM')]);
    if (isNew) sh.appendRow(full); else sh.getRange(at + 2, 1, 1, full.length).setValues([full]);
    if (isNew || changed) mail(isNew, p, lic, ss);
    return out({ ok: 1, new: isNew ? 1 : 0, changed: changed ? 1 : 0 });
  } catch (err) {
    return out({ ok: 0, error: String(err) });
  } finally { lock.releaseLock(); }
}
function doGet() { return out({ ok: 1, service: 'Green Digitize registrations' }); }
function out(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }

function mail(isNew, p, lic, ss) {
  const to = Session.getEffectiveUser().getEmail();
  if (!to) return;
  const subj = (isNew ? 'New registration: ' : 'Registration updated: ') + (p.app || 'Green app') + ' — ' + (p.company || '?') + ' (' + (p.country || 'Unknown') + ')';
  const lines = [['App', p.app + ' ' + (p.version || '')], ['Company', p.company], ['E-mail', p.email], ['Mobile', p.mobile], ['Country', p.country],
    ['Address', p.address], ['Currency', p.currency], ['Licence ID', lic], ['Machine ID', p.machine_id], ['OS', p.os], ['Reason', p.reason]];
  const html = '<h3 style="color:#00B050;font-family:Arial">' + subj + '</h3><table style="font-family:Arial;font-size:13px;border-collapse:collapse">' +
    lines.map(([k, v]) => '<tr><td style="padding:4px 12px 4px 0;color:#6b7280">' + k + '</td><td style="padding:4px 0"><b>' + String(v || '').replace(/</g, '&lt;') + '</b></td></tr>').join('') +
    '</table><p style="font-family:Arial;font-size:12px"><a href="' + ss.getUrl() + '">Open the registrations sheet</a></p>';
  MailApp.sendEmail({ to: to, subject: subj, htmlBody: html, replyTo: String(p.email || '').indexOf('@') > 0 ? p.email : undefined });
}

function book() {
  const id = PropertiesService.getScriptProperties().getProperty('SHEET_ID');
  return id ? SpreadsheetApp.openById(id) : SpreadsheetApp.getActive();
}

/** Run this once from the editor (Run ▸ setup). It makes the tabs, the overview formulas and the charts. */
function setup() {
  const ss = SpreadsheetApp.getActive();
  PropertiesService.getScriptProperties().setProperty('SHEET_ID', ss.getId());
  let sh = ss.getSheetByName(SHEET) || ss.insertSheet(SHEET);
  if (sh.getLastRow() === 0) sh.appendRow(HEAD);
  sh.getRange(1, 1, 1, HEAD.length).setValues([HEAD]).setFontWeight('bold').setBackground('#00B050').setFontColor('#ffffff');
  sh.setFrozenRows(1);
  sh.getRange('M:N').setNumberFormat('dd-mm-yyyy hh:mm');

  let ov = ss.getSheetByName(OVERVIEW) || ss.insertSheet(OVERVIEW, 0);
  ov.clear(); ov.getCharts().forEach(c => ov.removeChart(c));
  ss.setActiveSheet(ov); ss.moveActiveSheet(1);
  const R = SHEET + '!A2:Q';
  ov.getRange('A1').setValue('Green Digitize — Registrations').setFontSize(18).setFontWeight('bold').setFontColor('#00B050');
  ov.getRange('A3:B3').setValues([['Total copies', '=COUNTA(' + SHEET + '!A2:A)']]);
  ov.getRange('A4:B4').setValues([['Countries', '=IFERROR(COUNTUNIQUE(' + SHEET + '!G2:G),0)']]);
  ov.getRange('A5:B5').setValues([['New this month', '=COUNTIF(' + SHEET + '!Q2:Q,TEXT(TODAY(),"yyyy-mm"))']]);
  ov.getRange('A3:A5').setFontWeight('bold'); ov.getRange('B3:B5').setFontSize(14).setFontWeight('bold');

  ov.getRange('A8').setValue('By country').setFontWeight('bold');
  ov.getRange('A9').setFormula('=IFERROR(QUERY(' + R + ',"select G, count(A) where A is not null group by G order by count(A) desc label G \'Country\', count(A) \'Copies\'",0),{"Country","Copies"})');
  ov.getRange('D8').setValue('By app').setFontWeight('bold');
  ov.getRange('D9').setFormula('=IFERROR(QUERY(' + R + ',"select B, count(A) where A is not null group by B order by count(A) desc label B \'App\', count(A) \'Copies\'",0),{"App","Copies"})');
  ov.getRange('G8').setValue('By month (first seen)').setFontWeight('bold');
  ov.getRange('G9').setFormula('=IFERROR(QUERY(' + R + ',"select Q, count(A) where A is not null group by Q order by Q label Q \'Month\', count(A) \'Copies\'",0),{"Month","Copies"})');
  ov.getRange('A9:H9').setFontWeight('bold').setBackground('#e8f7ee');
  ov.setColumnWidths(1, 8, 150);

  ov.insertChart(ov.newChart().setChartType(Charts.ChartType.PIE).addRange(ov.getRange('A9:B60')).setNumHeaders(1)
    .setPosition(3, 10, 0, 0).setOption('title', 'Copies by country').setOption('pieHole', 0.45).setOption('width', 520).setOption('height', 320).build());
  ov.insertChart(ov.newChart().setChartType(Charts.ChartType.BAR).addRange(ov.getRange('A9:B60')).setNumHeaders(1)
    .setPosition(20, 10, 0, 0).setOption('title', 'Countries').setOption('legend', { position: 'none' }).setOption('colors', ['#00B050']).setOption('width', 520).setOption('height', 320).build());
  ov.insertChart(ov.newChart().setChartType(Charts.ChartType.COLUMN).addRange(ov.getRange('G9:H60')).setNumHeaders(1)
    .setPosition(37, 10, 0, 0).setOption('title', 'New copies per month').setOption('legend', { position: 'none' }).setOption('colors', ['#2563eb']).setOption('width', 520).setOption('height', 320).build());
  ov.insertChart(ov.newChart().setChartType(Charts.ChartType.PIE).addRange(ov.getRange('D9:E30')).setNumHeaders(1)
    .setPosition(54, 10, 0, 0).setOption('title', 'Copies by app').setOption('width', 520).setOption('height', 320).build());
  // ask Google for the e-mail permission now, so the first registration can send its e-mail
  MailApp.getRemainingDailyQuota();
}
