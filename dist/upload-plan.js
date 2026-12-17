export const ACCEPTED_TYPES=['image/jpeg','image/png','image/webp'];
export function validateFiles(files,library=false){
 if(!files.length)throw Error('Pilih minimal satu file.');
 if(files.length>60)throw Error('Maksimal 60 file per batch.');
 for(const f of files){
  if(!ACCEPTED_TYPES.includes(f.type)&&!(library&&f.type==='application/pdf'))throw Error(f.name+': format tidak didukung (JPEG, PNG, WebP'+(library?', PDF':'')+').');
  if(f.size<=0||f.size>10*1024*1024)throw Error(f.name+': ukuran file harus 1 byte–10 MB.');
 }
}
export function groupFiles(items,mode){
 if(!items.length)return [];
 if(mode==='gallery')return [items];
 if(mode==='separate')return items.map(x=>[x]);
 if(mode==='pair'){
  if(items.length%2)throw Error('Before–after membutuhkan jumlah foto genap. Pasangkan foto sebelum dan sesudah secara berurutan.');
  return Array.from({length:items.length/2},(_,i)=>items.slice(i*2,i*2+2));
 }
 throw Error('Mode upload tidak valid.');
}
export function buildDraft({id,title,description,category,assets,mode,featured=false,labels=true}){
 if(!title?.trim()||!category||!assets.length)throw Error('Judul, kategori, dan foto wajib diisi.');
 if(mode==='pair'&&(assets.length!==2||assets[0].id===assets[1].id))throw Error('Foto before dan after harus berbeda.');
 return {id,title:title.trim(),category_id:category,cover_media_id:assets[0].id,status:'draft',full_description:description?.trim()||null,is_featured:featured,show_before_after_labels:labels,...(mode==='pair'?{before_media_id:assets[0].id,after_media_id:assets[1].id}:{})};
}
