import test from 'node:test';
import assert from 'node:assert/strict';
import {cabinClearance,compareCabins} from './geometry.mjs';
test('centerline clearance preserves scale',()=>assert.equal(cabinClearance({height:75,width:98},70).clearance,5));
test('short cabin cannot fit standing passenger',()=>assert.equal(cabinClearance({height:58,width:60},70).upright,false));
test('lateral clearance decreases symmetrically',()=>{const c={height:75,width:98};assert.equal(cabinClearance(c,70,20).clearance,cabinClearance(c,70,-20).clearance);assert.ok(cabinClearance(c,70,20).clearance<5)});
test('invalid dimensions rejected',()=>assert.throws(()=>cabinClearance({height:0,width:98},70),RangeError));
test('outside envelope rejected',()=>assert.throws(()=>cabinClearance({height:75,width:98},70,50),RangeError));
test('comparison preserves model identity',()=>assert.equal(compareCabins([{id:'example',height:75,width:98}],70)[0].id,'example'));
