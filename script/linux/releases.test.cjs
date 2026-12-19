const assert = require('node:assert/strict')
const {api, selectUpdate} = require('../../src/components/modules/General/releases')
assert.equal(api, 'https://api.github.com/repos/bisdat/WebTools-NG/releases')
function release(tag, repo = 'bisdat/WebTools-NG') {
    return {tag_name: tag, published_at:'2026-12-19', html_url:'https://github.com/'+repo+'/releases/tag/'+tag}
}
const check = (rows, beta=false, skip='') => selectUpdate(rows,'1.2.2',beta,skip)
assert.equal(check([]), null)
assert.equal(check([release('v1.2.1'),release('V1.2.2'),release('bad')]), null)
assert.equal(check([release('v1.2.1','WebTools-NG/WebTools-NG')]), null)
assert.equal(check([release('v2.0.0','WebTools-NG/WebTools-NG')]), null)
assert.equal(check([{...release('v2.0.0'),draft:true}]), null)
assert.equal(check([release('v1.3.0-beta.1')]), null)
assert.equal(check([release('v1.3.0-beta.1')],true).version,'1.3.0-beta.1')
assert.equal(check([release('v1.2.3'),release('v1.2.10')]).version,'1.2.10')
assert.equal(check([release('v1.2.3')],false,'1.2.3'), null)
console.log('Release checks passed')
