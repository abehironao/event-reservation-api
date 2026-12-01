# Event Reservation API

[![CI](https://github.com/abehironao/event-reservation-api/actions/workflows/ci.yml/badge.svg)](https://github.com/abehironao/event-reservation-api/actions/workflows/ci.yml)

イベント予約の API です。
**Hono + OpenAPI + Prisma** で、**クリーンアーキテクチャ** の構成にしています。

## このリポジトリの見どころ

### 1. 同時に予約が来ても、定員を超えない

予約処理ではイベントの行を `SELECT ... FOR UPDATE` でロックしてから、
「予約数を数える → 定員をチェック → 登録」を行います。
同じイベントへの予約は 1 件ずつ順番に処理されるので、オーバーブッキングが起きません。

これを **実際の PostgreSQL を使ったテスト** で確認しています（[concurrency.test.ts](test/integration/concurrency.test.ts)）。

| テスト                                  | 結果                                           |
| --------------------------------------- | ---------------------------------------------- |
| 定員 5 名のイベントに 30 人が同時に予約 | 成功はちょうど 5 件、残り 25 件は `EVENT_FULL` |
| 同じユーザーが同時に 10 回予約          | 成功は 1 件、残り 9 件は `ALREADY_RESERVED`    |

> ロック（`FOR UPDATE`）を外してこのテストを実行すると、**定員 5 名に 10 名が予約できてしまう** ことを確認済みです。
> テストが「本当に問題を見つけられる」ことも確かめています。

### 2. ビジネスルールがドメイン層にまとまっている

「受付期間」「定員」「二重予約」「キャンセル期限」などのルールは
`src/domain` に集めています。HTTP や DB のコードにはルールを書いていません。

### 3. 型安全な API と、自動生成されるドキュメント

- リクエスト・レスポンスは Zod のスキーマで定義し、そこから OpenAPI ドキュメントを生成します
- Swagger UI（`/docs`）でそのまま試せます
- OpenAPI から TypeScript の型を生成し（[openapi/schema.d.ts](openapi/schema.d.ts)）、統合テストで使っています
- CI で「OpenAPI ドキュメントが最新か」もチェックしています

## アーキテクチャ

```mermaid
flowchart LR
    subgraph Presentation["presentation（HTTP）"]
        Routes["routes<br/>OpenAPI 定義（Zod）"] --> Handlers["handlers<br/>HTTP ⇔ ユースケース の変換"]
    end
    subgraph Application["application"]
        UseCases["use-cases"] --> Ports["ports<br/>Repository / UnitOfWork / Clock<br/>（interface）"]
    end
    subgraph Domain["domain"]
        Entities["Event / Reservation<br/>ビジネスルール"]
    end
    subgraph Infrastructure["infrastructure"]
        Prisma["Prisma 実装<br/>PostgreSQL"]
    end

    Handlers --> UseCases
    UseCases --> Entities
    Prisma -. implements .-> Ports
    Container["container.ts（awilix）<br/>依存関係の組み立て"] -.-> Handlers
    Container -.-> Prisma
```

- 依存の向きは **外側 → 内側** だけです。`domain` はどこにも依存しません
- ユースケースは interface（ports）にだけ依存します。Prisma を知りません
  - そのため単体テストでは、インメモリの実装に差し替えて高速にテストできます（[in-memory.ts](test/support/in-memory.ts)）
- 実装の組み立ては [container.ts](src/container.ts)（awilix の DI コンテナ）の 1 か所だけで行います
- 現在時刻も `Clock` として注入し、テストで時間を自由に動かせるようにしています

## ビジネスルール

| ルール                                                  | エラーコード            | HTTP |
| ------------------------------------------------------- | ----------------------- | ---- |
| 受付期間（開始〜終了）の外では予約できない              | `RESERVATION_CLOSED`    | 409  |
| 定員を超えて予約できない                                | `EVENT_FULL`            | 409  |
| 同じ人は同じイベントに二重で予約できない                | `ALREADY_RESERVED`      | 409  |
| キャンセルすると枠が戻る。同じ人はもう一度予約できる    | -                       | -    |
| イベント開始後はキャンセルできない                      | `CANCELLATION_CLOSED`   | 409  |
| 他の人の予約はキャンセルできない（存在も隠す）          | `RESERVATION_NOT_FOUND` | 404  |
| 終了日時は開始日時より後、受付終了は開始日時より前 など | `INVALID_EVENT`         | 422  |
| リクエストの形式が正しくない                            | `VALIDATION_ERROR`      | 400  |

エラーはすべて同じ形で返します。

```json
{ "code": "EVENT_FULL", "message": "This event is full" }
```

## API

| メソッド | パス                                   | 内容                         |
| -------- | -------------------------------------- | ---------------------------- |
| `POST`   | `/events`                              | イベントを作成               |
| `GET`    | `/events`                              | イベント一覧（残り席数つき） |
| `GET`    | `/events/{eventId}`                    | イベント詳細                 |
| `POST`   | `/events/{eventId}/reservations`       | 予約する                     |
| `POST`   | `/reservations/{reservationId}/cancel` | 予約をキャンセル             |
| `GET`    | `/me/reservations`                     | 自分の予約一覧               |
| `GET`    | `/docs`                                | Swagger UI                   |
| `GET`    | `/openapi.json`                        | OpenAPI ドキュメント         |

> 認証はこのサンプルの範囲外です。代わりに `x-user-id` ヘッダーでユーザーを指定します。

## データモデル

```mermaid
erDiagram
    events ||--o{ reservations : has
    events {
        uuid id PK
        text title
        int capacity
        timestamptz starts_at
        timestamptz ends_at
        timestamptz reservation_opens_at
        timestamptz reservation_closes_at
    }
    reservations {
        uuid id PK
        uuid event_id FK
        text user_id
        enum status "RESERVED / CANCELED"
        timestamptz reserved_at
        timestamptz canceled_at
    }
```

`reservations` は `(event_id, user_id)` にユニーク制約があり、**1 人 1 イベントにつき 1 行** です。
キャンセルしても行は消さずに `CANCELED` にし、もう一度予約したときは同じ行を `RESERVED` に戻します。

## 技術スタック

| 分類               | 使用技術                                                        |
| ------------------ | --------------------------------------------------------------- |
| 言語               | TypeScript（Node.js 22）                                        |
| Web フレームワーク | Hono、@hono/zod-openapi（Zod 4）、Swagger UI                    |
| DB / ORM           | PostgreSQL 18、Prisma 7（driver adapter: `@prisma/adapter-pg`） |
| DI                 | awilix                                                          |
| テスト             | Vitest（単体テスト ＋ 実 DB の統合テスト）                      |
| 型生成             | openapi-typescript                                              |
| 品質               | ESLint（typescript-eslint）、Prettier、GitHub Actions           |

## 使い方

### 必要なもの

- Node.js 22 以上
- pnpm（`corepack enable` で `package.json` の `packageManager` のバージョンが使われます）
- Docker

### セットアップ

```bash
pnpm install
cp .env.example .env
cp .env.test.example .env.test
pnpm db:up        # PostgreSQL を起動（ポート 54329）
pnpm db:generate  # Prisma Client を生成
pnpm db:deploy    # マイグレーション
pnpm db:seed      # サンプルのイベントを登録（任意）
pnpm dev
```

http://localhost:3000/docs で Swagger UI が開きます。

### curl で試す

```bash
# イベント一覧
curl http://localhost:3000/events

# 予約する（EVENT_ID は一覧の id）
curl -X POST http://localhost:3000/events/EVENT_ID/reservations -H 'x-user-id: user-1'

# 自分の予約一覧
curl http://localhost:3000/me/reservations -H 'x-user-id: user-1'
```

### テスト

```bash
pnpm test              # 単体テスト（DB 不要）
pnpm test:integration  # 統合テスト（PostgreSQL が必要）
```

### その他のコマンド

| コマンド                | 内容                                   |
| ----------------------- | -------------------------------------- |
| `pnpm lint`             | ESLint                                 |
| `pnpm format`           | Prettier で整形                        |
| `pnpm typecheck`        | 型チェック                             |
| `pnpm openapi:generate` | OpenAPI ドキュメントと型を生成         |
| `pnpm db:migrate`       | マイグレーションを作成・適用（開発時） |
| `pnpm db:down`          | PostgreSQL を停止                      |

> Prisma と esbuild はインストール時にスクリプトを実行する必要があるため、
> [pnpm-workspace.yaml](pnpm-workspace.yaml) の `allowBuilds` で許可しています。

## ディレクトリ構成

```
src/
├── domain/                 # ビジネスルール（どこにも依存しない）
│   ├── event.ts
│   ├── reservation.ts
│   └── errors.ts
├── application/
│   ├── ports.ts            # Repository / UnitOfWork / Clock の interface
│   ├── dto.ts
│   └── use-cases/          # 1 ユースケース = 1 クラス
├── infrastructure/
│   ├── prisma/             # ports の Prisma 実装
│   └── system-clock.ts
├── presentation/http/
│   ├── routes/             # OpenAPI のルート定義
│   ├── handlers/           # ルートとユースケースをつなぐ
│   ├── schemas.ts          # Zod スキーマ
│   ├── errors.ts           # ドメインエラー → HTTP ステータス
│   └── app.ts
├── container.ts            # DI コンテナ（Composition Root）
└── server.ts
test/
├── integration/            # 実 DB を使う API テスト・同時予約テスト
└── support/                # インメモリ実装、FakeClock、テストデータ
prisma/
├── schema.prisma
└── migrations/
openapi/                    # 生成された OpenAPI ドキュメントと型
```

## 設計メモ

- **なぜ `FOR UPDATE`（悲観ロック）なのか**
  `Serializable` 分離レベルでも防げますが、競合したトランザクションはエラーになり、リトライの処理が必要です。
  人気のイベントに予約が集中する場面を想定し、「順番に待たせて確実に処理する」悲観ロックを選びました。
  ロックするのは対象イベントの 1 行だけなので、他のイベントの予約には影響しません。
- **なぜ他の人の予約を 404 にするのか**
  403 を返すと「その ID の予約が存在する」ことが分かってしまうためです。
- **なぜエンティティを immutable にしているのか**
  `cancel()` などは新しいインスタンスを返します。途中で状態が変わる心配がなく、テストも書きやすくなります。

## 今後やりたいこと

- 認証（JWT など）
- キャンセル待ち
- フロントエンド（予約画面）

## License

[MIT](LICENSE)
