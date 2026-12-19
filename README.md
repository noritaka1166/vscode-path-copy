# Path Copy

[![CI](https://img.shields.io/github/actions/workflow/status/noritaka1166/vscode-path-copy/ci.yml?branch=main&label=CI)](https://github.com/noritaka1166/vscode-path-copy/actions/workflows/ci.yml)
[![Marketplace version](https://vsmarketplacebadges.dev/version/noritaka1166.path-copy.svg)](https://marketplace.visualstudio.com/items?itemName=noritaka1166.path-copy)
[![Installs](https://vsmarketplacebadges.dev/installs/noritaka1166.path-copy.svg)](https://marketplace.visualstudio.com/items?itemName=noritaka1166.path-copy)
[![Marketplace rating](https://vsmarketplacebadges.dev/rating/noritaka1166.path-copy.svg)](https://marketplace.visualstudio.com/items?itemName=noritaka1166.path-copy&ssr=false#review-details)
[![License](https://img.shields.io/github/license/noritaka1166/vscode-path-copy)](LICENSE)

**Preview and copy file paths, Markdown links, and commit links from VS Code.**

[Install from Marketplace](https://marketplace.visualstudio.com/items?itemName=noritaka1166.path-copy) · [日本語版](README.ja.md) · [Changelog](CHANGELOG.md) · [Report an issue](https://github.com/noritaka1166/vscode-path-copy/issues)

## Try it

1. Open a file and press **F1**, or right-click a file, folder, or editor tab.
2. Choose **Copy Path or Repository URL…** and preview the available formats.
3. Select **Markdown Link** and paste it into the README at your repository root.

![Selecting Markdown Link in Path Copy and pasting a relative link to src/tracker.ts into README.md](docs/path-copy-demo.gif)

Hover over the **ⓘ** icon to see a long value in full. Click the icon to copy it.

## Choose a format

Suppose you open the `app` folder of the `orbit` repository in VS Code and select `src/tracker.ts` inside it.

| Picker option | Example clipboard text |
| --- | --- |
| File Name | `tracker.ts` |
| Absolute Path | `/home/alex/orbit/app/src/tracker.ts` |
| Path Relative to Content Root | `src/tracker.ts` |
| Path Relative to Repository Root | `app/src/tracker.ts` |
| Code Position | `app/src/tracker.ts:12:4` |
| Markdown Link | `[app/src/tracker.ts](app/src/tracker.ts)` |
| Repository URL | `https://github.com/example/orbit` |
| Permanent Git Link | `https://github.com/example/orbit/blob/<SHA>/app/src/tracker.ts#L12-L16` |

- **Workspace paths** use the folder containing the selected item, even in a multi-root workspace.
- **Markdown links** are relative to the nearest Git repository root, falling back to the workspace folder. Adjust the path if you paste it into a nested document.
- **Code positions** use the active editor's one-based line and column. The path falls back from repository-relative to workspace-relative to absolute.

### Copy several paths at once

Select multiple items in Explorer and open **Copy Path or Repository URL…**. Choose **Lines** for a plain list, **JSON** for scripts, or **Markdown List** for notes. Each path is relative to its own workspace folder. For example, **Relative Paths (JSON)** copies the following array.

```json
[
  "src/clock.ts",
  "src/tracker.ts"
]
```

### Share a specific revision

Select lines in the editor and choose **Permanent Git Link** to share a GitHub or GitLab link pinned to the current commit. The link stays on that revision when the branch moves.

- **Missing option?** Check that the configured remote exists and the selected path is present in the current commit. Staging a new file alone is insufficient.
- **Prompt before copying?** Unsaved edits or local changes can shift line numbers. The link shows the committed content.
- **Link unavailable to a teammate?** Check that the commit has been pushed and the recipient has access. Path Copy works locally and does not check the remote.

## Settings

### Git remotes

By default, Path Copy reads `origin` and converts `git@github.com:example/orbit.git` to `https://github.com/example/orbit`. To copy the SSH form from a remote named `upstream`, add these settings to `settings.json`. You can set either option independently.

```json
{
  "pathCopy.remoteName": "upstream",
  "pathCopy.remoteUrlFormat": "preserve"
}
```

Even in `preserve` mode, Path Copy removes HTTP(S) credentials, URL query strings, and fragments before previewing or copying. SSH usernames can remain. Review paths and custom text for sensitive information before sharing.

### Custom templates

To add a **Review note** entry that copies `Review app/src/tracker.ts (line 12)`, use this example in `settings.json`.

```json
{
  "pathCopy.copyTemplates": [
    {
      "name": "Review note",
      "template": "Review ${path} (line ${line})"
    }
  ]
}
```

| Variables | Values |
| --- | --- |
| `${fileName}`, `${absolutePath}` | File or folder name and full local path |
| `${workspacePath}`, `${repositoryPath}` | Path relative to the workspace folder or Git root |
| `${path}` | Repository-relative path, falling back to the workspace-relative path |
| `${repoUrl}`, `${commit}` | Browser URL and current commit SHA |
| `${line}`, `${endLine}` | Cursor or first selected line, and last selected line when text is selected |

The picker hides templates that require unavailable values. Unknown placeholders stay unchanged. For commit links, the built-in **Permanent Git Link** option also checks the path and warns about local edits.

## Requirements and support

- VS Code 1.85 or later. Install Git for repository features.
- Path Copy works offline and sends no telemetry. See the [security policy](SECURITY.md).
- The UI follows your VS Code language. Supported languages are English, Japanese, Simplified Chinese, Korean, French, German, Spanish, and Brazilian Portuguese.

[Source code](https://github.com/noritaka1166/vscode-path-copy) · [Contributing](CONTRIBUTING.md) · [MIT license](LICENSE)
