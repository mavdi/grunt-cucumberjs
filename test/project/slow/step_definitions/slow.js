var {defineSupportCode} = require('cucumber');

defineSupportCode(function({Given}) {
    Given(/^a step that takes 1200 milliseconds$/, function(callback) {
        setTimeout(callback, 1200);
    });
});
