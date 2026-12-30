'use strict';

var path = require('path');

// Finds a package installed for the project grunt runs in. Workspaces often
// install packages in a parent folder, so this looks there too.
// Returns undefined when it is not installed.
module.exports = function findModule(name) {
    try {
        return path.dirname(require.resolve(name + '/package.json', { paths: [process.cwd()] }));
    } catch (e) {
        return undefined;
    }
};
