'use strict';
const collectionBook=(()=>{
 const book=r=>desk.books?.[r.id];
 const keys={m:'materials',s:'sources',c:'custom',t:'topics',i:'ideas',a:'tasks',q:'questions'};
 const get=id=>records.find(x=>x.id===id&&!x.archived);
 const target=(r,k)=>go('projects',r.client||null,r.id,k);
 const jump=(r,i,suffix='')=>target(r,'shelf-'+i+suffix);
 const control=(name,fn)=>{const a=button(name,fn);a.className='bk-link';return a};
 const chapters=r=>book(r)?.sections.map((s,i)=>({label:s.title,key:'shelf-'+i}));
 function clean(v){try{return decodeURIComponent(v)}catch{return v}}
 const label=(r,x)=>clean(displayFile(r,x)).replace(/\.(?:html?|md|txt|docx|png|webp|zip|pdf)$/i,'').replace(/_/g,' ');
 function resolve(r,k){
   if(k==='@demo')return get(desk.priceProject)?.space.materials.find(x=>x.id===guideBook[desk.priceProject]?.route?.files?.[0]&&!x.archived);
   if(k.startsWith('@'))return get(k.slice(1));
   const list=k[0]==='k'?clients.find(c=>c.id===r.client)?.sharedSources:r.space[keys[k[0]]];
   return list?.find(x=>x.id===k.slice(2)&&!x.archived)
 }
 function fold(title,cls=''){
   const d=node('details','bk-fold '+cls);d.append(node('summary','',title));return d
 }
 function split(k){return k?.match(/^shelf-(\d+)(?:-(row|ep|ref)-(\d+))?$/)}
 function entries(r,i){
   const b=book(r),s=b.sections[i],all=[];
   s.rows.forEach(([title,body],j)=>all.push({title,body,end:'-row-'+j}));
   if(i===0)b.episodes?.forEach((x,j)=>all.push({title:x.title,body:[x.description,x.is_free?'бесплатно':'платный',x.product_id,x.purchase_page_id,x.access_page_id].join(' '),end:'-ep-'+j}));
   [...s.open,...s.full].forEach((key,j)=>{
     const x=resolve(r,key);if(!x||key.startsWith('@'))return;
     const unit=b.units?.[b.unitKeys?.[key]];
     all.push({title:label(r,x),body:unit||[x.text,x.notes].join(' '),end:'-ref-'+j,key})
   });
   return all
 }
 function words(r,i){
   const b=book(r),s=b.sections[i];return [s.title,s.summary,s.aliases||'',titleFor(r),clients.find(x=>x.id===r.client)?.title||'',...entries(r,i).flatMap(x=>[x.title,x.body]),...b.solutions.filter(a=>a[0]===i).flat(),...(b.profile?.[0]===i?b.profile:[])].join(' ')
 }
 function matches(r,q){
   if(!book(r)||!q)return [];
   const ts=searchTerms(q);
   return chapters(r).filter((_,i)=>hasTerms(words(r,i),ts))
 }
 function index(r,ctx,add,ts){
   const b=book(r);if(!b)return;
   b.sections.forEach((s,i)=>{
     add(s.title,ctx,[s.aliases,s.summary].join(' ')+' '+(i?'':b.brief+' '+b.next),()=>jump(r,i),26);
     for(const a of entries(r,i)){
       if(a.key&&b.unitKeys?.[a.key]==null)continue;
       add(a.title,s.title+' · '+ctx,a.body,()=>jump(r,i,a.end),a.key?8:17)
     }
   });
   for(const [i,t,v] of b.solutions)add(t,'Банк решений · '+ctx,v,()=>jump(r,i),13);
   if(b.profile)add(b.profile[1],'Мой опыт · '+ctx,b.profile[2],()=>jump(r,b.profile[0]),12)
 }
 function anchor(host,title,url){
   if(!/^https:\/\//.test(url||''))return;
   const a=node('a','bk-link',title);a.href=url;a.target='_blank';a.rel='noopener noreferrer';host.append(a)
 }
 function source(host,r,key,showSource){
   const b=book(r),x=resolve(r,key);
   if(key==='@prices'){host.append(control('Сравнить прайсы и открыть PDF',atlas.goPrices));return}
   if(key==='@cases'){host.append(control('Посмотреть кейсы',()=>go('cases')));return}
   const external=b.urls?.[key.slice(1)];
   if(external){anchor(host,...external);return}
   if(!x)return;
   if(key[0]==='@'&&key!=='@demo'){host.append(control(titleFor(x),()=>go(x.type,x.client||null,x.id)));return}
   const title=key==='@demo'?'Открыть тест-драйв · v6 Review':label(r,x);
   const unit=b.units?.[b.unitKeys?.[key]];
   if(unit){
     const d=fold(title);d.ontoggle=()=>{if(d.open&&d.children.length===1)d.append(window.SkazkaDocument(unit.slice(unit.indexOf('\n')).trim()))};host.append(d);return
   }
   if(key[0]==='m'||key==='@demo'){
     if(!x.url){host.append(control(title,()=>window.SkazkaOpenMaterial(r.id,x.id)));return}
     const a=atlas.file(x,title);
     if(/\.(png|jpe?g|webp)$/i.test(x.url||'')&&x.url.includes('/blob/main/')&&host.classList.contains('bk-front')){
       const box=node('figure','bk-picture');box.append(a);host.append(box);
       const path=decodeURIComponent(x.url.split('/blob/main/')[1]);
       let loading=false;
       const d=host.closest('.bk-chapter');
       function preview(){if(!d?.open||loading||!box.isConnected)return;loading=true;
         window.SkazkaSync.readAsset(path).then(bytes=>{
           if(!box.isConnected)return;
           const image=node('img');image.alt=title;const url=URL.createObjectURL(new Blob([bytes]));
           image.onload=()=>URL.revokeObjectURL(url);image.onerror=()=>{URL.revokeObjectURL(url);image.remove()};image.src=url;a.prepend(image)
         }).catch(()=>{loading=false})
       }
       d?.addEventListener('toggle',preview);setTimeout(preview,0)
     }else host.append(a);
     return
   }
   if(key[0]==='s'){host.append(control(title,()=>showSource(x)));return}
   if('aqi'.includes(key[0])){host.append(control(title+(x.status?' · '+x.status:''),()=>window.openProjectItem(r,keys[key[0]],x)));return}
   if(key[0]==='k'){const d=fold(title);d.append(node('p','',x.text||''));for(const [i,url] of (x.urls||[]).entries())anchor(d,'Открыть документ '+(i+1),url);host.append(d);return}
   host.append(control(title,()=>jumpChapter(r,x.id)))
 }
 function project(r,pane,showSource){
   if(!book(r).work)return legacy(r,pane,showSource);
   const b=book(r),where=split(state.chapter),i=+where[1],s=b.sections[i],section=fold('','bk-chapter');
   const head=section.firstChild;head.append(node('strong','',s.title));section.open=true;
   const body=node('div','bk-body'),front=node('div','bk-front'),cells=node('div','bk-cells'),refs=fold('Подробности и источники','bk-ref'),files=node('div','bk-files');
   section.append(body);body.append(node('p','wk-summary',s.summary),cells,front,refs);refs.append(files);
   const wrap=node('div','bk-page');wrap.append(section);pane.append(wrap);
   const map=new Map();
     const compact=s.rows.length>8;
     s.rows.forEach(([name,txt],j)=>{
       const item=fold(name,'bk-line');item.open=!compact||desk.edition?.time?.includes(r.id+'/'+i);
       item.append(node('p','',txt));cells.append(item);map.set('-row-'+j,item)
     });
     if(i===0&&b.episodes){
       const episodes=fold('Все эфиры · '+b.episodes.length,'bk-ref');cells.append(episodes);
       b.episodes.forEach((e,j)=>{
         const detail=fold(e.order+'. '+e.title+' · '+(e.is_free?'бесплатно':'платный'),'bk-line');
         detail.append(node('p','',e.description));
         const links=node('div','bk-tools');
         anchor(links,'К эфиру',e.access_url);anchor(links,'К покупке',e.purchase_url);detail.append(links);
         for(const [name,value] of [['Товар',e.product_id],['Страница покупки',e.purchase_page_id],['Страница доступа',e.access_page_id]])if(value)detail.append(node('small','bk-code',name+' · '+value));
         episodes.append(detail);map.set('-ep-'+j,detail)
       })
     }
     [...s.open,...s.full].forEach((k,j)=>{
       if(s.inlineOnly?.includes(k))return;
       const host=j<s.open.length?front:files;
       const before=host.children.length;source(host,r,k,showSource);
       if(host.children.length>before)map.set('-ref-'+j,host.lastElementChild)
     });
     for(const [label,id,chapter] of s.jump||[]){const other=get(id);if(other)front.append(control(label+' →',()=>jump(other,chapter)))}
     folio.section(r,i,body,cells,front);leaves.topic(r,i,body,cells,front);revision.topic(r,i,body,cells,front);if(!front.children.length)front.remove();
     if(!files.children.length)refs.remove();
     const history=(s.history||[]).filter(k=>resolve(r,k));if(history.length){
       const old=fold('Версии и служебные файлы · '+history.length,'bk-ref'),archive=node('div','bk-files');
       old.append(archive);old.ontoggle=()=>{if(old.open&&!archive.children.length)for(const k of history)source(archive,r,k,showSource)};body.append(old)
     }

   if(where[2]){
    const el=map.get('-'+where[2]+'-'+where[3]);if(el)setTimeout(()=>{if(el.isConnected)atlas.reveal(el)},0)
   }
 }
 function legacy(r,pane,showSource){
   const b=book(r),client=clients.find(c=>c.id===r.client),page=node('div','bk-page'),intro=node('header','bk-intro'),lead=node('div','bk-lead'),focus=node('aside','bk-focus');
   const pending=r.space.tasks.filter(t=>!t.archived&&!['Готово','Отложено'].includes(t.status));
   lead.append(node('small','bk-brow',client?.title||'Мои проекты'),node('h1','',titleFor(r)),node('p','',b.brief));
   focus.append(node('small','bk-brow','Следующий шаг'),node('p','',b.next));
   const tools=node('div','bk-tools');tools.append(control('В работе и в плане · '+pending.length,()=>target(r,'tasks')),control('Доска →',()=>target(r,'board')));
   focus.append(tools);intro.append(lead,focus);
   const toolsRow=node('div','bk-search'),q=node('input','pv-search'),stack=node('div','bk-stack'),hits=node('div','bk-list');
   q.placeholder='Найти решение, сумму или материал';q.type='search';q.setAttribute('aria-label',q.placeholder);
   const status=node('span','bk-count');status.setAttribute('aria-live','polite');
   toolsRow.append(q,status);page.append(intro,toolsRow,hits,stack);pane.append(page);
   const panels=[],lookups=[],where=split(state.chapter);
   let selected;
   function reveal(i,end){
     const d=panels[i];d.open=true;
     const el=lookups[i].get(end)||d;atlas.reveal(el)
   }
   b.sections.forEach((s,i)=>{
     const section=fold('','bk-chapter'),head=section.firstChild,info=node('span','bk-caption');
     info.append(node('strong','',s.title),node('span','',s.summary));
     head.append(node('span','bk-no',String(i+1).padStart(2,'0')),info);
     const body=node('div','bk-body'),front=node('div','bk-front'),cells=node('div','bk-cells'),refs=fold('Подробности и источники','bk-ref'),files=node('div','bk-files');
     stack.append(section);section.append(body);body.append(cells,front,refs);refs.append(files);
     panels.push(section);const map=new Map();lookups.push(map);
     const current=where&&+where[1]===i;
     section.open=current||!where&&b.sections.length===1;
     const compact=s.rows.length>8;
     s.rows.forEach(([name,txt],j)=>{
       const item=fold(name,'bk-line');item.open=!compact||desk.edition?.time?.includes(r.id+'/'+i);
       item.append(node('p','',txt));cells.append(item);map.set('-row-'+j,item)
     });
     if(i===0&&b.episodes){
       const episodes=fold('Все эфиры · '+b.episodes.length,'bk-ref');cells.append(episodes);
       b.episodes.forEach((e,j)=>{
         const detail=fold(e.order+'. '+e.title+' · '+(e.is_free?'бесплатно':'платный'),'bk-line');
         detail.append(node('p','',e.description));
         const links=node('div','bk-tools');
         anchor(links,'К эфиру',e.access_url);anchor(links,'К покупке',e.purchase_url);detail.append(links);
         for(const [name,value] of [['Товар',e.product_id],['Страница покупки',e.purchase_page_id],['Страница доступа',e.access_page_id]])if(value)detail.append(node('small','bk-code',name+' · '+value));
         episodes.append(detail);map.set('-ep-'+j,detail)
       })
     }
     [...s.open,...s.full].forEach((k,j)=>{
       const host=j<s.open.length?front:files;
       const before=host.children.length;source(host,r,k,showSource);
       if(host.children.length>before)map.set('-ref-'+j,host.lastElementChild)
     });
     folio.section(r,i,body,cells,front);leaves.topic(r,i,body,cells,front);revision.topic(r,i,body,cells,front);if(!front.children.length)front.remove();
     if(!files.children.length)refs.remove();
     const history=(s.history||[]).filter(k=>resolve(r,k));if(history.length){
       const old=fold('Версии и служебные файлы · '+history.length,'bk-ref'),archive=node('div','bk-files');
       old.append(archive);old.ontoggle=()=>{if(old.open&&!archive.children.length)for(const k of history)source(archive,r,k,showSource)};body.append(old)
     }
     if(current)selected=()=>reveal(i,where[2]?'-'+where[2]+'-'+where[3]:'');
   });
   const footer=node('div','bk-tools bk-footer');
   footer.append(control('Паспорт и настройки',()=>target(r,'@classic')),control('Все материалы',()=>target(r,'materials')),control('История проекта',()=>target(r,'history')));
   page.append(footer);
   const searchIndex=b.sections.map((s,i)=>entries(r,i));
   function draw(){
     hits.replaceChildren();const ts=searchTerms(q.value);stack.hidden=!!ts.length;
     if(!ts.length){status.textContent='Разделов · '+panels.length;return}
     let count=0;
     function hit(i,title,context,end){
       const a=control(title,()=>{q.value='';draw();reveal(i,end)});
       a.append(node('small','',context));hits.append(a);count++
     }
     const order=b.sections.map((s,i)=>i).sort((a,bx)=>Number(normalizeQuery(b.sections[bx].title)===normalizeQuery(q.value))-Number(normalizeQuery(b.sections[a].title)===normalizeQuery(q.value)));
     order.forEach(i=>{
       const s=b.sections[i],top=s.title+' '+s.summary;
       if(hasTerms(top,ts))hit(i,s.title,s.summary,'');
       for(const entry of searchIndex[i])if(hasTerms(entry.title+' '+entry.body,ts)||!hasTerms(top,ts)&&hasTerms(top+' '+entry.title+' '+entry.body,ts))hit(i,entry.title,s.title,entry.end);
       for(const [n,title,value] of [...b.solutions,...(b.profile?[b.profile]:[])])if(n===i&&hasTerms(title+' '+value,ts))hit(i,title,s.title,'')
     });
     for(const [kind,name] of [['tasks','Задача'],['questions','Вопрос'],['ideas','Идея']])for(const x of r.space[kind]||[])if(!x.archived&&hasTerms([x.title,x.notes,x.owner].join(' '),ts)){
       const a=control(x.title,()=>window.openProjectItem(r,kind,x));a.append(node('small','',name+' · '+(x.status||titleFor(r))));hits.append(a);count++
     }
     if(!count)hits.append(node('p','','Совпадений в разделах нет. Можно проверить другие проекты и архив.'),control('Искать по всей «Сказке»',()=>globalSearch(q.value)));
     status.textContent='Найдено · '+count
   }
   q.oninput=draw;draw();
   if(selected)setTimeout(()=>{if(page.isConnected)selected()},0)
 }
 function client(c){
   const all=records.filter(r=>r.type==='projects'&&r.client===c.id&&!r.archived);
   if(!all.some(book))return false;
   head(c.title,'',[button('Редактировать',()=>clientForm(c)),button('Создать проект',()=>recordForm(null,'projects',c.id),{primary:true})],[['Проекты',()=>go('projects')],[c.title]]);
   const host=node('div','bk-page');root.append(host);
   for(const r of all){
     const b=book(r),card=node('section','bk-card'),line=node('div','bk-tools');
     const heading=control(titleFor(r)+' →',()=>target(r,''));heading.classList.add('bk-title');
     card.append(heading,node('p','',b?.brief||r.notes||''));
     if(b){
       const next=node('p','bk-next');next.append(node('b','','Дальше · '),node('span','',b.next));card.append(next);
       b.sections.forEach((s,i)=>line.append(control(s.title,()=>jump(r,i))));
       card.append(line)
     }
     host.append(card)
   }
   if(c.notes||c.sharedSources?.length){
     const shared=fold('Общие договорённости и документы','bk-card');
     if(c.notes)shared.append(node('p','',c.notes));
     for(const x of c.sharedSources||[])source(shared,all.find(book),'k:'+x.id);
     host.append(shared)
   }
   return true
 }
 function cross(type,host,query=''){
   const profile=type==='profile',ts=searchTerms(query),items=[];
   for(const r of records){
     if(r.archived||!book(r))continue;
     const b=book(r),list=profile?(b.profile?[b.profile]:[]):b.solutions;
     for(const [position,[i,t,desc]] of list.entries()){
       const section=b.sections[i]?.title,who=clients.find(c=>c.id===r.client)?.title||'';
       const group=profile?'':Object.keys(desk.solutionGroups||{}).find(k=>desk.solutionGroups[k].includes(r.id+':'+position))||'Другие решения';
       if(!hasTerms([t,desc,titleFor(r),section,who,group].join(' '),ts))continue;
       const item=fold(t,'bk-line');
       item.dataset.group=group;
       item.open=!!ts.length||(!profile&&!desk.solutionGroups);
       item.append(node('p','',desc),control(titleFor(r)+' · '+section+' →',()=>jump(r,i)));items.push(item)
     }
   }
   if(!profile)revision.solutions(host,ts);
   if(!items.length)return;
   const groups=desk.solutionGroups;
   if(!profile&&groups){
    for(const title of [...Object.keys(groups),'Другие решения']){
     const subset=items.filter(item=>item.dataset.group===title);
     if(!subset.length)continue;
     const part=fold(title+' · '+subset.length,'bk-cross wk-solution');
     part.open=true;part.append(...subset);host.append(part)
    }
    return
   }
   const panel=fold((profile?'Мой опыт в проектах':'Решения из проектов')+' · '+items.length,'bk-cross');
   panel.open=!!ts.length||!profile;
   panel.append(...items);host.append(panel)
 }
 return {project,client,chapters,matches,words,cross,index,entries,resolve,source}
})();
