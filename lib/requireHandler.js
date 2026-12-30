'use strict';

var findModule = require('./findModule');

module.exports = function HandleUsingRequire(grunt, options, commands, callback) {

    var modulePath = findModule('cucumber');

    if (!modulePath) {
        grunt.log.error('cucumber is not installed.\n Install it with: npm install --save-dev cucumber@2');
        return callback(new Error('cucumber was not found'));
    }

    var Cli = require(modulePath).Cli;

    new Cli({
        argv: ['node', 'cucumber-js'].concat(commands),
        cwd: process.cwd(),
        stdout: process.stdout
    }).run().then(function(succeeded) {
        callback(succeeded ? undefined : new Error('Cucumber tests failed!'));
    }, function(error) {
        grunt.log.error(error.stack);
        callback(error);
    });
};
