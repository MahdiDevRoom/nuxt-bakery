import session from 'express-session';

// --- Session Store ---------------------------------------
export default class SessionStore extends session.Store {
  constructor(database) {
    super();

    this.db = database;
  }

  // --- Get Session --------------------------------------
  get(sid, callback) {
    try {
      const row = this.db
        .prepare('SELECT sess, expired FROM sessions WHERE sid = ?')
        .get(sid);

      if (!row) return callback(null, null);

      if (row.expired <= Date.now()) {
        this.destroy(sid, (error) => callback(error, null));
        return;
      }

      const sess = JSON.parse(row.sess);

      callback(null, sess);
    } catch (error) {
      callback(error);
    }
  }

  // --- Set Session --------------------------------------
  set(sid, sess, callback) {
    try {
      const expires = sess.cookie?.expires
        ? new Date(sess.cookie.expires).getTime()
        : Date.now() + 24 * 60 * 60 * 1000;

      this.db.prepare(`
        INSERT INTO sessions (sid, sess, expired)
        VALUES (?, ?, ?)
        ON CONFLICT(sid)
        DO UPDATE SET
          sess = excluded.sess,
          expired = excluded.expired
      `).run(
        sid,
        JSON.stringify(sess),
        expires
      );

      callback?.(null);
    } catch (error) {
      callback?.(error);
    }
  }

  // --- Destroy Session ----------------------------------
  destroy(sid, callback) {
    try {
      this.db
        .prepare('DELETE FROM sessions WHERE sid = ?')
        .run(sid);

      callback?.(null);
    } catch (error) {
      callback?.(error);
    }
  }

  // --- Touch Session ------------------------------------
  touch(sid, sess, callback) {
    try {
      const expires = sess.cookie?.expires
        ? new Date(sess.cookie.expires).getTime()
        : Date.now() + 24 * 60 * 60 * 1000;

      this.db.prepare(`
        UPDATE sessions
        SET expired = ?
        WHERE sid = ?
      `).run(expires, sid);

      callback?.(null);
    } catch (error) {
      callback?.(error);
    }
  }
}
