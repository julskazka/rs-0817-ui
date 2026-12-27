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
 let q='',tab='Все',sort='По названию',reviews=false,compact=false,focusId=initial.get('book'),profileQuery='',folder='',profileStatus='';
 function openBook(r,b){focusId=b?.id;q='';reviews=false;tab='Все';go('profile',null,r.id)}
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
    if(!name||list.some(x=>x!==b&&[x.title,...x.aliases.split(',')].some(t=>norm(t)===name))){
      e.preventDefault();e.stopImmediatePropagation();title.setCustomValidity(name?'Такое название уже есть в дневнике':'Укажите название');title.reportValidity()
    }
  },true)
 }
 function catalog(r){
  const list=booksOf(r);
  head(r.title,'Поиск по названию, автору, героям и впечатлениям.',[button('Добавить книгу',()=>bookEditor(r),{primary:true,icon:'plus'})],[['Обо мне',()=>go('profile')],['Книги']]);
  const tabs=row(), grid=node('div','pf-grid'), count=node('p','pf-count'), filters=row(), search=input('Найти книгу или героя',q,v=>{q=v;draw()});
  count.setAttribute('aria-live','polite');
  const sortBy=choice('Сортировка',['По названию','По автору','По полкам'],sort,v=>{sort=v;draw()});
  const mode=button('',()=>{compact=!compact;draw()}), rev=button('С отзывом',()=>{reviews=!reviews;draw()});
  const reset=()=>{reviews=false;tab='Все';q=search.value='';draw();search.focus()};
  filters.append(search,sortBy,rev,mode,button('Сбросить',reset));
  const controls=box(tabs,filters,count);controls.classList.add('pf-controls');root.append(controls,grid);
  for(const t of ['Все',...statuses]){
   const n=list.filter(b=>t==='Все'||t===b.status).length;
   tabs.append(button(t+' · '+n,()=>{tab=t;draw()}))
  }
  function draw(){
   grid.replaceChildren();grid.classList.toggle('tight',compact);
   [...tabs.children].forEach((el,i)=>el.setAttribute('aria-pressed',String(['Все',...statuses][i]===tab)));
   mode.querySelector('span').textContent=compact?'Карточки':'Только названия';
   rev.setAttribute('aria-pressed',String(reviews));
   let rows=list.filter(b=>(tab==='Все'||b.status===tab)&&(!reviews||hasReview(b))&&match(textOf(b),q));
   rows.sort((a,b)=>(sort==='По автору'?(a.author||'яяя').localeCompare(b.author||'яяя','ru'):sort==='По полкам'?statuses.indexOf(a.status)-statuses.indexOf(b.status):0)||a.title.localeCompare(b.title,'ru'));
   count.textContent='Показано '+rows.length+' из '+list.length;
   if(!rows.length)grid.append(box(empty('Ничего не нашлось. Попробуй часть имени или сбрось фильтры.'),button('Показать все книги',reset)));
   for(let b of rows){
    let card=node('article','pf-book'), flag=node('span','pf-flag',b.status);
    card.dataset.shelf=statuses.indexOf(b.status);
    const title=node('button','pf-title',b.title);
    title.type='button';title.onclick=()=>{extra.open=!extra.open;title.setAttribute('aria-expanded',String(extra.open))};
    const extra=node('details','pf-extra');extra.append(node('summary','','Подробнее'));
    extra.ontoggle=()=>title.setAttribute('aria-expanded',String(extra.open));
    card.append(flag,title);
    if(b.author)card.append(node('p','pf-author',b.author));
    if(b.note)card.append(node('p','pf-note',b.note));
    const tags=row();
    for(let tag of (b.tags||'').split(',').map(t=>t.trim()).filter(Boolean)){
      let chip=button(tag,()=>{q=search.value=tag;tab='Все';reviews=false;draw();search.focus();controls.scrollIntoView({block:'center'})});chip.classList.add('pf-chip');tags.append(chip)
    }
    if(tags.childNodes.length)card.append(tags);
    for(let [k,v] of [['Другие написания',b.aliases],['Герои',b.heroes],['Источник',b.source]])if(v)extra.append(node('p','pf-info',k+' · '+v));
    if(b.spoiler){const sp=node('details','pf-spoil');sp.append(node('summary','','Показать спойлер'),node('p','pf-note',b.spoiler));extra.append(sp)}
    const lookup=node('a','pv-btn','Искать в Яндексе ↗');
    lookup.href='https://yandex.ru/search/?text='+encodeURIComponent('«'+b.title+'» '+b.author+' книга');
    lookup.target='_blank';lookup.rel='noopener noreferrer';lookup.referrerPolicy='no-referrer';
    extra.append(row(button('Изменить книгу',()=>bookEditor(r,b)),lookup));
    card.append(extra);grid.append(card);
    if(focusId===b.id){extra.open=true;card.classList.add('picked');focusId=null;requestAnimationFrame(()=>card.scrollIntoView({block:'center'}))}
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
        const title=r===hero?r.title:booksOf(r)?'Мои книги':r.title.replace(/^(Мои характеристики|Мои ориентиры|Мой когнитивный профиль|Книги|Здоровье) · /,'').replace(/^./u,c=>c.toUpperCase());
        if(!profileQuery||match([group(r),heading,title,r.title,r.notes,...(r.links||[]).map(x=>x.title)].join(' '),profileQuery)){
          link(title,()=>booksOf(r)?openBook(r):go('profile',null,r.id),booksOf(r)?String(booksOf(r).length):'')
        }
        if(r===hero&&!profileStatus){
          const cases=records.filter(x=>x.type==='cases'&&!x.archived&&hero.details?.relatedIds?.includes(x.id));
          if(cases.length&&(!profileQuery||match('Мои кейсы '+cases.map(x=>x.title).join(' '),profileQuery)))link('Мои кейсы',()=>go('cases'),String(cases.length))
        }
        if(profileQuery)for(const b of booksOf(r)||[])if(match(textOf(b),profileQuery))link(b.title,()=>openBook(r,b),b.status)
      }
      if(links.children.length){section.append(label,links);list.append(section)}
    }
    if(!list.children.length)list.append(empty('Ничего не найдено. Измени запрос или сбрось фильтры.'))
  }
  draw()
 };
 let prior='';
 detail=function(r){
   if((r.type!=='profile'&&r.type!=='cases'&&r.type!=='solutions')||r.archived)return oldDetail(r);
   if(r.details?.catalogId){const target=records.find(x=>x.id===r.details.catalogId&&!x.archived);if(target){if(prior!==r.id){reviews=true;tab='Все';q=''}prior=r.id;return catalog(target)}}
   prior=r.id;
   if(booksOf(r))return catalog(r);
   oldDetail(r);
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
   for(const part of (r.notes||'').split(/\n\n+/)){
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
     body.append(row(search,label),list);drawFolders()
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
   if(Array.isArray(r.links)){
    const links=node('div','pv-stack');
    for(const entry of [...r.links,...(r.type==='solutions'&&Array.isArray(r.details?.tools)?r.details.tools:[])]){
     if(!entry?.title||typeof entry.url!=='string')continue;
     let url;
     try{url=new URL(entry.url)}catch{continue}
     if(url.protocol!=='https:'||url.username||url.password)continue;
     const link=node('a','',entry.name?entry.title+(entry.name==='skazka-app-studio'?' · восстановление':' · ZIP'):entry.title);
     link.href=url.href;link.target='_blank';link.rel='noopener noreferrer';
     link.style.cssText='color:inherit;text-decoration:underline;text-underline-offset:3px;overflow-wrap:anywhere;line-height:1.5';
     links.append(link)
    }
    if(links.childElementCount){if(personal){const more=node('details','sk-fold');more.append(node('summary','','История и источники'),links);body.append(more)}else body.append(node('h3','','Ссылки и файлы'),links)}
   }
   if(personal){
     const foot=node('details','sk-fold');foot.append(node('summary','','Связанные проекты и кейсы'));
     for(const x of connected)foot.append(button(x.title,()=>go(x.type,null,x.id)));body.append(foot)
   }else for(const x of connected.filter(x=>x.type!=='cases'))body.append(button(x.title,()=>go(x.type,null,x.id)));
   text.replaceWith(body);
   const titles=Array.from(body.children).filter(el=>el.tagName==='H3');
   if(titles.length>2){
     const index=node('nav','sk-toc');index.setAttribute('aria-label','Содержание записи');
     const select=node('select','pf-choice');select.setAttribute('aria-label','Перейти к заголовку');
     select.add(new Option('К разделу…',''));
     titles.forEach((h,i)=>{select.add(new Option(h.textContent,String(i)));h.tabIndex=-1});
     select.onchange=()=>{const h=titles[select.value];if(h){h.focus({preventScroll:true});h.scrollIntoView({block:'start'});select.value=''}};
     index.append(select);body.prepend(index)
   }
   if(r.type!=='profile'||personal)return;
   const related=records.filter(x=>x!==r&&x.type==='profile'&&!x.archived&&!x.details?.catalogId&&x.details?.folder===r.details.folder);
   if(related.length)root.querySelector('.pv-body .pv-stack:last-child')?.append(box(node('h2','',r.details.folder),...related.map(item)))
 };
 globalSearch=function(){
  oldSearch();const s=formBody.querySelector('input'),list=formBody.querySelector('.pv-list');if(!s||!list)return;
  s.placeholder='Проект, раздел, документ или книга';
  s.addEventListener('input',()=>{
    if(!s.value.trim())return;
    for(const r of records.filter(x=>!x.archived&&booksOf(x)))for(const b of booksOf(r))if(match(textOf(b),s.value)){
     if(!list.querySelector('button'))list.replaceChildren();
     list.prepend(button(b.title+' · '+b.status,()=>{close();openBook(r,b)}))
    }
  })
 };
 if(dataState==='ready'&&state.section==='profile')render()
})();
