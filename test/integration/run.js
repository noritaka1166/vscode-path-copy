const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { runTests } = require('@vscode/test-electron');

async function main() {
  const temp = fs.realpathSync.native(fs.mkdtempSync(path.join(os.tmpdir(), 'path-copy-vscode-')));
  try {
    const workspace = path.join(temp, 'workspace');
    fs.mkdirSync(path.join(workspace, 'src'), { recursive: true });
    fs.writeFileSync(path.join(workspace, 'src', '日本 語.txt'), 'one\ntwo\nthree\n');
    fs.writeFileSync(path.join(workspace, 'README.md'), '# Example\n');
    await runTests({
      vscodeExecutablePath: process.env.VSCODE_EXECUTABLE_PATH,
      extensionDevelopmentPath: path.resolve(__dirname, '../..'),
      extensionTestsPath: require.resolve('./suite'),
      extensionTestsEnv: { ELECTRON_RUN_AS_NODE: undefined },
      launchArgs: [
        workspace,
        '--disable-extensions',
        '--disable-telemetry',
        '--disable-gpu',
        `--user-data-dir=${path.join(temp, 'profile')}`,
        `--extensions-dir=${path.join(temp, 'extensions')}`
      ]
    });
  } finally {
    fs.rmSync(temp, { recursive: true, force: true, maxRetries: 5 });
  }
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
