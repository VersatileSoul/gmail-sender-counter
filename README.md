# Gmail Sender Counter

A lightweight, privacy-first **Google Apps Script + Google Sheets** tool that counts how many emails each sender has sent you, sorts them from highest to lowest volume, and generates clickable links to open each sender's emails directly in Gmail.

No third-party apps, no external OAuth access, and no subscriptions—everything runs inside your own Google account.

## Why This Version Works for Large Inboxes (5,000–50,000+ Emails)

Basic Gmail scripts usually break on large mailboxes because of three Google Apps Script limits:
1. **500-thread cap** per `GmailApp.search()` call
2. **6-minute execution timeout**
3. **9 KB per-value limit** in `PropertiesService`

This script avoids all three:
- Fetches threads in **batches of 200** using an auto-incrementing offset.
- Safely pauses at **4.5 minutes** and resumes where it left off on the next run.
- Stores running counts directly in the **Google Sheet** instead of `PropertiesService`, avoiding the 9 KB quota limit.

## Setup Steps (~3 Minutes)

1. Go to [sheets.google.com](https://sheets.google.com) and create a **Blank spreadsheet**.
2. In the top menu, click **Extensions → Apps Script**.
3. Delete any default code in the editor (`function myFunction() {}`).
4. Copy the contents of [`Code.gs`](./Code.gs) from this repo, paste it in, and click **Save** (`Ctrl+S` / `Cmd+S`).
5. Make sure `countGmailSendersFinal` is selected in the top dropdown and click **Run**.
6. Approve the Google permission prompt when it appears:
   - **Review permissions** → select your Google account
   - **Advanced** → **Go to [Project name] (unsafe)** → **Allow**  
   *(This warning only appears because you created the script yourself; it runs solely inside your own Google account.)*
7. Switch back to your Google Sheet. A **Sender Counts** tab will appear with:
   - **Sender Email**
   - **Email Count**
   - **Open in Gmail** (clickable link filtered to that sender)

## For Large Mailboxes (5,000+ Emails)

If the execution log says `PAUSED at offset ...`:
- **Manual:** Click **Run** again to pick up where it left off.
- **Automatic:** Click the **Triggers** (clock icon) on the left sidebar of Apps Script → **Add Trigger** → run `countGmailSendersFinal` on a **Time-driven** timer every **10 minutes**. Once the execution log says `COMPLETE!`, delete the trigger.

## Configuration

You can adjust these values at the top of `Code.gs`:

| Setting | Default | Description |
| :--- | :--- | :--- |
| `SEARCH_QUERY` | `'in:inbox'` | Change to `'in:anywhere'` to include archived emails |
| `BATCH_SIZE` | `200` | Threads fetched per call (Google max is `500`) |
| `MAX_RUN_MS` | `4.5 * 60 * 1000` | Safe pause threshold before the 6-minute limit |
| `SHEET_NAME` | `'Sender Counts'` | Target sheet tab name |

## Starting Over

To clear saved progress and run a fresh scan from zero, select `resetProgress` from the top dropdown in Apps Script and click **Run**.
