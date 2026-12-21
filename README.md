<p align="center">
  <img src="assets/logo.svg" width="76" alt="">
</p>

# Petal

[**Open Petal**](https://sirrcartierr.github.io/Petal/)

Petal is a free period tracker with a pink liquid-glass design. Use it on a phone or computer to record periods, see estimated dates, and check in with a partner. There are no subscriptions, accounts, ads, or tracking scripts.

## Get started

1. Choose **Log period** and enter the first day of your last period. Leave the last day blank if you’re still bleeding or don’t remember. The labeled example disappears when you save.
2. Tap a face to save your mood, or open **Log symptoms** for a full check-in. Flow in a check-in is separate from period dates.
3. Use **Calendar** to add past periods, correct dates, review notes, or jump to another month. A solid pink circle marks a logged period day. Dashed circles are estimated days.
4. Open **Settings** to set a passphrase and export an encrypted backup. On a shared device, set a passphrase before entering personal information.

The app can be added to a phone’s home screen through its browser. After the first successful load and offline cache installation, the main features work without a connection.

## What you can do

- **Today** shows the current cycle day and a countdown. The initial example is fictional and is never added to your history.
- **Daily check-ins** cover moods, bleeding, symptoms, energy, sleep, discharge, activity, sexual health, tests, and personal notes.
- **Insights** shows cycle and period averages, recent cycle lengths, a journal, and your most frequent moods and symptoms over the past 90 days.
- **Partner** lets you choose details and preview a one-time message before copying or sharing it. It doesn’t link accounts or show a live calendar. Checkboxes start empty. Notes, symptoms, and tests are excluded.
- **Reminders** downloads a one-time calendar event titled “Personal check-in”. Open the file in your calendar and set an alert there. Imported events won’t change when estimates move.

## Privacy and backups

Your entries stay in the current browser profile on this device. Petal has no server for health records. The hosting provider receives normal web requests for the app’s files. All fonts, artwork and icons are served with the app.

- Browser storage is **unencrypted by default**. People using the same profile and other pages on the same web origin may be able to read it. Use a trusted browser profile. For self-hosting, use a dedicated HTTPS origin.
- Set a passphrase in Settings to encrypt saved data with Web Crypto (AES-256-GCM, a new IV per write, and PBKDF2-SHA-256 with 600,000 iterations and a random salt). Lock manually, reload, or leave the app inactive for 5 minutes. This protects stored records, not an unlocked browser or compromised device.
- **Export encrypted backup** creates a passphrase-protected JSON file. Store the file and its passphrase safely. Restoring the file replaces the records in that browser and sets the lock to the backup passphrase. There is no passphrase recovery.
- Clearing site data, private browsing, or losing the device can erase entries. There is no automatic cloud sync. **Delete all data** removes local records. It cannot remove backups, calendar events, or messages you already shared.

## How estimates work

Cycle day 1 is the first day of a logged period. The starting defaults are a 28-day cycle and 5-day period. With history enabled, Petal rounds the mean of up to six recent intervals between starts and up to six completed periods. Missing periods can distort these estimates. Predictions pause after an expected start passes without a new entry.

Optional fertility estimates use a rough ovulation date 14 days before the predicted period and mark that day and the five preceding days. Petal hides this estimate outside a 21–35 day cycle, when recent cycle lengths vary by more than seven days, or if estimated fertility overlaps bleeding. These are display rules. They do not establish medical risk or accuracy.

**Never use calendar estimates for contraception, diagnosis, or confirmation of ovulation.** Actual timing can vary even in regular cycles. Speak with a qualified healthcare professional about concerns.

Further reading includes the [NHS guide to the menstrual cycle](https://www.nhs.uk/conditions/periods/fertility-in-the-menstrual-cycle/), [NHS contraception guidance](https://www.nhs.uk/contraception/methods-of-contraception/natural-family-planning/), and [ASRM guidance on fertility timing](https://www.asrm.org/practice-guidance/practice-committee-documents/optimizing-natural-fertility-a-committee-opinion-2021/).

## Development

Petal uses HTML, CSS, and JavaScript modules with no build step or runtime packages. Run a local server from the repository root.

```sh
python3 -m http.server 8080 --bind 127.0.0.1
```

Open [localhost](http://127.0.0.1:8080/). Use Node.js 22 or newer for the tests.

```sh
node --test
```

GitHub Pages serves the root of the main branch. Increment the cache version in `sw.js` for changes to cached files. All installed tabs must close before a waiting service worker takes over.

## Credits

Petal is an independent project. The interface, copy, cycle logic, and illustrations were created for Petal. The glass blossom backdrop was generated with OpenAI. [Lucide icons](licenses/Lucide.txt), [DM Sans](licenses/dmsans.txt), and [DM Serif Display](licenses/dmserifdisplay.txt) are bundled locally with their licenses.
