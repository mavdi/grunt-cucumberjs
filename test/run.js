'use strict';

// Runs the plugin through grunt in each mode and checks the reports it writes.
// test/features contains failing scenarios on purpose, so those runs must fail.

var fs = require('fs');
var os = require('os');
var path = require('path');
var spawnSync = require('child_process').spawnSync;
var expect = require('chai').expect;
var assertReport = require('./assert/assertReport');
var assertReportHandler = require('./assert/assertReportHandler');

var ROOT = path.join(__dirname, '..');
var REPORT = 'test/report/features_report.html';
var GRUNT = path.join(ROOT, 'node_modules', 'grunt-cli', 'bin', 'grunt');

process.chdir(ROOT);

function grunt(args) {
    [REPORT, REPORT + '.json'].forEach(function(file) {
        if (fs.existsSync(file)) {
            fs.unlinkSync(file);
        }
    });
    delete require.cache[path.join(ROOT, REPORT + '.json')];
    return spawnSync(process.execPath, [GRUNT].concat(args), { encoding: 'utf8' });
}

function leftovers() {
    return fs.readdirSync(os.tmpdir()).filter(function(name) {
        return /^grunt-cucumberjs-report-/.test(name);
    });
}

var failures = 0;

function check(name, fn) {
    try {
        fn();
        console.log('ok      ' + name);
    } catch (e) {
        failures++;
        console.log('FAILED  ' + name + '\n        ' + e.message);
    }
}

[
    ['single formatter', ['setSingleFormatter', 'cucumberjs']],
    ['multiple formatters', ['setMultiFormatter', 'cucumberjs']],
    ['parallel', ['setParallelMode', 'cucumberjs']]
].forEach(function(mode) {
    check(mode[0] + ': reports every scenario and fails the build', function() {
        var result = grunt(mode[1]);
        expect(result.status).to.equal(3, result.stdout + result.stderr);
        expect(fs.existsSync(REPORT)).to.equal(true, 'no HTML report');
        assertReport.assert(REPORT);
        expect(leftovers()).to.deep.equal([]);
    });

    check(mode[0] + ': shows real step durations', function() {
        var result = grunt(['--slow'].concat(mode[1]));
        expect(result.status).to.equal(0, result.stdout + result.stderr);
        expect(fs.readFileSync(REPORT, 'utf8')).to.match(/1s \d+ms/);

        var step = JSON.parse(fs.readFileSync(REPORT + '.json', 'utf8'))[0].elements[0].steps.filter(function(s) {
            return s.result.duration > 0;
        })[0];
        expect(step.result.duration).to.be.within(1150, 10000, 'the JSON file should keep milliseconds');
    });
});

assertReportHandler(check, require('../lib/reportHandler'));

process.exit(failures ? 1 : 0);
