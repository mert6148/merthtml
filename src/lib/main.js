const lib = require('./lib');
const { version } = require('../package.json');

module.exports = {
    version,    ...lib
}

module.exports.default = module.exports;

const { getDefaultExportFromCjs } = require('@rollup/pluginutils');