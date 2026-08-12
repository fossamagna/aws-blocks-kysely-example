/**
 * aws-blocks/db-schema.ts を DB から自動生成するスクリプト。
 *
 * マイグレーション適用済みのモック DistributedDatabase(PGlite) に Kysely アダプタを
 * つなぎ、kysely-codegen で型定義を生成する。手編集はしないこと。
 *
 *   npm run db:codegen          … 生成して db-schema.ts を上書き
 *   npm run db:codegen:check    … 生成結果と既存ファイルを比較（差分があれば非ゼロ終了）
 */
import { Scope, DistributedDatabase, sql } from '@aws-blocks/blocks';
import { createKyselyAdapter } from '@aws-blocks/bb-distributed-data';
import { generate, PostgresDialect } from 'kysely-codegen';
import { readFileSync, rmSync } from 'node:fs';
import { writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const OUT_PATH = join(__dirname, '..', 'db-schema.ts');
const MIGRATIONS = './aws-blocks/migrations';
// dev サーバの .bb-data/ と衝突しないよう、codegen 専用のスコープに分ける。
const SCHEMAGEN_DATA_DIR = './.bb-data/aws-blocks-kysely-example-schemagen-db';

async function generateSchema(): Promise<string> {
  const scope = new Scope('aws-blocks-kysely-example-schemagen');
  const db = new DistributedDatabase(scope, 'db', { migrationsPath: MIGRATIONS });
  try {
    const kysely = createKyselyAdapter<any>(db);
    // db.query() は内部でマイグレーション完了を await するので、ここで一度呼んで
    // introspection 前に readiness を確定させる。
    await db.query(sql`SELECT 1`);
    return await generate({
      db: kysely as any,
      dialect: new PostgresDialect(),
      camelCase: false,
      singularize: false,
      excludePattern: '_migrations',
    });
  } finally {
    rmSync(SCHEMAGEN_DATA_DIR, { recursive: true, force: true });
  }
}

async function main() {
  const check = process.argv.includes('--check');
  const generated = await generateSchema();

  if (check) {
    let current = '';
    try {
      current = readFileSync(OUT_PATH, 'utf8');
    } catch {
      console.error('db-schema.ts が存在しません。`npm run db:codegen` を実行してください。');
      process.exit(1);
    }
    if (current !== generated) {
      console.error(
        'db-schema.ts がマイグレーションと乖離しています。`npm run db:codegen` を実行してコミットしてください。',
      );
      process.exit(1);
    }
    console.log('db-schema.ts は最新です。');
    return;
  }

  await writeFile(OUT_PATH, generated);
  console.log(`生成しました: ${OUT_PATH}`);
}

main().then(
  () => process.exit(0),
  (err) => {
    console.error(err);
    process.exit(1);
  },
);
