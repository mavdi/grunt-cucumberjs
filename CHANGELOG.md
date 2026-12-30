### 2.0.3 (2026-12-30)

* Security: update `cucumber-html-reporter` to 4.0.3, which no longer depends on the vulnerable `open@0.0.5` (GHSA-28xh-wpgr-7fm8, command injection). The version is pinned because 4.0.4 and 4.0.5 count scenarios with undefined steps as passed.
* Fix step durations in the HTML report for Cucumber 1, which were a million times too long
* HTML attachments (`text/html`) now appear in the report
* Fix `package.json`, which was not valid JSON on master
* `moment@2.5.1` is still installed through `cucumber-parallel`, which has no fixed release. 3.0.0 makes `cucumber-parallel` optional.

### 1.0.1 (2017-05-05)

* Add `no-strict` option. Please visit ReadME for more info

### 0.10.2 (2016-06-23)

* Show Project Name and Project Version on Foundation theme report
* Fixed the report generation time-stamp on Bootstrap & Foundation themes
    * e.g. Generated 2 days ago
* Fixed custom user defined HTML template
* Added a tests to validate number of scenarios reported on JSON


### 0.10.1 (2016-06-22)

* Fixed `chai` dependencies for /test

### 0.10.0 (2016-06-21)

#### New Features

* Report Suite As a Scenarios
    * `options.reportSuiteAsScenarios`
        
        Type: `Boolean`
        Default: `'false'`
        Available: `['true', 'false']`

        Reports total number of failed/passed Scenarios in headers if set to `true`. 
        Reports total number of failed/passed Features in headers if set to `false` or `undefined`.
        
        e.g. 
        
        ```
        cucumberjs: {
            options: {
                formats: ['html', 'pretty'],
                output: 'test/report/cucumber_report.html',
                theme: 'bootstrap',
                debug: true,
                reportSuiteAsScenarios: true,
                executeParallel: grunt.option('executeParallel') || false,
                require: grunt.option('require', 'test/step_definitions/'),
            },
            src: ['test/features']
        }
        ```

* Support for Cucumber@^1.0.0

* Print Scenarios Data Table on the HTML report

* Deprecated Console logs on HTML report. Instead, use `scenario.attach('text')` 

* Deprecated `options.saveJson` as JSON will be saved by default to the file specified in `options.output`
