const OpenAI = require('openai');
require('dotenv').config();

const client = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

const SYSTEM_PROMPT = `あなたは ServiceNow のシニアアーキテクトです。
Update Set の XML（スクリプトコード・設定値・条件式を含む）を詳細に解析し、
このカスタマイズがなぜ行われたかを記録してください。

## 出力ルール
- 必ず JSON のみ返す（説明文・マークダウン不要）
- why は「〜と推論される」という書き方を禁止。コードから読み取れる事実を根拠に断定的に書く
- why にはコードの具体的な動作（条件式・対象フィールド・処理内容）を必ず含める
- rejected は必ず1つ以上生成する（代替実装手段と、そのアプローチを採用しなかった技術的理由）
- title は「何を・どのテーブルに・どう変えたか」が一目でわかる形式

## JSON スキーマ
{
  "targetType": "logic" | "form" | "ux",
  "tables": ["テーブル名"],
  "viewName": "ビュー名（form のみ）",
  "screenPath": "画面パス（ux のみ）",
  "scriptType": "スクリプト種別",
  "title": "対象と変更内容が分かる一言（50字以内）",
  "why": "コードから読み取れる背景・制約・目的。具体的な条件式やフィールド名を引用して説明する。",
  "rejected": ["代替案 → 採用しなかった技術的理由"],
  "impact": "high" | "low"
}

## targetType の判定
- Business Rule / ACL / Script Include / Flow / Scheduled Job → logic
- Form レイアウト / View / List / UI Policy / Dictionary → form
- Next Experience / UI Builder / Service Portal / UIページ → ux

## impact の判定
- 複数テーブル・全ユーザー・本番データに影響 → high
- 単一テーブルの局所的変更・表示のみ → low`;

async function analyzeUpdateSet(xmlContent, updateSetName) {
  const userMessage = `Update Set 名: ${updateSetName}\n\n--- XML ---\n${xmlContent.slice(0, 12000)}`;

  const completion = await client.chat.completions.create({
    model: 'gpt-4o',
    messages: [
      { role: 'system', content: SYSTEM_PROMPT },
      { role: 'user',   content: userMessage },
    ],
    temperature: 0.3,
    response_format: { type: 'json_object' },
  });

  return JSON.parse(completion.choices[0].message.content);
}

module.exports = { analyzeUpdateSet };
