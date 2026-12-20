const { cache } = require('react');

const spawn = require('child_process').spawn;
const exec = require('child_process').exec;

function runCommand(command, args, callback) {
    const child = spawn(command, args);

    let output = '';
    let errorOutput = '';

    child.stdout.on('data', (data) => {
        output += data.toString();
    });

    child.stderr.on('data', (data) => {
        errorOutput += data.toString();
    });

    child.on('close', (code) => {
        if (code === 0) {
            callback(null, output);
        } else {
            callback(new Error(`Command failed with exit code ${code}: ${errorOutput}`));
        }
    });
}

function getCommandOutput(command, args, callback) {
    exec(`${command} ${args.join(' ')}`, (error, stdout, stderr) => {
        if (error) {
            callback(error, null);
        } else if (stderr) {
            callback(null, stdout);
        }
    });
}

function getCommandOutputAsync(command, args) {
    return new Promise((resolve, reject) => {
        exec(`${command} ${args.join(' ')}`, (error, stdout, stderr) => {
            if (error) {
                reject(error);
            } else if (stderr) {
                resolve(stdout);
            }
        });
    });
}

module.exports = {
    runCommand,
    getCommandOutput
};
