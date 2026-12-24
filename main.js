'use strict';

const { spawn } = require('child_process');
const { randomUUID } = require('crypto');

const activeCommands = new Map();

function runCommand(command, args = [], options = {}) {
    if (typeof command !== 'string' || command.trim() === '') {
        throw new TypeError('command must be a non-empty string');
    }
    if (!Array.isArray(args) || args.some(argument => typeof argument !== 'string')) {
        throw new TypeError('args must be an array of strings');
    }

    return new Promise((resolve, reject) => {
        const runId = options.id || randomUUID();
        const child = spawn(command, args, {
            cwd: options.cwd,
            env: options.env ? { ...process.env, ...options.env } : process.env,
            shell: Boolean(options.shell),
            windowsHide: true,
        });

        let stdout = '';
        let stderr = '';
        let settled = false;

        activeCommands.set(runId, child);
        child.stdout?.on('data', chunk => {
            stdout += chunk.toString();
            options.onStdout?.(chunk.toString());
        });
        child.stderr?.on('data', chunk => {
            stderr += chunk.toString();
            options.onStderr?.(chunk.toString());
        });

        const finish = (error, code, signal) => {
            if (settled) return;
            settled = true;
            activeCommands.delete(runId);
            if (error) {
                reject(Object.assign(error, { runId, stdout, stderr }));
                return;
            }
            if (code !== 0) {
                const commandError = new Error(
                    `Command failed with exit code ${code}${signal ? ` (${signal})` : ''}: ${stderr.trim()}`
                );
                Object.assign(commandError, { runId, code, signal, stdout, stderr });
                reject(commandError);
                return;
            }
            resolve({ runId, code, signal, stdout, stderr });
        };

        child.once('error', error => finish(error));
        child.once('close', (code, signal) => finish(null, code, signal));
    });
}

function getCommandOutput(command, args = [], options = {}) {
    return runCommand(command, args, options).then(result => result.stdout);
}

const commandCache = new Map();

async function getCommandOutputCached(command, args = [], options = {}) {
    if (options.refresh) {
        commandCache.delete(`${command}\0${JSON.stringify(args)}`);
    }

    const key = `${command}\0${JSON.stringify(args)}`;
    if (!commandCache.has(key)) {
        commandCache.set(key, getCommandOutput(command, args, options));
    }
    return commandCache.get(key);
}

function cancelCommand(runId) {
    const child = activeCommands.get(runId);
    if (!child) return false;
    return child.kill();
}

function clearCommandCache() {
    commandCache.clear();
}

async function main() {
    try {
        const result = await runCommand(process.platform === 'win32' ? 'npm.cmd' : 'npm', ['install'], {
            onStdout: output => process.stdout.write(output),
            onStderr: output => process.stderr.write(output),
        });
        process.stdout.write(result.stdout);
    } catch (error) {
        process.stderr.write(`${error.message}\n`);
        process.exitCode = error.code || 1;
    }
}

if (require.main === module) {
    main();
}

module.exports = {
    runCommand,
    getCommandOutput,
    getCommandOutputCached,
    cancelCommand,
    clearCommandCache,
};
