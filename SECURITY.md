# Security Policy

## System and Scope

Path Copy is a VS Code extension that copies local file paths and Git repository
references to the VS Code clipboard. It runs in the workspace extension host and
operates on selected files and folders or the active editor's local file.

This policy covers the extension source in `src/`, its VS Code command and
configuration contributions in `package.json`, and the released extension package.

## Threat Model and Trust Boundaries

- Selected local file and folder paths are user-controlled input.
- Workspace settings, including `pathCopy.remoteName`, `pathCopy.remoteUrlFormat`
  and `pathCopy.copyTemplates`, can come from the project. Treat them as
  untrusted input.
- Git repository metadata and remote URLs are untrusted local input.
- Clipboard contents and paths displayed in the UI can contain sensitive local or
  repository information. The extension must copy values only after an explicit
  user command or picker action.

## Security Invariants

- Commands must operate only on local `file` URIs selected by the user or the
  active editor.
- User-controlled paths, Git remote names, and Git remote URLs must not be
  interpreted as shell syntax or execute arbitrary commands.
- Git must be invoked without a shell and with arguments passed separately.
- Before displaying or copying a remote URL, remove HTTP(S) usernames and
  passwords, URL query strings and fragments. This applies to `preserve` mode,
  picker previews and tooltips, the `repoUrl` template variable and built-in
  permanent links. A rejected remote must not be echoed in the validation error.
- The extension must not transmit paths, repository metadata, clipboard values, or
  telemetry over the network.
- Errors must not expose unnecessary sensitive local information beyond what is
  needed to explain the failed user action.

## Local Git Operations

Path Copy invokes the installed Git executable with `git -C` for these purposes.

| Command | Purpose |
| --- | --- |
| `rev-parse --show-toplevel` | Find the repository containing the selected item. |
| `remote get-url` | Read the configured remote URL for sanitization. |
| `rev-parse HEAD` | Resolve the commit used in links and templates. |
| `ls-tree -z` | Verify the path and object type in that commit for a built-in permanent link. |
| `diff --name-only --no-ext-diff` | Check whether a selected file differs from the linked commit. |

The tree and diff checks pass the selected path after `--` with Git's
`:(literal)` prefix so that wildcard characters in filenames stay literal.
The extension does not request a fetch, push or remote availability check.

## Reportable Findings and Severity Context

Report findings with realistic reachability that could cause:

- arbitrary command execution through a path, workspace setting, or Git metadata;
- copying or exposing data without a user-initiated action;
- exposing embedded HTTP(S) credentials through a preview, tooltip, template
  variable or copied link;
- unauthorized network transmission of local paths, repository data, or clipboard
  values;
- access outside the user-selected local resource or its required Git metadata;
- packaging or dependency compromise affecting extension users.

Severity should account for the local, user-initiated extension model and whether
an attacker can control a workspace, repository, or Git configuration opened by a
victim.

When reporting a finding, include the extension version, OS, VS Code and Git
versions, steps to reproduce, and expected and observed behavior. Use fictional
paths, hosts and credentials. Redact sensitive details from Git errors,
screenshots and logs before sharing them.

## Out of Scope, Exclusions, and Accepted Risk

- The correctness, availability, and security of VS Code, Git, the operating
  system, and third-party Git hosting services are out of scope unless this
  extension introduces a practical exploit path to them.
- Repository URLs and local paths intentionally copied after an explicit user
  action are expected functionality, not a disclosure by themselves.
- Findings requiring a user to deliberately copy and share a value exactly as
  shown, without bypassing an extension control, are out of scope.

## Known Limitations and Compensating Controls

- The extension relies on the installed `git` executable for Git-related
  operations. Git-related options are unavailable when Git cannot resolve the
  selected resource as part of a repository.
- Path Copy does not verify remote ownership or whether a commit has been
  pushed. Check the destination before sharing a link.
- SSH usernames may remain in preserved remotes. Paths and literal text in
  custom templates can contain sensitive information. URL sanitization does
  not detect secrets in those fields. Review the full value before sharing it.
- Built-in permanent file links require confirmation when VS Code reports
  unsaved edits or Git reports a difference from the linked commit. Line
  numbers come from the editor and may refer to different content in that
  commit. Custom templates do not perform these link checks.
