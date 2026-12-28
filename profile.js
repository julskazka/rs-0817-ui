'use strict';
(()=>{
 const oldList=generic,oldDetail=detail,oldSearch=globalSearch;
 const norm=s=>String(s||'').toLowerCase().replace(/ё/g,'е').replace(/[^\p{L}\p{N}]+/gu,' ').trim();
 const match=(s,q)=>norm(q).split(' ').every(w=>norm(s).includes(w));
 const statuses=['Читаю','Хочу прочитать','Отложено','Прочитано'];
 const booksOf=r=>r.details?.books;
 const hasReview=b=>b.note?.trim()&&b.noteKind!=='progress';
 const textOf=b=>[b.title,b.aliases,b.author,b.heroes,b.tags,b.note,b.status].join(' ');
 const row=(...els)=>{let n=node('div','pf-line');n.append(...els);return n};
 const input=(label,value,fn)=>{let s=node('input','pf-find');s.type='search';s.placeholder=label;s.setAttribute('aria-label',label);s.value=value;s.oninput=()=>fn(s.value);return s};
 const choice=(label,items,value,fn)=>{let s=node('select','pf-choice');s.setAttribute('aria-label',label);for(let x of items)s.add(new Option(x,x));s.value=value;s.onchange=()=>fn(s.value);return s};
 const initial=new URLSearchParams(location.search);
 let q='',tab='Все',sort='По полкам',reviews=false,compact=false,focusId=initial.get('book'),profileQuery='',folder='',profileStatus='';
 function openBook(r,b){focusId=b?.id;if(b)nextBook=b;go('profile',null,r.id,b?'book-'+b.id:'')}
 window.SkazkaSelectBook=openBook;
 function bookEditor(r,b){
  const list=booksOf(r);
  editForm(b?'Редактировать книгу':'Добавить книгу',[
    field('title','Название',b?.title,false,true),field('author','Автор',b?.author),
    {name:'status',label:'Полка',value:b?.status||statuses[1],options:statuses.map(t=>[t,t])},
    field('aliases','Другие названия и написания',b?.aliases),field('heroes','Герои',b?.heroes),
    field('tags','Темы через запятую',b?.tags),field('note','Мои впечатления',b?.note,true),
    field('spoiler','Спойлер (будет скрыт)',b?.spoiler,true)
  ],values=>{
   const v=b||{id:uid(),source:'Личная запись'};
   if(values.note!==v.note)delete v.noteKind;Object.assign(v,values);if(!b)list.unshift(v);
   focusId=v.id;tab='Все';q='';reviews=false;compact=false;
  });
  const title=formBody.querySelector('[name=title]');
  title.oninput=()=>title.setCustomValidity('');
  title.form.addEventListener('submit',e=>{
    const name=norm(title.value);
    if(!name||list.some(x=>x!==b&&[x.title,...(x.aliases||'').split(',')].some(t=>norm(t)===name))){
      e.preventDefault();e.stopImmediatePropagation();title.setCustomValidity(name?'Такое название уже есть в дневнике':'Укажите название');title.reportValidity()
    }
  },true)
 }
 function ribbon(label,cls=''){
   return node('div','dk-overline '+cls,label)
 }
 function anchorBar(entries){
   const bar=node('nav','dk-anchor');bar.setAttribute('aria-label','Перейти по странице');
   for(const [label,el] of entries){const btn=button(label,()=>{atlas.reveal(el);if(el.closest('.dk-page')){state.chapter=['partner','work','ability','full','resources'][entries.findIndex(pair=>pair[1]===el)];updateAddress(true)}});btn.className='dk-jump';bar.append(btn)}
   return bar
 }
 function dossier(r){
  const d=r.details.dossier;
  head(r.title,'',[button('Редактировать',()=>recordForm(r,'profile'))],[['Обо мне',()=>go('profile')],[r.title]]);
  const page=node('div','dk-page'),intro=node('section','dk-hero'),lead=node('p','dk-intro',r.notes.split('\n\n')[0]);
  const parts=r.notes.split(/\n\n+/).slice(1);
  intro.append(ribbon('Профессиональный профиль'),lead);if(desk.priceProject)intro.append(row(button('Мои прайсы',atlas.goPrices),button('Кейсы',()=>go('cases'))));
  const partner=node('section','dk-sheet'),work=node('section','dk-sheet'),ability=node('section','dk-sheet'),full=node('section','dk-sheet'),resources=node('section','dk-sheet');
  function layout(section,kicker,title){section.append(ribbon(kicker),node('h2','',title))}
  layout(partner,'01   /   Партнёрство','К чему пришли с Аней');
  const split=node('div','dk-split');
  function unit(box,title,copy,cls=''){
   const el=node('article','dk-unit '+cls);el.append(node('h3','',title),node('p','',copy));box.append(el);return el
  }
  for(const i of [0,4]){const destination=records.find(x=>x.id===(i?'anna-networking':'anna-cooperation')&&!x.archived);const card=unit(split,...d.sections[i],i?'dk-sea':'dk-sand');if(destination)card.append(button('Перейти в проект →',()=>go('projects',destination.client,destination.id)))}
  partner.append(split);
  for(const i of [1,2,3,5])unit(partner,...d.sections[i],i===5?'dk-callout':'');
  layout(work,'02   /   Профиль','Кому я помогаю и как работаю');
  for(const line of parts){const [title,...rest]=line.split('\n');unit(work,title,rest.join('\n'))}
  const actions=row();
  for(const x of records.filter(x=>x.type==='cases'&&r.details.relatedIds.includes(x.id)&&!x.archived))actions.append(button(x.title,()=>go('cases',null,x.id)));
  work.append(node('h3','','Примеры работ'),actions);collectionBook.cross('profile',work);
  layout(ability,'03   /   Из переписки 20 декабря','Что я умею');
  const msgs=d.transcript.split(/(?=^\[\d\d\.\d\d\.\d{4} \d\d:\d\d\])/m);
  const lines=msgs.find(x=>x.includes('Что я умею')&&x.includes('> '))?.split('\n').slice(1)||[];
  const topics=[];let part,ul;
  for(const raw of lines){
   const line=raw.replace(/^>\s?/,'').replace(/\\/g,'').trim();if(!line)continue;
   if(/^(Мини-приложения в Telegram|Чат-боты и воронки|Посадочные страницы и сайты$|GetCourse$|Разработка индивидуальных цифровых решений|Искусственный интеллект$|Визуальная упаковка$|4\. В чём моя сильная сторона)/i.test(line)){
    part=node('article','dk-unit');const title=line.replace(/^4\.\s*/,'');part.append(node('h3','',title));ability.append(part);topics.push([title,part]);ul=null;continue
   }
   if(!part)part=ability;
   if(line.startsWith('- ')){if(!ul){ul=node('ul','dk-bullets');part.append(ul)}ul.append(node('li','',line.slice(2)))}
   else{ul=null;part.append(node('p','',line))}
  }
  const nav=node('div','dk-tags');for(const [title,el] of topics){const b=button(title,()=>atlas.reveal(el));nav.append(b)}
  ability.querySelector('h2').after(nav);
  layout(full,'04   /   Первоисточник','Весь сохранённый диалог с Аней');
  const find=input('Поиск по переписке','',v=>{for(const child of thread.children)child.hidden=!match(child.textContent,v)});
  const thread=node('div','dk-thread');
  for(const msg of msgs){
   const m=msg.match(/^\[([^\]]+)\]\s*([^:\n]+):\s*([\s\S]*)$/),el=node('article','dk-message');
   if(m)el.append(node('small','',m[1]+'  ·  '+m[2]));
   const value=(m?.[3]||msg).replace(/\\/g,'').replace(/^> ?/gm,'').trim();
   el.append(node('p','',value));thread.append(el)
  }
  full.append(find,thread);
  layout(resources,'05   /   Материалы','Дополнения и источники');
  for(const [title,txt] of [['Распаковка и второй продукт',d.context],['Профессиональные решения',d.sourceNotes],['Изначальный профиль',d.sourceProfile]]){
   const e=node('article','dk-unit');e.append(node('h3','',title),window.SkazkaDocument(txt));resources.append(e)
  }
  for(const x of (r.links||[]).slice(4))if(/^https:\/\//.test(x.url)){let a=node('a','dk-source',x.title);a.href=x.url;a.target='_blank';a.rel='noopener noreferrer';resources.append(a)}
  for(const x of records.filter(x=>x.type==='projects'&&r.details.relatedIds.includes(x.id)&&!x.archived))resources.append(button(x.title,()=>go(x.type,x.client,x.id)));
  resources.append(button('В архив',async()=>{if(!await requireWriter())return;r.archived=true;go('archive');markDirty()}));
  page.append(intro,anchorBar([['С Аней',partner],['Профиль',work],['Навыки',ability],['Диалог',full],['Файлы',resources]]),partner,work,ability,full,resources);
  folio.profile(r,page,partner,work,ability,full,resources);atlas.profile(page,partner,work,ability,full,resources);root.append(page);
  const target=({partner,work,ability,full,resources})[state.chapter];if(target?.scrollIntoView)setTimeout(()=>atlas.reveal(target),0)
 }
 let nextBook=null;
 const historyFilters=new Map();
 let restoredPage=-1,catalogVisit=-1,catalogId='';
 window.rememberReading=()=>{
  if(root.querySelector('.dk-shelf')){
   historyFilters.set(place,{q,tab,sort,reviews,id:state.record});
   if(historyFilters.size>80)historyFilters.delete(historyFilters.keys().next().value)
  }
 };
 window.restoreReading=()=>{const entry=historyFilters.get(place);if(entry&&entry.id===new URL(location.href).searchParams.get('record')){({q,tab,sort,reviews}=entry);restoredPage=place}};
 function enterCatalog(record){
  if(restoredPage!==place&&(catalogVisit!==place||catalogId!==record.id)&&!state.chapter?.startsWith('book-')){
   q='';tab='Все';reviews=!!record.details?.catalogId;sort='По полкам'
  }
  catalogVisit=place;catalogId=record.id;restoredPage=-1
 }
 function catalog(r){
  if(nextBook){q='';reviews=false;tab='Все';nextBook=null}
  const wanted=(state.chapter||'').match(/^book-(.+)$/);
  if(wanted){focusId=wanted[1];const target=booksOf(r).find(b=>b.id===focusId);if(target&&(!(tab==='Все'||target.status===tab)||reviews&&!hasReview(target)||!match(textOf(target),q))){q='';tab='Все';reviews=false}}
  const list=booksOf(r);
  head(r.title,'',[button('Добавить книгу',()=>bookEditor(r),{icon:'plus'})],[['Обо мне',()=>go('profile')],['Книги']]);
  const tabs=node('div','dk-shelves'),grid=node('div','dk-shelf'),count=node('p','dk-count'),search=input('Название, автор, герой, тег или впечатление',q,v=>{q=v;draw()});
  count.setAttribute('aria-live','polite');
  const sortBy=choice('Сортировка',['По полкам','По названию','По автору'],sort,v=>{sort=v;draw()});
  const rev=button('С отзывом',()=>{reviews=!reviews;draw()});
  const reset=()=>{reviews=false;tab='Все';q=search.value='';sort=sortBy.value='По полкам';draw();search.focus()};
  const controls=node('div','dk-books-tools'),chips=node('div','dk-tags');
  const genres=node('details','lb-fold');genres.append(node('summary','','Темы и теги'),chips);
  controls.append(tabs,row(search,sortBy,rev,button('Сбросить',reset)),genres,count);root.append(controls,grid);leaves.reading(r,controls,grid);
  for(const t of ['Все',...statuses]){
   const n=list.filter(b=>t==='Все'||t===b.status).length;
   const el=button(t+'  '+n,()=>{tab=t;draw()});el.className='dk-shelftab';tabs.append(el)
  }
  const tags=[...new Set(list.flatMap(b=>(b.tags||'').split(',').map(t=>t.trim()).filter(Boolean)))];
  for(const t of tags){const el=button(t,()=>{q=search.value=q===t?'':t;draw()});el.className='dk-tag';chips.append(el)}
  function draw(){
   grid.replaceChildren();
   const recent=root.querySelector('.lv-recent');if(recent)recent.hidden=!!q||reviews||tab!=='Все'||sort!=='По полкам';
   const mark=root.querySelector('.lv-reading>.lv-heading');if(mark)mark.hidden=!reviews;
   [...tabs.children].forEach((el,i)=>el.setAttribute('aria-pressed',String(['Все',...statuses][i]===tab)));
   [...chips.children].forEach((el,i)=>el.setAttribute('aria-pressed',String(tags[i]===q)));
   rev.setAttribute('aria-pressed',String(reviews));
   if(state.chapter?.startsWith('book-')&&!focusId){state.chapter='';updateAddress(true)}
   const rows=list.filter(b=>(tab==='Все'||b.status===tab)&&(!reviews||hasReview(b))&&match(textOf(b),q));

   rows.sort((a,b)=>(sort==='По автору'?(a.author||'яяя').localeCompare(b.author||'яяя','ru'):sort==='По полкам'?statuses.indexOf(a.status)-statuses.indexOf(b.status):0)||a.title.localeCompare(b.title,'ru'));
   count.textContent='Найдено '+rows.length+' из '+list.length;
   if(!rows.length)grid.append(box(empty('Совпадений нет. Попробуй часть имени или сбрось фильтры.'),button('Показать все книги',reset)));
   let last=null;
   for(const b of rows){
    if(sort==='По полкам'&&last!==b.status){last=b.status;grid.append(node('h2','dk-shelf-heading',last+' · '+rows.filter(t=>t.status===last).length))}
    const line=node('article','dk-book');line.dataset.page=b.id;line.dataset.shelf=statuses.indexOf(b.status);if(sort==='По полкам')line.classList.add('dk-grouped');
    const top=node('button','dk-book-line');top.type='button';
    const meta=node('span','dk-book-info');meta.append(node('strong','',b.title));
    if(b.author||b.aliases)meta.append(node('small','',[b.author,b.aliases].filter(Boolean).join(' · ')));
    const copy=node('span','dk-book-copy');copy.append(meta);
    if(b.note)copy.append(node('span','dk-book-note',b.note));
    if(b.heroes)copy.append(node('small','','Герои · '+b.heroes));
    if(b.tags)copy.append(node('small','dk-keywords',b.tags));
    const spine=node('span','dk-spine');spine.setAttribute('aria-hidden','true');
    top.append(spine,copy,node('span','dk-book-status',b.status),node('span','dk-toggle','+'));
    const extra=node('div','dk-book-detail');extra.hidden=true;
    const show=v=>{extra.hidden=!v;top.setAttribute('aria-expanded',String(v));top.lastChild.textContent=v?'−':'+'};
    show(false);top.onclick=()=>{
     const opening=extra.hidden;show(opening);
     state.chapter=opening?'book-'+b.id:'';updateAddress(true)
    };
    if(b.source)extra.append(node('small','','Источник · '+b.source));
    if(b.spoiler){const sp=node('details','pf-spoil');sp.append(node('summary','','Показать спойлер'),node('p','pf-note',b.spoiler));extra.append(sp)}
    const lookup=node('a','pv-btn','Искать в Яндексе ↗');lookup.href='https://yandex.ru/search/?text='+encodeURIComponent('«'+b.title+'» '+(b.author||'')+' книга');lookup.target='_blank';lookup.rel='noopener noreferrer';
    extra.append(row(button('Изменить книгу',()=>bookEditor(r,b)),lookup));
    line.append(top,extra);grid.append(line);
    if(focusId===b.id){show(true);focusId=null;requestAnimationFrame(()=>line.scrollIntoView({block:'center'}))}
   }
  }
  draw()
 }
 generic=function(){
  if(state.section!=='profile')return oldList();
  const rows=records.filter(r=>!r.archived&&r.type==='profile'&&!r.details?.catalogId);
  const group=r=>r.details?.folder||'Другие записи';
  const groups=[...new Set(rows.map(group))],books=rows.find(booksOf);
  head('Обо мне','',[button('Добавить',()=>recordForm(null,'profile'))]);
  const list=node('div','sk-paper'),s=input('Поиск по записям и книгам',profileQuery,v=>{profileQuery=v;draw()});
  const groupSelect=choice('Направление',['Все разделы',...groups],folder||'Все разделы',v=>{folder=v==='Все разделы'?'':v;draw()});
  const status=choice('Статус',['Все статусы',...new Set(rows.map(r=>r.status||'Не задан'))],profileStatus||'Все статусы',v=>{profileStatus=v==='Все статусы'?'':v;draw()});
  const opts=node('details','sk-options');opts.open=!!(folder||profileStatus);
  opts.append(node('summary','','Фильтры'),row(groupSelect,status,button('Сбросить',()=>{profileQuery=folder=profileStatus='';render()})));
  const toolbar=node('div','sk-tools');toolbar.append(s,opts);root.append(toolbar,list);
  function draw(){
    list.replaceChildren();
    const hero=rows.find(x=>x.id==='ya-self-experience');
    list.classList.remove('lv-profile');if(!profileQuery&&!folder&&!profileStatus){if(leaves.profile(list,hero))return;folio.identity(list,hero)}
    const sections=[...(hero?[['Профессия',[hero]]]:[]),...groups.map(g=>[g,rows.filter(x=>x!==hero&&group(x)===g)])];
    for(const [name,entries] of sections){
      const section=node('section','sk-line'),label=node('div','sk-label'),links=node('div','sk-items');
      const heading=name==='Мои характеристики'?'Личное':name==='Мир'?'Мироощущение':name;
      label.append(node('h2','',heading));
      function link(label,action,note=''){
        const el=node('button','sk-entry');el.type='button';el.onclick=action;el.append(node('span','',label),node('small','',note),icon('arrow'));links.append(el)
      }
      for(const r of entries){
        if((folder&&group(r)!==folder)||(profileStatus&&(r.status||'Не задан')!==profileStatus))continue;
        const v=desk.fieldbook,alias=v?.nameMap?.[r.id],current=alias&&v.originalTitle[r.id]===r.title;
        const title=current?alias:r===hero?r.title:booksOf(r)?'Мои книги':r.title.replace(/^(Мои характеристики|Мои ориентиры|Мой когнитивный профиль|Книги|Здоровье) · /,'').replace(/^./u,c=>c.toUpperCase());
        if(!profileQuery||match([group(r),heading,title,r.title,r.notes,v?.personal?.[r.id]?.lead,v?.hint?.[r.id],...(desk.profileTopics?.[r.id]||[]).map(x=>x[0]),...(r.links||[]).map(x=>x.title)].join(' '),profileQuery)){
          const j=profileQuery?desk.profileTopics?.[r.id]?.findIndex(([label,parts])=>match([label,...parts.map(n=>r.notes.split(/\n\n+/)[n])].join(' '),profileQuery)):-1;
          if(!(r===hero&&desk.edition&&!profileQuery&&!folder&&!profileStatus))link(title,()=>booksOf(r)?openBook(r):go('profile',null,r.id,j>=0?'part-'+j:''),booksOf(r)?String(booksOf(r).length):'')
        }
        if(profileQuery&&r.id===v?.yearId){
         const day=norm(profileQuery).match(/(?:^| )день 0?(\d{1,2})(?: |$)/);
         v.year.parts.slice(0,26).forEach(([name,,,n],i)=>{
          if(day&&Number(day[1])!==n)return;
          const item=n?'День '+n+' · '+name:name;
          if(match(item+' '+(n?'теория':v.year.aliases[i])+' Кехо',profileQuery))link(item,()=>leaves.goYear(n&&/теор/i.test(profileQuery)?i+20:i),v.lessonTitle)
         })
        }
        if(booksOf(r)&&profileQuery&&match('Мои отзывы и обсуждения',profileQuery)&&v?.reviews&&records.some(t=>t.id===v.reviews&&!t.archived))
         link('Мои отзывы и обсуждения',()=>go('profile',null,v.reviews));
        if(r===hero&&!profileStatus){
          collectionBook.cross('profile',links,profileQuery);
          if(desk.design&&(!profileQuery||match('Инки лисёнок стиль Inky Fox фирменный стиль',profileQuery)))link('Мой визуальный стиль',()=>go('important-files',null,null,'inky-fox'),'Inky Fox');
          if(desk.priceProject&&(!desk.edition||profileQuery||folder)&&(!profileQuery||match('Мои прайсы цены Аня стоимость PDF тарифы',profileQuery)))link('Мои прайсы',atlas.goPrices,'3 аудитории · 6 PDF');
          if(r.details?.dossier){
            const jumps=node('div','sk-shortcuts');
            for(const [label,key] of [['С Аней','partner'],['Навыки','ability'],['Переписка','full']]){
             if(!profileQuery&&desk.edition&&key==='partner'||profileQuery&&!match([label,key==='full'?'Весь сохранённый диалог с Аней':key==='partner'?'К чему пришли с Аней':key==='ability'?'Что я умею':''].join(' '),profileQuery))continue;
             const dest=button(key==='full'?'Весь диалог с Аней':key==='partner'?'К чему пришли с Аней':key==='ability'?'Что я умею':label,()=>go('profile',null,r.id,key));dest.className='sk-shortcut';jumps.append(dest)
            }
            if(jumps.children.length)links.append(jumps)
          }
          const cases=records.filter(x=>x.type==='cases'&&!x.archived&&hero.details?.relatedIds?.includes(x.id));
          if(cases.length&&(!desk.edition||profileQuery||folder)&&(!profileQuery||match('Мои кейсы '+cases.map(x=>x.title).join(' '),profileQuery)))link('Мои кейсы',()=>go('cases'),String(cases.length))
        }
        if(profileQuery)for(const b of booksOf(r)||[])if(match(textOf(b),profileQuery))link(b.title,()=>openBook(r,b),b.status)
      }
      if(links.children.length){section.append(label,links);list.append(section)}
    }
    if(!list.children.length)list.append(empty('В выбранных разделах совпадений нет.'),button('Искать во всей «Сказке»',()=>globalSearch(profileQuery)))
  }
  draw()
 };

 detail=function(r){
   if((r.type!=='profile'&&r.type!=='cases'&&r.type!=='solutions')||r.archived)return oldDetail(r);
   if(r.details?.catalogId){const target=records.find(x=>x.id===r.details.catalogId&&!x.archived);if(target){enterCatalog(r);return catalog(target)}}
   if(booksOf(r)){enterCatalog(r);return catalog(r)}
   if(r.details?.dossier)return dossier(r);
   oldDetail(r);
   if(leaves.record(r))return;
   const text=root.querySelector('.pv-note');
   if(!text||(!r.details?.folder&&r.type==='profile'))return;
   let body=node('div','pf-article');
   const connected=records.filter(x=>!x.archived&&r.details?.relatedIds?.includes(x.id));
   const examples=connected.filter(x=>x.type==='cases');
   const personal=r.id==='ya-self-experience';
   if(personal){root.querySelector('.pv-body')?.classList.add('sk-reading');body.classList.add('sk-article')}
   if(examples.length&&!personal){
     const picks=node('details','pf-chapter');picks.append(node('summary','','Примеры работ · '+examples.length));
     for(const x of examples)picks.append(button(x.title,()=>go('cases',null,x.id)));
     body.append(picks)
   }
   if(!library.groupProfile(r,body))for(const part of (r.notes||'').split(/\n\n+/)){
    const [first,...rest]=part.split('\n');
    if(rest.length&&examples.length&&!personal){
      const partBox=node('details','pf-chapter');
      partBox.append(node('summary','',first),node('p','pf-note',rest.join('\n')));body.append(partBox);continue
    }
    if(rest.length)body.append(node('h3','',first));
    body.append(node('p','pf-note',rest.length?rest.join('\n'):first))
   }
   if(r.type==='solutions'&&Array.isArray(r.details?.folders)){
     const list=node('div','pv-stack');
     const search=input('Найти папку или материал','',drawFolders);
     const only=node('input');only.type='checkbox';
     const label=node('label','pf-line');label.append(only,'Пока без материалов');
     only.onchange=()=>drawFolders(search.value);
     function drawFolders(q=''){
       list.replaceChildren();
       r.details.folders.forEach((f,i)=>{
         const items=records.filter(x=>!x.archived&&f.relatedIds.includes(x.id));
         if((only.checked&&items.length)||(q&&!match([f.title,f.note,...items.map(x=>x.title)].join(' '),q)))return;
         const section=node('details','pf-chapter'),summary=node('summary','',String(i+1).padStart(2,'0')+'   '+f.title);
         summary.append(node('small','',items.length?'По теме в Сказке · '+items.length:'Только название'));
         section.append(summary);
         if(f.note)section.append(node('p','pf-note',f.note));
         if(!items.length)section.append(node('p','pf-note','Переписки в эту папку пока не загружены.'));
         for(const x of items)section.append(button(x.title,()=>go(x.type,null,x.id)));
         section.open=!!q;list.append(section)
       });
       if(!list.children.length)list.append(empty('Совпадений нет'))
     }
     body.append(row(search,label),list);
     const folder=r.details.folders.find(x=>x.id===state.chapter);
     search.value=folder?.title||'';drawFolders(search.value)
   }
   const saved=r.details?.savedText;
   if(r.type==='solutions'&&saved?.path?.startsWith('solutions/resources/')){
     const holder=node('div','pv-stack');
     const show=button(saved.title,async()=>{
       show.disabled=true;
       try{
         const value=await window.SkazkaData.readText(saved.path);
         if(typeof value!=='string'||!value.trim())throw Error();
         const chapter=node('details','pf-chapter');chapter.open=true;
         chapter.append(node('summary','',saved.title),node('p','pv-note',value));
         const download=button('Скачать инструкцию',()=>{
           const a=node('a');a.href=URL.createObjectURL(new Blob([value],{type:'text/markdown;charset=utf-8'}));
           a.download='lesson-notes.md';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000)
         });
         holder.replaceChildren(download,chapter)
       }catch{show.disabled=false;holder.replaceChildren(show,node('p','pf-note','Не удалось открыть файл. Проверь подключение к базе.'))}
     });
     holder.append(show);body.append(holder)
   }
   if(r.type==='cases'&&desk.cases?.[r.id]){
    const key=r.id.split('-').at(-1),subtitle=desk.caseTopics?.[key];
    body.prepend(atlas.gallery(r));
    if(subtitle)body.prepend(node('p','lb-case',subtitle));
    if(r.id==='skazka-case-legacy'){const project=connected.find(x=>x.id==='polkhovskaya-legacy');if(project)body.append(button('Показатели и разрешение на публикацию',()=>go('projects',project.client,project.id,'shelf-3')))}
   }
   folio.record(r,body);
   if(r.details?.tools&&desk.toolGroups)library.toolsPage(r,body);
   else if(Array.isArray(r.links)&&!library.links(r,body)){
    const diary=r.id===desk.diary;
    if(diary){const main=node('div','at-picks');for(const x of r.links.filter(x=>x.url.includes('/Kfoxs-app/')&&!x.url.includes('github.com/')||x.url.endsWith('marathon-2027.pdf')))main.append(atlas.file(x));body.prepend(main)}
    const links=node('div','pv-stack');
    for(const entry of [...r.links,...(r.type==='solutions'&&Array.isArray(r.details?.tools)?r.details.tools:[])]){
     if(diary&&(entry.url?.includes('github.io/Kfoxs-app/')||entry.url?.endsWith('marathon-2027.pdf')))continue;
     if(!entry?.title||typeof entry.url!=='string')continue;
     let url;
     try{url=new URL(entry.url)}catch{continue}
     if(url.protocol!=='https:'||url.username||url.password)continue;
     const link=node('a','',entry.name?entry.title+(entry.name==='skazka-app-studio'?' · восстановление':' · ZIP'):entry.title);
     link.href=url.href;link.target='_blank';link.rel='noopener noreferrer';
     link.style.cssText='color:inherit;text-decoration:underline;text-underline-offset:3px;overflow-wrap:anywhere;line-height:1.5';
     links.append(link)
    }
    if(links.childElementCount){if(personal||diary||r.type==='cases'||r.type==='profile'&&links.childElementCount>4){const more=node('details','sk-fold');more.append(node('summary','',diary?'Архив и исходники · '+links.childElementCount:'История и источники · '+links.childElementCount),links);body.append(more)}else body.append(node('h3','','Ссылки и файлы'),links)}
   }
   if(personal){
     const foot=node('details','sk-fold');foot.append(node('summary','','Связанные проекты и кейсы'));
     for(const x of connected)foot.append(button(x.title,()=>go(x.type,null,x.id)));body.append(foot)
   }else if(!desk.primaryLinks?.[r.id]&&!r.details?.tools&&!r.details?.folders&&r.type!=='cases'){
    const peers=connected.filter(x=>x.type!=='cases'&&x.details?.folder!==r.details?.folder);
    if(peers.length)body.append(...peers.map(x=>button(x.title,()=>go(x.type,null,x.id))))
   }
   text.replaceWith(body);if(r.details?.tools||r.details?.folders)leaves.decorate(r);
   if(r.type==='profile')atlas.article(body);
   if(r.type!=='profile'||personal)return;
   const related=records.filter(x=>x!==r&&!desk.primaryLinks?.[r.id]&&x.type==='profile'&&!x.archived&&!x.details?.catalogId&&x.details?.folder===r.details.folder);
   if(related.length)root.querySelector('.pv-body .pv-stack:last-child')?.append(box(node('h2','',r.details.folder),...related.map(item)))
 };
 globalSearch=function(initial=''){
  oldSearch(initial);const s=formBody.querySelector('input'),list=formBody.querySelector('.pv-list');if(!s||!list)return;
  s.placeholder='Проект, раздел, документ или книга';
  s.addEventListener('input',()=>{
    if(!s.value.trim())return;
    for(const r of records.filter(x=>!x.archived&&booksOf(x)))for(const b of booksOf(r))if(match(textOf(b),s.value)){
     if(!list.querySelector('button'))list.replaceChildren();
     const hit=button(b.title+' · '+b.status,()=>{close();openBook(r,b)});if(norm(b.title)===norm(s.value)||match(b.heroes||'',s.value)||s.value.length>7&&match(b.note||'',s.value))list.prepend(hit);else list.append(hit)
    }
  })
 };
 if(dataState==='ready'&&state.section==='profile')render()
})();
