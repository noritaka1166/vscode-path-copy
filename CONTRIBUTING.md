# Contributing to Path Copy

[日本語の手順](#日本語)

## Report a bug or suggest a feature

Search the [issues](https://github.com/noritaka1166/vscode-path-copy/issues) for similar reports first. For a bug, include your OS, VS Code and extension versions, the command you used, and the steps to reproduce it. Show the expected and actual clipboard values using fictional paths and URLs. Remove tokens and private details from screenshots and logs.

For a feature request, describe what you want to copy and where you plan to paste it. A sample input and output are especially helpful.

## Set up a development environment

Install Git, Node.js 24.x with npm (see [.nvmrc](.nvmrc)), and VS Code 1.85 or later. The tests use Git to create temporary local repositories. Fork the repository, clone your fork, then run these commands from the project root.

```sh
git switch -c my-change
npm ci
npm test
```

Edit [src/extension.ts](src/extension.ts) for commands and picker behavior, or [src/path-utils.ts](src/path-utils.ts) for path and URL formatting. Add regression tests in [test/](test/). The tests load compiled JavaScript and use a VS Code test double.

## Try the extension in VS Code

1. Open the project folder and press F5 with **Debug Path Copy Extension** selected. The [launch configuration](.vscode/launch.json) builds the extension before opening the Extension Development Host.
2. Open a sample folder in the new window. Right-click a file in Explorer and choose **Copy Path or Repository URL…**.
3. Compare the preview with the value pasted into a scratch editor. For Git links, try a committed file and a new file. Restart the debug session after editing TypeScript.

## Check your changes

Run the same checks as [CI](.github/workflows/ci.yml) from the project root. CI runs on Ubuntu, Windows and macOS.

```sh
npm run check
npm run check:biome
npm run check:l10n
npm test
npm run test:integration
npm exec -- vsce package
```

The first two commands check types and Biome rules. Run `npm run check:l10n` to verify translation keys and placeholders against the manifest and TypeScript source. Add new locale codes to [the checker](scripts/check-l10n.js). Tests rebuild the extension. Packaging reruns the tests through `vscode:prepublish` and creates a local VSIX. Use `npm run test:coverage` for coverage or `npm run format` to apply formatting.

### VS Code integration tests

`npm run test:integration` opens a temporary workspace in a separate VS Code profile. It downloads stable VS Code on first use unless `VSCODE_EXECUTABLE_PATH` points to an existing VS Code executable. On headless Linux, use `xvfb-run -a npm run test:integration`.

The tests use the system clipboard and restore its original plain text on completion. Save images or formatted content elsewhere first and avoid copying during the run.

## Open a pull request

- Target `main`. Explain the change, link related issues and list the checks you ran.
- Update [README.md](README.md) and [README.ja.md](README.ja.md) for user-facing changes. Keep translations in sync across `package.nls*.json` for commands and settings, and [l10n/](l10n/) for runtime messages.
- Review [SECURITY.md](SECURITY.md) when changing Git or clipboard behavior. Keep generated `dist/` files and VSIX packages out of the commit.

## Release a version (maintainers)

1. Update the version in `package.json` and `package-lock.json` together with `npm version patch --no-git-tag-version` (or use `minor` or `major`). Update [CHANGELOG.md](CHANGELOG.md) and merge the changes into `main`.
2. On the intended release commit, run the commands below in Bash or Zsh. **Pushing the tag publishes a GitHub release** after validation and CI.

```sh
tag="v$(node -p "require('./package.json').version")"
git tag -a "$tag" -m "$tag" && git push origin "refs/tags/$tag"
```

The [release workflow](.github/workflows/release.yml) accepts stable tags such as `v1.2.3` matching the package version. After all three platforms pass, it attaches the Ubuntu-built VSIX and generates release notes on GitHub. Marketplace publishing remains manual.

## 日本語

### 不具合の報告・機能の提案

まず [Issue](https://github.com/noritaka1166/vscode-path-copy/issues) で類似の報告を検索してください。不具合の報告には、OS、VS Code と拡張機能のバージョン、使用したコマンド、再現手順、期待した値と実際のコピー結果を添えてください。パスや URL は架空の例に置き換え、画像やログからトークンや非公開情報を取り除いてください。

機能の提案では、何をコピーしてどこに貼り付けたいかを、入力と出力の例とともに説明してください。

### 開発環境の準備

Git、Node.js 24.x（[.nvmrc](.nvmrc) 参照）、npm、VS Code 1.85 以降を用意します。テストでは Git を使って一時的なローカルリポジトリを作成します。リポジトリをフォークし、フォークをクローンしたら、プロジェクトのルートで次のコマンドを実行します。

```sh
git switch -c my-change
npm ci
npm test
```

コマンドや選択画面の処理は [src/extension.ts](src/extension.ts)、パスや URL の整形は [src/path-utils.ts](src/path-utils.ts) にあります。回帰テストは [test/](test/) に追加します。テストでは VS Code API をモックに置き換え、コンパイル後の JavaScript を実行します。

### VS Code で動作を確認する

1. プロジェクトを開き、**Debug Path Copy Extension** を選択して F5 を押します。[起動設定](.vscode/launch.json) により、ビルド後に拡張機能の開発用ウィンドウが開きます。
2. 新しいウィンドウで確認用のフォルダーを開きます。エクスプローラーでファイルを右クリックし、**パスまたはリポジトリ URL をコピー…** を選びます。
3. 新規エディターに貼り付けて、プレビューと一致するか確認します。Git リンクを変更した場合は、コミット済みのファイルと新規ファイルの両方で試します。TypeScript を編集したらデバッグを再起動します。

### 変更を検証する

プロジェクトのルートで、[CI](.github/workflows/ci.yml) と同じ検証を実行します。CI の対象は Ubuntu、Windows、macOS です。

```sh
npm run check
npm run check:biome
npm run check:l10n
npm test
npm run test:integration
npm exec -- vsce package
```

最初の2つのコマンドで型と Biome のルールを確認します。`npm run check:l10n` は翻訳キーとプレースホルダーをマニフェストや TypeScript の参照と照合します。言語を追加する場合は[検証スクリプト](scripts/check-l10n.js)にも言語コードを追加します。テスト時には自動でビルドされます。パッケージ作成時には `vscode:prepublish` でテストが再実行され、ローカルに VSIX が生成されます。カバレッジの確認には `npm run test:coverage`、コードの整形には `npm run format` を使います。

### VS Code 統合テスト

`npm run test:integration` は専用プロファイルで一時ワークスペースを開きます。初回は安定版の VS Code をダウンロードします。既存の VS Code を使う場合は、環境変数 `VSCODE_EXECUTABLE_PATH` に実行ファイルのパスを指定してください。画面のない Linux 環境では `xvfb-run -a npm run test:integration` を実行します。

テストはシステムのクリップボードを使い、終了時に元のプレーンテキストを復元します。画像や書式付きの内容は事前に別の場所に保存し、テスト中はコピー操作を控えてください。

### プルリクエストを作成する

- `main` を対象に、変更内容、関連する Issue、実施した検証を記載します。
- 利用者に影響する変更は [README.md](README.md) と [README.ja.md](README.ja.md) に反映します。コマンド・設定の翻訳は `package.nls*.json`、実行時メッセージの翻訳は [l10n/](l10n/) で各言語を更新します。
- Git やクリップボードの処理を変更する場合は [SECURITY.md](SECURITY.md) を確認します。生成された `dist/` や VSIX はコミットから除外します。

### リリース手順（メンテナー向け）

1. `npm version patch --no-git-tag-version` で `package.json` と `package-lock.json` のバージョンを更新します。変更内容に応じて `minor` または `major` も選べます。[CHANGELOG.md](CHANGELOG.md) を更新し、変更を `main` にマージします。
2. 公開対象のコミットで以下を Bash または Zsh から実行します。**タグを push すると、検証と CI の成功後に GitHub Release が公開されます。**

```sh
tag="v$(node -p "require('./package.json').version")"
git tag -a "$tag" -m "$tag" && git push origin "refs/tags/$tag"
```

[リリースワークフロー](.github/workflows/release.yml) は、パッケージのバージョンに一致する `v1.2.3` 形式の安定版タグが対象です。3環境の検証がすべて成功すると、Ubuntu で作成した VSIX を添付し、GitHub でリリースノートを自動生成します。Marketplace への公開は手動です。
