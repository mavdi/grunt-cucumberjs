var {defineSupportCode} = require('cucumber');

defineSupportCode(function({Given}) {
    Given(/^a step that kills cucumber$/, function() {
        process.kill(process.pid, 'SIGKILL');
    });
});
