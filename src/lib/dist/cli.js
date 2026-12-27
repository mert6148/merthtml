const cli = require('commander');
const { version } = require('../../package.json');
const { run } = require('./run');

exports.cli = setupCli("merthtml");

exports.cli
  .version(version)
  .description('merthtml CLI')
  .action(run);

class Command {
  execute(command = null) {
    debugger;
  }
}
