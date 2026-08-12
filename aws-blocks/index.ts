import { ApiNamespace, Scope, DistributedDatabase } from '@aws-blocks/blocks';
import { createKyselyAdapter } from '@aws-blocks/bb-distributed-data';
import type { DB } from './db-schema';

const scope = new Scope('aws-blocks-kysely-example');

const db = new DistributedDatabase(scope, 'db', {
  migrationsPath: './aws-blocks/migrations',
});

// db-schema.ts はマイグレーションから kysely-codegen が生成した型。
// これを Kysely<DB> に渡すことで、テーブル名・カラム名・型が SQL のスキーマと一致する。
const kysely = createKyselyAdapter<DB>(db);

export const api = new ApiNamespace(scope, 'api', () => ({
  async listTodos() {
    return kysely.selectFrom('todos').selectAll().orderBy('created_at', 'desc').execute();
  },

  async addTodo(title: string, priority?: number) {
    return kysely.insertInto('todos').values({ title, priority }).returningAll().executeTakeFirstOrThrow();
  },

  async completeTodo(id: string) {
    return kysely
      .updateTable('todos')
      .set({ done: true })
      .where('id', '=', id)
      .returningAll()
      .executeTakeFirstOrThrow();
  },
}));
