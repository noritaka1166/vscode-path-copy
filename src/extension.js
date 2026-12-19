const path = require('node:path');
const { execFile } = require('node:child_process');
const { promisify } = require('node:util');
const vscode = require('vscode');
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
} = require('./path-utils');

const execFileAsync = promisify(execFile);
const t = vscode.l10n.t;
const TEMPLATE_VARIABLES = new Set([
  'absolutePath',
  'fileName',
  'path',
  'workspacePath',
  'repositoryPath',
  'repoUrl',
  'commit',
  'line',
  'endLine'
]);

function activate(context) {
  const register = (command, handler, resourceResolver = resolveResource) => {
    context.subscriptions.push(
      vscode.commands.registerCommand(command, async (...args) => {
        try {
          await handler(resourceResolver(args));
        } catch (error) {
          const message = error instanceof Error ? error.message : String(error);
          vscode.window.showErrorMessage(`Path Copy: ${message}`);
        }
      })
    );
  };

  register('pathCopy.copyAbsolutePath', async (resource) => {
    await copy(t('Absolute Path'), resource.fsPath);
  });

  register(
    'pathCopy.showCopyPicker',
    async (resources) => {
      if (resources.length > 1) {
        await showBatchCopyPicker(resources);
        return;
      }
      await showCopyPicker(resources[0]);
    },
    resolveResources
  );

  register('pathCopy.copyFileName', async (resource) => {
    await copy(t('File Name'), path.basename(resource.fsPath));
  });

  register('pathCopy.copyCodePosition', async (resource) => {
    const position = await codePositionForResource(resource);
    if (!position) {
      throw new Error(t('Open the selected file in the active editor first.'));
    }
    await copy(t('Code Position'), position);
  });

  register('pathCopy.copyWorkspaceRelativePath', async (resource) => {
    const folder = vscode.workspace.getWorkspaceFolder(resource);
    if (!folder) {
      throw new Error(t('The selected file does not belong to an open workspace folder.'));
    }
    await copy(
      t('Path Relative to Content Root'),
      relativePath(folder.uri.fsPath, resource.fsPath)
    );
  });

  register('pathCopy.copyRepositoryRelativePath', async (resource) => {
    const root = await gitRoot(resource);
    await copy(t('Path Relative to Repository Root'), relativePath(root, resource.fsPath));
  });

  register('pathCopy.copyMarkdownLink', async (resource) => {
    const root = await markdownLinkRoot(resource);
    await copy(t('Markdown Link'), toMarkdownLink(relativePath(root, resource.fsPath)));
  });

  register('pathCopy.copyRepositoryUrl', async (resource) => {
    const root = await gitRoot(resource);
    await copy(t('Repository URL'), repositoryUrl(await gitRemote(root)));
  });

  register('pathCopy.copyPermanentGitLink', async (resource) => {
    const root = await gitRoot(resource);
    const [remote, commit] = await Promise.all([gitRemote(root), gitHead(root)]);
    await copyItem(await permanentGitItem(resource, { root, remote, commit }));
  });

  register(
    'pathCopy.copyRelativePathsLines',
    async (resources) => {
      await copy(
        t('Relative Paths (Lines)'),
        toPathList(workspaceRelativePaths(resources), 'lines')
      );
    },
    resolveResources
  );

  register(
    'pathCopy.copyRelativePathsJson',
    async (resources) => {
      await copy(t('Relative Paths (JSON)'), toPathList(workspaceRelativePaths(resources), 'json'));
    },
    resolveResources
  );

  register(
    'pathCopy.copyRelativePathsMarkdown',
    async (resources) => {
      await copy(
        t('Relative Paths (Markdown List)'),
        toPathList(workspaceRelativePaths(resources), 'markdown')
      );
    },
    resolveResources
  );
}

async function showCopyPicker(resource) {
  await showPicker(await createCopyItems(resource));
}

async function showBatchCopyPicker(resources) {
  const relativePaths = workspaceRelativePaths(resources);
  await showPicker([
    pickerItem(t('Relative Paths (Lines)'), toPathList(relativePaths, 'lines')),
    pickerItem(t('Relative Paths (JSON)'), toPathList(relativePaths, 'json')),
    pickerItem(t('Relative Paths (Markdown List)'), toPathList(relativePaths, 'markdown'))
  ]);
}

async function showPicker(items) {
  const quickPick = vscode.window.createQuickPick();
  quickPick.title = t('Copy');
  quickPick.placeholder = t('Select a value to copy');
  quickPick.matchOnDescription = true;
  quickPick.items = items;

  const choose = async (item) => {
    if (!item?.value) {
      return;
    }
    quickPick.hide();
    try {
      await copyItem(item);
    } catch (error) {
      vscode.window.showErrorMessage(`Path Copy: ${error.message}`);
    }
  };
  const disposables = [
    quickPick.onDidAccept(() => choose(quickPick.selectedItems[0] || quickPick.activeItems[0])),
    quickPick.onDidTriggerItemButton(({ item }) => choose(item)),
    quickPick.onDidHide(() => {
      for (const disposable of disposables) {
        disposable.dispose();
      }
      quickPick.dispose();
    })
  ];

  quickPick.show();
}

async function createCopyItems(resource) {
  const items = [
    pickerItem(t('Absolute Path'), resource.fsPath),
    pickerItem(t('File Name'), path.basename(resource.fsPath)),
    { label: t('Path'), kind: vscode.QuickPickItemKind.Separator }
  ];
  const workspaceFolder = vscode.workspace.getWorkspaceFolder(resource);
  if (workspaceFolder) {
    items.push(
      pickerItem(
        t('Path Relative to Content Root'),
        relativePath(workspaceFolder.uri.fsPath, resource.fsPath)
      )
    );
  }

  const repositoryRoot = await findGitRoot(resource);
  const codePosition = codePositionForActiveEditor(
    resource,
    repositoryRoot || workspaceFolder?.uri.fsPath
  );
  if (codePosition) {
    items.push(pickerItem(t('Code Position'), codePosition));
  }
  const markdownRoot = repositoryRoot || workspaceFolder?.uri.fsPath;
  if (markdownRoot) {
    items.push(
      pickerItem(t('Markdown Link'), toMarkdownLink(relativePath(markdownRoot, resource.fsPath)))
    );
  }
  const repository = await pickerRepository(repositoryRoot);
  const templateItems = createTemplateItems(resource, workspaceFolder, repository);
  if (templateItems.length) {
    items.push(
      { label: t('Custom Templates'), kind: vscode.QuickPickItemKind.Separator },
      ...templateItems
    );
  }
  if (!repositoryRoot) {
    return items;
  }
  items.push(
    pickerItem(
      t('Path Relative to Repository Root'),
      relativePath(repositoryRoot, resource.fsPath)
    ),
    { label: t('Repository'), kind: vscode.QuickPickItemKind.Separator }
  );

  if (repository.remote) {
    items.push(pickerItem(t('Repository URL'), repositoryUrl(repository.remote)));
  }
  if (repository.remote && repository.commit) {
    try {
      items.push(await permanentGitItem(resource, repository));
    } catch {
      // Other copy options remain available when the path cannot be linked.
    }
  }
  return items;
}

// A missing remote and an unborn HEAD each disable only the items that need them.
async function pickerRepository(root) {
  if (!root) {
    return {};
  }
  const [remote, commit] = await Promise.allSettled([gitRemote(root), gitHead(root)]);
  return { root, remote: remote.value, commit: commit.value };
}

function createTemplateItems(resource, workspaceFolder, repository) {
  const templates = configuredTemplates();
  if (!templates.length) {
    return [];
  }
  const variables = templateVariables(resource, workspaceFolder, repository);
  return templates
    .filter((template) => canRenderTemplate(template.template, variables))
    .map((template) => pickerItem(template.name, renderTemplate(template.template, variables)));
}

function configuredTemplates() {
  const templates = vscode.workspace.getConfiguration('pathCopy').get('copyTemplates', []);
  if (!Array.isArray(templates)) {
    return [];
  }
  return templates.filter(
    (template) =>
      template &&
      typeof template.name === 'string' &&
      template.name.trim() &&
      typeof template.template === 'string'
  );
}

function templateVariables(resource, workspaceFolder, { root: repositoryRoot, remote, commit }) {
  const workspacePath = workspaceFolder
    ? relativePath(workspaceFolder.uri.fsPath, resource.fsPath)
    : undefined;
  const repositoryPath = repositoryRoot ? relativePath(repositoryRoot, resource.fsPath) : undefined;
  const lineRange = selectedLineRange(resource);
  return {
    repoUrl: remote ? toBrowserUrl(remote) : undefined,
    commit,
    absolutePath: resource.fsPath,
    fileName: path.basename(resource.fsPath),
    path: repositoryPath || workspacePath,
    workspacePath,
    repositoryPath,
    line: lineRange?.startLine,
    endLine: lineRange?.endLine
  };
}

function canRenderTemplate(template, variables) {
  return templatePlaceholders(template).every(
    (placeholder) => !TEMPLATE_VARIABLES.has(placeholder) || variables[placeholder] !== undefined
  );
}

function pickerItem(label, value) {
  return {
    label,
    description: abbreviate(value),
    value,
    buttons: [{ iconPath: new vscode.ThemeIcon('info'), tooltip: value }]
  };
}

function abbreviate(value, limit = 96) {
  return value.length <= limit ? value : `${value.slice(0, limit - 1)}…`;
}

function resolveResource(args) {
  return resolveResources(args)[0];
}

function resolveResources(args) {
  const resources = args.flatMap(findUris);
  if (!resources.length && vscode.window.activeTextEditor?.document.uri) {
    resources.push(vscode.window.activeTextEditor.document.uri);
  }
  const localResources = resources.filter((resource) => resource.scheme === 'file');
  if (!localResources.length) {
    throw new Error(t('Select a local file or folder first.'));
  }
  return [...new Map(localResources.map((resource) => [resource.toString(), resource])).values()];
}

function findUris(value) {
  if (value instanceof vscode.Uri) {
    return [value];
  }
  return Array.isArray(value) ? value.flatMap(findUris) : [];
}

function workspaceRelativePaths(resources) {
  return resources.map((resource) => {
    const folder = vscode.workspace.getWorkspaceFolder(resource);
    if (!folder) {
      throw new Error(t('The selected file does not belong to an open workspace folder.'));
    }
    return relativePath(folder.uri.fsPath, resource.fsPath);
  });
}

async function codePositionForResource(resource) {
  const repositoryRoot = await findGitRoot(resource);
  const workspaceFolder = vscode.workspace.getWorkspaceFolder(resource);
  return codePositionForActiveEditor(resource, repositoryRoot || workspaceFolder?.uri.fsPath);
}

function codePositionForActiveEditor(resource, root) {
  const editor = vscode.window.activeTextEditor;
  if (!editor || editor.document.uri.fsPath !== resource.fsPath) {
    return undefined;
  }
  const { active } = editor.selection;
  const filePath = root ? relativePath(root, resource.fsPath) : resource.fsPath;
  return toCodePosition(filePath, active.line + 1, active.character + 1);
}

async function gitRoot(resource) {
  const workingDirectory = await workingDirectoryFor(resource);
  return git(workingDirectory, ['rev-parse', '--show-toplevel']);
}

async function findGitRoot(resource) {
  try {
    return await gitRoot(resource);
  } catch {
    return undefined;
  }
}

async function markdownLinkRoot(resource) {
  const repositoryRoot = await findGitRoot(resource);
  if (repositoryRoot) {
    return repositoryRoot;
  }
  const workspaceFolder = vscode.workspace.getWorkspaceFolder(resource);
  if (workspaceFolder) {
    return workspaceFolder.uri.fsPath;
  }
  throw new Error(
    t('The selected file does not belong to an open workspace folder or Git repository.')
  );
}

function gitHead(root) {
  return git(root, ['rev-parse', 'HEAD']);
}

async function gitRemote(root) {
  const name = vscode.workspace.getConfiguration('pathCopy').get('remoteName', 'origin');
  const remote = sanitizeRemote(await git(root, ['remote', 'get-url', name]));
  if (!remote) {
    throw new Error(t('Invalid Git remote URL.'));
  }
  return remote;
}

function repositoryUrl(remote) {
  const format = vscode.workspace.getConfiguration('pathCopy').get('remoteUrlFormat', 'https');
  return format === 'preserve' ? remote : toBrowserUrl(remote);
}

async function permanentGitItem(resource, { root, remote, commit }) {
  const directory = isDirectory((await vscode.workspace.fs.stat(resource)).type);
  const filePath = relativePath(root, resource.fsPath);
  const pathspec = `:(literal)${filePath}`;
  // Look up the exact path in the same commit used in the link, independent of the index.
  if (filePath !== '.') {
    const entry = await git(root, ['ls-tree', '-z', commit, '--', pathspec]);
    const expectedType = directory ? 'tree' : 'blob';
    if (entry.split(' ', 2)[1] !== expectedType) {
      throw new Error(t('This path does not exist in the current commit. Commit it first.'));
    }
  }
  const url = toPermanentGitUrl(remote, commit, filePath, {
    isDirectory: directory,
    ...(directory ? undefined : selectedLineRange(resource))
  });
  const item = pickerItem(t('Permanent Git Link'), url);
  if (!directory) {
    item.confirm = async () => {
      const dirty = vscode.workspace.textDocuments.some(
        (doc) => doc.uri.fsPath === resource.fsPath && doc.isDirty
      );
      if (
        !dirty &&
        !(await git(root, ['diff', '--name-only', '--no-ext-diff', commit, '--', pathspec]))
      ) {
        return true;
      }
      const action = t('Copy');
      const choice = await vscode.window.showWarningMessage(
        t('This link points to the committed version. Your changes and line numbers may differ.'),
        { modal: true },
        action
      );
      return choice === action;
    };
  }
  return item;
}

async function copyItem(item) {
  if (!item.confirm || (await item.confirm())) {
    await copy(item.label, item.value);
  }
}

async function workingDirectoryFor(resource) {
  const stat = await vscode.workspace.fs.stat(resource);
  return isDirectory(stat.type) ? resource.fsPath : path.dirname(resource.fsPath);
}

function isDirectory(fileType) {
  const directoryTypes = [
    vscode.FileType.Directory,
    vscode.FileType.Directory + vscode.FileType.SymbolicLink
  ];
  return directoryTypes.includes(fileType);
}

function selectedLineRange(resource) {
  const editor = vscode.window.activeTextEditor;
  if (!editor || editor.document.uri.fsPath !== resource.fsPath) {
    return undefined;
  }
  const { selection } = editor;
  const startLine = selection.start.line + 1;
  if (selection.isEmpty) {
    return { startLine };
  }
  const endLine = selection.end.line + 1 - (selection.end.character === 0 ? 1 : 0);
  return { startLine, endLine };
}

async function git(cwd, args) {
  try {
    const { stdout } = await execFileAsync('git', ['-C', cwd, ...args], { encoding: 'utf8' });
    return stdout.trim();
  } catch (error) {
    throw new Error(gitErrorMessage(error, args));
  }
}

function gitErrorMessage(error, args) {
  const code = error?.code;
  const stderr = typeof error?.stderr === 'string' ? error.stderr.trim() : '';
  const details = stderr || (error instanceof Error ? error.message : String(error));

  if (code === 'ENOENT') {
    return t('Git could not be started. Check that Git is installed and available in PATH.');
  }
  if (
    code === 'EACCES' ||
    code === 'EPERM' ||
    /permission denied|operation not permitted|access is denied/i.test(details)
  ) {
    return t('Permission denied while running Git for the selected item.');
  }
  if (/not a git repository/i.test(details)) {
    return t('No Git repository was found for the selected item.');
  }
  if (args[0] === 'remote' && args[1] === 'get-url' && (code === 2 || code === '2')) {
    return t('Git remote "{0}" is not configured.', args[2]);
  }
  return t('Git command failed: {0}', details.slice(0, 500));
}

async function copy(label, value) {
  await vscode.env.clipboard.writeText(value);
  vscode.window.setStatusBarMessage(t('Path Copy: {0} copied', label), 2500);
}

module.exports = { activate };
