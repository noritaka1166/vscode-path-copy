const fs = require('node:fs');
const ts = require('typescript/ast');
const { API } = require('typescript/sync');

const locales = ['de', 'es', 'fr', 'ja', 'ko', 'pt-br', 'zh-cn'];
const errors = [];

function readJson(file) {
  try {
    const data = JSON.parse(fs.readFileSync(file, 'utf8'));
    if (!data || typeof data !== 'object' || Array.isArray(data)) {
      throw new Error('expected a JSON object');
    }
    return data;
  } catch (error) {
    errors.push(`${file}: ${error.message}`);
    return undefined;
  }
}

function manifestKeys(manifest) {
  const keys = new Set();
  function visit(value) {
    if (typeof value === 'string' && /^%[^%]+%$/.test(value)) {
      keys.add(value.slice(1, -1));
    } else if (value && typeof value === 'object') {
      for (const child of Object.values(value)) visit(child);
    }
  }
  visit(manifest);
  return keys;
}

function runtimeKeys() {
  const keys = new Set();
  const api = new API();
  try {
    for (const file of fs.globSync('src/**/*.ts')) {
      const retained = api.createSourceFile(file, fs.readFileSync(file, 'utf8'));
      try {
        const source = retained.sourceFile;
        function visit(node) {
          if (
            ts.isCallExpression(node) &&
            ['t', 'vscode.l10n.t'].includes(node.expression.getText(source))
          ) {
            const message = node.arguments[0];
            if (
              message &&
              (ts.isStringLiteral(message) || ts.isNoSubstitutionTemplateLiteral(message))
            ) {
              keys.add(message.text);
            } else {
              const { line } = source.getLineAndCharacterOfPosition(node.getStart(source));
              errors.push(`${file}:${line + 1}: expected a literal translation key`);
            }
          }
          node.forEachChild(visit);
        }
        visit(source);
      } finally {
        retained.dispose();
      }
    }
  } finally {
    api.close();
  }
  return keys;
}

function placeholders(text) {
  return (text.match(/\{\d+\}|\$\{[A-Za-z][A-Za-z0-9]*\}/g) ?? []).sort().join(' ');
}

function checkMessage(file, key, value, original) {
  if (typeof value !== 'string' || !value.trim()) {
    errors.push(`${file}: expected a non-empty string for "${key}"`);
    return;
  }
  if (typeof original !== 'string') return;
  const wanted = placeholders(original);
  const actual = placeholders(value);
  if (wanted !== actual) {
    errors.push(`${file}: "${key}" expected placeholders [${wanted}], found [${actual}]`);
  }
}

function checkMessages(file, messages, keys, originalFor) {
  for (const key of keys) {
    if (!Object.hasOwn(messages, key)) errors.push(`${file}: missing key "${key}"`);
  }
  for (const [key, value] of Object.entries(messages)) {
    if (!keys.has(key)) errors.push(`${file}: unexpected key "${key}"`);
    checkMessage(file, key, value, originalFor(key));
  }
}

function checkBundle(prefix, references) {
  const baseFile = `${prefix}.json`;
  const base = readJson(baseFile);
  if (!base) return;

  const originalFor = prefix === 'package.nls' ? (key) => base[key] : (key) => key;
  checkMessages(baseFile, base, references, originalFor);

  const expected = new Set(Object.keys(base));
  for (const locale of locales) {
    const file = `${prefix}.${locale}.json`;
    const messages = readJson(file);
    if (messages) checkMessages(file, messages, expected, originalFor);
  }
}

const manifest = readJson('package.json');
if (manifest) checkBundle('package.nls', manifestKeys(manifest));
checkBundle('l10n/bundle.l10n', runtimeKeys());

if (errors.length) {
  console.error(errors.join('\n'));
  process.exitCode = 1;
} else {
  console.log(`Localization checks passed for English and ${locales.join(', ')}.`);
}
