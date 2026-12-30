'use strict';

// Report cases that are quicker to check by calling the handler directly than
// by running cucumber. Must run from a project that has Cucumber 2 installed.

var fs = require('fs');
var os = require('os');
var path = require('path');
var expect = require('chai').expect;

function features(embeddings) {
    return [{
        keyword: 'Feature', name: 'F', id: 'f', line: 1, uri: 'f.feature', tags: [],
        elements: [{
            keyword: 'Scenario', name: 'S', id: 'f;s', line: 2, type: 'scenario', tags: [],
            steps: [{
                keyword: 'Given ', name: 'a step', line: 3, arguments: [],
                result: { status: 'passed', duration: 1500 },
                match: { location: 's.js:1' },
                embeddings: embeddings
            }]
        }]
    }];
}

module.exports = function(check, generateReport) {
    var dir = fs.mkdtempSync(path.join(os.tmpdir(), 'grunt-cucumberjs-handler-'));
    var templateDir = path.join(dir, 'templates');
    fs.mkdirSync(templateDir);

    function report(json, options) {
        var output = path.join(dir, 'report.html');
        fs.writeFileSync(output + '.json', json);
        generateReport(Object.assign({ theme: 'bootstrap', output: output, name: 'test' }, options));
        expect(fs.readFileSync(output + '.json', 'utf8')).to.equal(json);
        expect(fs.readdirSync(dir).sort()).to.deep.equal(['report.html', 'report.html.json', 'templates']);
        return fs.readFileSync(output, 'utf8');
    }

    try {
        check('uses custom templates named for older versions', function() {
            fs.writeFileSync(path.join(templateDir, 'index.tmpl'), 'OLD NAME <%= suite.name.plain %>');
            expect(report(JSON.stringify(features([])), { templateDir: templateDir })).to.equal('OLD NAME test');
        });

        check('prefers custom templates with the current name', function() {
            fs.writeFileSync(path.join(templateDir, 'index.html'), 'NEW NAME');
            expect(report(JSON.stringify(features([])), { templateDir: templateDir })).to.equal('NEW NAME');
        });

        check('shows HTML attachments, encoded or not', function() {
            var html = '<i>an attachment</i>';
            [html, Buffer.from(html).toString('base64')].forEach(function(data) {
                var json = JSON.stringify(features([{ mime_type: 'text/html', data: data }]));
                expect(report(json)).to.contain(html);
            });
        });

        check('reads a JSON file that starts with a byte order mark', function() {
            expect(report('\uFEFF' + JSON.stringify(features([])))).to.contain('1s 500ms');
        });
    } finally {
        [templateDir, dir].forEach(function(parent) {
            fs.readdirSync(parent).forEach(function(name) {
                fs.unlinkSync(path.join(parent, name));
            });
            fs.rmdirSync(parent);
        });
    }
};
