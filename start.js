#!/usr/bin/env node

const { spawn } = require('child_process');
const path = require('path');

const services = [
  { name: 'admin-fe', dir: 'admin', cmd: 'npm', args: ['run', 'dev'], color: '\x1b[36m' },     // Cyan
  { name: 'admin-be', dir: 'server4', cmd: 'npm', args: ['run', 'dev'], color: '\x1b[34m' },   // Blue
  { name: 'buyer-fe', dir: 'buyer2', cmd: 'npm', args: ['run', 'dev'], color: '\x1b[32m' },    // Green
  { name: 'buyer-be', dir: 'server2', cmd: 'npm', args: ['run', 'dev'], color: '\x1b[35m' },   // Magenta
  { name: 'deliver-fe', dir: 'deliver3', cmd: 'npm', args: ['run', 'dev'], color: '\x1b[33m' },  // Yellow
  { name: 'deliver-be', dir: 'server3', cmd: 'npm', args: ['run', 'dev'], color: '\x1b[31m' },  // Red
  { name: 'seller-fe', dir: 'seller1', cmd: 'npm', args: ['run', 'dev'], color: '\x1b[96m' },   // Light Cyan
  { name: 'seller-be', dir: 'server1', cmd: 'npm', args: ['run', 'dev'], color: '\x1b[95m' }    // Light Magenta
];

const args = process.argv.slice(2);
let servicesToRun = services;

if (args.length > 0) {
  if (args.includes('--help') || args.includes('-h')) {
    console.log(`
Open Trade Development Runner

Usage:
  node start.js [filters...]

Filters:
  fe, frontend, frontends - Start all frontend services
  be, backend, backends   - Start all backend services
  seller                  - Start seller frontend & backend
  buyer                   - Start buyer frontend & backend
  deliver, delivery       - Start delivery frontend & backend
  admin                   - Start admin frontend & backend
  <service-name>          - Start a specific service (e.g. admin-fe, buyer-be)

Examples:
  node start.js           # Starts all 8 services
  node start.js fe        # Starts all 4 frontends
  node start.js seller be # Starts all seller services and all backends
    `);
    process.exit(0);
  }

  servicesToRun = services.filter(service => {
    return args.some(arg => {
      const lowerArg = arg.toLowerCase();
      if (lowerArg === 'fe' || lowerArg === 'frontend' || lowerArg === 'frontends') {
        return service.name.endsWith('-fe');
      }
      if (lowerArg === 'be' || lowerArg === 'backend' || lowerArg === 'backends') {
        return service.name.endsWith('-be');
      }
      if (lowerArg === 'seller') {
        return service.name.startsWith('seller-') || service.dir === 'server1';
      }
      if (lowerArg === 'buyer') {
        return service.name.startsWith('buyer-') || service.dir === 'server2';
      }
      if (lowerArg === 'deliver' || lowerArg === 'delivery') {
        return service.name.startsWith('deliver-') || service.dir === 'server3';
      }
      if (lowerArg === 'admin') {
        return service.name.startsWith('admin-') || service.dir === 'server4';
      }
      return (
        service.name.toLowerCase().includes(lowerArg) ||
        service.dir.toLowerCase().includes(lowerArg)
      );
    });
  });
}

if (servicesToRun.length === 0) {
  console.error('\x1b[31mNo services found matching the specified filters.\x1b[0m');
  process.exit(1);
}

console.log('\x1b[1m\x1b[34m====================================================\x1b[0m');
console.log(`\x1b[1m\x1b[34mStarting ${servicesToRun.length} services:\x1b[0m`);
servicesToRun.forEach(s => console.log(`  - \x1b[1m${s.color}${s.name}\x1b[0m (in ./${s.dir})`));
console.log('\x1b[1m\x1b[34m====================================================\x1b[0m\n');

const activeProcesses = [];

servicesToRun.forEach(service => {
  const cwd = path.resolve(__dirname, service.dir);
  
  // Spawn the child process.
  // Using shell: true is critical on Windows to find npm
  const child = spawn(service.cmd, service.args, {
    cwd,
    shell: true,
    stdio: ['ignore', 'pipe', 'pipe']
  });

  activeProcesses.push({ process: child, name: service.name });

  let stdoutBuffer = '';
  child.stdout.on('data', (data) => {
    stdoutBuffer += data.toString();
    const lines = stdoutBuffer.split('\n');
    stdoutBuffer = lines.pop();
    for (const line of lines) {
      const trimmed = line.trimEnd();
      if (!trimmed.trim()) continue;
      console.log(`${service.color}[${service.name}]\x1b[0m ${trimmed}`);
    }
  });

  let stderrBuffer = '';
  child.stderr.on('data', (data) => {
    stderrBuffer += data.toString();
    const lines = stderrBuffer.split('\n');
    stderrBuffer = lines.pop();
    for (const line of lines) {
      const trimmed = line.trimEnd();
      if (!trimmed.trim()) continue;
      console.log(`\x1b[31m[${service.name}-ERR]\x1b[0m ${trimmed}`);
    }
  });

  child.on('close', (code) => {
    if (stdoutBuffer && stdoutBuffer.trim()) {
      console.log(`${service.color}[${service.name}]\x1b[0m ${stdoutBuffer.trimEnd()}`);
    }
    if (stderrBuffer && stderrBuffer.trim()) {
      console.log(`\x1b[31m[${service.name}-ERR]\x1b[0m ${stderrBuffer.trimEnd()}`);
    }
    console.log(`${service.color}[${service.name}]\x1b[0m Process exited with code ${code}`);
  });

  child.on('error', (err) => {
    console.error(`\x1b[31m[${service.name}-FAILED]\x1b[0m Failed to start: ${err.message}`);
  });
});

let cleaningUp = false;
function cleanup() {
  if (cleaningUp) return;
  cleaningUp = true;
  console.log('\n\x1b[33mShutting down all services...\x1b[0m');
  
  activeProcesses.forEach(({ process: child, name }) => {
    if (!child.killed) {
      try {
        if (process.platform === 'win32') {
          // On Windows, kill the process tree to avoid orphan nodes
          spawn('taskkill', ['/pid', child.pid, '/f', '/t'], { shell: true });
        } else {
          child.kill('SIGINT');
        }
      } catch (err) {
        console.error(`Failed to kill ${name}:`, err.message);
      }
    }
  });
  
  setTimeout(() => {
    process.exit(0);
  }, 1000);
}

process.on('SIGINT', cleanup);
process.on('SIGTERM', cleanup);
process.on('exit', () => {
  if (!cleaningUp) {
    cleanup();
  }
});
