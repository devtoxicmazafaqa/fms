"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.getDb = getDb;
exports.setupDb = setupDb;
exports.queueStageProgress = queueStageProgress;
exports.flushQueue = flushQueue;
// @ts-ignore
const path_1 = __importDefault(require("path"));
// @ts-ignore
const fs_1 = __importDefault(require("fs"));
// Helper to walk up directories to find node_modules containing better-sqlite3
function findBetterSqlite3Module(startDir) {
    const pathParts = startDir.split(path_1.default.sep);
    for (let i = pathParts.length; i > 0; i--) {
        const dir = pathParts.slice(0, i).join(path_1.default.sep) || path_1.default.sep;
        const nodeModules = path_1.default.join(dir, 'node_modules');
        try {
            return require.resolve('better-sqlite3', { paths: [nodeModules, dir] });
        }
        catch { }
    }
    return undefined;
}
let BetterSqlite3;
let modPath;
try {
    // Try FACTORYTRACK_PROJECT_ROOT first if set
    const projectRoot = process.env.FACTORYTRACK_PROJECT_ROOT
        ? process.env.FACTORYTRACK_PROJECT_ROOT
        : path_1.default.resolve(__dirname, '..', '..');
    modPath = findBetterSqlite3Module(projectRoot);
    if (!modPath) {
        // Try from current file's directory upward
        modPath = findBetterSqlite3Module(__dirname);
    }
    if (!modPath) {
        // Try from process.cwd() upward
        modPath = findBetterSqlite3Module(process.cwd());
    }
    if (!modPath) {
        // Final fallback: try normal require (may fail)
        BetterSqlite3 = require('better-sqlite3');
    }
    else {
        BetterSqlite3 = require(modPath);
    }
}
catch (e) {
    let msg = "Could not resolve 'better-sqlite3'. Please ensure it is installed in your project root node_modules.\n";
    if (e instanceof Error && e.message && e.message.includes('NODE_MODULE_VERSION')) {
        msg += "\nIt looks like 'better-sqlite3' was compiled for a different Node.js/Electron version.\n";
        msg += "Please run 'npm rebuild' or 'npm install' in your project root to rebuild native modules for your current Electron version.\n";
        msg += "Original error: " + e.message + "\n";
        // Print and exit to avoid unhandled promise rejection
        console.error(msg);
        process.exit(1); // Always exit with non-zero code on fatal error
    }
    if (e instanceof Error && e.stack) {
        msg += e.stack;
    }
    else {
        msg += String(e);
    }
    throw new Error(msg);
}
let db;
function getDb() {
    return db;
}
async function setupDb() {
    const dir = path_1.default.join(process.cwd(), 'data');
    if (!fs_1.default.existsSync(dir))
        fs_1.default.mkdirSync(dir, { recursive: true });
    const file = path_1.default.join(dir, 'factorytrack.sqlite');
    console.log('[db] Opening SQLite DB at', file);
    db = new BetterSqlite3(file);
    db.exec(`
    CREATE TABLE IF NOT EXISTS queue (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      type TEXT NOT NULL,
      payload TEXT NOT NULL,
      created_at TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS kv (k TEXT PRIMARY KEY, v TEXT);
  `);
    console.log('[db] Database initialized');
}
function queueStageProgress(payload) {
    if (!db)
        throw new Error('DB not initialized');
    try {
        const stmt = db.prepare('INSERT INTO queue (type, payload, created_at) VALUES (?, ?, ?)');
        const info = stmt.run('stage-progress', JSON.stringify(payload), new Date().toISOString());
        return info.lastInsertRowid;
    }
    catch (err) {
        console.error('[db] Error inserting stage-progress:', err);
        throw err;
    }
}
async function flushQueue(baseUrl, insecure = false, timeoutMs = 8000) {
    if (!db)
        throw new Error('DB not initialized');
    const select = db.prepare('SELECT id, payload FROM queue WHERE type = ? ORDER BY id ASC');
    const del = db.prepare('DELETE FROM queue WHERE id = ?');
    const prev = process.env.NODE_TLS_REJECT_UNAUTHORIZED;
    if (insecure)
        process.env.NODE_TLS_REJECT_UNAUTHORIZED = '0';
    try {
        const rows = select.all('stage-progress');
        for (const r of rows) {
            const controller = new AbortController();
            const tid = setTimeout(() => controller.abort(), Math.max(2000, timeoutMs));
            try {
                const res = await fetch(`${baseUrl.replace(/\/+$/, '')}/stage-progress`, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: r.payload,
                    signal: controller.signal,
                });
                clearTimeout(tid);
                if (res.ok)
                    del.run(r.id);
                else
                    break; // stop on first server error to retry later
            }
            catch {
                clearTimeout(tid);
                break; // network error; stop and retry later
            }
        }
    }
    finally {
        if (insecure)
            process.env.NODE_TLS_REJECT_UNAUTHORIZED = prev;
    }
}
