import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { test } from './_harness.mjs';

const source = readFileSync(new URL('../site/main.js', import.meta.url), 'utf8');

function app(config = {}, IntersectionObserver) {
  const events = {};
  const scripts = [];
  const fields = new Map();
  const nodes = new Map(['#send-message', '#form-status', '#year', '#request-id', '#recaptcha-container']
    .map(id => [id, {
      dataset: {},
      textContent: '',
      disabled: id === '#send-message',
      value: '',
      children: [],
      replaceChildren(...children) { this.children = children; },
      addEventListener: (type, callback) => { events[type] = callback; },
    }]));
  const form = {
    action: '',
    append(field) {
      fields.set(field.name, field);
    },
    querySelector(selector) {
      return selector === '[name="g-recaptcha-response"]'
        ? fields.get('g-recaptcha-response') || null
        : null;
    },
    addEventListener: (type, callback) => { events[type] = callback; },
  };
  nodes.set('#contact-form', form);
  const windowEvents = {};
  let serial = 0;
  let widgetOptions;
  const renderings = [];
  const resets = [];
  const root = { dataset: { theme: 'light' }, lang: 'en' };
  const window = {
    CONTACT_CONFIG: config,
    IntersectionObserver,
    addEventListener: (type, callback) => { windowEvents[type] = callback; },
    grecaptcha: {
      enterprise: {
        render: (selector, options) => {
          const response = { name: 'g-recaptcha-response', value: '' };
          fields.set(response.name, response);
          const renderedOptions = {
            ...options,
            callback(token) {
              response.value = token;
              options.callback(token);
            },
          };
          widgetOptions = renderedOptions;
          renderings.push({ selector, options: renderedOptions, response });
          return `widget-${renderings.length}`;
        },
        reset: id => {
          resets.push(id);
          const response = fields.get('g-recaptcha-response');
          if (response) response.value = '';
        },
      },
    },
  };
  vm.runInNewContext(source, {
    window,
    crypto: { randomUUID: () => `request-${++serial}` },
    document: {
      documentElement: root,
      querySelector: selector => nodes.get(selector),
      createElement: tagName => ({ tagName, value: '', name: '', type: '', className: '' }),
      head: { append: script => scripts.push(script) },
    },
    Date,
  });
  return {
    nodes,
    window,
    windowEvents,
    scripts,
    resets,
    root,
    events,
    fields,
    renderings,
    options: () => widgetOptions,
  };
}

const live = { endpoint: 'https://script.google.com/macros/s/EXAMPLE_DEPLOYMENT/exec', recaptchaSiteKey: 'public-test-sitekey' };

test('defers Google until the form approaches or receives focus and loads it only once', () => {
  for (const trigger of ['viewport', 'focus']) {
    let intersect;
    let observed;
    let disconnected = false;
    const a = app(live, class {
      constructor(callback) { intersect = callback; }
      observe(target) { observed = target; }
      disconnect() { disconnected = true; }
    });
    assert.equal(observed, a.nodes.get('#contact-form'));
    assert.equal(a.scripts.length, 0);
    intersect([{ isIntersecting: false }]);
    assert.equal(a.scripts.length, 0);
    let prevented = false;
    a.events.submit({ preventDefault: () => { prevented = true; } });
    assert.equal(prevented, true);
    if (trigger === 'viewport') intersect([{ isIntersecting: true }]);
    else a.events.focusin();
    assert.equal(a.scripts.length, 1);
    assert.equal(disconnected, true);
    assert.equal(a.nodes.get('#send-message').disabled, true);
    a.events.focusin();
    intersect([{ isIntersecting: true }]);
    assert.equal(a.scripts.length, 1);
    a.window.onRecaptchaReady();
    a.options().callback('valid-server-verified-token');
    prevented = false;
    a.events.submit({ preventDefault: () => { prevented = true; } });
    assert.equal(prevented, false);
    assert.match(a.nodes.get('#form-status').textContent, /Sending/);
  }
});

test('review mode makes no third-party request and prevents form submission', () => {
  const a = app();
  let prevented = false;
  a.events.submit({ preventDefault: () => { prevented = true; } });
  assert.equal(prevented, true);
  assert.equal(a.nodes.get('#send-message').disabled, true);
  assert.equal(a.scripts.length, 0);
  assert.match(a.nodes.get('#form-status').textContent, /currently unavailable/);
});

test('untrusted endpoint configuration cannot enable the form', () => {
  for (const endpoint of ['javascript:alert(1)', 'https://attacker.example/exec', 'https://script.google.com.attacker.example/macros/s/x/exec']) {
    const a = app({ ...live, endpoint });
    assert.equal(a.scripts.length, 0);
    assert.equal(a.nodes.get('#send-message').disabled, true);
  }
});

test('live mode waits for a contact checkbox challenge and falls back to recaptcha.net on error', () => {
  const a = app(live);
  assert.equal(a.nodes.get('#contact-form').action, live.endpoint);
  assert.match(a.scripts[0].src, /^https:\/\/www\.google\.com\/recaptcha\/enterprise\.js\?/);
  a.scripts[0].onerror();
  assert.match(a.scripts[1].src, /^https:\/\/www\.recaptcha\.net\/recaptcha\/enterprise\.js\?/);
  a.window.onRecaptchaReady();
  assert.equal(a.options().sitekey, live.recaptchaSiteKey);
  assert.equal(a.options().size, 'normal');
  a.options().callback('valid-token');
  assert.equal(a.nodes.get('#send-message').disabled, false);
});
