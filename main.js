const { spawn } = require('node:child_process');

const npmCommand = process.platform === 'win32' ? 'npm.cmd' : 'npm';
const install = spawn(npmCommand, ['install'], {
    stdio: 'inherit',
    shell: process.platform === 'win32',
});

install.on('error', (error) => {
    console.error('Could not start npm install:', error.message);
    process.exitCode = 1;
});

install.on('close', (code, signal) => {
    if (code === 0) {
        console.log('Project dependencies installed successfully.');
        return;
    }

    console.error(
        signal
            ? `npm install was stopped by signal ${signal}.`
            : `npm install failed with exit code ${code}.`,
    );
    process.exitCode = code ?? 1;
});
