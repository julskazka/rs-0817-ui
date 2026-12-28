'use strict';
const library=(()=>{
 const sourceCache=new WeakMap();
 function classify(r,x){
   if(!r?.space)return null;
   const b=desk.books?.[r.id];if(!b?.owners)return null;
   let info=sourceCache.get(r);
   if(!info||info.b!==b||info.length!==r.space.materials.length){
    const groups=new Map(),others=new Map(),urls=new Map();
    for(const t of r.space.materials){
     if(t.url&&!t.archived)urls.set(t.url,t);
     if(b.owners[t.id]!=null)groups.set(t.id,b.owners[t.id])
    }
    for(const t of r.space.sources||[]){const z=urls.get(t.url);if(z)others.set(t,z)}
    info={b,groups,others,length:r.space.materials.length};sourceCache.set(r,info)
   }
   const related=info.others.get(x),i=info.groups.get(related?.id||x.id);
   return {related,i,section:b.sections[i]}
 }
 const get=id=>records.find(x=>!x.archived&&x.id===id);
 const route=(r,chapter='')=>go(r.type,r.client||null,r.id,chapter);
 const make=(label,run,css='')=>{const a=node('button','lb-button '+css,label);a.type='button';a.onclick=run;return a};
 const stack=(cls,...kids)=>{const e=node('div','lb-'+cls);e.append(...kids);return e};
 const title=t=>node('h2','lb-title',t);
 const file=(t,url)=>atlas.file({url},t);
 const split=s=>s.split('/blob/main/')[1]?.split('/').map(decodeURIComponent).join('/');
 const fold=(t,...kids)=>{const e=node('details','lb-fold');e.append(node('summary','',t),...kids);return e};
 const tiles=(labels,active,run)=>{
   const bar=node('nav','lb-tabs');bar.setAttribute('aria-label','Выбрать тему');
   labels.forEach((t,i)=>{const a=make(t,()=>run(i));if(i===active)a.setAttribute('aria-current','page');bar.append(a)});
   return bar
 };
 function pick(t,note,run){
   const e=make('',run,'lb-pick');e.append(stack('copy',node('strong','',t),node('small','',note)),icon('arrow'));return e
 }
 function attachments(rows,images=false){
   const list=stack(images?'gallery':'files');
   for(const [name,url] of rows||[]){
     const a=file(name.replace(/ · только в ChatGPT$/i,''),url);list.append(a);
     if(!images){a.append(icon('arrow'));continue}
     const path=split(url);if(!path)continue;
     const frame=stack('frame');a.prepend(frame);a.classList.add('lb-picture');
     const fetchPicture=async()=>{
      if(!a.isConnected)return;
      try{
       const data=await window.SkazkaSync.readAsset(path);if(!a.isConnected)return;
       const src=URL.createObjectURL(new Blob([data])),img=node('img');img.alt=name;img.decoding='async';
       img.onload=()=>URL.revokeObjectURL(src);img.onerror=()=>{URL.revokeObjectURL(src);frame.remove()};
       img.src=src;frame.replaceChildren(img)
      }catch{frame.remove()}
     };
     if(window.IntersectionObserver){
      const see=new IntersectionObserver(e=>{if(e.some(x=>x.isIntersecting)){see.disconnect();fetchPicture()}},{rootMargin:'150px'});
      see.observe(frame);observers.push(see);
     }else setTimeout(fetchPicture,0)
   }
   return list
 }
 let observers=[];
 function clear(){for(const o of observers)o.disconnect();observers=[]}
 const card=(t,desc)=>stack('card',title(t),node('p','',desc));
 function colors(section,palettes){
   const status=node('p','lb-status');status.setAttribute('role','status');
   for(const [label,desc,values,words] of palettes){
     const el=card(label,desc),grid=stack('colors');
     values.split(' ').forEach((c,i)=>{
      const word=words.split('|')[i],hex='#'+c;
      const b=make('',async()=>{
       try{await navigator.clipboard.writeText(hex);status.textContent='Скопировано '+hex}
       catch{const text=window.getSelection(),range=document.createRange();range.selectNodeContents(b.lastChild);text.removeAllRanges();text.addRange(range);status.textContent='Код выделен. Скопируй его в буфер обмена.'}
      },'lb-swatch');
      const sw=node('span');sw.style.backgroundColor=hex;
      b.setAttribute('aria-label','Скопировать '+word+' '+hex);
      b.append(sw,node('small','',word),node('code','',hex));grid.append(b)
     });el.append(grid);section.append(el)
   }
   section.append(status)
 }
 function design(key,tab=0,r=null){
   const d=desk.design[key],section=d.tabs[tab]||d.tabs[0],names=Object.keys(desk.design);
   if(!d.tabs[tab])tab=0;
   const change=(k,i)=>{
    const index=r?desk.revisionNotes?.designKeys?.[r.id+'/'+k]:null;
    if(index!=null)return route(r,'shelf-'+index+(i?'-art-'+i:''));
    go('important-files',null,null,k+(i?'-'+i:''))
   };
   const crumbs=[['Важные файлы',()=>go('important-files')],['Дизайн']];
   if(r)crumbs.unshift([titleFor(r),()=>route(r)]);
   head(d.title,'',[],crumbs);
   const view=stack('design'),nav=tiles(names.map(k=>desk.design[k].title),names.indexOf(key),i=>change(names[i],0));
   nav.classList.add('lb-switch');nav.setAttribute('aria-label','Разделы дизайна');
   const body=stack('art');
   view.append(nav,tiles(d.tabs.map(x=>x.title),tab,i=>change(key,i)),body);
   if(section.palettes)colors(body,section.palettes);
   else{
    const text=card(section.title,section.text);body.append(text);
    if(tab===0)text.insertBefore(node('p','lb-desc',d.intro),text.children[1]);
    if(section.rows)for(const [name,note] of section.rows)text.append(stack('rule',node('strong','',name),node('p','',note)));
    if(section.files)text.append(attachments(section.files));
    if(section.formats)text.append(fold('Дополнительный формат',attachments(section.formats)));
    if(section.refs)text.append(fold('Для восстановления',attachments(section.refs)));
    if(section.images)body.append(attachments(section.images,true))
   }
   if(r&&desk.revisionNotes){
    const i=desk.revisionNotes.designKeys[r.id+'/'+key];
    if(i!=null){const route=desk.revisionNotes.topics[r.id+'/'+i];
     const source=stack('designSource');folio.cite(r,i,source);
     if(route&&tab===0)source.prepend(node('p','rv-copy',route[1]));
     if(source.children.length)view.append(source)
    }
   }
   root.append(view)
 }
 function where(r,key){
   if(!desk.design)return;
   if(!r&&state.section==='important-files'){
    for(const id of Object.keys(desk.design))if(key===id||key.startsWith(id+'-'))return [id,Number(key.slice(id.length+1))||0]
   }
   if(!r||r.archived)return;
   const book=desk.books?.[r.id],i=key.match(/^shelf-(\d+)/)?.[1]??book?.readingMap?.[key],s=book?.sections?.[i];
   if(s?.special)return [s.special,Number(key.match(/-art-(\d+)/)?.[1]||(s.special==='inky-fox'&&key.endsWith('-row-1')?'1':'0')),r]
 }
 function tabWords(s){
   const labels=[...s.images||[],...s.files||[],...s.formats||[],...s.refs||[]].map(x=>x[0]);
   return [s.title,s.search,s.text,labels,s.palettes?.flat(),s.rows?.flat()].join(' ')
 }
 function matchesTab(s,d,t){
   const title=s.title+' '+s.search+' '+[...s.images||[],...s.files||[]].map(x=>x[0]).join(' ');
   return hasTerms(title+' '+d.title,t)&&t.some(w=>hasTerms(title,[w])&&!['инки','inky','fox','дизайн','стиль','фокс'].includes(w))
 }
 function designSearch(t,add){
   for(const [id,d] of Object.entries(desk.design||{})){
    const open=i=>go('important-files',null,null,id+(i?'-'+i:''));
    add(d.title,'Важные файлы',d.aliases,()=>open(0),hasTerms(d.title+' '+d.aliases,t)?95:20);
    d.tabs.forEach((s,i)=>{
     add(s.title,d.title,tabWords(s),()=>open(i),matchesTab(s,d,t)&&t.some(w=>w.length>=4)?125:6)
    })
   }
 }
 function groupProfile(r,body){
  const notes=(r.notes||'').split(/\n\n+/),groups=desk.profileTopics?.[r.id];if(!groups)return false;
  const used=new Set(groups.flatMap(g=>g[1]));
  if(desk.partStarts?.[r.id]?.some((start,n)=>!notes[n]?.startsWith(start))||notes.length!==used.size||notes.some((v,i)=>!used.has(i)))return false;
  const display=stack('sub'),host=stack('parts');let bar;
  const draw=i=>{
   const [name,parts]=groups[i];host.replaceChildren();
   [...bar.children].forEach((a,j)=>{if(i===j)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current')});
   for(const n of parts){const [h,...p]=notes[n].split('\n');if(p.length)host.append(fold(h,node('p','pf-note',p.join('\n'))));else host.append(node('p','pf-note',h))}
   host.querySelectorAll('details').forEach(e=>e.open=true)
  };
  bar=tiles(groups.map(x=>x[0]),0,i=>route(r,'part-'+i));
  const pos=Number(state.chapter.match(/^part-(\d+)$/)?.[1]||0);draw(groups[pos]?pos:0);
  display.append(bar,host);body.append(display);return true
 }
 function links(r,body){
   const indices=desk.primaryLinks?.[r.id];if(!indices||!r.links)return;
   const main=[],old=[];
   for(const [i,x] of r.links.entries()){
    const label=r.id===desk.diary&&i===9?'Личный сборник 2027':r.id.endsWith('-stories')&&i>0&&i<=6?'Страница '+i:x.title;
    (desk.linkNames?.[r.id]?.includes(x.title)?main:old).push([label,x.url])
   }
   if(main.length)body.prepend(attachments(main,r.id.endsWith('-stories')));
   if(old.length)body.append(fold('Оригиналы и другие версии · '+old.length,attachments(old)));
   return true
 }
 function toolsPage(r,body){
  const list=r.details.tools,schools=state.chapter==='lessons',index=stack('toollist'),search= node('input','pv-search');
  search.type='search';search.placeholder='Что нужно сделать?';search.setAttribute('aria-label','Поиск по инструментам');
  const build=()=>{
   index.replaceChildren();const terms=searchTerms(search.value);
   for(const [name,nums] of desk.toolGroups){
    const group=stack('toolgroup');
    const found=nums.map(n=>list[n]).filter(t=>t&&hasTerms([name,t.title,t.notes,t.name].join(' '),terms));
    if(!found.length)continue;
    group.append(title(name));
    for(const t of found){
     const el=stack('tool',node('strong','',t.title),node('p','',t.notes));
     const instruction=(r.links||[]).find(x=>x.name===t.name);
     el.append(file(t.name==='skazka-app-studio'?'Как восстановить пакет':'Открыть пакет',t.url));
     if(instruction)el.append(file('Инструкция',instruction.url));group.append(el)
    }
    if(name==='Предыдущая версия')index.append(fold(name,...[...group.children].slice(1)));else index.append(group)
   }
   const more=(r.links||[]).filter(x=>!x.url.includes('lesson')&&!x.url.includes('/g/')&&!x.url.endsWith('/personal-tools.md')&&hasTerms(x.title,terms));
   for(const entry of more){
    const group=stack('toolgroup',title(entry.title.split(' · ')[0]),file(entry.title.endsWith('ZIP')?'Открыть комплект':entry.title,entry.url));if(entry.url.endsWith('/launch-architect.zip')&&desk.fieldbook?.toolNote)group.querySelector('h2').after(node('p','lb-hint',desk.fieldbook.toolNote));
    index.append(group)
   }
   const raw=r.links?.find(x=>x.url.endsWith('/personal-tools.md'));
   if(raw&&!search.value)index.append(fold('Опись инструментов',file('Открыть опись',raw.url)));
   if(!index.children.length)index.append(empty('Совпадений нет'))
  };
  const saved=body.querySelector('.pv-stack');
  const tabs=tiles(['Рабочие инструменты','Конспекты уроков'],schools?1:0,i=>route(r,i?'lessons':''));
  body.replaceChildren(tabs);
  if(schools){
   const note=card('Конспекты уроков','Здесь можно открыть GPT для разбора урока или прочитать сохранённую инструкцию.');
   for(const x of r.links||[])if(x.url.includes('/g/'))note.append(file(x.title,x.url));
   body.append(note);if(saved)body.append(saved)
  }else{
   const t=list.find(t=>'tool-'+t.name===state.chapter);
   search.value=state.chapter==='tool-launch'?'Архитектор запусков':t?.title||'';body.append(search,index);search.oninput=build;build();
   if(t)index.querySelectorAll('details').forEach(x=>x.open=true)
  }
  body.append(fold('Исходное описание',node('p','pf-note',r.notes)))
 }
 function support(type){
   if(!['inbox','archive'].includes(type))return false;
   const archive=type==='archive',items=records.filter(x=>archive?x.archived:!x.archived&&x.type==='inbox');
   const files=get('chatgpt-library');
   head(labels[type],'',archive?[]:[button('Добавить',()=>recordForm(null,'inbox'),{primary:true,icon:'plus'})]);
   const holder=stack('space'),input=searchBar(draw);
   input.placeholder=archive?'Найти проект или версию':'Найти папку или материал';input.setAttribute('aria-label',input.placeholder);
   root.append(input,holder);
   function draw(){
    const ts=searchTerms(input.value);holder.replaceChildren();
    const matches=items.filter(filter);
    if(matches.length)holder.append(box(title(archive?'Архивные записи':'На разбор'),...matches.map(r=>recordListRow(r,draw))));
    if(!archive&&files&&hasTerms('Карта папок ChatGPT переписки '+files.details.folders.map(x=>x.title).join(' '),ts))holder.append(pick('Карта папок ChatGPT','Связанные записи и папки без загруженных чатов',()=>go('inbox',null,files.id)));
    if(!archive&&!ts.length)folio.report(holder);
    const list=stack('hold'),seen=new Set();let total=0;
    for(const r of records.filter(x=>!x.archived&&x.space)){
     const isLink=x=>x.url?.startsWith('https://chatgpt.com/library')&&!records.some(z=>z.details?.storedFiles?.some(t=>x.url.includes(t.libraryFileId)));
     const rows=[];
     for(const x of r.space.materials||[]){
      if(!hasTerms([titleFor(r),x.title,displayFile(r,x)].join(' '),ts))continue;
      if(archive?(!x.archived&&(currentFiles(r,x)||isLink(x))):(!isLink(x)||x.archived))continue;
      if(seen.has(x.url||x.id))continue;seen.add(x.url||x.id);rows.push(x)
     }
     if(!rows.length)continue;total+=rows.length;
     const g=fold(titleFor(r)+' · '+rows.length);
     const drawRows=()=>{if(g.children.length!==1||!g.open)return;
      for(const x of rows)g.append(archive?pick(displayFile(r,x),'Открыть исходник',()=>window.SkazkaOpenMaterial(r.id,x.id)):file(displayFile(r,x),x.url))};
     g.ontoggle=drawRows;if(ts.length){g.open=true;drawRows()}list.append(g)
    }
    if(total)holder.append(box(title((archive?'Версии и исходники':'Только ссылки на ChatGPT')+' · '+total),node('p','lb-hint',archive?'Старые редакции, технические документы и связанные оригиналы.':'Копии этих материалов пока не найдены в банке. Папки можно сверить с экспортом.'),list));
    if(!holder.children.length)holder.append(empty(ts.length?'Совпадений нет':archive?'Архив пуст':'Входящих пока нет'))
   }
   draw();return true
 }
 return {classify,clear,where,design,designSearch,matchesTab,tabWords,links,groupProfile,toolsPage,support,attachments}
})();
