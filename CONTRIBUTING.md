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
npm test
npm exec -- vsce package
```

The first two commands check types and Biome rules. Tests rebuild the extension. Packaging reruns the tests through `vscode:prepublish` and creates a local VSIX. Use `npm run test:coverage` for coverage or `npm run format` to apply formatting.

## Open a pull request

- Target `main`. Explain the change, link related issues and list the checks you ran.
- Update [README.md](README.md) and [README.ja.md](README.ja.md) for user-facing changes. Keep translations in sync across `package.nls*.json` for commands and settings, and [l10n/](l10n/) for runtime messages.
- Review [SECURITY.md](SECURITY.md) when changing Git or clipboard behavior. Keep generated `dist/` files and VSIX packages out of the commit.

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
npm test
npm exec -- vsce package
```

最初の2つのコマンドで型と Biome のルールを確認します。テスト時には自動でビルドされます。パッケージ作成時には `vscode:prepublish` でテストが再実行され、ローカルに VSIX が生成されます。カバレッジの確認には `npm run test:coverage`、コードの整形には `npm run format` を使います。

### プルリクエストを作成する

- `main` を対象に、変更内容、関連する Issue、実施した検証を記載します。
- 利用者に影響する変更は [README.md](README.md) と [README.ja.md](README.ja.md) に反映します。コマンド・設定の翻訳は `package.nls*.json`、実行時メッセージの翻訳は [l10n/](l10n/) で各言語を更新します。
- Git やクリップボードの処理を変更する場合は [SECURITY.md](SECURITY.md) を確認します。生成された `dist/` や VSIX はコミットから除外します。
