/** @OnlyCurrentDoc */
/**
 * Shot log for the Evil Weather Machine.
 *
 * Paste this into the Google Sheet's Apps Script editor (Extensions > Apps
 * Script), set TOKEN below, run setup() once, then deploy it as a web app
 * (Deploy > New deployment > Web app, execute as: Me, who has access: Anyone).
 * Put the web app URL and the same token in firmware/weather/sheet_log.ini and
 * reflash the toy.  See firmware/weather/README.md, "Shot log".
 *
 * The toy POSTs one JSON object per event: every shake, every power-on, and
 * every change of shot state (due, missed, cleared).
 * Each becomes one row of the Log tab (one row per event, one column per
 * field).  The Summary tab works out the last shot and the next one from it.
 */

// Must match token in sheet_log.ini.  Anything long and random.
const TOKEN = 'change-me';

const LOG_SHEET = 'Log';
const SUMMARY_SHEET = 'Summary';

// Log columns, in order.  Keep setup()'s Summary formulas in step.
const COLUMNS = [
  'event_time',               // A  when it happened, as a date-time (sheet timezone)
  'local_date',               // B  the toy's local date, YYYY-MM-DD
  'local_time',               // C  the toy's local time, HH:MM:SS
  'event',                    // D  shake | power_on | shot_state_change
  'shot_recorded',            // E  TRUE if this shake recorded the scheduled shot as taken
  'shot_state',               // F  due | missed | not_due | date_unknown, at the time
  'scheduled_shot_date',      // G  latest scheduled shot day then
  'scheduled_side',           // H  L | R for that shot
  'last_recorded_shot_date',  // I  latest shot the toy had recorded, after the event
  'power_on',                 // J  power-on count since this firmware feature was flashed
  'uptime_s',                 // K  seconds since power-on
  'received_at',              // L  when the sheet got it (later if the toy was offline)
  'event_id',                 // M  p<power-on>e<sequence>, unique
  'firmware',                 // N  build date of the firmware
];

function doPost(e) {
  let data;
  try {
    data = JSON.parse(e.postData.contents);
  } catch (err) {
    return reply('bad json');
  }
  if (data.token !== TOKEN) return reply('bad token');

  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    const sheet = logSheet();
    // The toy resends an event if it didn't hear back, so skip ones already here.
    const last = sheet.getLastRow();
    if (last > 1) {
      const start = Math.max(2, last - 199);
      const ids = sheet.getRange(start, 13, last - start + 1, 1).getDisplayValues().flat();
      if (ids.indexOf(String(data.event_id)) !== -1) return reply('duplicate');
    }

    let when = '', localDate = '', localTime = '';
    if (data.epoch) {
      when = new Date(data.epoch * 1000);
      if (data.utc_offset_s !== undefined) {
        const local = new Date((data.epoch + data.utc_offset_s) * 1000).toISOString();
        localDate = local.slice(0, 10);
        localTime = local.slice(11, 19);
      }
    }
    sheet.appendRow([
      when,
      localDate,
      localTime,
      data.event || '',
      data.shot_recorded === undefined ? '' : data.shot_recorded,
      data.shot_state || '',
      data.scheduled_shot_date || '',
      data.scheduled_side || '',
      data.last_recorded_shot_date || '',
      data.power_on === undefined ? '' : data.power_on,
      data.uptime_s === undefined ? '' : data.uptime_s,
      new Date(),
      data.event_id || '',
      data.firmware || '',
    ]);
    return reply('ok');
  } finally {
    lock.releaseLock();
  }
}

// For checking the deployment in a browser.
function doGet() {
  return reply('shot log is running');
}

function reply(text) {
  return ContentService.createTextOutput(text).setMimeType(ContentService.MimeType.TEXT);
}

function logSheet() {
  const ss = SpreadsheetApp.getActive();
  let sheet = ss.getSheetByName(LOG_SHEET);
  if (!sheet) sheet = ss.insertSheet(LOG_SHEET, 0);
  if (sheet.getLastRow() === 0) {
    sheet.appendRow(COLUMNS);
    sheet.setFrozenRows(1);
    sheet.getRange(1, 1, 1, COLUMNS.length).setFontWeight('bold');
    sheet.getRange('A:A').setNumberFormat('yyyy-mm-dd hh:mm:ss');
    sheet.getRange('L:L').setNumberFormat('yyyy-mm-dd hh:mm:ss');
    sheet.getRange('B:C').setNumberFormat('@');
    sheet.getRange('G:G').setNumberFormat('@');
    sheet.getRange('I:I').setNumberFormat('@');
    sheet.getRange('M:M').setNumberFormat('@');
  }
  return sheet;
}

/**
 * Run once from the editor: makes the Log tab and a Summary tab.  The Summary
 * schedule matches config.h (first shot 2026-11-02, right side, every 3 days);
 * change B9:B11 there if the toy is re-anchored.
 */
function setup() {
  const ss = SpreadsheetApp.getActive();
  logSheet();
  let s = ss.getSheetByName(SUMMARY_SHEET);
  if (!s) s = ss.insertSheet(SUMMARY_SHEET, 1);
  s.clear();
  const L = LOG_SHEET;
  const rows = [
    ['Last shot recorded (shake)', `=IFERROR(MAX(FILTER(${L}!A2:A, ${L}!D2:D="shake", ${L}!E2:E=TRUE)), "none yet")`],
    ['  for scheduled shot', `=IFERROR(INDEX(SORT(FILTER(${L}!G2:G, ${L}!D2:D="shake", ${L}!E2:E=TRUE), 1, FALSE), 1), "")`],
    ['Last shake of any kind', `=IFERROR(MAX(FILTER(${L}!A2:A, ${L}!D2:D="shake")), "none yet")`],
    ['Last power-on', `=IFERROR(MAX(FILTER(${L}!A2:A, ${L}!D2:D="power_on")), "none yet")`],
    ['Latest scheduled shot', '=IF(TODAY()<B9, "", B9 + B11*FLOOR((TODAY()-B9)/B11))'],
    ['Next scheduled shot', '=IF(TODAY()<B9, B9, B9 + B11*CEILING((TODAY()-B9)/B11))'],
    ['Side for next shot', '=IF(MOD(ROUND((B6-B9)/B11), 2)=0, B10, IF(B10="R", "L", "R"))'],
    ['', ''],
    ['Schedule: first shot', '=DATE(2026, 11, 2)'],
    ['Schedule: first side', 'R'],
    ['Schedule: every (days)', 3],
    ['', ''],
    ['Missed shots (since logging)', '=COUNTIF(F2:F, "MISSED")'],
  ];
  s.getRange(1, 1, rows.length, 2).setValues(rows);
  s.getRange('B1').setNumberFormat('ddd yyyy-mm-dd hh:mm');
  s.getRange('B2').setNumberFormat('ddd yyyy-mm-dd');
  s.getRange('B3:B4').setNumberFormat('ddd yyyy-mm-dd hh:mm');
  s.getRange('B5:B6').setNumberFormat('ddd yyyy-mm-dd');
  s.getRange('B9').setNumberFormat('ddd yyyy-mm-dd');
  s.getRange('A1:A13').setFontWeight('bold');
  // Every scheduled shot, newest first: taken (a shake recorded it), MISSED, due
  // today, or before logging began.
  s.getRange('D1:F1').setValues([['Shot date', 'Side', 'Status']]).setFontWeight('bold');
  s.getRange('D2').setFormula(
      `=LET(first, B9, every, B11, n, FLOOR((TODAY()-first)/every)+1, d, SEQUENCE(n, 1, first, every), ` +
      `start, INT(MIN(FILTER(${L}!A2:A, ${L}!A2:A<>""))), ` +
      `side, MAP(d, LAMBDA(x, IF(MOD(ROUND((x-first)/every), 2)=0, B10, IF(B10="R", "L", "R")))), ` +
      `status, MAP(d, LAMBDA(x, LET(k, TEXT(x, "yyyy-mm-dd"), ` +
      `IF(SUMPRODUCT((TEXT(${L}!G2:G, "yyyy-mm-dd")=k)*(${L}!E2:E=TRUE))>0, "taken", ` +
      `IF(SUMPRODUCT((TEXT(${L}!G2:G, "yyyy-mm-dd")=k)*(${L}!F2:F="missed"))>0, "MISSED", ` +
      `IF(x=TODAY(), "due today", IF(x<start, "before logging", "MISSED"))))))), ` +
      `SORT(HSTACK(d, side, status), 1, FALSE))`);
  s.getRange('D2:D200').setNumberFormat('ddd yyyy-mm-dd');
  s.setConditionalFormatRules([SpreadsheetApp.newConditionalFormatRule()
      .whenFormulaSatisfied('=$F2="MISSED"').setBackground('#f5cccc').setBold(true)
      .setRanges([s.getRange('D2:F200')]).build()]);
  s.autoResizeColumns(1, 2);
}
