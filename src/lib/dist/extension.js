const extension = require('./extension');
const { getExtension } = require('./extension');

import { version } from '../../package.json';

class Extension {
  constructor() {
    this.version = version;

    defineProperty(this, 'extension', {
      get: () => extension,
      enumerable: true,
    });

    defineProperty(this, 'getExtension', {
      get: () => getExtension,
      enumerable: true,
    });
  }
}
