'use strict';

// Copied into a temporary project by test/run.js, next to the packed plugin.
module.exports = function(grunt) {
    function task(src, options) {
        return {
            options: Object.assign({
                theme: 'bootstrap',
                output: 'report/nested/features_report.html',
                reportSuiteAsScenarios: true,
                metadata: { 'Test Environment': 'CI' }
            }, options),
            src: [src]
        };
    }

    var modes = {
        single: { format: 'html' },
        multiple: { formats: ['html', 'pretty'] },
        parallel: { format: 'html', executeParallel: true, parallel: 'scenarios' },
        debugger: { format: 'progress', debugger: true }
    };
    var targets = { killed: task('killed', { format: 'html' }) };

    Object.keys(modes).forEach(function(mode) {
        targets[mode] = task('features', modes[mode]);
        targets[mode + 'Slow'] = task('slow', modes[mode]);
    });

    grunt.initConfig({ cucumberjs: targets });
    grunt.loadNpmTasks('grunt-cucumberjs');
};
