const path = require('node:path');

class Uri {
  constructor(fsPath, scheme = 'file') {
    this.fsPath = fsPath;
    this.scheme = scheme;
  }

  toString() {
    return `${this.scheme}:${this.fsPath}`;
  }
}

function createQuickPick() {
  const picker = {
    selectedItems: [],
    activeItems: [],
    show() {},
    dispose() {
      picker.disposed = true;
    }
  };
  for (const [event, action] of Object.entries({
    onDidAccept: 'accept',
    onDidTriggerItemButton: 'click',
    onDidHide: 'hide'
  })) {
    picker[event] = (handler) => {
      picker[action] = handler;
      return {
        dispose() {
          delete picker[action];
        }
      };
    };
  }
  return picker;
}

const handlers = new Map();
const vscode = {
  Uri,
  FileType: { File: 1, Directory: 2, SymbolicLink: 64 },
  QuickPickItemKind: { Separator: -1 },
  ThemeIcon: class {
    constructor(id) {
      this.id = id;
    }
  },
  l10n: { t: (text, ...args) => text.replace(/\{(\d+)\}/g, (_, i) => args[i]) },
  commands: {
    registerCommand(id, handler) {
      handlers.set(id, handler);
      return { dispose: () => handlers.delete(id) };
    }
  }
};

function reset(roots) {
  const state = { config: {}, warnings: [], errors: [], writes: [], statuses: [] };
  vscode.workspace = {
    textDocuments: [],
    fs: { stat: (uri) => ({ type: roots.includes(uri.fsPath) ? 2 : 1 }) },
    getWorkspaceFolder(uri) {
      const root = roots.find((dir) => uri.fsPath.startsWith(dir + path.sep));
      return root && { uri: new Uri(root) };
    },
    getConfiguration: () => ({ get: (key, fallback) => state.config[key] ?? fallback })
  };
  vscode.window = {
    showWarningMessage(message, _options, action) {
      state.warnings.push(message);
      return state.confirm ? action : undefined;
    },
    showErrorMessage: (message) => state.errors.push(message),
    setStatusBarMessage: (message) => state.statuses.push(message),
    createQuickPick() {
      state.picker = createQuickPick();
      return state.picker;
    }
  };
  vscode.env = { clipboard: { writeText: async (value) => state.writes.push(value) } };
  return state;
}

module.exports = Object.assign(vscode, { reset, handlers });
