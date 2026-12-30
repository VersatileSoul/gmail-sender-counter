/**
 * Scalable Gmail Sender Counter
 * Handles 500 to 50,000+ emails without timeouts or PropertiesService 9KB limits.
 *
 * Instructions:
 * 1. Create a Google Sheet -> Extensions -> Apps Script.
 * 2. Paste this code, Save, and click Run on `countGmailSendersFinal`.
 * 3. If it pauses at 4.5 mins, click Run again (or set a 10-min Time-driven Trigger).
 */

const CONFIG = {
  SEARCH_QUERY: "in:inbox", // Change to 'in:anywhere' to include archived emails
  BATCH_SIZE: 200, // Threads per search call (Google max is 500)
  MAX_RUN_MS: 4.5 * 60 * 1000, // Safely pause at 4.5 mins (Google hard limit is 6 mins)
  SHEET_NAME: "Sender Counts",
};

function countGmailSendersFinal() {
  const startTime = Date.now();
  const props = PropertiesService.getScriptProperties();
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sheet = ss.getSheetByName(CONFIG.SHEET_NAME);

  if (!sheet) {
    sheet = ss.insertSheet(CONFIG.SHEET_NAME);
  }

  // Load saved progress (offset is just a tiny number, safe for PropertiesService)
  let offset = parseInt(props.getProperty("OFFSET") || "0", 10);
  let senderCounts = {};

  // If resuming from a previous run, load existing counts directly from the Sheet
  if (offset > 0 && sheet.getLastRow() > 1) {
    const existingData = sheet
      .getRange(2, 1, sheet.getLastRow() - 1, 2)
      .getValues();
    for (let i = 0; i < existingData.length; i++) {
      const email = existingData[i][0];
      const count = parseInt(existingData[i][1], 10) || 0;
      if (email) {
        senderCounts[email] = count;
      }
    }
  }

  let finished = false;

  // Main batched loop
  while (Date.now() - startTime < CONFIG.MAX_RUN_MS) {
    const threads = GmailApp.search(
      CONFIG.SEARCH_QUERY,
      offset,
      CONFIG.BATCH_SIZE,
    );
    if (threads.length === 0) {
      finished = true;
      break;
    }

    for (let i = 0; i < threads.length; i++) {
      const messages = threads[i].getMessages();
      for (let j = 0; j < messages.length; j++) {
        const fromRaw = messages[j].getFrom();
        const match = fromRaw.match(/<(.+)>/);
        const email = (match ? match[1] : fromRaw).toLowerCase().trim();
        senderCounts[email] = (senderCounts[email] || 0) + 1;
      }
    }

    offset += threads.length;

    if (threads.length < CONFIG.BATCH_SIZE) {
      finished = true;
      break;
    }
  }

  // Sort highest to lowest and write back to the Sheet
  const sorted = Object.entries(senderCounts).sort((a, b) => b[1] - a[1]);
  sheet.clear();
  sheet.appendRow(["Sender Email", "Email Count", "Open in Gmail"]);

  if (sorted.length > 0) {
    const rows = sorted.map(([email, count]) => [
      email,
      count,
      `=HYPERLINK("https://mail.google.com/mail/u/0/#search/from:${encodeURIComponent(email)}", "View Emails")`,
    ]);
    sheet.getRange(2, 1, rows.length, 3).setValues(rows);
  }

  sheet.getRange("A1:C1").setFontWeight("bold");
  sheet.autoResizeColumns(1, 3);

  // Update state
  if (finished) {
    props.deleteProperty("OFFSET");
    Logger.log(
      `COMPLETE! Scanned ~${offset} threads across ${sorted.length} unique senders.`,
    );
  } else {
    props.setProperty("OFFSET", String(offset));
    Logger.log(
      `PAUSED at offset ${offset} (${sorted.length} unique senders so far). Run again to continue.`,
    );
  }
}

/**
 * Run this manually if you want to clear progress and start a fresh scan from 0.
 */
function resetProgress() {
  PropertiesService.getScriptProperties().deleteProperty("OFFSET");
  const sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(
    CONFIG.SHEET_NAME,
  );
  if (sheet) sheet.clear();
  Logger.log("Progress reset. Ready for a fresh scan.");
}
