import test from 'node:test';import assert from 'node:assert/strict';
import {escapeHtml,externalUrl,slug} from '../dist/data.js';
test('escape injected markup',()=>assert.equal(escapeHtml('<img onerror="x">&'), '&lt;img onerror=&quot;x&quot;&gt;&amp;'));
test('safe external link',()=>{assert.equal(externalUrl('javascript:alert(1)'),'');assert.equal(externalUrl('https://example.com'),'https://example.com/')});
test('slug',()=>assert.equal(slug('Case 11 & 21'),'case-11-21'));
