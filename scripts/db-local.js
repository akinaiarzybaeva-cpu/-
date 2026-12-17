// Локальный PostgreSQL для разработки без системной установки.
// Запуск: npm run db:local   (окно должно оставаться открытым; остановка — Ctrl+C)
// В production скрипт не используется — там DATABASE_URL указывает на реальный сервер.
//
// Бинарники берутся из npm-пакета @embedded-postgres/<платформа>.
// Особенность Windows: PostgreSQL не инициализируется, если путь к его бинарникам
// содержит не-ASCII символы (например, «Новая папка»). Поэтому в таком случае
// бинарники один раз копируются в папку с латинским путём. Данные остаются в проекте (.pgdata).
import 'dotenv/config';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import pg from 'pg';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const require = createRequire(import.meta.url);
const dataDir = path.resolve(__dirname, '..', '.pgdata');
const isWindows = process.platform === 'win32';
const exe = (name) => (isWindows ? `${name}.exe` : name);
// eslint-disable-next-line no-control-regex -- намеренно: проверяем, что путь только из ASCII
const isAscii = (s) => /^[\x00-\x7F]*$/.test(s);
let stopping = false;

// ── Параметры подключения из DATABASE_URL ──
const url = new URL(process.env.DATABASE_URL ?? '');
if (!['localhost', '127.0.0.1'].includes(url.hostname)) {
  console.error('DATABASE_URL указывает не на localhost — локальная база не нужна.');
  process.exit(1);
}
const user = decodeURIComponent(url.username);
const password = decodeURIComponent(url.password);
const port = Number(url.port || 5432);
const database = url.pathname.replace(/^\//, '');

// ── Поиск бинарников ──
function resolveNativeDir() {
  const platform = { win32: 'windows', darwin: 'darwin', linux: 'linux' }[process.platform];
  const pkgName = `@embedded-postgres/${platform}-${process.arch}`;
  // package.json пакета не входит в его "exports", поэтому ищем корень через главный файл
  let pkgJsonPath;
  try {
    let dir = path.dirname(require.resolve(pkgName));
    while (!fs.existsSync(path.join(dir, 'package.json'))) dir = path.dirname(dir);
    pkgJsonPath = path.join(dir, 'package.json');
  } catch {
    console.error(`Не найден пакет ${pkgName}. Выполните npm install в папке backend.`);
    process.exit(1);
  }
  const { version } = JSON.parse(fs.readFileSync(pkgJsonPath, 'utf8'));
  return { dir: path.join(path.dirname(pkgJsonPath), 'native'), version };
}

function asciiCacheRoot() {
  const candidates = [
    process.env.LOCAL_PG_BIN_DIR,
    process.env.LOCALAPPDATA && path.join(process.env.LOCALAPPDATA, 'BuildPro'),
    path.join(os.homedir(), '.buildpro'),
    isWindows ? path.join(process.env.SystemDrive || 'C:', path.sep, 'BuildProDev') : null,
  ].filter(Boolean);
  const found = candidates.find(isAscii);
  if (!found) {
    console.error('Не найдена папка с латинским путём для бинарников PostgreSQL. Укажите LOCAL_PG_BIN_DIR в .env.');
    process.exit(1);
  }
  return found;
}

function prepareBinaries() {
  const native = resolveNativeDir();
  if (isAscii(native.dir)) return path.join(native.dir, 'bin');

  const target = path.join(asciiCacheRoot(), `pgsql-${native.version}`);
  const marker = path.join(target, '.complete');
  if (!fs.existsSync(marker)) {
    console.log(`Путь проекта содержит не-ASCII символы — копирую бинарники PostgreSQL в ${target}`);
    fs.rmSync(target, { recursive: true, force: true });
    fs.mkdirSync(target, { recursive: true });
    fs.cpSync(native.dir, target, { recursive: true });
    fs.writeFileSync(marker, native.version);
  }
  return path.join(target, 'bin');
}

const binDir = prepareBinaries();
// Сообщения PostgreSQL на английском: локализованные сообщения в cp1251 ломают инициализацию на Windows
const childEnv = { ...process.env, LC_ALL: 'C', LC_MESSAGES: 'C', LANG: 'C' };

// ── Инициализация кластера (один раз) ──
const isNew = !fs.existsSync(path.join(dataDir, 'PG_VERSION'));
if (isNew) {
  console.log('Создаю кластер PostgreSQL в', dataDir);
  const pwFile = path.join(os.tmpdir(), `buildpro-pw-${process.pid}`);
  fs.writeFileSync(pwFile, password, { mode: 0o600 });
  try {
    const result = spawnSync(
      path.join(binDir, exe('initdb')),
      ['-D', dataDir, '-U', user, `--pwfile=${pwFile}`, '-E', 'UTF8', '--locale=C', '-A', 'scram-sha-256'],
      { env: childEnv, encoding: 'utf8' },
    );
    if (result.status !== 0) {
      console.error('initdb завершился с ошибкой:\n', result.stderr || result.stdout);
      fs.rmSync(dataDir, { recursive: true, force: true });
      process.exit(1);
    }
  } finally {
    fs.rmSync(pwFile, { force: true });
  }
}

// ── Запуск сервера ──
// Через pg_ctl: он понижает права процесса (postgres.exe отказывается работать от имени
// администратора Windows). Вывод сервера пишется в лог-файл, а не в pipe — иначе
// фоновый процесс postgres удерживает поток и pg_ctl не возвращает управление.
// Лог — вне папки данных: при восстановлении после сбоя PostgreSQL синхронизирует (fsync)
// все файлы в ней и 30+ секунд ждёт открытый им же лог-файл.
const logFile = path.resolve(dataDir, '..', '.pgdata.log');
const pgCtl = (args) =>
  spawnSync(path.join(binDir, exe('pg_ctl')), ['-D', dataDir, ...args], { env: childEnv, stdio: 'ignore' }).status;

if (pgCtl(['status']) === 0) {
  console.log('PostgreSQL уже запущен для этой папки данных.');
} else {
  const status = pgCtl(['-l', logFile, '-o', `-p ${port} -c listen_addresses=localhost`, '-w', '-t', '60', 'start']);
  if (status !== 0) {
    console.error(`Не удалось запустить PostgreSQL (порт ${port} занят?). Подробности: ${logFile}`);
    try {
      console.error(fs.readFileSync(logFile, 'utf8').split('\n').slice(-10).join('\n'));
    } catch {}
    process.exit(1);
  }
}

await onReady().catch((err) => {
  console.error('Ошибка подготовки базы данных:', err.message);
  shutdown(1);
});

// Держим процесс открытым и следим, что сервер жив
setInterval(() => {
  if (!stopping && pgCtl(['status']) !== 0) {
    console.error(`PostgreSQL остановился. Подробности: ${logFile}`);
    process.exit(1);
  }
}, 10_000);

async function onReady() {
  const client = new pg.Client({ host: 'localhost', port, user, password, database: 'postgres' });
  await client.connect();
  const { rowCount } = await client.query('SELECT 1 FROM pg_database WHERE datname = $1', [database]);
  if (rowCount === 0) {
    await client.query(`CREATE DATABASE "${database.replace(/"/g, '""')}"`);
    console.log(`База данных «${database}» создана.`);
  }
  await client.end();
  console.log(`PostgreSQL запущен: localhost:${port}, база «${database}». Остановка — Ctrl+C.`);
}

// ── Корректная остановка ──
function shutdown(code = 0) {
  if (stopping) return;
  stopping = true;
  console.log('\nОстанавливаю PostgreSQL...');
  pgCtl(['-m', 'fast', '-w', 'stop']);
  process.exit(code);
}
process.on('SIGINT', () => shutdown(0));
process.on('SIGTERM', () => shutdown(0));
