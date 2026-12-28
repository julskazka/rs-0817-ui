'use strict';
(()=>{
const oldDetail=detail, oldGeneric=generic, oldList=projectList, oldClient=clientPage;
const norm=s=>String(s||'').toLocaleLowerCase('ru').replaceAll('ё','е');
const matches=(s,q)=>norm(q).trim().split(/\s+/).every(w=>norm(s).includes(w));
const current=id=>records.find(r=>r.id===id&&!r.archived);
const list=()=>records.filter(r=>r.type==='projects'&&!r.archived);
const wrap=(cls,...items)=>{const el=node('div','rd-'+cls);el.append(...items);return el};
const btn=(label,fn)=>{const b=button(label,fn);if(!label)b.replaceChildren();b.className='rd-btn';return b};
const entry=(r,ch='')=>go(r.type,r.client||null,r.id,ch);
const memory=new Map();
const query=(hint,run)=>{const q=node('input','rd-search');q.type='search';q.placeholder=hint;q.setAttribute('aria-label',hint);q.value=state.query||'';q.oninput=()=>{state.query=q.value;run(q.value)};return q};

const enabled=r=>r?.id?.startsWith('sk-')&&!r.archived;
const small=t=>node('small','rd-meta',t);
function link(title,url){
 if(!/^https:\/\//i.test(url))return small(title);
 const a=node('a','rd-btn',title);a.href=url;a.rel='noopener noreferrer';a.target='_blank';return a
}
const resolve=b=>b.ref?current(b.ref[0])?.blocks?.find(v=>v.id===b.ref[1])||b:b;
const labelOf=r=>clients.find(c=>c.id===r.client)?.title||labels[r.type];
function directory(c){
 document.body.classList.remove('project-open');
 const el=wrap('page'),grid=wrap('catalog'),total=small('');
 head(c?.title||'Проекты',c?.notes||({active:'В работе',unset:'Проекты без статуса',pending:'Проекты с открытыми вопросами'}[state.chapter]||'Выбери заказчика или найди материал по словам'),[btn('Создать проект',()=>recordForm(null,'projects',c?.id||null)),c?btn('Изменить заказчика',()=>clientForm(c)):btn('Добавить заказчика',()=>clientForm(null))],c?[['Проекты',()=>go('projects')],[c.title]]:[]);
 const run=q=>{
  let count=0;grid.replaceChildren();
  for(const owner of c?[c]:[...clients,null]){
   const found=list().filter(r=>state.chapter==='unset'?!r.status||r.status==='Не задан':state.chapter==='active'?r.status==='В работе':state.chapter==='pending'?r.space?.questions?.some(x=>!x.archived&&x.status==='Открыт'):true).filter(r=>(r.client||null)===(owner?.id||null)&&matches([owner?.title,owner?.notes,r.title,r.notes,...(r.blocks||[]).flatMap(x=>[x.title,x.notes])].join(' '),q));
   if(!found.length&&(!owner||c||q.trim()||state.chapter))continue;
   const box=node('details','rd-collection'),heading=node('summary'),inside=wrap('chapters');
   box.open=!!(q||c||count===0);
   heading.append(small(String(found.length).padStart(2,'0')),node('strong','',owner?.title||'Другие проекты'));
   box.append(heading,inside);
   for(const r of found){
    const b=btn(r.title,()=>entry(r));b.classList.add('rd-book');b.append(small(r.notes?.slice(0,125)||'Открыть'));inside.append(b);count++
   }
   if(owner&&!c)inside.append(btn('Все проекты заказчика →',()=>go('projects',owner.id)));
   grid.append(box)
  }
  total.textContent='Проектов · '+count;
  if(!count)grid.append(node('p','','Ничего не найдено'))
 };
 const toggle=v=>grid.querySelectorAll('details').forEach(d=>d.open=v);
 if(state.chapter)el.append(btn('Все проекты',()=>go('projects')));el.append(wrap('tools',query('Поиск по проектам',run),total,btn('Раскрыть',()=>toggle(true)),btn('Свернуть',()=>toggle(false))),grid);root.append(el);run(state.query||'')
}
function rich(host,txt){
 const lines=txt.split('\n');let code=null;
 for(let j=0;j<lines.length;j++){
  const line=lines[j].trim();
  if(line.startsWith('```')){if(code)code=null;else{code=node('pre','');host.append(code)}continue}
  if(code){code.textContent+=lines[j]+'\n';continue}
  if(!line)continue;
  if(line.startsWith('|')&&lines[j+1]?.match(/^\|[ :-]+\|/)){
   const table=node('table');let first=true;
   while(j<lines.length&&lines[j].trim().startsWith('|')){
    const row=lines[j++].trim();if(/^\|[ :|-]+$/.test(row))continue;
    const tr=node('tr');for(const cell of row.replace(/^\||\|$/g,'').split('|'))tr.append(node(first?'th':'td','',cell.trim().replaceAll('`','')));
    first=false;table.append(tr)
   }j--;host.append(wrap('scroll',table));continue
  }
  if(!line.includes('.')&&line.includes(' → ')&&!line.includes('http')&&line.length<225&&line.split(' → ').length>=3){
   const steps=wrap('steps');for(const word of line.split(' → '))steps.append(node('span','',word));host.append(steps);continue
  }
  if(/^Собрать стратегию → https:\/\/t\.me\//.test(line)){
   const a=node('a','rd-btn',line.split(' → ')[0]);a.href=line.split(' → ')[1];a.target='_blank';a.rel='noopener noreferrer';host.append(a);continue
  }
  const p=node(/^#+ /.test(line)?'h3':'p','',line.replace(/^#+ /,'').replaceAll('**','').replaceAll('`',''));host.append(p)
 }
}
function media(host,file){
 const status=node('small','rd-meta'),result=wrap('asset');
 const get=btn(file.mime==='application/pdf'?'Скачать PDF':file.mime==='image/webp'?'Показать изображение':'Загрузить оригинал',async()=>{
  get.disabled=true;
  try{
   const bytes=[];
   for(let i=0;i<file.paths.length;i++){
    status.textContent='Загрузка · '+(i+1)+' / '+file.paths.length;
    const p=file.paths[i];if(!/^materials\/sk-media\/f\d+(-\d+)?\.txt$/.test(p))throw Error();
    bytes.push(Uint8Array.from(atob(await sync.readText(p)),c=>c.charCodeAt(0)))
   }
   const blob=new Blob(bytes,{type:file.mime});if(blob.size!==file.size)throw Error();
   if(!host.isConnected)return;
   const url=URL.createObjectURL(blob),link=node('a','rd-btn','Скачать оригинал');link.href=url;link.download=file.name;
   result.append(link);if(file.mime!=='image/webp')link.click();get.hidden=true;status.textContent=file.name;
   if(file.mime==='image/webp'){
    const view=node('img');view.title=file.name;view.alt=file.name;view.src=url;result.append(view)
   }
   const watch=new MutationObserver(()=>{if(!host.isConnected){URL.revokeObjectURL(url);watch.disconnect()}});watch.observe(root,{childList:true,subtree:true})
  }catch{get.disabled=false;status.textContent='Не удалось открыть файл. Проверьте доступ и повторите.'}
 });
 host.append(wrap('tools',get,status),result)
}
let sourceFile=null,cache=null,archivePromise;
function catalog(){
 if(!archivePromise)archivePromise=Promise.all([0,1].map(i=>sync.read('index/dialogs-v1-'+i+'.json'))).then(a=>a.flat()).catch(err=>{archivePromise=null;throw err});
 return archivePromise
}
async function original(c){
 const part=Math.floor(((await catalog()).find(v=>v.id===c.id)?.i??c.i)/100);
 if(cache?.part===part)return cache.rows.find(x=>x.conversation_id===c.id);
 const spec=(await sync.read('index/workspace.json')).exportParts[part],file=sourceFile;
 const header=new DataView(await file.slice(spec.offset,spec.offset+30).arrayBuffer());
 if(header.getUint32(0,true)!==0x04034b50||header.getUint16(8,true)!==8)throw Error();
 const start=spec.offset+30+header.getUint16(26,true)+header.getUint16(28,true);
 const compressed=new Uint8Array(await file.slice(start,start+spec.length).arrayBuffer());
 const bytes=window.fflate.inflateSync(compressed,{out:new Uint8Array(spec.size)});
 const rows=JSON.parse(new TextDecoder().decode(bytes));
 if(file!==sourceFile)throw Error();
 cache={part,rows};return rows.find(x=>x.conversation_id===c.id)
}

let zipCatalog;
async function extractLocal(f,pos,expected,justHeader=false){
 const [off,packed,size]=pos;
 if(!f||off<0||size>200000000||packed>200000000||off+packed>f.size)throw Error();
 const view=new DataView(await f.slice(off,off+30).arrayBuffer());
 if(view.getUint32(0,true)!==0x04034b50||view.getUint16(8,true)!==8)throw Error();
 const end=off+30+view.getUint16(26,true),start=end+view.getUint16(28,true);
 const key=new TextDecoder().decode(await f.slice(off+30,end).arrayBuffer());
 if(!expected(key))throw Error();
 if(justHeader)return key;
 const bytes=new Uint8Array(await f.slice(start,start+packed).arrayBuffer());
 if(f!==sourceFile)throw Error();
 const out=window.fflate.inflateSync(bytes,{out:new Uint8Array(size)});
 if(out.length!==size)throw Error();
 return out
}
async function attachments(){
 const f=sourceFile;
 if(zipCatalog?.f===f)return zipCatalog.items;
 const data=await sync.read('index/archive-assets-v1.json');
 if(f.size!==data.length)throw Error();
 const read=async(pos,name)=>JSON.parse(new TextDecoder().decode(await extractLocal(f,pos,k=>k===name)));
 const lib=await read(data.lib,'library_files.json'),names=Object.entries(await read(data.names,'conversation_asset_file_names.json'));
 const items=data.slots.map((pos,i)=>{
  const file=lib[pos[3]],alt=names[pos[4]];
  const name=file?.file_name||alt?.[1]||('Вложение '+(i+1));
  const key=file?.file_id?file.file_id+'.dat':alt?.[0];
  return {pos,name,key,date:(file?.created_at||'').slice(0,10),ext:name.toLowerCase().split('.').pop(),i}
 });
 if(f!==sourceFile)throw Error();
 zipCatalog={f,items:{items,byChat:data.byChat}};return zipCatalog.items
}
function attachment(host,a,file){
 const result=wrap('asset');
 host.append(result);result.textContent='Открываю файл…';
 (async()=>{
  const buf=await extractLocal(file,a.pos,k=>k===a.key&&k.endsWith('.dat'));
  if(!result.isConnected||file!==sourceFile)return;
  const mime=buf[0]===137&&buf[1]===80?'image/png':buf[0]===255&&buf[1]===216?'image/jpeg':new TextDecoder().decode(buf.slice(8,12))==='WEBP'?'image/webp':null;
  const url=URL.createObjectURL(new Blob([buf],{type:mime||'application/octet-stream'})),save=node('a','rd-btn','Скачать оригинал');
  save.href=url;save.download=a.name.replace(/[\\/:*?"<>|]/g,'-');result.replaceChildren(save);
  if(a.ext==='docx'&&window.fflate.unzipSync){
   try{
    const parts=window.fflate.unzipSync(buf,{filter:item=>item.name==='word/document.xml'&&item.originalSize<20000000});
    const xml=new DOMParser().parseFromString(new TextDecoder().decode(parts['word/document.xml']),'application/xml');
    const lines=Array.from(xml.getElementsByTagNameNS('*','p'),p=>Array.from(p.getElementsByTagNameNS('*','t'),t=>t.textContent).join('')).filter(Boolean);
    if(lines.length)longText(result,lines.join('\n'));else result.append(small('Текст не найден. Откройте оригинал.'))
   }catch{result.append(small('Для чтения этого документа скачайте оригинал.'))}
  }else if(mime){const img=node('img');img.alt=a.name;img.src=url;result.append(img)}
  else if(['txt','md','csv','vtt','json','css','js','html'].includes(a.ext)){
   let str=new TextDecoder().decode(buf);if(a.ext==='html')str=str.replace(/<!--[\s\S]*?-->|<(script|style|head|svg|noscript)\b[^>]*>[\s\S]*?<\/\1\s*>/gi,' ').replace(/<\/?(?:p|br|li|div|section|article|h[1-6]|tr)\b[^>]*>/gi,'\n').replace(/<[^>]*>/g,' ').replace(/&nbsp;/gi,' ').replace(/&amp;/gi,'&').replace(/&quot;/gi,'"').replace(/[ \t]+/g,' ').replace(/\s*\n\s*/g,'\n').trim()||'Текст создаётся программой. Доступен исходный HTML.';const page=wrap('nested'),tools=wrap('tools');let n=0;
   const draw=()=>{const limit=Math.max(1,Math.ceil(str.length/16000));n=Math.min(limit-1,Math.max(0,n));page.replaceChildren();tools.replaceChildren(btn('←',()=>{n--;draw()}),small((n+1)+' / '+limit),btn('→',()=>{n++;draw()}));const part=str.slice(n*16000,n*16000+16000);if(['md','txt','html'].includes(a.ext))longText(page,part);else page.append(node('pre','',part))};draw();result.append(tools,page)
  }else result.append(small('Оригинал доступен для скачивания.'));
  const observer=new MutationObserver(()=>{if(!result.isConnected){URL.revokeObjectURL(url);observer.disconnect()}});observer.observe(root,{childList:true,subtree:true})
 })().catch(()=>{result.textContent='Не удалось прочитать вложение из этого ZIP.'})
}
async function fileRoom(host,r,chat){
 const f=sourceFile;
 host.replaceChildren(node('h2','','Вложения из ZIP'));
 if(!f){sourceChooser(host,()=>fileRoom(host,r,chat));return}
 sourceChooser(host);
 const status=small('Проверяю вложения…');host.append(status);
 try{
  const all=await catalog(),{items,byChat}=await attachments();
  if(!host.isConnected||sourceFile!==f)return;
  const eligible=chat?[chat]:all.filter(x=>x.r&&!current('sk-me')?.privateDiary?.some(a=>a.id===x.id)&&(r.id==='sk-files'||r.id==='sk-design'||x.r===r.id||r.dialogIds?.includes(x.i)));
  const seen=new Set(),rows=[];
  for(const x of eligible)for(const j of byChat[x.i]||[]){
   if(seen.has(j))continue;seen.add(j);rows.push({...items[j],chat:x.title})
  }
  rows.sort((a,b)=>b.date.localeCompare(a.date)||b.i-a.i);
  if(!rows.length){status.textContent='Для этой темы в экспорте нет связанных вложений.';return}
  const q=node('input','rd-search'),type=node('select','rd-search'),list=wrap('nested'),tools=wrap('tools');
  q.placeholder='Название файла или беседы';q.type='search';type.setAttribute('aria-label','Тип файла');
  const kinds=['Все файлы','Изображения','Документы','Тексты и навыки','Сайты и код','Архивы','Остальное'];
  for(const [i,t] of kinds.entries()){const opt=node('option','',t);opt.value=i;type.append(opt)}
  const kind=a=>['png','jpg','jpeg','webp','gif','dng'].includes(a.ext)?1:['docx','doc','pptx','xlsx','pdf','csv'].includes(a.ext)?2:['txt','md','vtt'].includes(a.ext)?3:['html','js','json','css'].includes(a.ext)?4:['zip','rar'].includes(a.ext)?5:6;
  let page=0;function draw(){
   const hits=rows.filter(a=>(!+type.value||kind(a)===+type.value)&&matches(a.name+' '+a.chat,q.value)),last=Math.max(0,Math.ceil(hits.length/16)-1);
   page=Math.min(last,Math.max(0,page));status.textContent='Файлов · '+hits.length;tools.replaceChildren();list.replaceChildren();
   if(last)tools.append(btn('←',()=>{page--;draw()}),small((page+1)+' / '+(last+1)),btn('→',()=>{page++;draw()}));
   for(const a of hits.slice(page*16,page*16+16))list.append(fold(a.name+' · '+a.date,h=>{h.append(small(a.chat+' · '+Math.ceil(a.pos[2]/1024)+' КБ'));attachment(h,a,f)}))
  }
  type.onchange=q.oninput=()=>{page=0;draw()};host.append(wrap('tools',q,type),tools,list);draw()
 }catch{status.textContent='Выбери исходный ZIP от 28 декабря. Другие версии экспорта могут отличаться.'}
}

function sourceChooser(host,after){
 const input=node('input');input.type='file';input.accept='.zip';input.hidden=true;
 const label=small(sourceFile?'Архив подключён до обновления страницы':'Выбери исходный ZIP один раз до перезагрузки страницы. Сообщения и вложения читаются на этом устройстве.');
 const b=btn(sourceFile?'Отключить ZIP':'Выбрать ZIP',()=>{if(sourceFile){sourceFile=cache=zipCatalog=null;render()}else input.click()});
 input.onchange=()=>{const f=input.files[0];if(!f)return;sourceFile=f;cache=zipCatalog=null;b.textContent='Отключить ZIP';label.textContent='Архив подключён для этой страницы';after?.()};
 host.append(wrap('tools',input,b,label))
}
async function transcript(host,c){
 if(!sourceFile){host.replaceChildren();sourceChooser(host,()=>transcript(host,c));return}
 host.textContent='Читаю сообщения…';
 try{
  const raw=await original(c);if(!raw)throw Error();
  const map=raw.mapping,main=new Set();let key=raw.current_node;
  while(key&&map[key]&&!main.has(key)){main.add(key);key=map[key].parent}
  const rows=[];
  for(const [id,n] of Object.entries(map)){
   const m=n.message;if(!m||!['user','assistant'].includes(m.author?.role)||m.metadata?.is_visually_hidden_from_conversation||m.recipient&&m.recipient!=='all'||!['text','multimodal_text'].includes(m.content?.content_type))continue;
   const s=(m.content.parts||[m.content.text]).map(p=>typeof p==='string'?p:p?.text||'').join('\n').trim();
   if(s)rows.push([m.create_time||0,m.author.role==='user'?'Я':'GPT',s,main.has(id)])
  }
  rows.sort((a,b)=>a[0]-b[0]);let page=0,branch=false,newest=true;
  const filter=node('select','rd-search');filter.setAttribute('aria-label','Что показать в переписке');
  const tests=[['Все сообщения',()=>true],['Мои сообщения',a=>a[1]==='Я'],['Ответы GPT',a=>a[1]==='GPT'],['Итоги и версии',a=>/итог|финальн|согласован|готов[ао]|актуальн|зафиксир|утвержд|верси[яию]/i.test(a[2])],['Правки и требования',a=>a[1]==='Я'&&/хочу|нужно|важно|убери|не надо|измен|исправ|оставь|замен|сдела|давай/i.test(a[2])],['Файлы и ссылки',a=>/https?:|sandbox:|\.(pdf|docx|xlsx|md|zip|html|jpg|png|webp)\b/i.test(a[2])]];
  for(const [i,v] of tests.entries()){const opt=node('option','',v[0]);opt.value=i;filter.append(opt)}
  const list=wrap('messages'),q=node('input','rd-search'),bar=wrap('tools');q.placeholder='Искать в сообщениях';q.type='search';
  function draw(){
   const hits=rows.filter(a=>a[3]!==branch&&tests[+filter.value||0][1](a)&&matches(a[2],q.value));if(newest)hits.reverse();page=Math.max(0,Math.min(page,Math.ceil(hits.length/8)-1));
   bar.replaceChildren(btn('←',()=>{page--;draw()}),small(hits.length?(page*8+1)+'–'+Math.min(hits.length,page*8+8)+' из '+hits.length:'Нет сообщений'),btn('→',()=>{page++;draw()}),btn(newest?'Сначала ранние':'Сначала новые',()=>{newest=!newest;page=0;draw()}),btn(branch?'Основная ветка':'Другие ветки',()=>{branch=!branch;page=0;draw()}));list.replaceChildren();
   for(const a of hits.slice(page*8,page*8+8))list.append(fold(a[1]+' · '+a[2].slice(0,70),el=>longText(el,a[2])))
  }
  filter.onchange=q.oninput=()=>{page=0;draw()};host.replaceChildren(q,filter,bar,list);draw()
 }catch{host.textContent='Не удалось прочитать этот диалог. Нужен исходный ZIP экспорта от 28 декабря.';sourceChooser(host)}
}
function fold(label,fill,opened=false){
 const d=node('details','rd-sub'),title=node('summary','',label),body=wrap('inside');let ready=false;
 const draw=()=>{if(d.open&&!ready){ready=true;fill(body)}};
 d.append(title,body);d.ontoggle=draw;d.open=opened;draw();return d
}
function longText(host,str){
 let parts=str.split(/\n(?=#{1,4} |\d{1,2}\. [А-ЯЁ][^\n]{2,76}\n)/g);
 if(str.length<1450){rich(host,str);return}
 if(parts.length<2)parts=[str];
 const chapter=[];
 for(let s of parts){
  while(s.length>2600){let i=s.lastIndexOf('\n',2400);if(i<800)i=s.lastIndexOf(' ',2400);if(i<800)i=2400;chapter.push(s.slice(0,i));s=s.slice(i).trim()}
  if(s.trim())chapter.push(s)
 }
 const tools=wrap('tools'),box=wrap('nested');for(const [t,v] of [['Раскрыть главы',true],['Свернуть главы',false]])tools.append(btn(t,()=>box.querySelectorAll('details').forEach(d=>d.open=v)));
 chapter.forEach((t,i)=>box.append(fold(t.split('\n')[0].replace(/^#+\s*/,'').replaceAll('**','').slice(0,90)||'Часть '+(i+1),h=>rich(h,t),i===0)));
 host.append(tools,box)
}
function conversation(x){
 return fold(x.title+' · '+x.d,h=>{
  h.append(small(x.v+' сообщений с текстом · '+x.b+' вне основной ветки · '+x.f+' имён файлов'));
  if(current('sk-design')?.reader?.[x.i]!=null)insideChat(h,x);else for(const [k,t] of [['first','Запрос'],['rule','Уточнение'],['last','Последняя реплика по теме'],['end','Фрагмент ответа GPT']])if(x[k])h.append(node('h3','',t),node('p','',x[k]));
  if(x.files?.length)h.append(small('Упомянуты в чате · '+x.files.join(' · ')));
  const target=wrap('nested'),owner=current(x.r);if(owner&&state.record!==x.r)h.append(btn('Перейти · '+owner.title,()=>entry(owner)));h.append(wrap('tools',btn('Вложения',()=>fileRoom(target,null,x)),link('Чат в GPT','https://chatgpt.com/c/'+x.id),btn('Все сообщения из ZIP',()=>transcript(target,x))),target)
 })
}
async function showChats(host,r){
 host.textContent='Открываю указатель…';
 try{
  const all=await catalog();if(!host.isConnected)return;
  const rows=all.filter(x=>x.r&&(r.id==='sk-design'&&state.chapter!=='dialogs'?true:x.r===r.id||r.dialogIds?.includes(x.i))&&!current('sk-me')?.privateDiary?.some(a=>a.id===x.id));
  const q=node('input','rd-search'),list=wrap('nested');q.type='search';q.placeholder='Найти по названию или фрагменту';
  host.replaceChildren(node('h2','',r.id==='sk-design'&&state.chapter!=='dialogs'?'Указатель экспорта':'Переписки'),node('p','',r.id==='sk-design'&&!state.chapter?'Диалогов в экспорте · '+all.length+'. В общем поиске '+rows.length+'. В профиле отдельно · '+((current('sk-me')?.privateDiary?.length||0)+(current('sk-me')?.privateArchive?.length||0))+'. Вне отбора · '+all.filter(x=>!x.r&&!current('sk-me')?.privateArchive?.some(a=>a.i===x.i)).length:'Фрагменты для поиска. Последний ответ может быть черновиком.'),q,list);
  sourceChooser(host);
  const draw=()=>{const hits=rows.filter(x=>matches([x.title,x.first,x.end,x.rule,x.last,x.files?.join(' ')].join(' '),q.value));list.replaceChildren(small('Диалогов · '+hits.length));for(const x of hits.slice().reverse())list.append(conversation(x))};q.oninput=draw;draw()
 }catch{host.textContent='Не удалось загрузить указатель. Обнови страницу или проверь доступ.'}
}
function assetText(host,b,owner){
 if(b.file&&!b.pages){const tags=wrap('tools');tags.append(small((owner?.title||'')+'  ·  '+b.file.name.split('.').pop().toUpperCase()+'  ·  '+Math.ceil(b.file.size/1024)+' КБ'));media(tags,b.file);host.append(tags)}
 if(b.quiz)quizView(host,b);
 if(b.jump){const row=wrap('switch');for(const [g,t,id] of b.jump)row.append(btn(t,()=>openGroup(current(id)||owner,g)));host.append(row)}
 if(b.pages){
  const output=wrap('nested'),select=node('select','rd-search');select.setAttribute('aria-label','Страница прайса');
  for(const [i,p] of b.pages.entries()){const option=node('option','',(i+1)+' · '+p.label);option.value=i;select.append(option)}
  const renderPage=()=>{output.replaceChildren();const text=b.pages[+select.value||0].text.replace(/([а-яё,])\n([а-яё])/g,'$1 $2');rich(output,text)};
  select.onchange=renderPage;host.append(select,output);renderPage()
 }else longText(host,b.notes||'');
 if(b.file&&b.pages)media(host,b.file);
 if(b.source)host.append(small('Источник · '+b.source));
 if(b.link)host.append(link(b.linkLabel||(b.map?'Открыть карту отдельно ↗':'Открыть источник ↗'),b.link));
 if(b.map&&b.link==='https://julskazka.github.io/helium-map/'){
  const frame=node('iframe','rd-map');frame.title=b.title;frame.referrerPolicy='no-referrer';frame.setAttribute('sandbox','allow-scripts');frame.src=b.link;host.append(frame)
 }
 landing(host,b,owner);if(current(b.target))host.append(btn('Открыть · '+current(b.target).title,()=>b.toGroup?openGroup(current(b.target),b.toGroup):entry(current(b.target))))
}
function content(host,raw,r){
 const b=resolve(raw);if(b.draft)host.append(small('Черновик · формулировки и цифры требуют проверки'));const owner=raw.ref?current(raw.ref[0]):r;assetText(host,b,owner);
 const actions=wrap('tools'),value=b.pages?.map(p=>p.text).join('\n\n')||[b.notes,...textParts(b,owner).map(([k,v])=>k+'\n'+v)].join('\n\n');
 const copy=btn('Копировать текст',async()=>{try{await navigator.clipboard.writeText(value);copy.textContent='Скопировано'}catch{const area=node('textarea');area.value=value;host.append(area);area.select()}});
 if(!b.file||b.pages||b.sections||b.contents)actions.append(copy);
 if(!raw.ref&&!b.pages&&!b.file&&!b.sections&&!b.contents)actions.append(btn('Изменить',()=>blockForm(r,b)));
 if(!b.file&&(b.skill||/правила/i.test(b.group)||value.length>1400)){
  actions.append(btn(b.skill?'Скачать скилл .md':'Скачать .md',()=>{
   const url=URL.createObjectURL(new Blob([value],{type:'text/markdown;charset=utf-8'})),a=node('a');a.href=url;
   a.download=(b.source?.endsWith('.md')?b.source:b.title+'.md').replace(/[\\/:*?"<>|]/g,'-');a.click();setTimeout(()=>URL.revokeObjectURL(url),30000)
  }))
 }
 if(raw.ref&&current(raw.ref[0]))actions.append(btn('К разделу · '+owner.title,()=>openGroup(owner,b.group)));
 host.append(actions)
}

function openGroup(r,g){
 const groups=[...new Set(r.blocks.map(x=>x.group||'Заметки'))],i=groups.indexOf(g);
 entry(r,i>=0?'rd-'+i:'')
}
const textParts=(b,owner)=>b.sections||b.contents?.map(id=>owner?.blocks?.find(v=>v.id===id)).filter(Boolean).map(v=>[v.title,v.notes])||[];
function landing(host,b,owner){
 const items=textParts(b,owner);
 if(!items.length)return;
 const options=wrap('options'),paper=wrap('sheet'),controls=wrap('tools'),search=node('input','rd-search');
 let active=0;
 const select=node('select','rd-search');
 select.setAttribute('aria-label','Раздел документа');search.type='search';search.placeholder='Поиск по разделам и тексту';
 function draw(){
  const shown=items.map(([t,v],i)=>({t,v,i})).filter(x=>matches(x.t+' '+x.v,search.value||''));
  if(!shown.some(x=>x.i===active))active=shown[0]?.i;
  const pos=shown.findIndex(x=>x.i===active);
  options.replaceChildren();select.replaceChildren();paper.replaceChildren();controls.replaceChildren();
  if(!shown.length){paper.append(small('Совпадений нет'));return}
  function goTo(i){active=i;draw()}
  for(const {t,i} of shown){
   const opt=node('option','',t);opt.value=String(i);opt.selected=i===active;select.append(opt);
   const b=btn(t,()=>goTo(i));b.setAttribute('aria-pressed',String(i===active));options.append(b)
  }
  const prev=btn('←',()=>goTo(shown[pos-1].i)),next=btn('→',()=>goTo(shown[pos+1].i));prev.disabled=pos<=0;next.disabled=pos>=shown.length-1;
  prev.setAttribute('aria-label','Предыдущий раздел');next.setAttribute('aria-label','Следующий раздел');
  controls.append(prev,small((pos+1)+' из '+shown.length),next);
  const x=shown[pos];paper.append(node('h3','',x.t));rich(paper,x.v)
 }
 select.onchange=()=>{active=+select.value;draw()};search.oninput=draw;
 if(items.length>5)host.append(search);
 if(items.length>1)host.append(wrap('tools',select,controls));
 host.append(wrap(items.length>1?'folio':'single',options,paper));draw()
}
function priceView(host,records){
 const docs=records.map(resolve).filter(x=>x.pages?.length);
 const pairs=docs.filter(b=>b.pages.length===1).map(short=>{
  const label=short.title.split(' · ')[0],full=docs.find(x=>x.title.split(' · ')[0]===label&&x.pages.length>1);
  const prices=short.pages[0].text.split('\n').map(l=>l.match(/^(\d\d)\s+(.+?)\s+(от\s+[\d\s\u00a0]+₽|по запросу)\s*$/i)).filter(Boolean);
  return {label,full,short,prices}
 });
 if(!pairs.length||pairs.some(p=>!p.full||!p.prices.length))return false;
 const bar=wrap('switch'),table=wrap('rates'),download=wrap('tools'),info=wrap('sheet');let audience=0,step=-1;
 host.append(bar,table,download,info);
 const paint=()=>{
  const {short,full,prices}=pairs[audience];
  bar.replaceChildren();table.replaceChildren();download.replaceChildren();info.replaceChildren();
  pairs.forEach(({label},i)=>{const tab=btn(label,()=>{audience=i;paint()});tab.setAttribute('aria-pressed',String(i===audience));bar.append(tab)});
  prices.forEach((m,i)=>{
   const row=btn('',()=>{step=step===i?-1:i;paint();if(step>=0)info.scrollIntoView?.({block:'nearest'})});
   row.classList.add('rd-rate');row.setAttribute('aria-expanded',String(step===i));row.append(small(m[1]),node('span','',m[2]),node('strong','',m[3].replace(/\s+/g,' ')),node('span','',step===i?'−':'+'));table.append(row)
  });
  const more=wrap('tools');
  for(const [i,p] of full.pages.entries())if(i>=8)more.append(btn(p.label,()=>{step=i-2;paint();info.scrollIntoView?.({block:'nearest'})}));
  if(step<0){info.append(small('Выберите услугу для просмотра условий.'),more)}
  else {const p=full.pages[step+2];if(p){info.append(node('h3','',p.label));rich(info,p.text.replace(/([а-яё,])\n([а-яё])/g,'$1 $2'))}info.append(more,btn('Свернуть условия',()=>{step=-1;paint()}))}
  for(const doc of [short,full]){const group=wrap('fileLink');group.append(small(doc.title));media(group,doc.file);download.append(group)}
 };
 paint();host.append(fold('Читать прайсы целиком',h=>{for(const p of pairs)for(const doc of [p.short,p.full])h.append(fold(doc.title,inside=>content(inside,doc,current('sk-me'))))}));return true
}
function shelf(host,blocks,r){
 const list=wrap('shelf'),tab=wrap('switch'),q=node('input','rd-search'),out=wrap('nested');
 const sets=blocks.map(resolve).filter(b=>b.notes.startsWith('|')).map(b=>({title:b.title.split(' · ')[0],rows:b.notes.split('\n').slice(2).filter(l=>l.startsWith('|')).map(l=>l.slice(1,-1).split('|').map(t=>t.trim()))}));
 if(!sets.length)return false;
 let group=0,page=0;q.type='search';q.placeholder='Искать по названию, автору и впечатлениям';
 const paging=wrap('tools');const show=()=>{
  let total=0;list.replaceChildren();tab.replaceChildren();paging.replaceChildren();
  for(const [i,s] of sets.entries()){
   const b=btn(s.title+' · '+s.rows.length,()=>{group=i;page=0;q.value='';show()});b.setAttribute('aria-pressed',String(i===group));tab.append(b)
  }
  for(const [i,s] of sets.entries()){
   if(!q.value&&i!==group)continue;
   for(const cols of s.rows){
    if(!matches(cols.join(' '),q.value))continue;total++;if(total<=page*18||total>(page+1)*18)continue;
    const el=wrap('bookline');el.append(node('strong','',cols[0]),small(cols.length===3?cols[1]:s.title));
    if(cols.at(-1)!=='—')el.append(node('p','',cols.at(-1)));if(q.value&&cols.length===3)el.append(small(s.title));list.append(el)
   }
  }
  if(!total)list.append(small('Совпадений нет'));if(total>18){const back=btn('←',()=>{page--;show()}),next=btn('→',()=>{page++;show()});back.disabled=page===0;next.disabled=(page+1)*18>=total;paging.append(back,small((page*18+1)+'–'+Math.min((page+1)*18,total)+' из '+total),next)}
 };
 q.oninput=()=>{page=0;show()};host.append(tab,q,paging,list,out);show();
 for(const b of blocks.filter(b=>!b.notes.startsWith('|')))out.append(fold(b.title,h=>content(h,b,r)));return true
}
function routeMap(host,r){
 const tabs=wrap('switch'),flow=wrap('flow'),view=wrap('sheet');
 let currentRoute=0,stage=0;
 function paint(){
  tabs.replaceChildren();flow.replaceChildren();view.replaceChildren();
  const rt=r.routes[currentRoute];
  if(r.routes.length>1)r.routes.forEach((route,i)=>{const b=btn(route.title,()=>{currentRoute=i;stage=0;paint()});b.setAttribute('aria-pressed',String(currentRoute===i));tabs.append(b)});
  rt.steps.forEach(([name,title,id],i)=>{
   const b=btn('',()=>{stage=i;paint()});b.append(small('0'+(i+1)+'  '+name),node('strong','',title));b.setAttribute('aria-pressed',String(stage===i));flow.append(b)
  });
  const item=r.blocks.find(b=>b.id===rt.steps[stage][2]);
  if(item){view.append(node('h3','',item.title));content(view,item,r)}
 }
 host.append(node('h2','','Путь клиента'),tabs,flow,view);paint()
}
const chunks=new Map();
function loadTexts(i){
 const part=current('sk-design')?.reader?.[i];if(part==null)return Promise.resolve([]);
 if(!chunks.has(part))chunks.set(part,sync.read('index/reader-v2-'+part+'.json').catch(e=>{chunks.delete(part);throw e}));
 return chunks.get(part).then(v=>v[i]||[])
}
async function insideChat(host,x){
 const body=wrap('nested');body.append(small('Открываю материалы…'));host.append(body);
 try{
  const items=await loadTexts(x.i);if(!host.isConnected)return;
  body.replaceChildren();
  if(!items.length){body.append(small('В этом разделе доступны оригинал переписки и локальные вложения.'));return}
  for(const [i,[kind,day,txt]] of items.entries()){
   body.append(fold(kind+' · '+day,h=>{
    rich(h,txt);
    const copy=btn('Копировать',async()=>{try{await navigator.clipboard.writeText(txt);copy.textContent='Скопировано'}catch{const t=node('textarea');t.value=txt;h.append(t);t.select()}});
    h.append(copy)
   },i===0))
  }
 }catch{body.replaceChildren(btn('Повторить загрузку',()=>{body.replaceChildren();insideChat(body,x)}))}
}
async function materialIndex(host,r){
 const list=wrap('nested');host.append(list);
 try{
  const data=(await catalog()).filter(x=>x.r&&(x.r===r.id||r.dialogIds?.includes(x.i))&&current('sk-design')?.reader?.[x.i]!=null).sort((a,b)=>b.d.localeCompare(a.d));
  if(!data.length||!host.isConnected)return;
  list.append(node('h3','','Материалы из переписок · '+data.length),small('Новые сверху. Внутри — тексты ответов и ваши формулировки. Версии GPT требуют сверки.'));
  data.forEach((x,i)=>list.append(fold(x.title+' · '+x.d,h=>{insideChat(h,x);const more=wrap('nested');h.append(wrap('tools',btn('Все реплики из ZIP',()=>transcript(more,x)),btn('Вложения',()=>fileRoom(more,null,x))),more)},i===0&&r.blocks.length<=2&&!r.routes)))
 }catch{list.append(small('Указатель не загрузился. Проверьте доступ к библиотеке.'))}
}


function quizView(host,b){
 const answers={},area=wrap('sheet'),steps=wrap('switch'),pages=b.quiz.sections;let i=0;
 const output=t=>t.replace(/\{(\w+)\}/g,(_,k)=>answers[k]||'…');
 const paint=()=>{
  steps.replaceChildren();area.replaceChildren();
  pages.forEach((s,j)=>{const tab=btn('Шаг '+(j+1),()=>{i=j;paint()});tab.setAttribute('aria-pressed',String(i===j));tab.disabled=j>i;steps.append(tab)});
  const currentPage=pages[i],form=node('form','rd-quiz');
  if(!currentPage){
   area.append(node('h3','','Ваш план'));
   for(const field of pages.at(-1).fields.filter(f=>f.type==='content'))rich(area,output(field.title));
   area.append(btn('Изменить ответы',()=>{i=0;paint()}));return
  }
  form.append(node('h3','',currentPage.title));
  for(const field of currentPage.fields){
   if(field.type==='content'){if(i!==pages.length-1)rich(form,field.title);continue}
   const row=node('label','rd-field'),input=node(field.options?.length?'select':'input','rd-search');
   row.append(node('span','',field.title+(field.required?' *':'')),input);
   if(field.options?.length){const empty=node('option','','Выберите ответ');empty.value='';input.append(empty);for(const option of field.options){const el=node('option','',option.label);el.value=option.valueForVar||option.label;input.append(el)}}
   input.value=answers[field.varName]||'';input.required=field.required;
   input.oninput=input.onchange=()=>answers[field.varName]=input.value.trim();form.append(row)
  }
  const controls=wrap('tools');if(i)controls.append(btn('Назад',()=>{i--;paint()}));
  const next=node('button','rd-btn',i===pages.length-1?'Показать тему и план':'Дальше');next.type='submit';controls.append(next);
  form.onsubmit=e=>{e.preventDefault();i++;paint()};form.append(controls);area.append(form)
 };
 host.append(small('Просмотр анкеты. Ответы остаются на этой странице до выхода из раздела.'),steps,area);paint()
}
function deliverables(host,r){
 const docs=r.blocks.filter(b=>b.fromFile||b.sections||b.contents||b.skill||b.file&&!b.pages);
 if(!docs.length)return;
 const grid=wrap('outputs'),sheet=wrap('nested');host.append(node('h3','','Готовые материалы'),grid,sheet);
 for(const d of docs){
  const button=btn('',()=>{for(const t of grid.children)t.setAttribute('aria-pressed',String(t===button));sheet.replaceChildren(node('h3','',d.title));content(sheet,d,r);sheet.scrollIntoView?.({block:'start'})});
  button.append(small(d.quiz?'Практикум':d.skill?'Скилл · MD':d.file?.name.split('.').at(-1).toUpperCase()||d.group),node('strong','',d.title));grid.append(button)
 }
}

function room(r){
 document.body.classList.remove('project-open');
 const profile=r.type==='profile',project=r.type==='projects',owner=clients.find(c=>c.id===r.client),el=wrap('page'),navbox=wrap('contents'),article=wrap('paper'),panel=wrap('spread',navbox,article);
 const groups=[...new Set(r.blocks.map(b=>b.group||'Заметки'))],key=state.chapter||'';
 const route=k=>entry(r,k),gkey=g=>'rd-'+groups.indexOf(g);
 const crumbs=project?[['Проекты',()=>go('projects')],...(owner?[[owner.title,()=>go('projects',owner.id)]]:[]),[r.title]]:[[labels[r.type],()=>go(r.type)]];
 const controls=[btn('Редактировать',()=>recordForm(r,r.type)),btn('Добавить запись',()=>blockForm(r)),btn(project?'Рабочий стол':'Все записи',()=>project?route('classic'):go(r.type,null,null,'classic'))];
 head(r.title,r.notes,controls,crumbs);if(project&&typeof recordStatus==='function')el.append(wrap('tools',small('Статус проекта'),recordStatus(r)));
 const jump=node('select','rd-picker');jump.setAttribute('aria-label','Оглавление');
 const nav=(t,k,amount='')=>{
  const b=btn(t,()=>route(k)),active=key===k;b.setAttribute('aria-pressed',String(active));
  if(amount)b.append(small(String(amount)));navbox.append(b);
  const opt=node('option','',t);opt.value=k;opt.selected=active;jump.append(opt)
 };
 jump.onchange=()=>route(jump.value);
 navbox.append(small('СОДЕРЖАНИЕ'));nav('Обзор','');
 const follow=r.id==='sk-files'?['Резюме','Прайсы','Исходники','Документы проектов','Навыки','Личные документы','Картинки']:r.id==='sk-me'?['Знакомство','Мой мир','Чтение','Семья','Личное','Распаковка · 14 глав','Резюме и работа','Прайсы']:[];
 const menuGroups=[...new Set([...follow.filter(g=>groups.includes(g)),...groups])];
 for(const g of menuGroups)if(!['Обзор','Главное'].includes(g))nav(g==='Навыки'?'Навыки · скиллы':g,gkey(g),r.blocks.filter(b=>(b.group||'Заметки')===g).length);
 if(r.privateDiary)nav('Личный дневник','diary');if(r.privateArchive)nav('Другие переписки','personal');if(r.id!=='sk-cases')nav('Файлы из ZIP','zip');
 if(!['sk-files','sk-cases'].includes(r.id))nav(r.id==='sk-design'?'Чаты о дизайне':'Переписки','dialogs');
 if(project){nav('Задачи','tasks');nav('Доска','board')}
 const tools=wrap('tools'),q=query('Искать в материалах',value=>draw(value));tools.append(q);
 el.append(tools,jump,panel);root.append(el);
 function draw(v){
  article.replaceChildren();
  const list=wrap('nested'),searching=!!v.trim();
  tools.hidden=['zip','dialogs','diary','personal'].includes(key)||r.id==='sk-design'&&!key;if(key==='zip'){fileRoom(article,r);return}
  if(!searching&&key==='dialogs'){showChats(article,r);return}
  if(!searching&&key==='personal'&&r.privateArchive){article.append(node('h2','','Другие переписки'),small('Записи вне общего поиска. Реквизиты в библиотеку не переносились.'),list);for(const a of r.privateArchive)list.append(conversation(a));sourceChooser(article);return}
  if(!searching&&key==='diary'&&r.privateDiary){
   article.append(node('h2','','Личный дневник'),node('p','','Записи из прошлых разговоров. Только для личного просмотра.'),list);
   for(const a of r.privateDiary)list.append(fold(a.title+' · '+a.d,h=>{const sub=wrap('nested');h.append(node('p','',a.text),btn('Вложения',async()=>{const chat=(await catalog()).find(x=>x.id===a.id);if(chat)fileRoom(sub,null,chat)}),btn('Сообщения из ZIP',()=>transcript(sub,{id:a.id,i:a.i})),link('Источник','https://chatgpt.com/c/'+a.id),sub)}));
   sourceChooser(article);return
  }
  const chosen=groups.find(g=>gkey(g)===key);
  const blocks=r.blocks.filter(x=>{const b=resolve(x);return searching?matches([x.group,b.title,b.notes,b.sections?.flat().join(' '),b.pages?.map(p=>p.text).join(' '),b.file?.name].join(' '),v):chosen?(x.group||'Заметки')===chosen:true});
  const first=r.blocks[0];
  if(!searching&&!chosen&&first){
   if(r.routes?.length)routeMap(article,r);
   else if(project&&r.blocks.length===1)article.append(node('h2','',first.title),node('p','',first.notes));
   else if(['sk-files','sk-solution','sk-design','sk-study'].includes(r.id)){article.append(node('h2','',first.title),node('p','',first.notes))}
   else {article.append(small(profile?'ПРОФИЛЬ':'ГЛАВНОЕ'),node('h2','',first.title));content(article,first,r)}
   if(r.id==='sk-solution'){for(const b of r.blocks.filter(x=>x.solution))article.append(fold(b.title,h=>content(h,b,r)));} 
   if(r.id==='sk-study'){for(const b of r.blocks.slice(1))article.append(fold(b.title,h=>content(h,b,r),true));return}
   if(project)deliverables(article,r);
   if(r.type==='profile'&&r.id!=='sk-me'){const reading=r.blocks.filter(b=>b.group==='Чтение');if(reading.length&&shelf(article,reading,r)){materialIndex(article,r);return}}
   if(r.id==='sk-design'){const log=wrap('nested');article.append(log);showChats(log,r);return}
   if(r.id==='sk-cases'){
    const metrics=wrap('stats');for(const [name,value] of r.metrics||[])metrics.append(wrap('number',node('strong','',value),small(name)));article.prepend(metrics);
    const tiles=wrap('outputs'),sheet=wrap('nested');article.append(tiles,sheet);
    for(const b of r.blocks.slice(1)){
     const card=btn('',()=>{for(const el of tiles.children)el.setAttribute('aria-pressed',String(el===card));sheet.replaceChildren(node('h3','',b.title));content(sheet,b,r);sheet.scrollIntoView?.({block:'nearest'})});
     card.append(small(b.notes.match(/\d+,\d+%/)?.[0]||b.group),node('strong','',b.title));tiles.append(card)
    }return
   }
   const menu=wrap('overview');
   for(const g of menuGroups){
    const rows=r.blocks.filter(b=>b!==first&&(b.group||'Заметки')===g);
    if(!rows.length)continue;
    const label=['Обзор','Главное'].includes(g)?'Подробности':g;
    const b=btn(label,()=>route(gkey(g)));b.append(small(g==='Прайсы'?'Общий · Для экспертов · Для Ани':rows.slice(0,3).map(x=>x.title).join(' · ').slice(0,118)));menu.append(b)
   }
   article.append(menu);if(r.id!=='sk-files')article.append(wrap('tools',btn('Переписки',()=>route('dialogs')),btn('Файлы из ZIP',()=>route('zip'))));else article.append(btn('Все вложения из ZIP',()=>route('zip')));
   if(r.privateDiary)article.append(btn('Здоровье · личный дневник',()=>route('diary')));
   if(project||r.id==='sk-solution')materialIndex(article,r);
   if(r.related?.length){const links=wrap('tools');for(const id of r.related){const t=current(id);if(t)links.append(btn('↗ '+t.title,()=>entry(t)))}article.append(links)}
   return
  }
  article.append(node('h2','',searching?'Найдено · '+blocks.length:chosen||'Материалы'));
  if(!blocks.length){article.append(node('p','','Попробуй другую формулировку.'));return}
  if(!searching&&chosen==='Прайсы'&&priceView(article,blocks))return;
  if(!searching&&chosen==='Чтение'&&shelf(article,blocks,r))return;
  const actions=wrap('tools');
  if(blocks.length>1)for(const [txt,open] of [['Развернуть всё',true],['Свернуть всё',false]])actions.append(btn(txt,()=>{for(const d of list.children)d.open=open}));
  article.append(actions,list);
  for(const [i,b] of blocks.entries()){
   const item=resolve(b),pref=b.ref?current(b.ref[0])?.title:'';
   const d=fold(item.title,h=>content(h,b,r),i===0&&(blocks.length<=10||!!item.file));
   if(pref||item.file){const count=item.sections?.length||item.contents?.length;d.children[0].append(small([pref,item.file?.name?.split('.').pop().toUpperCase(),count?'Разделов · '+count:''].filter(Boolean).join('  ·  ')))}
   list.append(d)
  }
 }
 draw(['zip','dialogs','diary','personal'].includes(key)||r.id==='sk-design'&&!key?'':state.query||'')
}

const sectionsById={education:'sk-study',profile:'sk-me',cases:'sk-cases',solutions:'sk-solution','important-files':'sk-files',inbox:'sk-design'};
projectList=function(){return list().some(enabled)?directory(null):oldList()};
clientPage=function(c){return list().some(enabled)?directory(c):oldClient(c)};
generic=function(){
 const r=current(sectionsById[state.section]);if(r&&!state.chapter)return room(r);
 oldGeneric();if(r)root.prepend(btn('Вернуться к материалам',()=>entry(r)))
};
detail=function(r){
 if(!enabled(r))return oldDetail(r);
 if(!state.chapter||state.chapter.startsWith('rd-')||['diary','dialogs','zip','personal'].includes(state.chapter))return room(r);
 oldDetail(r);root.prepend(btn('← Вернуться к материалам',()=>entry(r)))
};
const oldSearch=globalSearch;
globalSearch=function(initial=''){
 oldSearch(initial);
 const input=formBody.querySelector('input'),dest=formBody.querySelector('.pv-list');
 if(!input||!dest)return;
 const find=()=>{
  dest.querySelectorAll('.rd-hit').forEach(b=>b.remove());
  const q=input.value.trim();if(!q)return;
  let count=0;
  for(const r of records.filter(enabled)){
   for(const b of r.blocks||[]){
    if(b.ref||!matches([r.title,b.group,b.title,b.notes,b.sections?.flat().join(' '),b.pages?.map(x=>x.text).join(' ')].join(' '),q))continue;
    const hit=btn(r.title+' · '+b.title,()=>{
     close();const groups=[...new Set(r.blocks.map(x=>x.group||'Заметки'))];entry(r,'rd-'+groups.indexOf(b.group||'Заметки'));
     const d=root.querySelectorAll('.rd-paper > .rd-nested > details')[r.blocks.filter(x=>x.group===b.group).indexOf(b)];
     if(d){d.open=true;d.scrollIntoView({block:'center'})}
    });hit.classList.add('rd-hit');dest.prepend(hit);
    if(++count>=12)return
   }
  }
 };
 input.addEventListener('input',find);find()
};
if(dataState==='ready')render()
})();