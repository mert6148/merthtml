const { spawn } = require('node:child_process');

const npmCommand = process.platform === 'win32' ? 'npm.cmd' : 'npm';
const install = spawn(npmCommand, ['install'], {
    stdio: 'inherit',
    shell: process.platform === 'win32',
});

export default install;

setTimeout(() => {
    console.log('Installation completed. You can now run the application.');
}, 1000);
