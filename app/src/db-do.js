// Adaptateur Durable Object SQLite (API synchrone ctx.storage.sql / transactionSync).
// Expose la même interface que node:sqlite pour le reste de l'application.
export function createDoDb(storage) {
  const sql = storage.sql;
  const lastWrite = () => sql.exec('SELECT changes() AS changes, last_insert_rowid() AS lastInsertRowid').one();

  function prepare(query) {
    return {
      run(...params) {
        sql.exec(query, ...params);
        const { changes, lastInsertRowid } = lastWrite();
        return { changes, lastInsertRowid };
      },
      get(...params) {
        const rows = sql.exec(query, ...params).toArray();
        return rows[0];
      },
      all(...params) {
        return sql.exec(query, ...params).toArray();
      },
    };
  }

  return {
    prepare,
    exec(query) {
      return sql.exec(query);
    },
    transactionSync(fn) {
      return storage.transactionSync(fn);
    },
    close() {},
  };
}
