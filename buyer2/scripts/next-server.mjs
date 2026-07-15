import { spawn } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const appRoot = path.resolve(__dirname, '..');

function loadEnvFile(filePath) {
  if (!existsSync(filePath)) {
    return;
  }

  const contents = readFileSync(filePath, 'utf8');

  for (const rawLine of contents.split(/\r?\n/)) {
    const line = rawLine.trim();

    if (!line || line.startsWith('#')) {
      continue;
    }

    const equalsIndex = line.indexOf('=');

    if (equalsIndex === -1) {
      continue;
    }

    const key = line.slice(0, equalsIndex).trim();

    if (!key || process.env[key] !== undefined) {
      continue;
    }

    let value = line.slice(equalsIndex + 1).trim();

    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }

    process.env[key] = value;
  }
}

let hasError = false;
let errorMessage = '';

try {
  loadEnvFile(path.join(appRoot, '.env'));
  loadEnvFile(path.join(appRoot, '.env.local'));
} catch (err) {
  hasError = true;
  errorMessage = err.message || String(err);
}

const command = process.argv[2] ?? 'dev';
const forwardedArgs = process.argv.slice(3);
const nextCli = path.join(appRoot, 'node_modules', 'next', 'dist', 'bin', 'next');

if (!hasError) {
  try {
    const child = spawn(process.execPath, [nextCli, command, ...forwardedArgs], {
      env: process.env,
      stdio: 'inherit',
    });

    let checkCompleted = false;
    let childExited = false;
    let exitCode = 0;
    let exitSignal = null;

    const handleExit = () => {
      if (exitSignal) {
        process.kill(process.pid, exitSignal);
        return;
      }
      process.exit(exitCode);
    };

    child.on('exit', (code, signal) => {
      childExited = true;
      exitCode = code ?? 0;
      exitSignal = signal;
      
      if (checkCompleted) {
        handleExit();
      }
    });

    child.on('error', (error) => {
      console.log("any error yes or no: yes");
      console.log(`error message: ${error.message || error}`);
      process.exit(1);
    });

    setTimeout(() => {
      checkCompleted = true;
      if (childExited && exitCode !== 0) {
        console.log("any error yes or no: yes");
        console.log(`error message: Next.js server exited immediately with code ${exitCode}`);
        handleExit();
      } else {
        console.log("any error yes or no: no");
        if (childExited) {
          handleExit();
        }
      }
    }, 1000);
  } catch (err) {
    hasError = true;
    errorMessage = err.message || String(err);
  }
}

if (hasError) {
  console.log("any error yes or no: yes");
  console.log(`error message: ${errorMessage}`);
  process.exit(1);
}