const assert = require('node:assert/strict');
const vscode = require('vscode');
const manifest = require('../../package.json');

async function run() {
  const extension = vscode.extensions.getExtension(`${manifest.publisher}.${manifest.name}`);
  assert.ok(extension, 'Path Copy was not loaded');
  const folder = vscode.workspace.workspaceFolders?.[0];
  assert.ok(folder, 'Test workspace was not opened');
  const file = vscode.Uri.joinPath(folder.uri, 'src', '日本 語.txt');
  const readme = vscode.Uri.joinPath(folder.uri, 'README.md');
  const editor = await vscode.window.showTextDocument(file);
  editor.selection = new vscode.Selection(1, 1, 1, 1);

  const clipboard = vscode.env.clipboard;
  const previous = await clipboard.readText();
  async function check(command, expected, ...args) {
    await vscode.commands.executeCommand(`pathCopy.${command}`, ...args);
    const actual = await clipboard.readText();
    // Never print the clipboard contents on failure.
    assert.ok(
      actual.replaceAll('\r\n', '\n') === expected,
      `Unexpected clipboard result for ${command}`
    );
    console.log(`PASS ${command}`);
  }

  try {
    // Invoke a contributed command before explicitly activating the extension.
    await check('copyFileName', '日本 語.txt');
    assert.ok(extension.isActive, 'Command did not activate Path Copy');
    const commands = new Set(await vscode.commands.getCommands(true));
    for (const { command } of manifest.contributes.commands) {
      assert.ok(commands.has(command), `Missing command: ${command}`);
    }
    console.log('PASS extension activation and command registration');
    await check('copyAbsolutePath', readme.fsPath, readme);
    await check('copyWorkspaceRelativePath', 'src/日本 語.txt', file);
    await check('copyCodePosition', 'src/日本 語.txt:2:2');
    await check(
      'copyMarkdownLink',
      '[src/日本 語.txt](src/%E6%97%A5%E6%9C%AC%20%E8%AA%9E.txt)',
      file
    );
    await check(
      'copyRelativePathsJson',
      JSON.stringify(['README.md', 'src/日本 語.txt'], null, 2),
      readme,
      [readme, file]
    );
  } finally {
    await clipboard.writeText(previous);
  }
}

module.exports = { run };
