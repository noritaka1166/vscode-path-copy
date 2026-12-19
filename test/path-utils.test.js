const test = require('node:test');
const assert = require('node:assert/strict');
const {
  relativePath,
  sanitizeRemote,
  toBrowserUrl,
  toMarkdownLink,
  toPermanentGitUrl,
  toPathList,
  toCodePosition,
  templatePlaceholders,
  renderTemplate
} = require('../dist/path-utils');

test('relativePath returns a slash-separated relative path', () => {
  assert.equal(relativePath('/project', '/project/src/index.js'), 'src/index.js');
});

test('toBrowserUrl normalizes common SSH and HTTPS Git remotes', () => {
  assert.equal(toBrowserUrl('git@github.com:octo/example.git'), 'https://github.com/octo/example');
  assert.equal(
    toBrowserUrl('ssh://git@gitlab.example.com/team/project.git'),
    'https://gitlab.example.com/team/project'
  );
  assert.equal(
    toBrowserUrl('https://github.com/octo/example.git'),
    'https://github.com/octo/example'
  );
});

test('toMarkdownLink creates a relative Markdown link and safely encodes special characters', () => {
  assert.equal(toMarkdownLink('src/extension.js'), '[src/extension.js](src/extension.js)');
  assert.equal(
    toMarkdownLink('docs/Release [notes] #1 (draft).md'),
    String.raw`[docs/Release \[notes\] #1 (draft).md](docs/Release%20%5Bnotes%5D%20%231%20%28draft%29.md)`
  );
});

test('toPermanentGitUrl creates commit-pinned GitHub and GitLab links with line ranges', () => {
  assert.equal(
    toPermanentGitUrl('git@github.com:octo/example.git', 'a1b2c3d', 'src/extension.js', {
      startLine: 10,
      endLine: 12
    }),
    'https://github.com/octo/example/blob/a1b2c3d/src/extension.js#L10-L12'
  );
  assert.equal(
    toPermanentGitUrl(
      'ssh://git@gitlab.example.com/team/project.git',
      'a1b2c3d',
      'src/path utils.js',
      {
        startLine: 4,
        endLine: 7
      }
    ),
    'https://gitlab.example.com/team/project/-/blob/a1b2c3d/src/path%20utils.js#L4-7'
  );
});

test('toPermanentGitUrl creates a commit-pinned directory link without a line anchor', () => {
  assert.equal(
    toPermanentGitUrl('https://github.com/octo/example.git', 'a1b2c3d', 'docs', {
      isDirectory: true
    }),
    'https://github.com/octo/example/tree/a1b2c3d/docs'
  );
});

test('toPathList formats relative paths as lines, JSON, or a Markdown list', () => {
  const paths = ['src/extension.js', 'docs/path`notes.md'];
  assert.equal(toPathList(paths, 'lines'), 'src/extension.js\ndocs/path`notes.md');
  assert.equal(toPathList(paths, 'json'), '[\n  "src/extension.js",\n  "docs/path`notes.md"\n]');
  const backtick = '`';
  const escapedBacktick = String.raw`\``;
  const expectedMarkdown = [
    `- ${backtick}src/extension.js${backtick}`,
    `- ${backtick}docs/path${escapedBacktick}notes.md${backtick}`
  ].join('\n');
  assert.equal(toPathList(paths, 'markdown'), expectedMarkdown);
});

test('toCodePosition creates a one-based path, line, and column reference', () => {
  assert.equal(toCodePosition('src/extension.js', 12, 4), 'src/extension.js:12:4');
});

test('template helpers replace supported variables and preserve unknown placeholders', () => {
  assert.deepEqual(
    templatePlaceholders(`\${repoUrl}/blob/\${commit}/\${path}#L\${line}/\${path}`),
    ['repoUrl', 'commit', 'path', 'line']
  );
  assert.equal(
    renderTemplate(`\${repoUrl}/blob/\${commit}/\${path}#L\${line}/\${unknown}`, {
      repoUrl: 'https://github.com/octo/example',
      commit: 'a1b2c3d',
      path: 'src/extension.js',
      line: 10
    }),
    `https://github.com/octo/example/blob/a1b2c3d/src/extension.js#L10/\${unknown}`
  );
});

test('browser URL fallback strips the Git suffix from a local path', () => {
  assert.equal(toBrowserUrl('/srv/project.git'), '/srv/project');
});

test('trailing remote slashes do not create duplicate permalink separators', () => {
  assert.equal(
    toPermanentGitUrl('https://github.com/org/project///', 'abc', 'src/index.js'),
    'https://github.com/org/project/blob/abc/src/index.js'
  );
});

test('remote sanitization handles long runs of @ without losing credential detection', () => {
  const remote = `alice:${'@'.repeat(100_000)}example.org`;
  assert.equal(sanitizeRemote(remote), remote);
  assert.equal(sanitizeRemote(`${remote}:org/a.git`), undefined);
});

test('remote sanitization removes credentials and URL parameters while retaining SSH logins', () => {
  for (const [remote, expected] of [
    ['https://token@example.org/a.git', 'https://example.org/a.git'],
    ['http://alice:p%40ss@example.org:8080/a.git?key=x#y', 'http://example.org:8080/a.git'],
    ['ssh://git:password@example.org:2222/a.git', 'ssh://git@example.org:2222/a.git'],
    ['git@example.org:org/a.git?token=x', 'git@example.org:org/a.git'],
    ['example.org:org/a.git?token=x', 'example.org:org/a.git'],
    ['alice:password@example.org:org/a.git', undefined],
    ['/srv/local.git', '/srv/local.git'],
    ['https:/token@example.org/a.git', undefined],
    ['https://token@bad host/a.git', undefined]
  ]) {
    assert.equal(sanitizeRemote(remote), expected);
  }
});
