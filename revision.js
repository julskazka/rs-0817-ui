'use strict';
const revision=(()=>{
 const data=()=>desk.revisionNotes||{},rec=k=>records.find(v=>v.id===k&&!v.archived);
 const build=(tag,cls,...nodes)=>{const a=document.createElement(tag);if(cls)a.className='rv-'+cls;a.append(...nodes);return a};
 const box=(cls,...nodes)=>build('div',cls,...nodes),p=t=>build('p','copy',t),h=t=>build('h3','title',t);
 const button=(title,fn,cls='link')=>{const b=build('button',cls,title);b.type='button';b.onclick=fn;return b};
 const fold=(title,...items)=>build('details','toggle',build('summary','toggle-title',title),...items);
 const jump=(id,chapter='')=>{const r=rec(id);if(r)go(r.type,r.client||null,id,typeof chapter==='number'?'shelf-'+chapter:chapter)};
 const link=(title,id,chapter)=>button(title+' →',()=>jump(id,chapter));
 function related(k){
  const row=box('links');
  for(const [label,id,ch]of data().jump?.[k]||[])if(rec(id))row.append(link(label,id,ch));
  return row
 }
 function note(r,aside,results,field){
  if(!data().edition)return;
  const rel=related(r.id);if(rel.children.length)aside.append(h('Связанные записи'),rel);
  const toggle=button('Свернуть пункты',()=>{
   const rows=[...results.querySelectorAll('details')],all=rows.every(x=>x.open);
   rows.forEach(x=>x.open=!all);refresh()
  });
  const refresh=()=>{
   const rows=[...results.querySelectorAll('details')];
   toggle.hidden=rows.length<2;toggle.textContent=rows.every(x=>x.open)?'Свернуть пункты':'Раскрыть пункты'
  };
  results.addEventListener('toggle',refresh,true);field.addEventListener('input',refresh);results.before(toggle);refresh()
 }
 function topic(r,i,body,cells,front){
  const d=data(),id=r.id+'/'+i,val=d.topics?.[id];if(!val)return;
  const [question,answer,links]=val,boxTop=box('context',h(question),p(answer));
  const rel=related(id);
  for(const k of links){
   const to=desk.books[r.id].sections[k];
   if(!to||to.special&&desk.design?.[to.special]?.archived)continue;
   rel.append(link(to.title,r.id,k))
  }
  if(rel.children.length)boxTop.append(rel);
  const brief=body.querySelector('.wk-summary');
  if(brief){
    const info=brief.textContent;
    if(info&&!answer.includes(info)&&!cells.textContent.includes(info))brief.classList.add('rv-abstract');
    else brief.remove()
  }
  body.prepend(boxTop);
  const rows=[...cells.children].filter(el=>el.matches('details.bk-line'));
  if(r.id===d.rateProject&&i===4)for(const [index,a] of rows.entries())a.append(folio.docLink(d.tour,index+2,'Весь сценарий и проверка запуска →'));
  if(rows.length>=2&&rows.length<=4){
   const expand=button('',()=>{const open=rows.some(v=>!v.open);rows.forEach(x=>x.open=open);refresh()},'switch');
   function refresh(){expand.textContent=rows.some(v=>!v.open)?'Развернуть пункты':'Свернуть пункты'}
   rows.forEach(x=>x.addEventListener('toggle',refresh));refresh();cells.before(expand)
  }
  const origin=body.querySelector('.fo-inline .fo-cites');
  if(origin&&origin.children.length>2){
    const rest=fold('Из документов · '+origin.children.length);
    origin.before(rest);rest.append(origin)
  }
 }
 function profile(partner,lead,full){
  const d=data();if(!d.roles)return;
  const r=box('roles'),timing=fold(d.meta.name);
  d.roles.forEach(([desc,page],j)=>{
    const role=fold(d.shortcuts[j],p(desc),folio.docLink('meeting',page,'В разговоре · стр. '+page));
    role.open=true;r.append(role)
  });
  const rows=[...full.querySelectorAll('.dk-message')];let start=0;
  for(const [j,[stamp,text]]of d.sequence.entries()){
   let index=d.pointers?.[j]??rows.findIndex((x,i)=>i>=start&&x.querySelector('small')?.textContent.includes(stamp));
   if(index>=0)start=index+1;
   const line=box('moment',build('time','time',stamp),p(text));
   if(index>=0)line.append(button('К сообщению',()=>{
     const q=full.querySelector('input');if(q){q.value='';q.dispatchEvent(new Event('input'))}
     atlas.reveal(rows[index])
   }));
   timing.append(line)
  }
  const notes=box('agreements',r,timing);
  lead.after(notes)
 }
 function rates(wrap,anchor){
  const d=data();if(!d.rates)return;
  const body=box('rates'),filter=build('input','field'),count=build('small','counter');
  filter.type='search';filter.placeholder='Что нужно посчитать?';filter.setAttribute('aria-label','Поиск услуги или стоимости');
  const content=box('groups');
  const review=fold(d.checkLabel,...d.checkTerms.map(p),box('links',folio.docLink('demoReview',1,'Посмотреть условия'),folio.docLink(d.rateBook,11,'Сверить с прайсом')));
  body.append(box('toolbar',h('Отдельные услуги и доплаты'),count,filter),content,review);
  anchor.after(body);
  const groups=d.rates.map(([title,page,list])=>{
    const item=fold(title+' · '+list.length);
    const rows=list.map(([label,cost])=>{
     const row=button(box('amount',build('span','',label),build('strong','cost',cost)),()=>folio.show(d.rateBook,page,label),'quote');
     row.title='Условия на странице '+page;item.append(row);return row
    });
    content.append(item);return {item,rows,title}
  });
  function draw(){
   const terms=searchTerms(filter.value);let n=0;
   for(const {item,rows,title} of groups){
    for(const row of rows){row.hidden=!!terms.length&&!hasTerms(title+' '+row.textContent,terms);if(!row.hidden)n++}
    item.hidden=!rows.some(row=>!row.hidden);item.open=!!terms.length&&!item.hidden
   }
   count.textContent=n?'Найдено · '+n:'Нет совпадений'
  }
  filter.oninput=draw;draw();
  const quick=button('Услуги и доплаты · '+groups.reduce((n,g)=>n+g.rows.length,0)+' ↓',()=>{atlas.reveal(body);filter.focus({preventScroll:true})});
  wrap.querySelector('.fo-compare')?.after(quick)
 }
 function study(r,panel){
  const d=data(),c=d.cases?.[r.id];if(!c)return;
  const notes=box('facts');
  for(const [j,value]of [c.request,c.what,c.limit,c.lesson].entries()){
   const a=fold(d.labels[j],p(value));a.open=j===1||j===2;notes.append(a)
  }
  const copy=fold('Прочитать текст PDF · '+c.pages.length);
  for(const [j,v]of c.pages.entries())copy.append(h('Страница '+(j+1)),p(v));
  panel.append(notes,copy)
 }
 function portfolio(list,q){
  const d=data();if(!d.trend)return;
  const terms=searchTerms(q);const container=box('compare');
  if(!terms.length){
    const panel=fold('Сравнить четыре вебинара');
    const table=build('table','totals'),head=build('tr','');
    for(const t of ['Вебинар','Страница','Форма','Заявки','Доля заявок'])head.append(build('th','',t));
    table.append(head);
    let total=0;
    for(const [i,[suffix,v,f,t]]of d.trend.entries()){
     const k=Object.keys(d.cases).find(a=>a.endsWith('-'+suffix)),r=rec(k);if(!r)continue;
     const name=(i>=3?titleFor(r).split(' · ')[0]:titleFor(r))+(i===3?' · Telegram':i===4?' · MAX':'');
     const line=build('tr','',build('td','',link(name,k)));
     for(const [column,val]of [v,f,t,(100*t/v).toFixed(1).replace('.',',')+' %'].entries()){
       const cell=build('td','',val);cell.dataset.column=['Открытия','Форма','Заявки','Доля'][column];line.append(cell)
     }
     total+=t;table.append(line)
    }
    panel.append(box('scroll',table),p(total.toLocaleString('ru')+' регистраций по всем каналам. Это сумма событий. Один человек мог участвовать несколько раз. Доля рассчитана от открытий страницы.'));
    container.append(panel)
  }
  const drafts=fold('Материалы для будущих кейсов'),cards=box('groups');drafts.append(cards);
  for(const [id,[t,desc,need]] of Object.entries(d.examples)){
    const r=rec(id);if(!r||terms.length&&!hasTerms([t,desc,need,titleFor(r)].join(' '),terms))continue;
    cards.append(box('draft',link(t,id),p(desc),build('small','missing',need)))
  }
  if(cards.children.length){drafts.open=!!terms.length;container.append(drafts)}
  if(container.children.length)list.append(container)
 }
 function solutions(host,ts){
  const d=data();if(!d.cases)return;
  const group=fold('Приёмы из кейсов'),items=box('groups');
  for(const [k,c]of Object.entries(d.cases)){
   if(!rec(k)||ts.length&&!hasTerms([c.title,c.tags,c.lesson,c.what,titleFor(rec(k))].join(' '),ts))continue;
   items.append(box('draft',link(c.title,k),p(c.lesson)))
  }
  if(items.children.length){group.open=!!ts.length;group.append(items);host.append(group)}
 }
 function index(add,owner){
  const d=data();if(!d.edition)return;
  if(!owner||owner===d.rateProject){
   for(const [j,group]of (d.tariffs||[]).entries())for(const [name,prices]of group){
    add(name,'Стоимость · '+desk.services[j],['цена прайс стоимость объём',...prices].join(' '),()=>{atlas.goPrices();const t=root.querySelector('.rv-scale')?.closest('details');if(t)atlas.reveal(t)},12)
   }
   for(const [title,page,list]of d.rates)for(const [label,cost]of list){
    add(label,'Прайс · '+cost,[title,cost,'стоимость цена для клиента'].join(' '),()=>folio.show(d.rateBook,page,label),17)
   }
  }
  if(!owner){
   for(const [k,c]of Object.entries(d.cases))if(rec(k))add(c.title,'Кейс · '+titleFor(rec(k)),[c.request,c.what,c.lesson,c.limit,...c.tags,...c.pages].join(' '),()=>jump(k),6);
   if(rec(d.profile))add(d.meta.name,'Распаковка',d.meta.search+' '+d.sequence.flat().join(' '),()=>{jump(d.profile,'partner');const line=root.querySelector('.rv-agreements>.rv-toggle');if(line)setTimeout(()=>{if(line.isConnected)atlas.reveal(line)},10)},7)
  }
  for(const [k,[q,v]]of Object.entries(d.topics)){
   const [id,n]=k.split('/');if(owner&&id!==owner||!rec(id))continue;
   const section=desk.books[id].sections[n];
   add(q,titleFor(rec(id))+' · '+section.title,v,()=>jump(id,+n),2)
  }
 }
 function variant(quote,j,i){
  const options=data().tariffs?.[j];if(!options||options.length<=1)return;
  const label=build('label','variant','Объём работ'),select=build('select','field');
  for(const [n,[s]]of options.entries())select.append(new Option(s,n));
  select.setAttribute('aria-label','Объём работ');
  select.onchange=()=>{
    const [text,prices]=options[Number(select.value)];
    quote.querySelector('.lv-amount').textContent='от '+prices[i].toLocaleString('ru')+' ₽';
    label.title=text
  };
  const holder=box('choose');
  const caption=build('span','explain',options[0][0]);
  caption.setAttribute('aria-hidden','true');
  select.addEventListener('change',()=>{caption.textContent=options[Number(select.value)][0]});holder.append(caption,select);label.append(holder);quote.querySelector('.lv-amount').before(label)
 }
 function table(wrap,anchor){
  const d=data();if(!d.tariffs)return;
  const cost=fold('Все варианты по объёму работ · '+d.tariffs.flat().length,p(d.rateNote));
  const grid=box('scale');
  const headings=box('scaleHead',build('span','','Услуга'),...desk.prices.map(a=>build('strong','',a[0])));
  grid.append(headings);
  for(const [j,list]of d.tariffs.entries()){
   grid.append(h(desk.services[j]));
   for(const [name,prices]of list){
    const line=box('scaleLine',build('span','',name));
    for(const [i,price] of prices.entries()){
     const amount=price.toLocaleString('ru')+' ₽';
     const btn=button(amount,()=>folio.show(desk.prices[i][1]+'Full',3+j));
     btn.setAttribute('aria-label',name+' · '+desk.prices[i][0]+' от '+amount);btn.prepend(build('small','column',desk.prices[i][0]));
     line.append(btn)
    }
    grid.append(line)
   }
  }
  cost.append(grid,folio.docLink('pricesInside',1,'Как выбрать цену'));
  anchor.before(cost)
 }

 return {variant,table,index,profile,rates,study,solutions,note,portfolio,topic}
})();
