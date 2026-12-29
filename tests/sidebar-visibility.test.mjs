import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {test} from 'node:test';
const css=readFileSync(new URL('../src/styles/almanac.css',import.meta.url),'utf8');
const rule=(sel)=>css.slice(css.indexOf(sel)).split('}')[0];
test('closed mobile sidebar and scrim cannot intercept pointers even with transforms disabled',()=>{
  assert.match(rule('.site-sidebar {'),/visibility: hidden/);
  assert.match(rule('.site-sidebar {'),/pointer-events: none/);
  assert.match(rule('.site-sidebar__scrim {'),/visibility: hidden/);
  assert.match(rule('html[data-nav-open] .site-sidebar {'),/visibility: visible/);
  assert.match(rule('html[data-nav-open] .site-sidebar {'),/pointer-events: auto/);
  assert.match(css.slice(css.indexOf('@media (min-width: 64rem)')),/\.site-sidebar\s*\{[^}]*visibility: visible;[^}]*pointer-events: auto;/);
});
