# SN Knowledge — ServiceNow Decision Records Manager

ServiceNow のカスタマイズ判断を記録・検索するナレッジ管理ツールです。
Update Set が Complete になると OpenAI が XML を解析し、**なぜその実装にしたのか**のドラフトを自動生成します。

![SN Knowledge Screenshot](docs/screenshot.png)

## なぜ作ったか

ServiceNow 開発では「なぜ UI Policy ではなく ACL にしたのか」「なぜこのフォームレイアウトなのか」といった**設計判断の背景**がコードやカスタマイズ記録に残りません。数ヶ月後に自分でも理由を忘れ、様々なドキュメントを漁るのが面倒でした。

このツールは Update Set の完了をトリガーに **AI が自動でドラフトを作成**し、エンジニアが業務背景を一言追記して確定するだけで記録が積み上がる仕組みです。

## 機能

- Update Set が Complete になると **Business Rule → Webhook → OpenAI** が自動で解析
- 対象タイプ（テーブル/ロジック・画面/フォーム・UI/体験）・テーブル名・影響度を自動判定
- キーワード検索・タイプ/影響度フィルター
- Markdown コピー・JSON エクスポート/インポート
- ドラフトを確認・修正して「✓ 確定」するだけ

## 構成

```
ServiceNow (Business Rule)
  → Cloudflare Tunnel
    → Express + Node.js (バックエンド)
      → ServiceNow REST API (Update Set XML 取得)
      → OpenAI GPT-4o (解析・ドラフト生成)
      → SQLite (保存)
        → sn-knowledge.html (フロントエンド)
```

## セットアップ

### 必要なもの
- Node.js v22 以上
- OpenAI API キー
- ServiceNow インスタンス（PDI 可）

### 手順

**1. リポジトリをクローン**
```bash
git clone https://github.com/your-username/sn-knowledge.git
cd sn-knowledge
```

**2. 依存パッケージをインストール**
```bash
cd backend
npm install
```

**3. 環境変数を設定**
```bash
cp .env.example .env
# .env を編集して OpenAI キーと ServiceNow 認証情報を入力
```

**4. Cloudflare をダウンロード**
```
https://github.com/cloudflare/cloudflared/releases/latest
```
`cloudflared.exe` を `C:\Users\<あなたのユーザー名>\cloudflared.exe` に配置（`start.ps1` のパスと合わせてください）

**5. ServiceNow に Business Rule を登録**

`servicenow/business_rule.js` の内容で Business Rule を作成します。
- Table: `sys_update_set`
- When: `after` / Update のみ
- Condition: `state = complete`

**6. 起動**
```powershell
.\start.ps1
```
表示された公開 URL が Business Rule の Webhook URL に自動設定されます。

`sn-knowledge.html` をブラウザで開いて完了です。

## 使い方

1. ServiceNow で Update Set を Complete にする
2. 10〜20 秒待つ
3. ブラウザに **「★ AI ドラフト」** バッジのカードが表示される
4. 内容を確認・**業務背景を一言追記**して「✓ 確定」

詳細は [MANUAL.md](MANUAL.md) を参照してください。

## 注意事項

- データは SQLite（ローカルファイル）に保存されます。チームで共有する場合は Supabase 等のクラウド DB への移行を推奨します
- Cloudflare Tunnel の URL は再起動のたびに変わります（`start.ps1` が自動で Business Rule を更新します）
- `.env` には認証情報が含まれます。**絶対に Git にコミットしないでください**

## License

MIT
