# Path Copy

[![CI](https://img.shields.io/github/actions/workflow/status/noritaka1166/vscode-path-copy/ci.yml?branch=main&label=CI)](https://github.com/noritaka1166/vscode-path-copy/actions/workflows/ci.yml)
[![Marketplace バージョン](https://vsmarketplacebadges.dev/version/noritaka1166.path-copy.svg)](https://marketplace.visualstudio.com/items?itemName=noritaka1166.path-copy)
[![インストール数](https://vsmarketplacebadges.dev/installs/noritaka1166.path-copy.svg)](https://marketplace.visualstudio.com/items?itemName=noritaka1166.path-copy)
[![Marketplace 評価](https://vsmarketplacebadges.dev/rating/noritaka1166.path-copy.svg)](https://marketplace.visualstudio.com/items?itemName=noritaka1166.path-copy&ssr=false#review-details)
[![ライセンス](https://img.shields.io/github/license/noritaka1166/vscode-path-copy)](LICENSE)

![Path Copy アイコン](assets/path-copy-icon.png)

**VS Code を離れずに、必要なファイルパスや Git リポジトリ URL をコピーできます。**

Path Copy は、エクスプローラーとエディタータブに IntelliJ 風のコピー選択ダイアログを追加します。絶対パス・ワークスペースパス・リポジトリパス・Markdown リンク・恒久的な Git リンク・ファイル名・リポジトリ URL の実際の値を確認してからコピーできます。

[English](README.md) · [Issue を報告](https://github.com/noritaka1166/vscode-path-copy/issues) · [ソースコード](https://github.com/noritaka1166/vscode-path-copy)

## 操作デモ

**F1** でコマンドパレットを開き、**パスまたはリポジトリ URL をコピー…** から **Markdown リンク** を選びます。README に貼り付けると、開いているファイルへの相対リンクが完成します。

![Path Copy で Markdown リンクを選び、src/tracker.ts への相対リンクを README.md に貼り付ける操作](docs/path-copy-demo.gif)

## Path Copy を使う理由

- **コピー前に値を確認できる** — 各候補の右側に実際の値が表示されるため、目的に合う参照を確実に選べます。
- **コードの場所をすばやく共有できる** — ファイルやフォルダーの右クリックメニューから、パスやリポジトリ URL を直接コピーできます。
- **実際のプロジェクト構成に対応** — マルチルートワークスペースでも、選択した項目のワークスペースフォルダーと最も近い Git リポジトリを自動で判定します。
- **アカウント・ネットワーク接続は不要** — パスと Git リモートはローカルで読み取り、テレメトリーも送信しません。

## 使い始める

1. VS Code Marketplace から **Path Copy** をインストールします。
2. エクスプローラー内のファイル／フォルダー、またはエディタータブを右クリックします。
3. **パスまたはリポジトリ URL をコピー…** を選びます。
4. 必要な値を選択すると、すぐにクリップボードへコピーされます。

長い値はダイアログ上で省略表示されます。候補の右端にある情報アイコンへカーソルを合わせると全量を確認でき、アイコンのクリックでもコピーできます。

## コピーできるもの

| コピー項目 | 使う場面 |
| --- | --- |
| 絶対パス | ターミナルコマンド、スクリプト、OS のファイル選択ダイアログでローカルパスが必要なとき |
| ファイル名 | 選択したファイルまたはフォルダーの名前だけが必要なとき |
| コード位置 | アクティブエディターの `src/extension.ts:12:4` のような、パス・1始まりの行番号・列番号が必要なとき |
| コンテンツルートからのパス | 現在の VS Code ワークスペースフォルダーからの相対パスが必要なとき |
| リポジトリルートからのパス | ドキュメント・Issue・レビューで安定したプロジェクト相対パスを共有したいとき |
| 相対パス（複数選択） | Explorer で複数選択した項目を、改行区切り・JSON配列・Markdownリストでまとめてコピーしたいとき |
| Markdown リンク | README・Issue・レビューに、そのまま貼れる相対リンクが必要なとき |
| リポジトリ URL | 選択項目を含む Git リポジトリへのリンクを共有したいとき |
| 恒久的な Git リンク | 現在のコミットに固定した GitHub／GitLab のリンクや、選択中の行を含むリンクが必要なとき |

Git 関連の項目では、選択した項目を含む最も近いリポジトリを使います。Markdown リンクは、Git リポジトリがある場合はその相対パスを、ない場合は選択した項目が属するワークスペースフォルダーからの相対パスを使います。恒久的な Git リンクは現在のコミットSHAを使うため、ブランチの更新後も同じ内容を指します。マルチルートワークスペースでは、選択した項目が属するワークスペースフォルダーを基準にします。

組み込みの「恒久的な Git リンク」は、現在のコミットに存在するファイルとフォルダーが対象です。ファイルに未保存の編集やコミット時点との差分がある場合は、コピー前に確認します。リンク先の内容や行番号はコミット時点のものです。リモートにプッシュ済みかどうかは確認しません。

コード位置はアクティブエディターのカーソル位置を使います。パスはリポジトリ相対を優先し、次にワークスペース相対、ワークスペース外のファイルでは絶対パスになります。

Explorer で複数のファイルやフォルダーを選択すると、**パスまたはリポジトリ URL をコピー…** に3種類の一括コピー形式が表示されます。右クリックメニューから各形式を直接選ぶこともできます。

## リポジトリ URL の形式

既定では、`git@github.com:owner/repository.git` のような SSH リモートを、共有しやすい `https://github.com/owner/repository` のようなブラウザー URL に変換します。

Git リモートの形式（例：`git@github.com:owner/repository.git`）を維持するには、次を設定してください。プレビューやコピーの前に HTTP(S) のユーザー名、パスワード、URL のクエリとフラグメントを除去します。SSH のユーザー名は維持します。リポジトリのパス自体に含まれる秘密情報は検出できません。

```json
{
  "pathCopy.remoteUrlFormat": "preserve"
}
```

`origin` 以外のリモートを使うには、次を設定します。

```json
{
  "pathCopy.remoteName": "upstream"
}
```

Git 操作に失敗した場合は、Git を起動できない、権限がない、リポジトリが見つからない、設定したリモートがないなど、原因に応じたメッセージを表示します。

## カスタムコピー テンプレート

設定に `pathCopy.copyTemplates` を追加すると、コピー選択ダイアログに独自の項目を表示できます。次の例では、現在のコミットとカーソル行を使う GitHub の恒久リンクを追加します。

```json
{
  "pathCopy.copyTemplates": [
    {
      "name": "GitHub permalink",
      "template": "${repoUrl}/blob/${commit}/${path}#L${line}"
    }
  ]
}
```

使用できる変数は `${absolutePath}`、`${fileName}`、`${path}`、`${workspacePath}`、`${repositoryPath}`、`${repoUrl}`、`${commit}`、`${line}`、`${endLine}` です。`${path}` は Git が使える場合はリポジトリ相対、それ以外ではワークスペース相対になります。`${line}` はカーソル行または選択範囲の先頭行、`${endLine}` は複数行を選択した場合に使えます。必要な情報を取得できないテンプレートは表示されず、未対応の変数はそのまま残ります。

## 対応言語

VS Code の表示言語に自動追従します。既定の英語に加え、日本語・中国語（簡体字）・韓国語・フランス語・ドイツ語・スペイン語・ポルトガル語（ブラジル）を収録しています。

## 動作要件

- VS Code 1.85 以降
- リポジトリ相対パス・リポジトリ URL・恒久的な Git リンクを使う場合のみ Git が必要です

## コントリビュート・サポート

バグ報告や機能要望は [Issue](https://github.com/noritaka1166/vscode-path-copy/issues) へお願いします。ローカル開発やパッケージ作成の手順は [貢献ガイド](CONTRIBUTING.md#日本語) にあります。

## ライセンス

[MIT](LICENSE)
