# Path Copy

[![CI](https://img.shields.io/github/actions/workflow/status/noritaka1166/vscode-path-copy/ci.yml?branch=main&label=CI)](https://github.com/noritaka1166/vscode-path-copy/actions/workflows/ci.yml)
[![Marketplace バージョン](https://vsmarketplacebadges.dev/version/noritaka1166.path-copy.svg)](https://marketplace.visualstudio.com/items?itemName=noritaka1166.path-copy)
[![インストール数](https://vsmarketplacebadges.dev/installs/noritaka1166.path-copy.svg)](https://marketplace.visualstudio.com/items?itemName=noritaka1166.path-copy)
[![Marketplace 評価](https://vsmarketplacebadges.dev/rating/noritaka1166.path-copy.svg)](https://marketplace.visualstudio.com/items?itemName=noritaka1166.path-copy&ssr=false#review-details)
[![ライセンス](https://img.shields.io/github/license/noritaka1166/vscode-path-copy)](LICENSE)

**VS Code でファイルパス、Markdown リンク、コミットに固定したリンクをプレビューしてコピーできます。**

[Marketplace からインストール](https://marketplace.visualstudio.com/items?itemName=noritaka1166.path-copy) · [English](README.md) · [変更履歴](CHANGELOG.md) · [Issue を報告](https://github.com/noritaka1166/vscode-path-copy/issues)

## 使い方

1. ファイルを開いて **F1** を押すか、エクスプローラーのファイル・フォルダーやエディターのタブを右クリックします。
2. **パスまたはリポジトリ URL をコピー…** を選び、形式ごとのプレビューを確認します。
3. **Markdown リンク** を選び、リポジトリ直下の README に貼り付けます。

![Path Copy で Markdown リンクを選び、src/tracker.ts への相対リンクを README.md に貼り付ける操作](docs/path-copy-demo.gif)

長い値は右端の **ⓘ** にマウスを合わせると全文を確認できます。アイコンをクリックしてもコピーできます。

## コピー形式と出力例

リポジトリ `orbit` の中にある `app` フォルダーを VS Code で開き、その中の `src/tracker.ts` を選んだ場合の例です。

| 選択画面の項目 | コピーされる内容の例 |
| --- | --- |
| ファイル名 | `tracker.ts` |
| 絶対パス | `/home/alex/orbit/app/src/tracker.ts` |
| コンテンツルートからのパス | `src/tracker.ts` |
| リポジトリルートからのパス | `app/src/tracker.ts` |
| コード位置 | `app/src/tracker.ts:12:4` |
| Markdown リンク | `[app/src/tracker.ts](app/src/tracker.ts)` |
| リポジトリ URL | `https://github.com/example/orbit` |
| 恒久的な Git リンク | `https://github.com/example/orbit/blob/<SHA>/app/src/tracker.ts#L12-L16` |

- **ワークスペース相対パス**は、複数のフォルダーを開いている場合も、選択した項目が属するフォルダーを基準にします。
- **Markdown リンク**は、最も近い Git リポジトリのルートを基準にします。Git が使えない場合はワークスペースフォルダーが基準です。サブフォルダー内の文書に貼る場合は、文書の位置に合わせてパスを調整してください。
- **コード位置**は、アクティブなエディターの行番号と列番号を1から数えて表示します。パスはリポジトリ相対、ワークスペース相対、絶対パスの順に、取得できるものを使います。

### 複数のパスをまとめてコピーする

エクスプローラーで複数の項目を選び、**パスまたはリポジトリ URL をコピー…** を開きます。プレーンテキストには改行区切り、スクリプトには JSON、メモには Markdown リストが便利です。各項目のパスは、それぞれが属するワークスペースフォルダーからの相対パスです。

たとえば **相対パス（JSON）** を選ぶと、次のようにコピーされます。

```json
[
  "src/clock.ts",
  "src/tracker.ts"
]
```

### レビューで特定の行を共有する

エディターで行を選択し、**恒久的な Git リンク** を選ぶと、現在のコミットに固定した GitHub／GitLab のリンクをコピーできます。ブランチが更新されてもリンク先のコードは変わりません。

- **項目が表示されない場合**は、指定したリモートが存在し、現在のコミットに対象のパスが含まれているか確認してください。新規ファイルはステージしただけでは対象になりません。
- **コピー前に確認が表示される場合**は、未保存の編集やローカルの変更で行番号がずれている可能性があります。リンク先にはコミット時点の内容が表示されます。
- **共有相手がリンクを開けない場合**は、コミットをプッシュ済みか、相手に閲覧権限があるか確認してください。Path Copy はローカルで動作し、リモートの状態は照会しません。

## 設定

### Git リモート

既定では `origin` を参照し、`git@github.com:example/orbit.git` を `https://github.com/example/orbit` に変換します。リモート `upstream` の URL を SSH 形式のままコピーする場合は、次の設定を `settings.json` に追加します。どちらか一方だけでも設定できます。

```json
{
  "pathCopy.remoteName": "upstream",
  "pathCopy.remoteUrlFormat": "preserve"
}
```

`preserve` でも、プレビューやコピーの前に HTTP(S) の認証情報、URL のクエリとフラグメントを除去します。SSH のユーザー名は残る場合があります。共有前に、パスやテンプレートの文面に機密情報が含まれていないか確認してください。

### カスタムテンプレート

たとえば `app/src/tracker.ts の12行目を確認してください` とコピーできる項目を追加するには、次のように `settings.json` に設定します。

```json
{
  "pathCopy.copyTemplates": [
    {
      "name": "レビュー依頼",
      "template": "${path} の${line}行目を確認してください"
    }
  ]
}
```

| 変数 | 内容 |
| --- | --- |
| `${fileName}`、`${absolutePath}` | ファイル・フォルダー名と絶対パス |
| `${workspacePath}`、`${repositoryPath}` | ワークスペースフォルダー、リポジトリルートからの相対パス |
| `${path}` | リポジトリ相対パス。取得できない場合はワークスペース相対パス |
| `${repoUrl}`、`${commit}` | ブラウザー用 URL と現在のコミット SHA |
| `${line}`、`${endLine}` | カーソル行または選択範囲の先頭行と、テキスト選択時の最終行 |

必要な情報を取得できないテンプレートは表示されません。未対応の変数はそのまま残ります。コミットに固定したリンクを共有する場合は、パスの存在やローカルの変更も確認できる組み込みの **恒久的な Git リンク** が便利です。

## 動作要件とサポート

- VS Code 1.85 以降に対応しています。リポジトリ関連の機能には Git が必要です。
- オフラインで動作し、テレメトリーは送信しません。詳しくは[セキュリティポリシー](SECURITY.md)をご覧ください。
- VS Code の表示言語に合わせて、英語、日本語、簡体字中国語、韓国語、フランス語、ドイツ語、スペイン語、ブラジルポルトガル語で表示します。

[ソースコード](https://github.com/noritaka1166/vscode-path-copy) · [貢献ガイド](CONTRIBUTING.md#日本語) · [MIT ライセンス](LICENSE)
