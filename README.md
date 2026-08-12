# AWS Blocks + Kysely + kysely-codegen

Minimal example of using [Kysely](https://kysely.dev/) with the `DistributedDatabase`
(Aurora DSQL) Building Block in [AWS Blocks](https://www.npmjs.com/package/@aws-blocks/blocks),
with types generated from the schema by [kysely-codegen](https://github.com/RobinBlomberg/kysely-codegen).

Scaffolded with `npx @aws-blocks/create-blocks-app --template backend`. The backend is a
single `ApiNamespace` backed by one SQL table — no auth, no frontend.

## What this shows

- `DistributedDatabase` (bb-distributed-data) applies plain `.sql` migration files
  ([aws-blocks/migrations](aws-blocks/migrations)) to a local Aurora DSQL-compatible mock
  (and to the real thing when deployed) — no separate migration tool.
- `createKyselyAdapter` turns that block into a `Kysely<DB>` instance, so API methods query
  it with the ordinary Kysely query builder instead of hand-written SQL strings
  ([aws-blocks/index.ts](aws-blocks/index.ts)).
- `npm run db:codegen` introspects the migrated schema and (re)generates
  [aws-blocks/db-schema.ts](aws-blocks/db-schema.ts) — the `DB` type behind `Kysely<DB>`.
  Add a column in a new migration, rerun the command, and the new field shows up in the
  type with no manual edits.

## Run locally (no AWS account needed)

```bash
npm install
npm run dev          # mock DB + API, http://localhost:3001
npm run test:e2e     # exercises addTodo / listTodos / completeTodo via the typed client
```

## Regenerate types after a migration

```bash
npm run db:codegen         # writes aws-blocks/db-schema.ts
npm run db:codegen:check   # CI-friendly: fails if db-schema.ts is out of date
```

## Deploy

```bash
npm run deploy       # Aurora DSQL cluster + Lambda; prints the API URL
npm run destroy       # tear down
```

## Project structure

| Path | Purpose |
|------|---------|
| `aws-blocks/index.ts` | Backend: `DistributedDatabase` + Kysely-backed `ApiNamespace` |
| `aws-blocks/index.cdk.ts` | CDK: `BlocksStack` (isomorphic with `index.ts`) |
| `aws-blocks/migrations/` | Numbered `.sql` migrations applied to the DB |
| `aws-blocks/scripts/gen-db-schema.ts` | kysely-codegen script behind `npm run db:codegen` |
| `aws-blocks/db-schema.ts` | Generated `DB` type — do not edit by hand |
| `test/e2e.test.ts` | API test via direct typed import |
