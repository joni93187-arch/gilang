import {mountQuickUpload} from './quick-upload.js?v=upload3';
import {parseFormValues} from './validation.js';
import {escapeHtml as e,verifyAdmin,read,patch,upsert,uploadAsset,slug} from './data.js';
const input=(key,label,type='text',options)=>({key,label,type,options});
const fields={
profiles:[input('full_name','Nama lengkap'),input('degree','Gelar'),input('professional_title','Jabatan'),input('biography','Bio','textarea'),input('clinical_interests','Minat (pisahkan koma)','array'),input('location','Lokasi'),input('photo_media_id','Foto profil','media'),input('instagram','Instagram (URL HTTPS)'),input('linkedin','LinkedIn (URL HTTPS)'),input('email','Email','email'),input('whatsapp','WhatsApp (URL HTTPS)'),input('cta_label','Teks CTA'),input('cta_url','URL CTA'),input('translations','Terjemahan JSON (opsional)','json')],
dental_categories:[input('name','Nama'),input('slug','Slug'),input('description','Deskripsi','textarea'),input('icon','Ikon'),input('sort_order','Urutan','number'),input('is_hidden','Sembunyikan','checkbox'),input('translations','Terjemahan JSON','json')],
clinical_cases:[input('title','Judul'),input('category_id','Kategori','category'),input('treatment_type','Tindakan'),input('tooth_numbers','Nomor FDI (pisahkan koma)','array'),input('short_description','Deskripsi singkat','textarea'),input('full_description','Deskripsi','textarea'),input('clinical_considerations','Pertimbangan klinis','textarea'),input('treatment_objective','Tujuan','textarea'),input('treatment_outcome','Hasil','textarea'),input('case_date','Tanggal','date'),input('cover_media_id','Cover','media'),input('before_media_id','Before','media'),input('after_media_id','After','media'),input('show_before_after_labels','Tampilkan label before–after','checkbox'),input('is_featured','Featured','checkbox'),input('featured_order','Urutan featured','number'),input('display_order','Urutan kasus','number'),input('status','Status','select',[['draft','Draft'],['published','Published'],['archived','Archived']]),input('translations','Terjemahan JSON','json')],
cv_sections:[input('title','Judul bagian'),input('sort_order','Urutan','number'),input('is_hidden','Sembunyikan','checkbox'),input('translations','Terjemahan JSON','json')],
cv_entries:[input('title','Judul'),input('subtitle','Subjudul'),input('period','Periode'),input('description','Deskripsi','textarea'),input('sort_order','Urutan','number'),input('is_hidden','Sembunyikan','checkbox'),input('translations','Terjemahan JSON','json')],
site_settings:[input('site_name','Nama website'),input('logo_media_id','Logo','media'),input('favicon_media_id','Favicon','media'),input('cv_pdf_media_id','CV PDF','pdf'),input('seo_title','Judul SEO'),input('seo_description','Deskripsi SEO','textarea'),input('default_language','Bahasa','select',[['id','Indonesia'],['en','English']]),input('bilingual_enabled','Bilingual','checkbox'),input('featured_limit','Jumlah featured','number'),input('featured_carousel','Carousel featured','checkbox'),input('carousel_interval_ms','Interval carousel (ms)','number'),input('storage_quota_bytes','Kuota storage konfigurasi (byte)','number'),input('enabled_sections','Bagian aktif (JSON)','json')],
case_media:[input('media_id','Foto','media'),input('stage','Tahap','select',['preoperative','intraoperative','postoperative','followup','other'].map(x=>[x,x])),input('caption','Caption'),input('alt_text','Alt text'),input('sort_order','Urutan','number')]
};

const labels={profiles:'Profil dan kontak',site_settings:'Identitas website dan pengaturan',dental_categories:'Kategori',clinical_cases:'Kasus',cv_sections:'Bagian CV',cv_entries:'Entri CV',case_media:'Galeri kasus'};
export function initInlineEditor({route,refresh,getData}){
 let enabled=false, busy=false, dirty=false, records={}, lastList=null;
 const header=document.querySelector('.header-right');
 const toggle=document.createElement('button');toggle.className='text-button';toggle.textContent='Edit';toggle.setAttribute('aria-pressed','false');header.prepend(toggle);
 const dialog=document.createElement('dialog');dialog.id='inline-editor';dialog.setAttribute('aria-label','Editor halaman');document.body.append(dialog);
 const tools=document.createElement('div');tools.className='inline-tools';tools.hidden=true;document.querySelector('#main').before(tools);
 const btn=(label,act,table='',id='',parent='')=>`<button type="button" class="edit-shortcut" data-edit-act="${act}" data-table="${e(table)}" data-id="${e(id)}" data-parent="${e(parent)}">${e(label)}</button>`;
 const list=(table)=>records[table]||[];
 const find=(table,id)=>list(table).find(x=>x.id===id);
 const readAll=async()=>{if(!await verifyAdmin())throw Error('Sesi admin berakhir. Masuk kembali.');const tables=Object.keys(fields).concat('media_assets');records=Object.fromEntries(await Promise.all(tables.map(async t=>[t,await read(t)])))};
 const options=f=>f.type==='media'||f.type==='pdf'?[['','Tidak ada'],...list('media_assets').filter(x=>!x.deleted_at&&x.kind===(f.type==='pdf'?'pdf':'image')).map(x=>[x.id,x.alt_text||x.path])]:f.type==='category'?list('dental_categories').map(x=>[x.id,x.name]):f.options;
 const inputHtml=(f,o)=>{const val=o[f.key]??'',key=e(f.key),label=e(f.label),opts=options(f);
  if(f.type==='checkbox')return `<label class="check"><input type="checkbox" name="${key}" ${val?'checked':''}>${label}</label>`;
  if(opts)return `<label>${label}<select name="${key}">${opts.map(([v,l])=>`<option value="${e(v)}" ${String(v)===String(val)?'selected':''}>${e(l)}</option>`).join('')}</select>${['media','pdf'].includes(f.type)&&f.key!=='media_id'?`<input type="file" data-upload="${key}" accept="${f.type==='pdf'?'application/pdf':'image/jpeg,image/png,image/webp'}" aria-label="Upload ${label}">`:''}</label>`;
  if(f.type==='textarea'||f.type==='json')return `<label>${label}<textarea name="${key}">${e(f.type==='json'?JSON.stringify(val||{},null,2):val)}</textarea></label>`;
  return `<label>${label}<input name="${key}" type="${['number','date','email'].includes(f.type)?f.type:'text'}" value="${e(Array.isArray(val)?val.join(', '):val)}" ${['title','name','full_name'].includes(f.key)?'required':''}></label>`;
 };
 const show=html=>{dialog.innerHTML=html;dirty=false;if(!dialog.open)dialog.showModal()};
 const close=()=>{if(busy)return;if(dirty&&!confirm('Batalkan perubahan belum tersimpan?'))return;dirty=false;dialog.close()};
 const title=t=>labels[t]||t;
 const finish=async()=>{dirty=false;dialog.close();document.querySelector("#case-dialog")?.close();await refresh();renderTools()};
 function renderTools(){tools.hidden=!enabled;tools.style.display=enabled?'flex':'none';if(!enabled)return;const r=route();
  tools.innerHTML=(r==='home'?btn('Edit profil & foto','single','profiles')+btn('Quick upload','upload','clinical_cases')+btn('Edit featured','list','clinical_cases')+btn('Edit kategori','list','dental_categories'):r==='cases'?btn('Quick upload','upload','clinical_cases')+btn('Tambah kasus manual','new','clinical_cases')+btn('Kelola kasus','list','clinical_cases')+btn('Kelola kategori','list','dental_categories'):btn('Tambah bagian CV','new','cv_sections')+btn('Edit isi CV','list','cv_sections')+btn('Edit PDF CV','single','site_settings'))+btn('Header, footer & branding','single','site_settings')+btn('Kontak','single','profiles')+'<a class="edit-shortcut" href="admin.html">CMS lengkap</a>';
  for(const node of document.querySelectorAll('.case-edit-inline'))node.remove();
  
 }
 function renderDetail(){const caseDialog=document.querySelector('#case-dialog');caseDialog.querySelector('.detail-edit-inline')?.remove();if(enabled&&caseDialog.dataset.caseId){const div=document.createElement('div');div.className='detail-edit-inline';div.innerHTML=btn('Edit kasus','edit','clinical_cases',caseDialog.dataset.caseId);caseDialog.querySelector('#detail-content').prepend(div)}}
 function showList(table,parent=''){lastList={table,parent};const rows=list(table).filter(x=>table==='clinical_cases'?x.status!=='trash':table==='cv_entries'?x.section_id===parent:table==='case_media'?x.case_id===parent:true);
  show(`<h2>${e(title(table))}</h2><div class="dialog-actions">${btn('Tambah','new',table,'',parent)}${btn('Tutup','close')}</div>${rows.map(x=>`<div class="edit-row"><span>${e(x.title||x.name||x.caption||x.id)}${table==='clinical_cases'?' · '+e(x.status):''}</span><div class="edit-actions">${btn('Edit','edit',table,x.id)}${table==='clinical_cases'?btn('Galeri','list','case_media','',x.id)+btn('Pindah ke trash','trash',table,x.id):table==='cv_sections'?btn('Entri','list','cv_entries','',x.id):''}</div></div>`).join('')||'<p class="quiet">Belum ada data.</p>'}`);
 }
 function edit(table,id,parent=''){const old=id?find(table,id):null;if(id&&!old)throw Error('Data tidak ditemukan.');const o=old||{status:'draft',show_before_after_labels:true,sort_order:0,display_order:0,featured_order:0,category_id:list('dental_categories')[0]?.id,stage:'other'};let fs=fields[table];if(!fs)throw Error('Editor tidak tersedia.');
  show(`<form><h2>${id?'Edit':'Tambah'} ${e(title(table))}</h2>${fs.map(f=>inputHtml(f,o)).join('')}${table==='clinical_cases'?'<label class="check"><input type="checkbox" name="consent"> Saya mengonfirmasi izin publikasi dan anonimisasi pasien jika dipublikasikan.</label>':''}<div class="dialog-actions"><button class="btn" type="submit">Simpan</button>${btn('Batal','close')}</div><p class="error" role="alert"></p></form>`);
  const form=dialog.querySelector('form');form.onsubmit=async ev=>{ev.preventDefault();if(busy)return;busy=true;const save=form.querySelector('[type=submit]');save.disabled=true;const err=form.querySelector('.error');err.textContent='';
   try{if(!await verifyAdmin())throw Error('Sesi admin berakhir.');let values=parseFormValues(fs,new FormData(form),table);const uploads=[...form.querySelectorAll('[data-upload]')].filter(x=>x.files.length);
    if(table==='clinical_cases'){if(values.status==='published'&&!form.elements.consent.checked)throw Error('Konfirmasi izin publikasi diperlukan.');values.publish_confirmed_at=values.status==='published'?new Date().toISOString():null;values.slug=old?.slug||slug(values.title)+'-'+crypto.randomUUID().slice(0,8)}
    if(table==='dental_categories')values.slug=values.slug||slug(values.name);
    if(table==='cv_sections')values.slug=old?.slug||slug(values.title)+'-'+crypto.randomUUID().slice(0,8);
    if(table==='cv_entries'&&!id)values.section_id=parent;
    if(table==='case_media'&&!id)values.case_id=parent;
    for(const fileInput of uploads){const asset=await uploadAsset(fileInput.files[0]);values[fileInput.dataset.upload]=asset.id;const select=form.elements[fileInput.dataset.upload];select.add(new Option(asset.alt_text||asset.path,asset.id,true,true));fileInput.value='';}
    if(table==='clinical_cases'&&values.before_media_id&&values.before_media_id===values.after_media_id)throw Error('Foto Before dan After harus berbeda.');
    await(id?patch(table,id,values):upsert(table,values));await finish();
   }catch(error){err.textContent=error.message+' Jika upload sudah berhasil, file tetap ada di Media Library.'}finally{busy=false;save.disabled=false}
  };
 }
 toggle.onclick=()=>{enabled=!enabled;toggle.textContent=enabled?'Selesai':'Edit';toggle.setAttribute('aria-pressed',String(enabled));if(!enabled)document.querySelectorAll('.case-edit-inline,.detail-edit-inline').forEach(x=>x.remove());renderTools();renderDetail()};
 document.addEventListener('gilang:render',renderTools);document.addEventListener('gilang:detail',renderDetail);
 dialog.addEventListener('input',()=>dirty=true);dialog.addEventListener('cancel',ev=>{ev.preventDefault();close()});
 window.addEventListener('beforeunload',ev=>{if(dirty||busy){ev.preventDefault();ev.returnValue=''}});
 document.addEventListener('click',async ev=>{const b=ev.target.closest('[data-edit-act]');if(!b||!enabled||busy)return;ev.preventDefault();ev.stopPropagation();const {editAct:a,table:t,id,parent}=b.dataset;if(a==='close'){close();return}
  try{if(dirty&&!confirm('Batalkan perubahan belum tersimpan?'))return;b.disabled=true;await readAll();if(a==='upload'){
   show('<div class="qu-mount"></div>');
   const category=route()==='cases'?decodeURIComponent(location.hash.split('/')[1]||''):'';
   const controller=mountQuickUpload(dialog.querySelector('.qu-mount'),{categories:list('dental_categories'),category:list('dental_categories').some(x=>x.id===category)?category:'',onBusy:v=>busy=v,onDirty:v=>dirty=v!==false,onCancel:()=>{dirty=false;dialog.close()},onComplete:async()=>{await finish()}});
   dialog.addEventListener('close',controller.cleanup,{once:true});
  }else if(a==='single'){const x=list(t)[0];if(!x)throw Error('Data belum tersedia.');edit(t,x.id)}else if(a==='list')showList(t,parent);else if(a==='new')edit(t,'',parent);else if(a==='edit')edit(t,id,parent);else if(a==='trash'){if(!confirm('Pindahkan kasus ke trash?'))return;await patch('clinical_cases',id,{status:'trash'});await finish()}}
  catch(error){alert(error.message)}finally{b.disabled=false}
 });
 renderTools();
}
