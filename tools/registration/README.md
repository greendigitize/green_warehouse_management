# Registrations sheet (Green Digitize only — set up once)

Every Green app that is set up by a customer sends its company name, e-mail, mobile, country and version here.
Each one becomes a row in your Google Sheet, you get an e-mail, and the **Overview** tab counts copies by country, app and month with charts.

1. Open **sheets.new** with the greendigitize Google account and name the sheet *Green Digitize Registrations*.
2. **Extensions › Apps Script**. Delete what is there, paste all of `Code.gs`, press **Save**.
3. At the top choose the function **setup** and press **Run**. Allow the permissions (Advanced › Go to project › Allow).
4. **Deploy › New deployment** › type **Web app** · Execute as **Me** · Who has access **Anyone** › **Deploy**. Copy the *Web app URL* (it ends in `/exec`).
5. Put that URL in `registration.json` in the repo root and push:
   ```json
   { "url": "https://script.google.com/macros/s/XXXX/exec" }
   ```

Apps already installed read `registration.json` from GitHub, so no new build is needed. Copies that were saved before step 5 register on their own within 6 hours.
If you change `Code.gs` later: paste the new code, Save, then **Deploy › Manage deployments › ✏️ Edit › Version: New version › Deploy**. The URL stays the same.

The same sheet and URL work for every Green app (Green Education, Green Finance Flow, Green Order Print …): put the same `registration.json` in that app's repo. One row per app per computer; a reinstall on the same computer updates its row.
