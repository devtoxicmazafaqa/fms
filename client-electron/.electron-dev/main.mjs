// @ts-ignore
// import { app, BrowserWindow, ipcMain } from 'electron';
// @ts-ignore
import path from 'path';
import { fileURLToPath, pathToFileURL } from 'url';
// Removed top-level import of electron-store to avoid resolving from temp dir
// @ts-ignore
// import Store from 'electron-store';
import { existsSync } from 'fs';
let store;
let win = null;
// Resolve dirname in both ESM (dev/ts-node) and CJS (transpiled temp file)
function getDirname() {
    try {
        return path.dirname(fileURLToPath(import.meta.url));
    }
    catch {
        // @ts-ignore - available in CJS at runtime
        return __dirname;
    }
}
// Locate (or build) preload from .electron-dev or src/main
async function locatePreload() {
    const __dirname = getDirname();
    const projectRoot = path.join(__dirname, '..', '..');
    const staticCandidates = [
        path.join(projectRoot, '.electron-dev', 'preload.cjs'),
        path.join(__dirname, 'preload.cjs'),
        path.join(__dirname, 'preload.js'),
        path.join(__dirname, 'preload.mjs'),
    ];
    const found = staticCandidates.find((p) => existsSync(p));
    if (found)
        return found;
    const tsPath = path.join(__dirname, 'preload.ts');
    if (existsSync(tsPath)) {
        const { readFileSync, writeFileSync, mkdirSync } = await import('node:fs');
        const ts = await import('typescript');
        const src = readFileSync(tsPath, 'utf8');
        const out = ts.transpileModule(src, {
            compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020, esModuleInterop: true, sourceMap: false },
            fileName: 'preload.ts',
            reportDiagnostics: false,
        }).outputText;
        const outDir = path.join(projectRoot, '.electron-dev');
        mkdirSync(outDir, { recursive: true });
        const outPath = path.join(outDir, 'preload.cjs');
        writeFileSync(outPath, out, 'utf8');
        return outPath;
    }
    return undefined;
}
// Place these two handlers at the very top, after imports and before any async code
process.on('unhandledRejection', (reason) => {
    console.error('[main] Unhandled Promise Rejection:', reason);
    process.exit(1);
});
process.on('uncaughtException', (err) => {
    console.error('[main] Uncaught Exception:', err);
    process.exit(1);
});
(async () => {
    // Bootstrap: if not running under Electron, transpile this TS to temp JS and spawn Electron with it
    if (!process?.versions?.electron) {
        const { spawn } = await import('node:child_process');
        const { default: electronBinary } = await import('electron');
        const { readFileSync, writeFileSync, mkdirSync } = await import('node:fs');
        const ts = await import('typescript');
        const entryTsPath = fileURLToPath(import.meta.url);
        const tsSource = readFileSync(entryTsPath, 'utf8');
        const transpiled = ts.transpileModule(tsSource, {
            compilerOptions: {
                module: ts.ModuleKind.ESNext,
                target: ts.ScriptTarget.ES2020,
                esModuleInterop: true,
                sourceMap: false,
                inlineSources: false,
            },
            fileName: 'main.ts',
            reportDiagnostics: false,
        }).outputText;
        // Write the generated file under project root so node_modules resolve correctly
        const projectRoot = path.join(getDirname(), '..', '..'); // -> client-electron
        const tempDir = path.join(projectRoot, '.electron-dev');
        mkdirSync(tempDir, { recursive: true });
        const tempMain = path.join(tempDir, 'main.mjs');
        writeFileSync(tempMain, transpiled, 'utf8');
        spawn(electronBinary, [tempMain], {
            stdio: 'inherit',
            cwd: projectRoot,
            env: {
                ...process.env,
                ELECTRON_ENABLE_LOGGING: 'true',
                FACTORYTRACK_PROJECT_ROOT: projectRoot, // <--- add this line
            },
        });
        // Keep parent alive so concurrently doesn't kill Vite
        await new Promise(() => { });
    }
    // Import electron APIs only inside Electron runtime
    const { app, BrowserWindow, ipcMain } = await import('electron');
    async function createWindow() {
        const __dirname = getDirname();
        // Use compiled preload if available
        const preloadPath = await locatePreload();
        const webPreferences = {
            contextIsolation: true,
            nodeIntegration: false,
            // DEV ONLY: relax web security to avoid CORS in direct fetch during dev
            webSecurity: false,
            ...(preloadPath ? { preload: preloadPath } : {}),
        };
        win = new BrowserWindow({
            width: 1280,
            height: 800,
            webPreferences,
        });
        const devUrl = process?.VITE_DEV_SERVER_URL ||
            process?.env?.VITE_DEV_SERVER_URL ||
            'http://localhost:5173';
        // Ensure the URL has a hash for the router to pick up the root route.
        const startUrl = devUrl.endsWith('/') ? `${devUrl}#/` : `${devUrl}/#/`;
        await win.loadURL(startUrl);
    }
    app.whenReady().then(async () => {
        const __dirname = getDirname();
        // Lazy-load electron-store inside Electron so resolution uses project root
        const { default: Store } = await import('electron-store');
        store = new Store();
        // Helper to transpile a TS file to .electron-dev as .cjs if needed
        async function transpileTsToCjs(tsPath, outName) {
            const { readFileSync, writeFileSync, mkdirSync } = await import('node:fs');
            const ts = await import('typescript');
            const projectRoot = path.join(__dirname, '..', '..');
            const outDir = path.join(projectRoot, '.electron-dev');
            mkdirSync(outDir, { recursive: true });
            const src = readFileSync(tsPath, 'utf8');
            const out = ts.transpileModule(src, {
                compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020, esModuleInterop: true, sourceMap: false },
                fileName: outName,
                reportDiagnostics: false,
            }).outputText;
            const outPath = path.join(outDir, outName);
            writeFileSync(outPath, out, 'utf8');
            return outPath;
        }
        // Dynamically import optional modules only if files exist
        let setupDb = async () => { };
        try {
            const dbCandidates = [
                path.join(__dirname, 'db.js'),
                path.join(__dirname, 'db.mjs'),
                path.join(__dirname, 'db.cjs'),
                // Also check src/main for dev
                path.join(__dirname, '..', 'src', 'main', 'db.js'),
                path.join(__dirname, '..', 'src', 'main', 'db.mjs'),
                path.join(__dirname, '..', 'src', 'main', 'db.cjs'),
            ];
            let dbPath = dbCandidates.find((p) => existsSync(p));
            if (!dbPath) {
                // 👇 Try loading TypeScript directly in dev using dynamic import (works with ts-node-esm)
                const tsPath = path.join(__dirname, '..', 'src', 'main', 'db.ts');
                if (existsSync(tsPath)) {
                    try {
                        // Transpile to .electron-dev/db.cjs and import that
                        const outPath = await transpileTsToCjs(tsPath, 'db.cjs');
                        if (outPath && existsSync(outPath)) {
                            dbPath = outPath;
                        }
                    }
                    catch (err) {
                        console.warn('[main] Failed to transpile db.ts', err);
                    }
                }
                else {
                    console.warn('[main] ./db.* not found - skipping DB setup');
                }
            }
            if (dbPath) {
                const mod = await import(pathToFileURL(dbPath).href);
                if (typeof mod.setupDb === 'function')
                    setupDb = mod.setupDb;
            }
        }
        catch (e) {
            console.warn('[main] Failed loading ./db - skipping DB setup', e);
        }
        let registerIpc = () => { };
        try {
            const ipcCandidates = [
                path.join(__dirname, 'ipc.js'),
                path.join(__dirname, 'ipc.mjs'),
                path.join(__dirname, 'ipc.cjs'),
                // Also check src/main for dev
                path.join(__dirname, '..', 'src', 'main', 'ipc.js'),
                path.join(__dirname, '..', 'src', 'main', 'ipc.mjs'),
                path.join(__dirname, '..', 'src', 'main', 'ipc.cjs'),
            ];
            let ipcPath = ipcCandidates.find((p) => existsSync(p));
            if (!ipcPath) {
                // 👇 Try loading TypeScript directly in dev using dynamic import (works with ts-node-esm)
                const tsPath = path.join(__dirname, '..', 'src', 'main', 'ipc.ts');
                if (existsSync(tsPath)) {
                    try {
                        // Transpile to .electron-dev/ipc.cjs and import that
                        const outPath = await transpileTsToCjs(tsPath, 'ipc.cjs');
                        if (outPath && existsSync(outPath)) {
                            ipcPath = outPath;
                        }
                    }
                    catch (err) {
                        console.warn('[main] Failed to transpile ipc.ts', err);
                    }
                }
                else {
                    console.warn('[main] ./ipc.* not found - skipping IPC registration');
                }
            }
            if (ipcPath) {
                const mod = await import(pathToFileURL(ipcPath).href);
                if (typeof mod.registerIpc === 'function')
                    registerIpc = mod.registerIpc;
            }
        }
        catch (e) {
            console.warn('[main] Failed loading ./ipc - skipping IPC registration', e);
        }
        await setupDb();
        registerIpc(ipcMain, store);
        await createWindow();
        app.on('activate', () => {
            if (BrowserWindow.getAllWindows().length === 0)
                createWindow();
        });
    });
    app.on('window-all-closed', () => {
        if (process?.platform !== 'darwin')
            app.quit();
    });
})();
// Add this at the very top of the file (after imports)
// process.on('unhandledRejection', (reason: unknown) => {
//   console.error('[main] Unhandled Promise Rejection:', reason);
//   process.exit(1); // Always exit with non-zero code on fatal error
// });
// Comment out or remove these lines if you don't have db.ts or ipc.ts
// import './db';
// import './ipc';
