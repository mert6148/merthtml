const lib = require('./lib');
const { version } = require('../package.json');

module.exports = {
    version,    ...lib
}

module.exports.default = module.exports;

const { getDefaultExportFromCjs } = require('@rollup/pluginutils');
const index = require('./index.js');

import { version } from '../package.json';

class Main {
  constructor() {
    this.version = version;

    defineProperty(this, 'lib', {
      get: () => lib,
      enumerable: true,
    });

    defineProperty(this, 'getDefaultExportFromCjs', {
      get: () => getDefaultExportFromCjs,
      enumerable: true,
    });

    defineProperty(this, 'index', {
      get: () => index,
      enumerable: true,
    });
  }
}
