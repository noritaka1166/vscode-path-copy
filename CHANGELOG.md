# Changelog

All notable changes to Path Copy are documented in this file.

## 0.2.2 - 2026-12-19

### Fixes and improvements

- Avoid excessive backtracking when checking Git remote URLs that contain many `@` characters.
- Separate the badges from the introduction in the English and Japanese READMEs.

### Security

- Disable dependency installation scripts in CI and build the VSIX with the project's local `vsce` installation.

### Maintenance

- Simplify picker setup and localization checks, and add a regression test for long Git remote URLs.

## 0.2.1 - 2026-12-19

### Security

- Strip HTTP(S) credentials, query strings, and fragments from remote URLs before previewing or copying them, including in `preserve` mode. Reject malformed URLs without displaying the original value.

### Fixes and improvements

- Hide the built-in permanent Git link for paths missing from the current commit, including untracked and newly staged files.
- Ask before copying a permanent file link when unsaved edits or local changes could make the selected lines differ from the committed version.
- Fetch the remote URL and commit SHA in parallel and reuse them across picker entries and custom templates for each invocation.

### Maintenance

- Migrate the extension to TypeScript, update development dependencies, and add localization checks and VS Code integration tests on Linux, macOS, and Windows.
- Automate GitHub releases with a tested VSIX and add a walkthrough to the English and Japanese READMEs.

## 0.2.0 - 2026-10-17

Feature release.

- Add code position copying with one-based line and column numbers.
- Add relative Markdown links and commit-pinned GitHub and GitLab links, including selected line ranges.
- Add batch copying for multiple selected files and folders as lines, JSON, or Markdown.
- Add configurable copy templates with path, repository, commit, and editor selection variables.
- Improve Git error messages to distinguish unavailable Git, permission errors, missing repositories, and unconfigured remotes.
- Add Biome linting and formatting tools, a security policy, and update `@vscode/vsce` to 4.0.0.

## 0.1.1 - 2026-08-30

Dependency maintenance release.

- Update `@vscode/vsce` from 3.7.1 to 3.9.2.
- Update transitive dependencies: `undici` to 7.29.0, `fast-uri` to 3.1.5, `js-yaml` to 4.3.1, and `brace-expansion` to 5.0.9.
- Refresh the dependency lockfile, including the updated Node.js engine compatibility for `brace-expansion`.

## 0.1.0 - 2026-07-20

Initial Marketplace release.

- Copy absolute paths, file names, workspace-relative paths, repository-relative paths, and repository URLs.
- Add Explorer and editor-tab context menu support.
- Show a native copy picker with abbreviated values and full-value tooltips.
- Support English, Japanese, Simplified Chinese, Korean, French, German, Spanish, and Brazilian Portuguese.
