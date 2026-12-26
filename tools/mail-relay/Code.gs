/**
 * Green Warehouse Management - mail service (Google Apps Script)
 * Sends the password reset code (and the test e-mail) to the company Gmail.
 * Deploy once from the Green Digitize Google account:
 *   Deploy > New deployment > Web app > Execute as: Me > Who has access: Anyone
 * Put the Web app URL (https://script.google.com/macros/s/.../exec) in app/mail-relay.txt
 */
const SECRET = 'GW-MAIL-RELAY-2026';          // same as RELAY_SECRET in server.js
const MAX_PER_HOUR = 5;                         // codes per Gmail per hour

function doPost(e) {
  try {
    const d = JSON.parse((e && e.postData && e.postData.contents) || '{}');
    if (d.secret !== SECRET) return out({ ok: 0, error: 'Not allowed' });
    const to = String(d.to || '').trim().toLowerCase();
    if (!/^[a-z0-9._%+-]+@gmail\.com$/.test(to)) return out({ ok: 0, error: 'Only Gmail addresses are allowed' });
    const company = String(d.company || '').slice(0, 80);
    const cache = CacheService.getScriptCache(), k = 'n:' + to, n = +(cache.get(k) || 0);
    if (n >= MAX_PER_HOUR) return out({ ok: 0, error: 'Too many e-mails to this Gmail. Try again after one hour.' });
    if (MailApp.getRemainingDailyQuota() < 1) return out({ ok: 0, error: 'The mail service is busy today. Try again tomorrow.' });
    let subject, body;
    if (d.type === 'test') {
      subject = 'Green Warehouse - test e-mail';
      body = 'E-mail works. Password reset codes will come to this Gmail.\n\n' + company;
    } else {
      const code = String(d.code || '');
      if (!/^\d{6}$/.test(code)) return out({ ok: 0, error: 'Bad request' });
      subject = 'Green Warehouse - password reset code';
      body = 'Your password reset code is: ' + code + '\n\n' +
        'It works for 15 minutes, together with the Recovery Key of the server computer.\n' +
        'If you did not ask for it, someone tried to reset a password; you can ignore this e-mail.\n\n' + company;
    }
    MailApp.sendEmail({ to: to, subject: subject, body: body, name: 'Green Warehouse' });
    cache.put(k, String(n + 1), 3600);
    return out({ ok: 1 });
  } catch (x) {
    return out({ ok: 0, error: 'Mail service error: ' + x });
  }
}

function doGet() { return out({ ok: 1, service: 'Green Warehouse mail service' }); }

function out(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }
