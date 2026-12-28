const { channel } = require('node:diagnostics_channel');
const assert = require('node:assert/strict');
const { execFileSync } = require('node:child_process');
const fs = require('node:fs');
const { registerHooks } = require('node:module');
const os = require('node:os');
const path = require('node:path');
const { test, beforeEach } = require('node:test');
const { pathToFileURL } = require('node:url');
const vscode = require('./helpers/vscode');

const hooks = registerHooks({
  resolve(specifier, context, nextResolve) {
    if (specifier === 'vscode') {
      return { shortCircuit: true, url: pathToFileURL(require.resolve('./helpers/vscode')).href };
    }
    return nextResolve(specifier, context);
  }
});
const { activate } = require('../dist/extension');
hooks.deregister();
activate({ subscriptions: [] });

let state;
let root;
let file;
let other;
beforeEach((t) => {
  // Expand Windows short names (e.g. RUNNER~1) to match Git's repository root.
  const dir = fs.realpathSync.native(fs.mkdtempSync(path.join(os.tmpdir(), 'path-copy-')));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  root = path.join(dir, 'project');
  const second = path.join(dir, 'second');
  fs.mkdirSync(root);
  fs.mkdirSync(second);
  file = new vscode.Uri(path.join(root, 'app.js'));
  other = new vscode.Uri(path.join(second, '日本 語.md'));
  state = vscode.reset([root, second]);
  // Prevent Git from discovering a parent repository or using user URL rewrites.
  const env = Object.fromEntries(
    Object.entries(process.env).filter(([key]) => !key.startsWith('GIT_'))
  );
  t.mock.property(process, 'env', {
    ...env,
    GIT_CEILING_DIRECTORIES: dir,
    GIT_CONFIG_GLOBAL: path.join(dir, 'empty-config'),
    GIT_CONFIG_NOSYSTEM: '1',
    LC_ALL: 'C'
  });
});

function run(command, ...args) {
  return vscode.handlers.get(`pathCopy.${command}`)(...args);
}

const remote = 'git@github.com:org/project.git';
function initRepo(remoteUrl = remote) {
  const git = (...args) => execFileSync('git', ['-C', root, ...args], { encoding: 'utf8' }).trim();
  git('init', '-q');
  fs.writeFileSync(file.fsPath, 'one\ntwo\nthree\nfour\n');
  git('add', 'app.js');
  git('-c', 'user.name=Test', '-c', 'user.email=test@example.org', 'commit', '-qm', 'init');
  git('remote', 'add', 'origin', remoteUrl);
  return git('rev-parse', 'HEAD');
}

function select(start, end = start) {
  vscode.window.activeTextEditor = {
    document: { uri: file },
    selection: { start, end, active: end, isEmpty: start === end }
  };
}

test('commands fall back to the active editor and use one-based cursor coordinates', async () => {
  select({ line: 2, character: 4 });
  await run('copyAbsolutePath');
  await run('copyFileName');
  await run('copyWorkspaceRelativePath');
  await run('copyCodePosition');
  assert.deepEqual(state.writes, [file.fsPath, 'app.js', 'app.js', 'app.js:3:5']);
});

test('missing, non-local and inactive resources report errors without copying', async () => {
  await run('copyFileName');
  await run('copyAbsolutePath', new vscode.Uri('draft', 'untitled'));
  await run('copyCodePosition', file);
  assert.match(state.errors[0], /local file/);
  assert.match(state.errors[1], /local file/);
  assert.match(state.errors[2], /active editor/);
  assert.deepEqual(state.writes, []);
});

test('multi-root selections preserve order and remove duplicate URIs in every format', async () => {
  for (const format of ['Lines', 'Json', 'Markdown']) {
    await run(`copyRelativePaths${format}`, file, [new vscode.Uri(file.fsPath), other]);
  }
  assert.deepEqual(state.writes, [
    'app.js\n日本 語.md',
    JSON.stringify(['app.js', '日本 語.md'], null, 2),
    '- `app.js`\n- `日本 語.md`'
  ]);
});

test('an out-of-workspace item prevents a partial batch copy', async () => {
  const outside = new vscode.Uri(path.join(path.dirname(root), 'outside.txt'));
  await run('copyRelativePathsLines', [file, outside]);
  await run('copyWorkspaceRelativePath', outside);
  await run('copyMarkdownLink', outside);
  assert.equal(state.errors.length, 3);
  for (const message of state.errors) assert.match(message, /workspace folder/);
  assert.deepEqual(state.writes, []);
});

test('Markdown links fall back to the workspace outside Git', async () => {
  await run('copyMarkdownLink', other);
  assert.deepEqual(state.writes, ['[日本 語.md](%E6%97%A5%E6%9C%AC%20%E8%AA%9E.md)']);
});

test('Git commands use repository paths and honor the remote URL format', async () => {
  initRepo();
  await run('copyRepositoryRelativePath', file);
  await run('copyMarkdownLink', file);
  await run('copyRepositoryUrl', file);
  state.config.remoteUrlFormat = 'preserve';
  await run('copyRepositoryUrl', file);
  assert.deepEqual(state.writes, [
    'app.js',
    '[app.js](app.js)',
    'https://github.com/org/project',
    remote
  ]);
});

test('permalinks exclude the final line only when selection ends at column zero', async () => {
  const sha = initRepo();
  const base = `https://github.com/org/project/blob/${sha}/app.js`;
  const start = { line: 1, character: 0 };
  select(start);
  await run('copyPermanentGitLink');
  for (const character of [0, 1]) {
    select(start, { line: 3, character });
    await run('copyPermanentGitLink');
  }
  await run('copyPermanentGitLink', new vscode.Uri(root));
  assert.deepEqual(state.writes, [
    `${base}#L2`,
    `${base}#L2-L3`,
    `${base}#L2-L4`,
    `https://github.com/org/project/tree/${sha}`
  ]);
});

test('picker renders templates and copies the active item before disposing', async () => {
  const sha = initRepo();
  select({ line: 0, character: 0 }, { line: 2, character: 0 });
  state.config.copyTemplates = [
    { name: 'Review', template: `\${repoUrl}@\${commit}:\${path}:\${line}-\${endLine}` }
  ];
  await run('showCopyPicker');
  const { picker } = state;
  picker.activeItems = picker.items.filter((item) => item.label === 'Review');
  await picker.accept();
  assert.deepEqual(state.writes, [`https://github.com/org/project@${sha}:app.js:1-2`]);
  assert.equal(picker.disposed, true);
});

test('missing remote hides dependent items but direct command explains the error', async () => {
  initRepo();
  state.config.remoteName = 'upstream';
  state.config.copyTemplates = [{ name: 'Remote', template: `\${repoUrl}` }];
  await run('showCopyPicker', file);
  const labels = state.picker.items.map((item) => item.label);
  assert.ok(labels.includes('Path Relative to Repository Root'));
  for (const label of ['Remote', 'Repository URL', 'Permanent Git Link'])
    assert.ok(!labels.includes(label));
  assert.deepEqual(state.errors, []);
  await run('copyRepositoryUrl', file);
  assert.match(state.errors[0], /"upstream" is not configured/);
});

test('batch picker button copies the full list', async () => {
  await run('showCopyPicker', [file, other]);
  const { picker } = state;
  assert.equal(picker.items.length, 3);
  await picker.click({ item: picker.items[0] });
  assert.deepEqual(state.writes, ['app.js\n日本 語.md']);
  assert.equal(picker.disposed, true);
});

test('clipboard failure reports an error without a success notification', async () => {
  vscode.env.clipboard.writeText = async () => {
    throw new Error('clipboard unavailable');
  };
  await run('copyFileName', file);
  assert.deepEqual(state.errors, ['Path Copy: clipboard unavailable']);
  assert.deepEqual(state.statuses, []);
});

test('outside Git the picker keeps workspace templates and omits repository items', async () => {
  state.config.copyTemplates = [
    { name: 'Local', template: `\${path}` },
    { name: 'Git', template: `\${repositoryPath}` }
  ];
  await run('showCopyPicker', file);
  const { picker } = state;
  assert.equal(picker.items.find((item) => item.label === 'Local').value, 'app.js');
  assert.ok(!picker.items.some((item) => ['Git', 'Repository'].includes(item.label)));
  await picker.accept();
  assert.deepEqual(state.writes, []);
  assert.ok(!picker.disposed);
  picker.hide();
});

test('remote credentials never reach the clipboard, picker, tooltip or template', async () => {
  const sha = initRepo(
    'https://secret-user:secret-pass@github.com/org/project.git?token=secret-key#secret-id'
  );
  const base = 'https://github.com/org/project';
  state.config.copyTemplates = [{ name: 'Review', template: `\${repoUrl}/review` }];
  await run('copyRepositoryUrl', file);
  state.config.remoteUrlFormat = 'preserve';
  await run('copyRepositoryUrl', file);
  await run('copyPermanentGitLink', file);
  await run('showCopyPicker', file);
  const { items } = state.picker;
  assert.doesNotMatch(JSON.stringify(items), /secret/);
  assert.equal(items.find((item) => item.label === 'Review').value, `${base}/review`);
  const item = items.find((item) => item.label === 'Repository URL');
  await state.picker.click({ item });
  assert.deepEqual(state.writes, [
    base,
    `${base}.git`,
    `${base}/blob/${sha}/app.js`,
    `${base}.git`
  ]);
  assert.deepEqual(state.errors, []);
});

test('malformed URLs are not copied or echoed in errors', async () => {
  initRepo('https://secret@bad host/project.git');
  state.config.remoteUrlFormat = 'preserve';
  await run('copyRepositoryUrl', file);
  await run('showCopyPicker', file);
  assert.deepEqual(state.writes, []);
  assert.deepEqual(state.errors, ['Path Copy: Invalid Git remote URL.']);
  assert.doesNotMatch(JSON.stringify(state.picker.items), /secret/);
});

test('picker runs each Git lookup once per opening and refreshes the remote', async (t) => {
  const sha = initRepo();
  state.config.copyTemplates = [{ name: 'Review', template: `\${repoUrl}@\${commit}` }];
  const children = [];
  const events = channel('child_process');
  const record = ({ process }) => children.push(process);
  events.subscribe(record);
  t.after(() => events.unsubscribe(record));
  for (const owner of ['org', 'other']) {
    execFileSync('git', [
      '-C',
      root,
      'remote',
      'set-url',
      'origin',
      `git@github.com:${owner}/project.git`
    ]);
    children.length = 0;
    await run('showCopyPicker', file);
    const commands = children.map((child) => child.spawnargs.slice(3).join(' ')).sort();
    assert.deepEqual(commands, [
      `ls-tree -z ${sha} -- :(literal)app.js`,
      'remote get-url origin',
      'rev-parse --show-toplevel',
      'rev-parse HEAD'
    ]);
    const base = `https://github.com/${owner}/project`;
    const values = state.picker.items.map((item) => item.value);
    assert.ok(values.includes(base));
    assert.ok(values.includes(`${base}@${sha}`));
    assert.ok(values.includes(`${base}/blob/${sha}/app.js`));
    state.picker.hide();
  }
});

test('picker keeps the remote URL before the first commit', async () => {
  execFileSync('git', ['-C', root, 'init', '-q']);
  execFileSync('git', ['-C', root, 'remote', 'add', 'origin', remote]);
  state.config.copyTemplates = [{ name: 'Revision', template: `\${commit}` }];
  await run('showCopyPicker', file);
  const labels = state.picker.items.map((item) => item.label);
  assert.ok(labels.includes('Repository URL'));
  assert.ok(!labels.includes('Permanent Git Link'));
  assert.ok(!labels.includes('Revision'));
  assert.deepEqual(state.errors, []);
});

test('new files have no permalink even after staging, while other options remain available', async () => {
  initRepo();
  const fresh = new vscode.Uri(path.join(root, 'a[pp]p.js'));
  fs.writeFileSync(fresh.fsPath, 'new');
  for (const staged of [false, true]) {
    if (staged) execFileSync('git', ['-C', root, 'add', '--', ':(literal)a[pp]p.js']);
    await run('copyPermanentGitLink', fresh);
    await run('showCopyPicker', fresh);
    const labels = state.picker.items.map((item) => item.label);
    assert.ok(!labels.includes('Permanent Git Link'));
    assert.ok(labels.includes('Repository URL'));
    state.picker.hide();
  }
  assert.equal(state.errors.length, 2);
  for (const message of state.errors) assert.match(message, /current commit/);
  assert.deepEqual(state.writes, []);
});

test('saved and staged changes require confirmation before copying a permalink', async () => {
  const sha = initRepo();
  select({ line: 1, character: 0 });
  fs.writeFileSync(file.fsPath, 'changed\nnew line\n');
  await run('copyPermanentGitLink');
  assert.deepEqual(state.writes, []);
  execFileSync('git', ['-C', root, 'add', 'app.js']);
  state.confirm = true;
  await run('copyPermanentGitLink');
  assert.equal(state.warnings.length, 2);
  assert.deepEqual(state.writes, [`https://github.com/org/project/blob/${sha}/app.js#L2`]);
});

test('picker checks unsaved edits on both accept and button click', async () => {
  const sha = initRepo();
  for (const confirm of [false, true]) {
    await run('showCopyPicker', file);
    const picker = state.picker;
    const item = picker.items.find((option) => option.label === 'Permanent Git Link');
    vscode.workspace.textDocuments = [{ uri: file, isDirty: true }];
    state.confirm = confirm;
    if (confirm) {
      await picker.click({ item });
    } else {
      picker.selectedItems = [item];
      await picker.accept();
      assert.deepEqual(state.writes, []);
    }
  }
  assert.equal(state.warnings.length, 2);
  assert.deepEqual(state.writes, [`https://github.com/org/project/blob/${sha}/app.js`]);
});

test('repository paths preserve trailing spaces in the root name', {
  skip: process.platform === 'win32'
}, async () => {
  initRepo();
  fs.renameSync(root, `${root} `);
  await run('copyRepositoryRelativePath', new vscode.Uri(path.join(`${root} `, 'app.js')));
  assert.deepEqual(state.writes, ['app.js']);
});

test('a modified file named only with spaces requires confirmation', {
  skip: process.platform === 'win32'
}, async () => {
  initRepo();
  const target = new vscode.Uri(path.join(root, '   '));
  fs.writeFileSync(target.fsPath, 'original');
  execFileSync('git', ['-C', root, 'add', '   ']);
  execFileSync('git', [
    '-C',
    root,
    '-c',
    'user.name=Test',
    '-c',
    'user.email=test@example.org',
    'commit',
    '-qm',
    'add file'
  ]);
  fs.writeFileSync(target.fsPath, 'modified');
  await run('copyPermanentGitLink', target);
  assert.equal(state.warnings.length, 1);
  assert.deepEqual(state.writes, []);
});

test('permalinks strip the Git suffix before trailing slashes', async () => {
  const commit = initRepo('https://github.com/org/project.git/');
  await run('copyPermanentGitLink', file);
  assert.deepEqual(state.writes, [`https://github.com/org/project/blob/${commit}/app.js`]);
});

test('absolute SCP remote paths omit query and fragment in preserve mode', async () => {
  initRepo('git@example.org:/org/project.git?key=test#ref');
  state.config.remoteUrlFormat = 'preserve';
  await run('copyRepositoryUrl', file);
  assert.deepEqual(state.writes, ['git@example.org:/org/project.git']);
});

test('absolute SCP remote paths use a single slash after the browser host', async () => {
  initRepo('git@example.org:/org/project.git');
  await run('copyRepositoryUrl', file);
  assert.deepEqual(state.writes, ['https://example.org/org/project']);
});
