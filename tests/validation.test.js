import test from 'node:test';import assert from 'node:assert/strict';
import {parseFormValues} from '../dist/validation.js';
const form=entries=>{const f=new FormData;for(const [k,v] of Object.entries(entries))f.set(k,v);return f};
test('empty biography remains a valid string',()=>assert.deepEqual(parseFormValues([{key:'biography',type:'textarea'}],form({biography:''}),'profiles'),{biography:''}));
test('invalid JSON and numeric settings rejected',()=>{assert.throws(()=>parseFormValues([{key:'translations',type:'json',label:'Translations'}],form({translations:'[]'}),'profiles'));assert.throws(()=>parseFormValues([{key:'featured_limit',type:'number',label:'Featured'}],form({featured_limit:0}),'site_settings'));});
test('case must have category and nonempty title',()=>assert.throws(()=>parseFormValues([{key:'title',type:'text',label:'Title'},{key:'category_id',type:'category'}],form({title:'QA',category_id:''}),'clinical_cases')));
