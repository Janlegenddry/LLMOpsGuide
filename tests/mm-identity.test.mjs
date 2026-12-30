import{test}from'node:test';import assert from'node:assert/strict';import{mmIdentity,uuidModes,mediaModes,factorModes}from'../src/lib/mm-identity.mjs';
test('Python default-off key equality, candidate bound key and missing media',()=>{
 for(const uuid of uuidModes)for(const media of mediaModes)for(const factor of factorModes)assert.deepEqual(mmIdentity({uuid,media,factor,binding:'off'}),mmIdentity({uuid,media,factor,binding:'default'}));
 assert.equal(mmIdentity({binding:'on',media:'same'}).result,'same-key');
 assert.equal(mmIdentity({binding:'on',media:'different'}).result,'distinct-key');
 assert.equal(mmIdentity({binding:'on',media:'absent'}).result,'reject');
 assert.equal(mmIdentity({binding:'on',uuid:'distinct',media:'same'}).result,'distinct-key');
 assert.equal(mmIdentity({binding:'on',factor:'relevant'}).result,'distinct-key');
 assert.equal(mmIdentity({binding:'on',factor:'irrelevant'}).result,'same-key');
 assert.equal(mmIdentity({binding:'on',uuid:'omitted',media:'absent'}).result,'insufficient');
});
test('explicit unsupported Rust CLI is not a silently enabled protection',()=>{
 for(const binding of ['off','on'])assert.equal(mmIdentity({frontend:'rust',binding}).result,'unsupported');
 assert.equal(mmIdentity({frontend:'rust',binding:'default'}).result,'unknown');
});
