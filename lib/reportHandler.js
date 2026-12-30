'use strict';

var fs = require('fs');
var os = require('os');
var path = require('path');
var reporter = require('cucumber-html-reporter');
var findModule = require('./findModule');

var NANOSECONDS_IN_MILLISECOND = 1000000;

// cucumber-html-reporter 4 renamed the templates that templateDir can override
var RENAMED_TEMPLATES = {
    'index.tmpl': 'index.html',
    'features.tmpl': 'features.html'
};

function readJson(file) {
    return JSON.parse(fs.readFileSync(file, 'utf8').replace(/^\uFEFF/, ''));
}

// Cucumber 2 and 3 write step durations in milliseconds. Every other version
// writes nanoseconds, which is what cucumber-html-reporter 4 expects.
function writesMilliseconds(options) {
    if (options.executeParallel) {
        // cucumber-parallel always runs cucumber 2
        return true;
    }

    try {
        var major = parseInt(readJson(path.join(findModule('cucumber'), 'package.json')).version, 10);
        return major === 2 || major === 3;
    } catch (e) {
        return false;
    }
}

function convertDurations(features) {
    features.forEach(function(feature) {
        (feature.elements || []).forEach(function(element) {
            (element.steps || []).forEach(function(step) {
                if (step.result && step.result.duration) {
                    step.result.duration *= NANOSECONDS_IN_MILLISECOND;
                }
            });
        });
    });
    return features;
}

// Cucumber 2 and 3 write text attachments to the JSON as they are, but the
// reporter always decodes HTML ones from base64.
function encodeHtmlAttachments(features) {
    features.forEach(function(feature) {
        (feature.elements || []).forEach(function(element) {
            (element.steps || []).forEach(function(step) {
                (step.embeddings || []).forEach(function(embedding) {
                    var type = embedding.mime_type || (embedding.media && embedding.media.type);
                    if (type === 'text/html' && !isBase64(embedding.data)) {
                        embedding.data = Buffer.from(embedding.data).toString('base64');
                    }
                });
            });
        });
    });
    return features;
}

function isBase64(text) {
    return Buffer.from(text, 'base64').toString('base64') === text;
}

// Copies the custom templates under the names the reporter looks for, unless
// the project already uses the new names.
function renameTemplates(templateDir, tempDir) {
    var names = fs.existsSync(templateDir) ? fs.readdirSync(templateDir) : [];
    var hasOldName = names.some(function(name) {
        return RENAMED_TEMPLATES[name] && names.indexOf(RENAMED_TEMPLATES[name]) === -1;
    });

    if (!hasOldName) {
        return templateDir;
    }

    names.forEach(function(name) {
        var file = path.join(templateDir, name);
        var newName = RENAMED_TEMPLATES[name];
        if (fs.statSync(file).isFile() && names.indexOf(newName) === -1) {
            fs.writeFileSync(path.join(tempDir, newName || name), fs.readFileSync(file));
        }
    });
    return tempDir;
}

function removeDir(dir) {
    fs.readdirSync(dir).forEach(function(name) {
        fs.unlinkSync(path.join(dir, name));
    });
    fs.rmdirSync(dir);
}

function copyOf(options) {
    var copy = {};
    Object.keys(options).forEach(function(key) {
        copy[key] = options[key];
    });
    return copy;
}

// Cucumber 2 and 3 only: gives the reporter a converted copy, so the JSON file
// the user asked for is unchanged.
function convertJson(options, tempDir) {
    if (options.jsonDir) {
        // merge first, so that the merged file is converted along with the rest
        require('cucumber-html-reporter/lib/jsonDir').collectJSONS(options);
        delete options.jsonDir;
    }

    var features;
    try {
        features = readJson(options.jsonFile || options.output + '.json');
        features = encodeHtmlAttachments(convertDurations(features));
    } catch (e) {
        // missing or invalid JSON: let the reporter print its usual error
        return;
    }

    options.jsonFile = path.join(tempDir, 'cucumber-report.json');
    fs.writeFileSync(options.jsonFile, JSON.stringify(features));
}

module.exports = function generateReport(options) {
    var reportOptions = copyOf(options);
    var tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'grunt-cucumberjs-report-'));

    try {
        if (options.templateDir) {
            reportOptions.templateDir = renameTemplates(options.templateDir, tempDir);
        }
        if (writesMilliseconds(options)) {
            convertJson(reportOptions, tempDir);
        }
        return reporter.generate(reportOptions);
    } finally {
        removeDir(tempDir);
    }
};
