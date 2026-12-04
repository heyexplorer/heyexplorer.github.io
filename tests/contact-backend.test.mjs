import assert from 'node:assert/strict';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';
import { test } from './_harness.mjs';

const codePath = fileURLToPath(new URL('../apps-script/Code.gs', import.meta.url));
const code = fs.readFileSync(codePath, 'utf8');
const requestId = '550e8400-e29b-41d4-a716-446655440000';

function createHarness(options = {}) {
  const properties = new Map(Object.entries({
    RECAPTCHA_API_KEY: 'recaptcha-api-key',
    RECAPTCHA_PROJECT_ID: 'project-id',
    RECAPTCHA_SITE_KEY: 'recaptcha-site-key',
    SPREADSHEET_ID: 'sheet-id',
    NOTIFY_EMAIL: 'sakshampandey15900@gmail.com',
    SITE_URL: 'https://heyexplorer.github.io/',
    ALLOWED_HOSTNAME: 'heyexplorer.github.io',
    ...(options.properties || {}),
  }));
  const rows = [];
  const defaultHeaders = [
    'timestamp', 'request_id', 'name', 'email', 'company',
    'message', 'recaptcha_hostname', 'notification_status',
  ];
  const headers = options.headers || [...defaultHeaders];
  const sentEmails = [];
  const fetches = [];
  const statusUpdates = [];
  const response = options.recaptchaResponse || {
    tokenProperties: { valid: true, hostname: 'heyexplorer.github.io' },
  };
  const sheet = {
    getLastRow: () => rows.length + 1,
    appendRow(row) { rows.push([...row]); return this; },
    getRange(row, column, rowCount, columnCount) {
      return {
        getValues() {
          if (row === 1 && column === 1 && rowCount === 1 && columnCount === 8) return [headers];
          return [['']];
        },
        setValues(values) {
          if (row === 1 && column === 1 && rowCount === 1 && columnCount === 8) {
            headers.splice(0, headers.length, ...values[0]);
          }
          return this;
        },
        setValue(value) {
          statusUpdates.push({ row, column, value });
          if (rows[row - 2]) rows[row - 2][column - 1] = value;
          return this;
        },
      };
    },
  };
  const cache = new Map();
  const logs = [];
  const sandbox = {
    console: { error(v) { logs.push(String(v)); }, log(v) { logs.push(String(v)); } },
    Date, JSON, String, Object, Array, RegExp,
    PropertiesService: {
      getScriptProperties: () => ({
        getProperty: key => (properties.has(key) ? properties.get(key) : null),
        setProperty: (key, value) => properties.set(key, String(value)),
      }),
    },
    SpreadsheetApp: {
      openById: () => ({
        getSheetByName: name => (name === 'Messages' ? sheet : null),
        insertSheet: () => sheet,
      }),
    },
    LockService: { getScriptLock: () => ({ waitLock() {}, releaseLock() {} }) },
    CacheService: {
      getScriptCache: () => ({
        get: key => cache.get(key) || null,
        put: (key, value) => cache.set(key, value),
      }),
    },
    Session: { getScriptTimeZone: () => 'Asia/Kolkata' },
    Utilities: {
      formatDate: date => date.toISOString().slice(0, 10),
      DigestAlgorithm: { SHA_256: 'SHA_256' },
      computeDigest: (_alg, value) => [...value].map(c => c.charCodeAt(0) & 0xff),
    },
    UrlFetchApp: {
      fetch(url, request) {
        fetches.push({ url, request });
        return {
          getResponseCode: () => options.recaptchaStatus || 200,
          getContentText: () => JSON.stringify(response),
        };
      },
    },
    MailApp: {
      sendEmail(to, subject, body, mailOptions) {
        if (options.mailError) throw new Error('mail failed');
        sentEmails.push({ to, subject, body, mailOptions });
      },
    },
    HtmlService: {
      createHtmlOutput(html) {
        return { html, title: null, setTitle(t) { this.title = t; return this; } };
      },
    },
    ContentService: {
      MimeType: { JSON: 'JSON' },
      createTextOutput(text) {
        return {
          text,
          mimeType: null,
          setMimeType(type) { this.mimeType = type; return this; },
        };
      },
    },
  };

  vm.runInNewContext(code, sandbox, { filename: codePath });

  return {
    sandbox, rows, sentEmails, fetches, logs,
    post(fields = {}) {
      return sandbox.doPost({
        parameter: {
          name: 'Recruiter',
          email: 'recruiter@example.com',
          company: 'Example Corp',
          message: 'Interested in discussing a Senior SWE role.',
          fax_number: '',
          request_id: requestId,
          'g-recaptcha-response': 'valid-token',
          ...fields,
        },
      });
    },
  };
}

test('accepts valid submission, saves to Messages sheet, and emails notification', () => {
  const h = createHarness();
  const res = h.post();
  assert.equal(res.title, 'Message received');
  assert.ok(res.html.includes('https://heyexplorer.github.io/#contact'));
  assert.equal(h.rows.length, 1);
  assert.equal(h.rows[0][7], 'MAIL_SENT');
  assert.equal(h.sentEmails.length, 1);
  assert.equal(h.sentEmails[0].to, 'sakshampandey15900@gmail.com');
});

test('escapes spreadsheet formula prefixes and rejects honeypot / hostname mismatch', () => {
  const h = createHarness();
  h.post({ name: '=HYPERLINK("evil")' });
  assert.equal(h.rows[0][2], "'=HYPERLINK(\"evil\")");

  const bot = h.post({ fax_number: 'spam' });
  assert.equal(bot.title, 'Unable to send');
  assert.equal(h.rows.length, 1);

  const wrongHost = createHarness({
    recaptchaResponse: { tokenProperties: { valid: true, hostname: 'evil.example' } },
  });
  assert.equal(wrongHost.post().title, 'Unable to send');
  assert.equal(wrongHost.rows.length, 0);
});

test('deduplicates identical request_id and enforces email rate limit', () => {
  const h = createHarness();
  assert.equal(h.post().title, 'Message received');
  assert.equal(h.post().title, 'Already received');
  assert.equal(h.rows.length, 1);

  for (let i = 2; i <= 4; i += 1) {
    const id = `550e8400-e29b-41d4-a716-44665544000${i}`;
    const res = h.post({ request_id: id });
    if (i <= 3) assert.equal(res.title, 'Message received');
    else assert.equal(res.title, 'Please try again later');
  }
  assert.equal(h.rows.length, 3);
});

test('returns ContentService JSON when response=json is requested', () => {
  const h = createHarness();
  const res = h.post({ response: 'json' });
  assert.equal(res.mimeType, 'JSON');
  const data = JSON.parse(res.text);
  assert.equal(data.status, 'success');
  assert.equal(data.heading, 'Message received');

  const bot = h.post({ response: 'json', fax_number: 'bot' });
  assert.equal(JSON.parse(bot.text).status, 'failure');
});
