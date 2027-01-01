const assert = require('node:assert/strict');
const { spawnSync } = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');

test('localization checks report invalid translations and missing source references', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'path-copy-l10n-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  for (const file of ['src', 'l10n', 'package.json', ...fs.globSync('package.nls*.json')]) {
    fs.cpSync(file, path.join(dir, file), { recursive: true });
  }

  function update(file, change) {
    const target = path.join(dir, file);
    const data = JSON.parse(fs.readFileSync(target, 'utf8'));
    change(data);
    fs.writeFileSync(target, JSON.stringify(data));
  }

  update('package.json', (manifest) => {
    manifest.description = '%missing.description%';
  });
  update('package.nls.ja.json', (messages) => {
    messages.displayName = ' ';
    messages.extra = 'unexpected';
    messages['configuration.copyTemplates.markdownDescription'] = 'missing variables';
  });
  update('l10n/bundle.l10n.fr.json', (messages) => {
    messages['Path Copy: {0} copied'] = '{1}';
    messages.Copy = undefined;
  });
  fs.appendFileSync(
    path.join(dir, 'src/extension.ts'),
    "\nt('Missing runtime key');\nvscode.l10n.t(`Missing template key`);\nt(dynamicKey);\n// t('Comment only');\n"
  );
  fs.writeFileSync(path.join(dir, 'package.nls.de.json'), '{');
  fs.unlinkSync(path.join(dir, 'l10n/bundle.l10n.es.json'));

  const result = spawnSync(process.execPath, [require.resolve('../scripts/check-l10n')], {
    cwd: dir,
    encoding: 'utf8'
  });
  assert.equal(result.status, 1);
  for (const problem of [
    'missing key "missing.description"',
    'missing key "Missing runtime key"',
    'missing key "Missing template key"',
    'expected a literal translation key',
    'unexpected key "extra"',
    'non-empty string for "displayName"',
    'configuration.copyTemplates.markdownDescription" expected placeholders',
    'expected placeholders [{0}], found [{1}]',
    'missing key "Copy"',
    'package.nls.de.json:',
    'bundle.l10n.es.json:'
  ]) {
    assert.ok(result.stderr.includes(problem), result.stderr);
  }
  assert.ok(!result.stderr.includes('Comment only'), result.stderr);
});
