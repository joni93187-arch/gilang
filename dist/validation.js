// Translate form input without turning permitted empty strings into SQL NULL.
const requiredText={profiles:['full_name','degree','professional_title'],site_settings:['site_name'],clinical_cases:['title'],dental_categories:['name'],cv_sections:['title'],cv_entries:['title']};
export function parseFormValues(fields,form,table){
 const values={};
 for(const f of fields){
  const raw=form.get(f.key);
  if(f.type==='checkbox'){values[f.key]=form.has(f.key);continue}
  if(f.type==='json'){const value=JSON.parse(raw||'{}');if(!value||Array.isArray(value)||typeof value!=='object')throw Error(f.label+' harus berupa objek JSON.');values[f.key]=value;continue}
  if(f.type==='array'){values[f.key]=String(raw||'').split(',').map(x=>x.trim()).filter(Boolean);continue}
  if(f.type==='number'){const n=raw===''||raw==null?null:Number(raw);if(n!==null&&(!Number.isSafeInteger(n)||n<0))throw Error(f.label+' harus bilangan bulat nonnegatif.');values[f.key]=n;continue}
  const value=String(raw??'').trim();
  if(requiredText[table]?.includes(f.key)&&!value)throw Error(f.label+' wajib diisi.');
  if(table==='profiles'&&f.key==='biography'){values[f.key]=value;continue}
  values[f.key]=value||null;
 }
 if(table==='clinical_cases'&&!values.category_id)throw Error('Kategori wajib dipilih.');
 if(table==='case_media'&&!values.media_id)throw Error('Foto wajib dipilih.');
 if(table==='site_settings'){
  if(values.featured_limit!==undefined&&!(values.featured_limit>=1&&values.featured_limit<=24))throw Error('Jumlah featured harus 1–24.');
  if(values.carousel_interval_ms!==undefined&&!(values.carousel_interval_ms>=1000))throw Error('Interval carousel minimum 1000 ms.');
 }
 return values;
}
