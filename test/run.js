'use strict';

// Packs the plugin, installs it in a temporary project the way a user would,
// then runs it through grunt in each mode and checks the reports it writes.
// features/ contains failing scenarios on purpose, so those runs must fail.

var fs = require('fs');
var os = require('os');
var path = require('path');
var execSync = require('child_process').execSync;
var spawnSync = require('child_process').spawnSync;
var expect = require('chai').expect;
var assertReport = require('./assert/assertReport');
var assertReportHandler = require('./assert/assertReportHandler');

var ROOT = path.join(__dirname, '..');
var PROJECT = fs.mkdtempSync(path.join(os.tmpdir(), 'grunt-cucumberjs-'));
var REPORT_DIR = path.join(PROJECT, 'report', 'nested');
var REPORT = path.join(REPORT_DIR, 'features_report.html');
var GRUNT = path.join(PROJECT, 'node_modules', 'grunt', 'bin', 'grunt');
var TASK_FAILED = 3;

var failures = 0;

function copyDir(from, to) {
    fs.mkdirSync(to, { recursive: true });
    fs.readdirSync(from).forEach(function(name) {
        var source = path.join(from, name);
        var target = path.join(to, name);
        if (fs.statSync(source).isDirectory()) {
            copyDir(source, target);
        } else {
            fs.copyFileSync(source, target);
        }
    });
}

function install() {
    var tarball = execSync('npm pack --silent "' + ROOT + '"', { cwd: PROJECT, encoding: 'utf8' }).trim().split('\n').pop();
    copyDir(path.join(__dirname, 'project'), PROJECT);
    fs.writeFileSync(path.join(PROJECT, 'package.json'), '{"name":"test-project","private":true}');
    execSync('npm install --no-fund --no-audit --loglevel=error ./' + tarball + ' grunt@1 cucumber@2 cucumber-parallel@2', {
        cwd: PROJECT,
        stdio: 'inherit'
    });
}

function run(target) {
    [REPORT, REPORT + '.json'].forEach(function(file) {
        if (fs.existsSync(file)) {
            fs.unlinkSync(file);
        }
    });
    return spawnSync(process.execPath, [GRUNT, 'cucumberjs:' + target], { cwd: PROJECT, encoding: 'utf8' });
}

function leftovers() {
    return fs.readdirSync(os.tmpdir()).filter(function(name) {
        return /^grunt-cucumberjs-report-/.test(name);
    });
}

function check(name, fn) {
    try {
        fn();
        console.log('ok      ' + name);
    } catch (e) {
        failures++;
        console.log('FAILED  ' + name + '\n        ' + e.message);
    }
}

function withoutModule(name, fn) {
    var installed = path.join(PROJECT, 'node_modules', name);
    var hidden = path.join(PROJECT, 'hidden-' + name);
    fs.renameSync(installed, hidden);
    try {
        fn();
    } finally {
        fs.renameSync(hidden, installed);
    }
}

// Also runs when the install fails.
process.on('exit', function() {
    process.chdir(ROOT);
    (fs.rmSync || fs.rmdirSync)(PROJECT, { recursive: true });
});

install();

['single', 'multiple', 'parallel'].forEach(function(mode) {
    check(mode + ': reports every scenario and fails the build', function() {
        var result = run(mode);
        expect(result.status).to.equal(TASK_FAILED, result.stdout + result.stderr);
        expect(fs.existsSync(REPORT)).to.equal(true, 'no HTML report');
        assertReport.assert(REPORT);
        expect(fs.readdirSync(REPORT_DIR).sort()).to.deep.equal(['features_report.html', 'features_report.html.json']);
    });

    check(mode + ': shows real step durations and leaves the JSON file alone', function() {
        var result = run(mode + 'Slow');
        expect(result.status).to.equal(0, result.stdout + result.stderr);
        expect(fs.readFileSync(REPORT, 'utf8')).to.match(/1s \d+ms/);

        var steps = JSON.parse(fs.readFileSync(REPORT + '.json', 'utf8'))[0].elements[0].steps;
        var slowest = Math.max.apply(null, steps.map(function(step) {
            return step.result.duration || 0;
        }));
        expect(slowest).to.be.within(1150, 10000);
    });
});

[['cucumber-parallel', 'parallel'], ['cucumber', 'single']].forEach(function(missing) {
    check('fails the build when ' + missing[0] + ' is not installed', function() {
        withoutModule(missing[0], function() {
            var result = run(missing[1]);
            expect(result.status).to.equal(TASK_FAILED);
            expect(result.stdout).to.contain('npm install --save-dev ' + missing[0] + '@2');
        });
    });
});

check('fails the build when cucumber is killed', function() {
    var result = run('killed');
    expect(result.status).to.equal(TASK_FAILED);
    if (process.platform !== 'win32') {
        expect(result.stdout).to.contain('cucumber was stopped by SIGKILL');
    }
});

check('debugger: runs cucumber in the grunt process', function() {
    expect(run('debuggerSlow').status).to.equal(0);
    var result = run('debugger');
    expect(result.status).to.equal(TASK_FAILED);
    expect(result.stdout).to.contain('9 scenarios');
});

check('finds cucumber in a parent folder, as in a workspace', function() {
    var child = path.join(PROJECT, 'packages', 'child');
    copyDir(path.join(__dirname, 'project'), child);
    ['single', 'parallel'].forEach(function(target) {
        var result = spawnSync(process.execPath, [GRUNT, 'cucumberjs:' + target + 'Slow'], { cwd: child, encoding: 'utf8' });
        expect(result.status).to.equal(0, result.stdout + result.stderr);
        expect(fs.readFileSync(path.join(child, 'report', 'nested', 'features_report.html'), 'utf8')).to.match(/1s \d+ms/);
    });
});

process.chdir(PROJECT);
assertReportHandler(check, require(path.join(PROJECT, 'node_modules', 'grunt-cucumberjs', 'lib', 'reportHandler')));

check('leaves no temporary files behind', function() {
    expect(leftovers()).to.deep.equal([]);
});

process.exit(failures ? 1 : 0);
