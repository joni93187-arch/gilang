export const config = globalThis.window?.PORTFOLIO_CONFIG || {};
export const configured = /^https:\/\/[a-z0-9.-]+$/i.test(config.supabaseUrl || '') && !!config.supabasePublishableKey;
const base = config.supabaseUrl || '', key=config.supabasePublishableKey;
let session=null, refreshPromise=null, sessionGeneration=0;
try{session=JSON.parse(sessionStorage.getItem('gilang-session')||'null')}catch{}
export const escapeHtml=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export const externalUrl=v=>{try{const u=new URL(v);return u.protocol==='https:'?u.href:''}catch{return ''}};
export const slug=v=>String(v).toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'')||crypto.randomUUID();
function setSession(s){sessionGeneration++;session=s;try{if(s)sessionStorage.setItem('gilang-session',JSON.stringify(s));else sessionStorage.removeItem('gilang-session')}catch{}}
export async function request(path,{method='GET',body,headers={},auth=true,raw=false,refresh=true}={}){
 if(!configured)throw new Error('Supabase belum dikonfigurasi.');
 if(auth&&refresh&&session?.expires_at<=Math.floor(Date.now()/1000)+60&&session?.refresh_token){
 if(!refreshPromise){
 const generation=sessionGeneration,token=session.refresh_token;
 refreshPromise=request('/auth/v1/token?grant_type=refresh_token',{method:'POST',body:{refresh_token:token},auth:false}).then(next=>{if(sessionGeneration===generation)setSession(next)}).catch(()=>{if(sessionGeneration===generation)setSession(null);throw new Error('Sesi kedaluwarsa. Masuk kembali.')}).finally(()=>{refreshPromise=null});
 }
 await refreshPromise;
 if(!session?.access_token)throw new Error('Sesi kedaluwarsa. Masuk kembali.');
 }
 const token=auth&&session?.access_token;
 const res=await fetch(base+path,{method,headers:{apikey:key,...(token?{Authorization:'Bearer '+token}:{}),...(!raw&&body?{'Content-Type':'application/json'}:{}),...headers},body:raw?body:body?JSON.stringify(body):undefined});
 const result=await res.text();let data;try{data=JSON.parse(result)}catch{data=result}
 if(!res.ok)throw new Error(data?.message||data?.msg||data?.error_description||data?.error||'Permintaan gagal ('+res.status+')');return data;
}
export async function login(email,password){setSession(await request('/auth/v1/token?grant_type=password',{method:'POST',body:{email,password},auth:false}));return verifyAdmin()}
export async function verifyAdmin(){if(!session?.access_token)return false;try{const rows=await read('admin_users');if(!rows.some(x=>x.user_id===session.user?.id)){setSession(null);return false}return true}catch{setSession(null);return false}}
export async function logout(){try{await request('/auth/v1/logout',{method:'POST'})}finally{setSession(null)}}
export const sessionUser=()=>session?.user;
export const read=(table,query='',auth=true)=>request('/rest/v1/'+table+'?select=*'+query,{auth});
export const upsert=(table,body)=>requireRows(request('/rest/v1/'+table,{method:'POST',headers:{Prefer:'resolution=merge-duplicates,return=representation'},body}));
async function requireRows(response){const rows=await response;if(!Array.isArray(rows)||!rows.length)throw new Error('Tidak ada data yang berubah. Periksa izin atau muat ulang.');return rows}
export const patch=(table,id,body)=>requireRows(request('/rest/v1/'+table+'?id=eq.'+encodeURIComponent(id),{method:'PATCH',headers:{Prefer:'return=representation'},body}));
export const remove=(table,id)=>requireRows(request('/rest/v1/'+table+'?id=eq.'+encodeURIComponent(id),{method:'DELETE',headers:{Prefer:'return=representation'}}));
export async function signedAsset(path,auth=false){if(!path)return '';try{const res=await request('/storage/v1/object/sign/portfolio/'+path.split('/').map(encodeURIComponent).join('/'),{method:'POST',body:{expiresIn:300},auth});const u=new URL(res.signedURL.startsWith('https://')?res.signedURL:base+'/storage/v1'+res.signedURL);return u.origin===new URL(base).origin?u.href:''}catch{return ''}}
export const defaultProfile={name:'Gilang Juliansyah Saputra',degree:'drg.',title:'Dokter gigi',title_en:'Dentist',bio:'',bio_en:'',location:'',interests:[],photo:'',sections:[],featured_limit:10};
export async function getPublicData(){
 try{const [profiles,settings,cats,cases,media,links,sections,entries]=await Promise.all(['profiles','site_settings','dental_categories','clinical_cases','media_assets','case_media','cv_sections','cv_entries'].map(t=>read(t,'',false)));
 const p=profiles[0]||{},s=settings[0]||{},urls={},paths=Object.fromEntries(media.map(m=>[m.id,m.path]));await Promise.all(media.map(async m=>{urls[m.id]=await signedAsset(m.path)}));
 const profile={...defaultProfile,name:p.full_name||defaultProfile.name,degree:p.degree||'drg.',title:p.professional_title,bio:p.biography,bio_en:p.translations?.en?.biography||'',title_en:p.translations?.en?.professional_title||'',location:p.location,interests:p.clinical_interests,photoUrl:urls[p.photo_media_id],cvUrl:urls[s.cv_pdf_media_id],logoUrl:urls[s.logo_media_id],faviconUrl:urls[s.favicon_media_id],featured_limit:s.featured_limit,instagram:p.instagram,linkedin:p.linkedin,email:p.email,whatsapp:p.whatsapp,cta_label:p.cta_label,cta_url:p.cta_url,sections:sections.filter(x=>!x.is_hidden).sort((a,b)=>a.sort_order-b.sort_order).map(x=>({...x,title_en:x.translations?.en?.title,entries:entries.filter(y=>y.section_id===x.id&&!y.is_hidden).sort((a,b)=>a.sort_order-b.sort_order).map(y=>({...y,text:[y.subtitle,y.period,y.description].filter(Boolean).join('\n'),title_en:y.translations?.en?.title,text_en:y.translations?.en?.description}))})).filter(x=>x.entries.length)};
 return {profile,settings:s,categories:cats.filter(c=>!c.is_hidden).sort((a,b)=>a.sort_order-b.sort_order).map(c=>({...c,en:c.translations?.en?.name||c.name})),cases:cases.filter(c=>c.status==='published'&&!c.deleted_at).sort((a,b)=>a.display_order-b.display_order).map(c=>{const items=[];for(const [role,id] of [['cover',c.cover_media_id],['before',c.before_media_id],['after',c.after_media_id]])if(id)items.push({role,id});for(const l of links.filter(l=>l.case_id===c.id).sort((a,b)=>a.sort_order-b.sort_order))if(!items.some(m=>m.id===l.media_id))items.push({role:l.stage,id:l.media_id,caption:l.caption,alt:l.alt_text});return {...c,featured:c.is_featured,title_en:c.translations?.en?.title,description:[c.full_description||c.short_description,c.clinical_considerations,c.treatment_objective,c.treatment_outcome].filter(Boolean).join('\n\n'),description_en:c.translations?.en?.full_description,tooth:c.tooth_numbers?.join(', '),media:items.map(m=>({...m,path:paths[m.id]})),urls:items.map(m=>urls[m.id])}})};
 }catch(error){console.error('Portfolio data:',error);return {profile:defaultProfile,categories:[],cases:[],settings:{},error:true}}
}
export async function uploadAsset(file){
 const pdf=file.type==='application/pdf',image=['image/jpeg','image/png','image/webp'].includes(file.type);
 if(!pdf&&!image)throw new Error('Pilih JPEG, PNG, WebP, atau PDF.');
 if(file.size>10*1024*1024)throw new Error('Ukuran maksimum 10 MB.');
 let blob=file,width=null,height=null;
 if(image){const bitmap=await createImageBitmap(file);const scale=Math.min(1,2400/Math.max(bitmap.width,bitmap.height));const canvas=document.createElement('canvas');width=canvas.width=Math.round(bitmap.width*scale);height=canvas.height=Math.round(bitmap.height*scale);canvas.getContext('2d').drawImage(bitmap,0,0,width,height);bitmap.close();blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/webp',.94));if(!blob)throw new Error('Gambar tidak valid.')}
 else if(new TextDecoder().decode(await file.slice(0,5).arrayBuffer())!=='%PDF-')throw new Error('PDF tidak valid.');
 const path=crypto.randomUUID()+(pdf?'.pdf':'.webp');
 await request('/storage/v1/object/portfolio/'+path,{method:'POST',body:blob,raw:true,headers:{'Content-Type':blob.type,'x-upsert':'false'}});
 try{return (await upsert('media_assets',{path,kind:pdf?'pdf':'image',mime_type:blob.type,size_bytes:blob.size,width,height,alt_text:file.name,uploaded_by:session?.user?.id}))[0]}catch(e){try{await deleteObject(path)}catch{}throw e}
}
export const deleteObject=path=>request('/storage/v1/object/portfolio',{method:'DELETE',body:{prefixes:[path]}});
