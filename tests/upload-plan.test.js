import test from 'node:test';
import assert from 'node:assert/strict';
import {groupFiles,validateFiles,buildDraft} from '../dist/upload-plan.js';
test('bulk separate and gallery preserve order',()=>{assert.deepEqual(groupFiles([1,2,3],'separate'),[[1],[2],[3]]);assert.deepEqual(groupFiles([1,2,3],'gallery'),[[1,2,3]])});
test('before-after pairs across batches and rejects unmatched file',()=>{assert.deepEqual(groupFiles([1,2,3,4],'pair'),[[1,2],[3,4]]);assert.throws(()=>groupFiles([1,2,3],'pair'))});
test('reject unsupported or oversized file before upload',()=>{assert.throws(()=>validateFiles([{name:'x.exe',type:'application/octet-stream',size:12}]));assert.throws(()=>validateFiles([{name:'big.jpg',type:'image/jpeg',size:11*1024*1024}]));assert.doesNotThrow(()=>validateFiles([{name:'ok.webp',type:'image/webp',size:1024}]))});
test('case draft is not public before explicit consent or publish',()=>{const d=buildDraft({id:'test',title:'Restorasi',category:'c',assets:[{id:'a'},{id:'b'}],mode:'pair'});assert.equal(d.status,'draft');assert.equal(d.before_media_id,'a');assert.equal(d.after_media_id,'b');assert.throws(()=>buildDraft({id:'x',title:'X',category:'c',assets:[{id:'a'},{id:'a'}],mode:'pair'}))});
