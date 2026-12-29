import test from 'node:test';import assert from 'node:assert/strict';
import {canAutoLoadScene} from '../src/lib/automatic-motion.ts';
test('automatic scene admission requires current preferences, visibility and page lifetime',()=>{
 for(const reduced of [true,false])for(const visible of [true,false])for(const pageActive of [true,false])for(const documentHidden of [true,false])assert.equal(canAutoLoadScene({reduced,visible,pageActive,documentHidden}),!reduced&&visible&&pageActive&&!documentHidden);
});
