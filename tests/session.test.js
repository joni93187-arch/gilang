import test from 'node:test';import assert from 'node:assert/strict';
globalThis.window={PORTFOLIO_CONFIG:{supabaseUrl:'https://example.supabase.co',supabasePublishableKey:'fake-test-key'}};
let current=JSON.stringify({access_token:'old',refresh_token:'refresh',expires_at:1,user:{id:'test'}});
globalThis.sessionStorage={getItem:()=>current,setItem:(_k,v)=>{current=v},removeItem:()=>{current=null}};
let refreshes=0,headers=[];
globalThis.fetch=async(url,opts)=>{
 if(url.includes('grant_type=refresh_token')){refreshes++;await new Promise(r=>setTimeout(r,10));return new Response(JSON.stringify({access_token:'new',refresh_token:'new-refresh',expires_at:Math.floor(Date.now()/1000)+3600,user:{id:'test'}}))}
 headers.push(opts.headers.Authorization);
 return new Response('[]');
};
const api=await import('../dist/data.js');
test('concurrent requests share one refresh and use new token',async()=>{await Promise.all([api.read('profiles'),api.read('site_settings'),api.read('clinical_cases')]);assert.equal(refreshes,1);assert.deepEqual(headers,['Bearer new','Bearer new','Bearer new'])});
test('zero row update and delete reject rather than report success',async()=>{await assert.rejects(api.patch('profiles','test',{}),/Tidak ada data/);await assert.rejects(api.remove('clinical_cases','test'),/Tidak ada data/)});
