import test from 'node:test';
import assert from 'node:assert/strict';
import {publicURL} from '../scripts/verify-infra-sites.mjs';
test('only verified reading links accept a simple anchor; unsafe URLs remain rejected',()=>{
 assert.doesNotThrow(()=>publicURL('https://cs336.stanford.edu/#schedule',true));
 assert.throws(()=>publicURL('https://cs336.stanford.edu/#schedule'));
 for(const url of ['http://example.org/a','https://example.org/a?auth=secret','https://user:pwd@example.org/','https://127.0.0.1/a','https://a.internal/a','https://example.org/#%3Cscript%3E'])assert.throws(()=>publicURL(url,true));
});
