import {escapeHtml as e,verifyAdmin,uploadAsset,upsert,patch,slug} from './data.js';
import {validateFiles,groupFiles,buildDraft} from './upload-plan.js';
const tidyName=n=>n.replace(/\.[^.]+$/,'').replace(/[_-]+/g,' ').trim();
const id=()=>crypto.randomUUID();
export function mountQuickUpload(container,{categories=[],category='',library=false,onComplete=()=>{},onCancel=()=>{},onBusy=()=>{},onDirty=()=>{}}={}){
 let items=[],mode='separate',drafts=[],busy=false,started=false,finished=false,chosen=category||categories[0]?.id||'';
 let categoryLabel=()=>categories.find(c=>c.id===chosen)?.name||'Kasus klinis';
 container.innerHTML=`<div class="quick-upload"><div class="qu-head"><div><h2>${library?'Upload media':'Quick upload kasus'}</h2><p class="quiet">${library?'Tambahkan file ke media library.':'Pilih departemen, susun foto, lalu simpan kasus.'}</p></div><span class="qu-count" aria-live="polite">0 file</span></div>
 ${library?'':`<label class="qu-label">Departemen<select class="qu-category">${categories.map(c=>`<option value="${e(c.id)}" ${c.id===chosen?'selected':''}>${e(c.name)}</option>`).join('')}</select></label><div class="qu-modes" role="group" aria-label="Mode upload"><button type="button" data-mode="separate" aria-pressed="true"><strong>Terpisah</strong><small>1 foto = 1 kasus</small></button><button type="button" data-mode="gallery" aria-pressed="false"><strong>Galeri</strong><small>Banyak foto, 1 kasus</small></button><button type="button" data-mode="pair" aria-pressed="false"><strong>Before / After</strong><small>2 foto per kasus</small></button></div>`}
 <div class="qu-drop"><strong>Tarik foto ke sini</strong><span>atau pilih dari galeri · maksimal 10 MB/file</span><label class="qu-pick">Pilih ${library?'file':'foto'}<input type="file" multiple accept="image/jpeg,image/png,image/webp${library?',application/pdf':''}" aria-label="Pilih file"></label></div>
 <div class="qu-options" ${library?'hidden':''}><label>Judul dasar (opsional)<input class="qu-base" placeholder="Gunakan nama foto"></label><button type="button" class="edit-shortcut qu-apply">Terapkan judul</button></div>
 <div class="qu-items"></div><div class="qu-drafts"></div>
 ${library?'':'<label class="qu-consent"><input type="checkbox" class="qu-feature"> Jadikan featured (setelah dipublikasikan)</label><label class="qu-consent"><input type="checkbox" class="qu-labels" checked> Tampilkan label before & after</label><label class="qu-consent"><input type="checkbox" class="qu-publish"> Publikasikan setelah semua file tersimpan</label><label class="qu-consent qu-permission" hidden><input type="checkbox"> Saya mengonfirmasi izin publikasi dan anonimisasi pasien.</label>'}
 <div class="qu-status" role="status" aria-live="polite"></div><progress class="qu-progress" value="0" max="1" hidden></progress><div class="qu-actions"><button type="button" class="btn qu-save">${library?'Upload file':'Simpan draft'}</button><button type="button" class="btn secondary qu-cancel">Batal</button></div></div>`;
 const $=s=>container.querySelector(s), $$=s=>[...container.querySelectorAll(s)];
 const status=(s,error=false)=>{$('.qu-status').textContent=s;$('.qu-status').classList.toggle('error',error)};
 const snapshot=()=>{for(const box of $$('.qu-draft')){const d=drafts.find(x=>x.id===box.dataset.key);if(d){d.title=box.querySelector('input').value;d.description=box.querySelector('textarea').value}}};
 function regroup(){
  snapshot();if(library)return;
  let groups;try{groups=groupFiles(items,mode)}catch(error){drafts=[];status(error.message,true);return}
  drafts=groups.map(g=>{const key=g.map(x=>x.key).join(','),existing=drafts.find(d=>d.key===key);return existing||{key,id:id(),items:g,title:tidyName(g[0].file.name)||categoryLabel(),description:'',linked:false,saved:false,mediaIds:g.map(()=>id())}});
 }
 function render(){
  $('.qu-count').textContent=items.length+' file';
  $$('.qu-items').forEach(el=>el.innerHTML=items.map((x,i)=>`<div class="qu-tile"><div class="qu-thumb">${x.file.type.startsWith('image/')?`<img src="${e(x.url)}" alt="Preview foto ${i+1}">`:'<span>PDF</span>'}${mode==='pair'&&!library?`<span class="qu-role">${i%2?'AFTER':'BEFORE'}</span>`:''}</div><div class="qu-info"><strong>${e(x.file.name)}</strong><small>${x.asset?'Tersimpan':Math.ceil(x.file.size/1024)+' KB'}</small></div><div class="qu-order"><button type="button" data-move="-1" data-index="${i}" aria-label="Geser foto sebelumnya" ${!i||started?'disabled':''}>‹</button><button type="button" data-move="1" data-index="${i}" aria-label="Geser foto berikutnya" ${i===items.length-1||started?'disabled':''}>›</button><button type="button" data-remove="${i}" aria-label="Hapus foto dari antrean" ${started?'disabled':''}>×</button></div></div>`).join(''));
  $('.qu-drafts').innerHTML=library?'':drafts.map((d,i)=>`<div class="qu-draft" data-key="${e(d.id)}"><div><strong>Kasus ${i+1}</strong><small>${d.items.length} foto ${d.saved?'· tersimpan':''}</small></div><label>Judul<input value="${e(d.title)}" ${started?'disabled':''}></label><label>Deskripsi<textarea placeholder="Opsional" ${started?'disabled':''}>${e(d.description)}</textarea></label></div>`).join('');
  $('.qu-save').disabled=busy||!items.length||(!library&&(!drafts.length||!chosen));if(started){for(const x of $$('.qu-modes button,.qu-category,.qu-pick input,.qu-base,.qu-apply,.qu-feature,.qu-labels,.qu-publish,.qu-permission input'))x.disabled=true;}
 }
 function addFiles(files){if(started||busy)return;try{validateFiles([...items.map(x=>x.file),...files],library);for(const file of files){items.push({key:id(),file,url:URL.createObjectURL(file),asset:null})}onDirty();status('');regroup();render()}catch(error){status(error.message,true)}}
 $('.qu-pick input').addEventListener('change',ev=>{addFiles([...ev.target.files]);ev.target.value=''});
 for(const event of ['dragenter','dragover'])$('.qu-drop').addEventListener(event,ev=>{ev.preventDefault();if(!started)ev.currentTarget.classList.add('dragging')});
 for(const event of ['dragleave','drop'])$('.qu-drop').addEventListener(event,ev=>{ev.preventDefault();ev.currentTarget.classList.remove('dragging');if(event==='drop')addFiles([...ev.dataTransfer.files])});
 $('.quick-upload').addEventListener('click',ev=>{
  const b=ev.target.closest('button');if(!b||busy)return;
  if(b.dataset.mode&&!started){snapshot();mode=b.dataset.mode;$$('[data-mode]').forEach(x=>x.setAttribute('aria-pressed',String(x===b)));status('');regroup();render();onDirty()}
  if(b.dataset.remove!==undefined&&!started){snapshot();URL.revokeObjectURL(items[+b.dataset.remove].url);items.splice(+b.dataset.remove,1);status('');regroup();render();onDirty()}
  if(b.dataset.move&&!started){snapshot();const a=+b.dataset.index,j=a+Number(b.dataset.move);if(j>=0&&j<items.length){[items[a],items[j]]=[items[j],items[a]];status('');regroup();render();onDirty()}}
 });
 $('.qu-category')?.addEventListener('change',ev=>{snapshot();chosen=ev.target.value;onDirty();render()});
 $('.qu-apply').addEventListener('click',()=>{snapshot();const base=$('.qu-base').value.trim();if(base){drafts.forEach((d,i)=>d.title=base+(drafts.length>1?' '+(i+1):''));render();onDirty()}});
 $('.qu-publish')?.addEventListener('change',ev=>{$('.qu-permission').hidden=!ev.target.checked;$('.qu-save').textContent=ev.target.checked?'Upload & publikasikan':'Simpan draft';onDirty()});
 const cleanup=()=>items.forEach(x=>URL.revokeObjectURL(x.url));
 $('.qu-cancel').onclick=()=>{if(busy)return;if(items.length&&!finished&&!confirm(started?'Tutup antrean? File dan draft yang sudah tersimpan tetap ada.':'Batalkan antrean upload?'))return;cleanup();onCancel()};
 $('.qu-save').onclick=async()=>{
  if(busy||finished)return;busy=true;snapshot();try{validateFiles(items.map(x=>x.file),library);if(!library){groupFiles(items,mode);if(!chosen||drafts.some(d=>!d.title.trim()))throw Error('Kategori dan judul setiap kasus wajib diisi.');if($('.qu-publish').checked&&!$('.qu-permission input').checked)throw Error('Konfirmasi izin publikasi diperlukan.')}if(!await verifyAdmin())throw Error('Sesi admin berakhir. Masuk kembali.')}catch(error){status(error.message,true);busy=false;return}
  started=true;onBusy(true);render();const progress=$('.qu-progress');progress.hidden=false;progress.max=items.length+drafts.length;let done=0;
  try{
   for(const [i,x] of items.entries()){status('Upload '+(i+1)+' / '+items.length+' — '+x.file.name);if(!x.asset)x.asset=await uploadAsset(x.file);progress.value=++done;render()}
   if(!library)for(const [i,d] of drafts.entries()){
    status('Menyimpan kasus '+(i+1)+' / '+drafts.length);const assets=d.items.map(x=>x.asset);
    if(!d.saved){const draft=buildDraft({id:d.id,title:d.title,description:d.description,category:chosen,assets,mode,featured:$('.qu-feature').checked,labels:$('.qu-labels').checked});draft.slug=slug(d.title)+'-'+d.id.slice(0,8);await upsert('clinical_cases',draft);d.saved=true}
    if(mode==='gallery'&&!d.linked&&assets.length>1){await upsert('case_media',assets.slice(1).map((x,j)=>({id:d.mediaIds[j+1],case_id:d.id,media_id:x.id,sort_order:j+1,stage:'other'})));d.linked=true}
    progress.value=++done;
   }
   if(!library&&$('.qu-publish').checked){for(const d of drafts){if(!d.published){await patch('clinical_cases',d.id,{status:'published',publish_confirmed_at:new Date().toISOString()});d.published=true}}}
   finished=true;cleanup();status('Selesai. '+items.length+' file tersimpan.');onDirty(false);busy=false;onBusy(false);await onComplete({files:items.length,cases:drafts.length});
  }catch(error){status('Terhenti: '+error.message+'. Klik Coba lagi untuk melanjutkan tanpa mengulang file yang berhasil; file yang sudah tersimpan tetap ada.',true);$('.qu-save').textContent='Coba lagi'}
  finally{busy=false;onBusy(false);if($('.qu-save')){render();if(finished)$('.qu-save').disabled=true}}
 };
 render();
 return {cleanup,isBusy:()=>busy};
}
