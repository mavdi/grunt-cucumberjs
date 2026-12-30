var path = require('path');
var spawn = require('child_process').spawn;
var findModule = require('./findModule');
var generateReport = require('./reportHandler');

module.exports = function HandleUsingProcess(grunt, options, commands, callback) {

    var name = options.executeParallel ? 'cucumber-parallel' : 'cucumber';
    var modulePath = findModule(name);

    if (!modulePath) {
        grunt.log.error(name + ' is not installed.' +
            (options.executeParallel ? ' executeParallel needs it.' : ' Only Cucumber 2 is supported.') +
            '\n Install it with: npm install --save-dev ' + name + '@2');
        return callback(new Error(name + ' was not found'));
    }

    var binPath = path.join(modulePath, 'bin', options.executeParallel ? 'cucumber-parallel' : 'cucumber.js');
    var cucumber = spawn(process.execPath, [binPath].concat(commands));

    cucumber.stdout.on('data', function(data) {
        if (options.isHtml) {
            if (options.debug) {
                process.stdout.write(data);
            }
        } else {
            grunt.log.write(data);
        }
    });

    cucumber.stderr.on('data', function(data) {
        if (options.debug) {
            process.stdout.write(data);
        }
        grunt.log.error(data.toString());
    });

    cucumber.on('close', function(code, signal) {
        if (signal) {
            grunt.log.error(name + ' was stopped by ' + signal);
            return callback(new Error(name + ' was stopped by ' + signal));
        }

        if (options.isHtml) {
            generateReport(options);
        }

        return callback(code);
    });
};
