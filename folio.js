'use strict';
const folio=(()=>{
 const cfg=()=>desk.edition||{},rec=id=>records.find(x=>x.id===id&&!x.archived);
 const el=(tag,cls,...children)=>{const v=node(tag,'fo-'+cls);v.append(...children);return v};
 const row=(cls,...children)=>el('div',cls,...children);
 const text=(s,style='text')=>el('p',style,s);
 const action=(label,fn,cls='link')=>{const v=el('button',cls,label);v.type='button';v.onclick=fn;return v};
 const route=(id,key='')=>{const r=rec(id);if(r)go(r.details?.folders?'inbox':r.type,r.client||null,r.id,key)};
 const folder=(label,...nodes)=>el('details','fold',el('summary','summary',label),...nodes);
 const path=(id,i)=>route(id,'shelf-'+i);
 const byPath=new Map();
 const origin='https://github.com/julskazka/rs-0817-data/blob/main/';
 let docs,pending,phrase='',hitWords=[];
 function load(){
  if(!cfg().index)return Promise.resolve({});
  return pending??=sync.read(cfg().index).then(data=>{
   const rows=JSON.parse(new TextDecoder().decode(fflate.gunzipSync(Uint8Array.from(atob(data.data),c=>c.charCodeAt(0)))));
   docs=rows;hitWords=[];
   for(const [id,pages] of Object.entries(rows)){
    if(!cfg().docs[id])continue;
    pages.forEach((s,j)=>hitWords.push([id,j,normalizeQuery(s)]))
   }
   return rows
  }).catch(err=>{pending=null;throw err})
 }
 function init(query){
  if(!cfg().docs)return;
  for(const [id,d] of Object.entries(cfg().docs))byPath.set(d.path,id);
  if(query.get('doc'))show(query.get('doc'),Number(query.get('page'))||1);
  else if(navigator.connection?.saveData!==true) setTimeout(()=>load().catch(()=>{}),1900);
 }
 const pins=(key,j)=>{
  const url=new URL(location.href);
  for(const [k,v] of [['doc',key],['page',j],['search',null],['entry',null]])if(v)url.searchParams.set(k,v);else url.searchParams.delete(k);
  history.replaceState(history.state,'',url)
 };
 function docLink(id,page,label){
  return action(label||cfg().docs[id]?.title||'Читать',()=>show(id,page),'citation')
 }
 function cite(r,key,host){
  const items=cfg().sources?.[r.id+'/'+key];if(!items)return;
  host.append(row('cites',...items.map(x=>docLink(...x))))
 }
 function preview(d,page){
  const pane=modal(d.title),area=el('section','original');
  pane.append(area);pane.classList.add('pj-source-modal');
  const back=action('← К тексту',()=>show(byPath.get(d.path),page));
  const viewer=el('iframe','sourceFrame');viewer.title=d.title;
  area.append(back,text('Загружаю оригинал…'));
  sync.readAsset(d.path).then(data=>{
   if(!area.isConnected)return;
   const uri=URL.createObjectURL(new Blob([data],{type:'application/pdf'}));
   dlg.addEventListener('close',()=>URL.revokeObjectURL(uri),{once:true});
   viewer.src=uri+'#page='+page+'&view=FitH';
   const dl=el('a','citation','Скачать PDF');dl.href=uri;dl.download=d.name;
   area.replaceChildren(row('cites',back,dl),viewer)
  }).catch(()=>area.replaceChildren(back,text('Оригинал не загрузился. Текст остаётся доступен.')))
 }
 function show(id,page=1,term=''){
   if(id==='yearbook'&&desk.fieldbook?.year)return leaves.goYear(Math.min(desk.fieldbook.year.parts.length-1,Math.max(0,Number(page)-1)));
   const meta=cfg().docs?.[id];if(!meta||!rec(meta.route))return;
   const pane=modal(meta.title),area=row('reader'),head=row('readerbar'),body=row('copy');
   pane.classList.add('pj-source-modal');pane.append(area);area.append(head,body);
   const num=meta.count,pdf=/\.pdf$/i.test(meta.name);
   let j=Math.max(1,Math.min(num,parseInt(page)||1));
   const choice=el('select','choose');choice.setAttribute('aria-label','Страница или раздел');
   for(let i=1;i<=num;i++){
    const label=meta.sections.find(x=>x[0]===i)?.[1];
    choice.append(new Option((label?i+' · '+label:'Стр. '+i+' из '+num),i))
   }
   const original=pdf?action('Оригинал PDF',()=>preview(meta,j)):atlas.file({url:meta.originalUrl||origin+meta.path},/\.html?$/i.test(meta.name)?'Посмотреть макет':'Исходный файл');
   const local=el('input','find');local.type='search';local.placeholder='Поиск по документу';local.setAttribute('aria-label',local.placeholder);
   const prev=action('←',()=>draw(j-1),'step'),next=action('→',()=>draw(j+1),'step');
   prev.setAttribute('aria-label','Предыдущая страница');next.setAttribute('aria-label','Следующая страница');
   head.append(local);if(num>1)head.append(row('paging',prev,choice,next));
   head.append(original);
   const results=row('found');area.insertBefore(results,body);
   const footer=row('footer');area.append(footer);
   const related=rec(meta.route);
   if(related&&related.id!==state.record)footer.append(action('К записи · '+titleFor(related),()=>{close();route(meta.route)}));
   const simple=s=>s.replace(/\s*\\?:?codex-file-citation/gi,' ').replace(/^---\n[\s\S]*?\n---\s*/,'').replace(/\[([^\]]+)\]\([^)]+\)/g,'$1').replace(/:codex-[a-z-]+/gi,'').replace(/([.!?]) (?=(?:Вы сказали|ChatGPT сказал|Юлианна,))/g,'$1\n\n');
   function paint(str){
    const words=local.value.trim().split(/\s+/).filter(v=>v.length>=3).map(t=>t.replace(/[.*+?^$()|[\]\\]/g,'\\$&')).slice(0,8);
    const pattern=words.length?new RegExp('('+words.join('|')+')','ig'):null;
    let block='';
    const paragraph=()=>{
     if(!block.trim())return;
     const t=block.trim(),isTitle=/^#{1,6}\s/.test(t),p=el(isTitle?'h3':'p','paper');
     const line=t.replace(/^#{1,6}\s+/,'').replace(/\*\*/g,'');
     if(pattern)line.split(pattern).forEach((v,i)=>p.append(i%2?node('mark','',v):document.createTextNode(v)));
     else p.textContent=line;
     body.append(p);block=''
    };
    for(const l of simple(str).split(/\n+/)){
     const parts=l.split(/(?<=[.!?…])(?=\s+)/u);
     if(l.length<430||!parts||parts.join('').length<l.length-2){paragraph();block=l;paragraph();continue}
     for(const s of parts){block+=s;if(block.length>=280)paragraph()}
     paragraph()
    }
   }
   function draw(k,reset=true){
    if(!area.isConnected||!dlg.open)return;
    j=Math.max(1,Math.min(num,k));choice.value=String(j);prev.disabled=j===1;next.disabled=j===num;pins(id,j);
    body.replaceChildren();
    if(!docs?.[id]){body.append(text('Открываю документ…'));return}
    if(meta.audience&&j===1)body.append(text(meta.audience,'disclaimer'));
    if(num>1)body.append(el('small','kicker',meta.sections.filter(x=>x[0]<=j).at(-1)?.[1]||meta.title,' · ',String(j),' / ',String(num)));
    paint(docs[id][j-1]||'На этой странице нет распознанного текста. Открой оригинал.');
    if(num>1){
     const back=action('Назад',()=>draw(j-1)),forward=action('Дальше',()=>draw(j+1));back.disabled=j===1;forward.disabled=j===num;
     body.append(row('paging',back,text(j+' / '+num),forward))
    }
    if(reset){pane.scrollTop=0;dlg.scrollTop=0}
   }
   function find(){
    results.replaceChildren();const terms=searchTerms(local.value),pages=docs?.[id]||[];
    if(!terms.length){draw(j,false);return}
    const list=pages.flatMap((t,i)=>hasTerms(t,terms)?[i+1]:[]);
    if(!list.length){results.append(text('Нет совпадений. Попробуй часть слова.'));draw(j,false);return}
    results.append(text('Страниц с совпадениями · '+list.length));
    for(const no of list){
      const chapter=meta.sections?.find(x=>x[0]===no)?.[1];
      const btn=action('Стр. '+no,()=>draw(no));if(chapter)btn.title=chapter;results.append(btn)
    }
    draw(list.includes(j)?j:list[0],false)
   }
   choice.onchange=()=>draw(Number(choice.value));local.oninput=find;local.value=term;
   const cleanup=()=>{if(dlg.open){if(area.isConnected)dlg.addEventListener('close',cleanup,{once:true});return}if(new URL(location.href).searchParams.get('doc')===id)pins(null,null)};
   dlg.addEventListener('close',cleanup,{once:true});
   draw(j);load().then(()=>{if(!area.isConnected)return;draw(j);if(term){find();const match=body.querySelector('mark');if(match)match.scrollIntoView({block:'center'})}}).catch(()=>{if(area.isConnected)body.replaceChildren(text('Текст не загрузился.'),action('Повторить',()=>show(id,j,term)))})
 }
 function profile(r,page,partner,work,ability,full,resources){
  const d=cfg();if(!d.dossier)return;
  const lead=row('snapshot');
  for(const [name,v,c] of d.dossier){
   const field=folder(name,text(v),docLink(c[0],c[1],'К разговору · стр. '+c[1]));field.open=true;lead.append(field)
  }
  const jump=row('cites',...d.dossierLinks.filter(x=>rec(x[0])).map(([id,k,t])=>action(t,()=>route(id,k))));
  lead.append(jump);
  partner.insertBefore(lead,partner.querySelector('.dk-split'));
  for(const [id,el] of Object.entries({partner,work,ability,full})){
   const bar=row('inline');cite(r,id,bar);if(id==='partner')lead.after(bar);else el.querySelector('h2')?.after(bar)
  }
  revision.profile(partner,lead,full);work.prepend(row('cites',docLink('person',1,'Читать распаковку для Ани'),docLink('profile',1,'Полный профиль')));
  const first=page.querySelector('.dk-hero');if(first)first.append(docLink('person',1,'Распаковка для Ани · 18 страниц'));
  const section=full.querySelector('.dk-thread');
  if(section)section.before(text('Ниже — переписка 20 декабря. Обе части обсуждения с Аней можно читать постранично.','disclaimer'));
  resources.prepend(row('cites',docLink('profile',1,'Профессиональный профиль'),docLink('writing',1,'Правила авторского текста')))
 }
 function identity(host,r){
  if(!cfg().bio||!r)return;
  const intro=row('identity',el('div','about',el('small','kicker','Профессиональный профиль'),el('h2','name',cfg().title),text(cfg().bio)),
     row('jump',action('Распаковка',()=>route(r.id)),action('К чему пришли с Аней',()=>route(r.id,'partner')),action('Услуги и цены',atlas.goPrices),action('Портфолио',()=>go('cases'))));
  host.append(intro)
 }
 function pricing(wrap){
   const e=cfg();if(!e.terms)return;
   const cols=[...wrap.querySelectorAll('.at-price')];
   const tools=row('compare');
   function focus(idx){
    cols.forEach((col,i)=>col.hidden=idx!==-1&&idx!==i);
    [...tools.children].forEach((a,i)=>a.setAttribute('aria-pressed',String(i===idx+1)));
    wrap.classList.toggle('fo-one',idx!==-1)
   }
   tools.append(action('Сравнить',()=>focus(-1)));
   cols.forEach((col,i)=>{
    const [title,key]=desk.prices[i];
    tools.append(action(title,()=>focus(i)));
    col.querySelector('h3').after(text(e.charges[i],'desc'));
    for(const [j,line] of [...col.querySelectorAll('.at-cost')].entries()){
      const label=line.firstElementChild;
      label.replaceWith(action(label.textContent,()=>show(key+'Full',3+j),'service'))
    }
    col.append(docLink(key+'Full',2,'Состав работ и условия'))
   });
   const conditions=row('terms',...e.terms.map(([title,copy])=>row('term',el('strong','',title),text(copy))));
   wrap.querySelector('.at-price-grid').before(tools);
   wrap.querySelector('.at-price-grid').after(conditions);focus(-1);revision.rates(wrap,conditions);revision.table(wrap,conditions)
 }
 function trail(r,pane){
  const ps=cfg().projects?.[r.id]?.paths;if(!ps?.length)return;
  const paths=row('trails');
  for(const [name,steps] of ps){
   const series=row('route');series.append(el('strong','routeTitle',name));
   for(let j=0;j<steps.length;j++){
    const [label,i]=steps[j];
    const b=action(label,()=>path(r.id,i),'stop');b.title=desk.books[r.id].sections[i].title;
    if(j)b.prepend(el('span','connect','→'));series.append(b)
   }
   paths.append(series)
  }
  pane.append(paths)
 }
 function start(r,holder){
  const d=cfg(),guide=d.projects?.[r.id];if(!guide)return;
  const b=el('button','next',el('small','kicker',guide.label),el('span','nextText',guide.summary),icon('arrow'));
  b.type='button';b.onclick=()=>path(r.id,guide.go);holder.append(b)
 }
 function more(r,holder){
  const links=cfg().cross?.[r.id];if(!links)return;
  const set=row('related');
  for(const [id,k,t]of links)if(rec(id))set.append(action(t,()=>route(id,k)));
  if(set.children.length)holder.append(set)
 }
 function section(r,i,body,cells,front){
   const c=cfg(),key=r.id+'/'+i;
   if(!c.version)return;
   if(c.time?.includes(key))cells.classList.add('fo-timeline');
   if(c.faq[key])cells.before(text(c.faq[key],'disclaimer'));
   if(r.id===c.suggestion&&i===2){
    cells.classList.add('fo-hypotheses');cells.before(text('Варианты для обсуждения. К каждому добавлен способ проверить интерес.','disclaimer'));
    [...cells.children].forEach((line,j)=>{
     const spec=c.hypotheses[j];if(!spec)return;
     line.querySelector('summary').prepend(el('span','index',String(j+1).padStart(2,'0')));
     line.querySelector('summary').append(el('span','prompt',spec[0]));
     line.append(text(spec[1],'probe'),action('К вопросам Елене',()=>path(r.id,0)))
    })
   }
   if(r.id===c.streams&&i===0){
    const list=cells.querySelector('.bk-ref');if(list){
     const entries=[...list.querySelectorAll('.bk-line')],search=el('input','find'),mode=el('select','choose'),summary=text('','caption');
     mode.append(new Option('Все эфиры',''),new Option('Открытые','open'),new Option('После оплаты','paid'));
     mode.setAttribute('aria-label','Доступ к эфиру');search.type='search';search.placeholder='Эфир, номер, товар или страница';search.setAttribute('aria-label',search.placeholder);
     const filter=()=>{
      const q=searchTerms(search.value),data=desk.books[r.id].episodes;
      entries.forEach((e,k)=>{let x=data[k];e.hidden=!x||(mode.value&&x.is_free!==(mode.value==='open'))||!hasTerms([x.order,x.title,x.description,x.product_id,x.purchase_page_id,x.access_page_id].join(' '),q)});
      summary.textContent='Показано · '+entries.filter(x=>!x.hidden).length
     };
     list.firstChild.after(row('cites',search,mode,summary));search.oninput=mode.onchange=filter;filter();list.open=true
    }
   }
   if(r.id===c.writing&&i===7)front.prepend(docLink('writing',1,'Правила авторского текста'));
   if(r.id===c.office&&i===0)front.prepend(action('Открыть сравнение цен и состав работ',atlas.goPrices));
   const citations=row("inline");cite(r,i,citations);if(citations.children.length)cells.before(citations)
 }
 function record(r,body){
  if(!cfg().docs)return;
  cite(r,'record',body);
  if(!desk.fieldbook&&r.id===desk.diary&&cfg().docs.yearbook)body.prepend(docLink('yearbook',1,'Читать личный сборник'));
  if(r.details?.tools)body.classList.add('fo-toolpage')
 }
 function pick(type,k,id,run){
  if(id===cfg().writing&&k==='shelf-7')return show('writing');
  run()
 }
 function excerptIndex(ts,add,q){
  if(!cfg().docs)return;
  for(const [id,m] of Object.entries(cfg().docs)){
   if(!rec(m.route))continue;
   add(m.title,'Читать в «Сказке»',[m.name,cfg().aliases?.[id]].join(' '),()=>show(id),8)
  }
  if(!docs||!ts.length||ts.join('').length<4)return;
  const seen=new Set();
  for(const [id,j,txt] of hitWords){
   if(seen.has(id)||!ts.every(t=>txt.includes(t)))continue;
   const m=cfg().docs[id];if(!rec(m.route))continue;
   const fragment=txt.slice(Math.max(0,txt.indexOf(ts[0])-32),txt.indexOf(ts[0])+64);
   add(id==='yearbook'&&desk.fieldbook?m.title+' · '+m.sections[j][1]:m.title+(m.count>1?' · стр. '+(j+1):''),'В тексте · …'+fragment+'…',txt,()=>show(id,j+1,q),-9);
   seen.add(id)
  }
 }
 function find(ts,add,q){
   revision.index(add);const e=cfg(),raw=normalizeQuery(q);leaves.yearSearch(add,ts,q);
   if(!e.version)return;
   for(const [type,groups] of Object.entries(desk.catalog||{}))for(const [category,title,desc,id,k] of groups){
    if(!rec(id)&&id!=='@cases')continue;
    if(normalizeQuery(title)!==raw&&!ts.every(t=>normalizeQuery(title).split(' ').some(w=>w.startsWith(t))))continue;
    const sp=desk.books[id]?.sections[k.split('-')[1]]?.special;
    add(title,category,desc,()=>pick(type,k,id,()=>sp?go('important-files',null,null,sp):id==='@cases'?go('cases'):route(id,k)),15,'desk:'+id+k)
   }
   if(raw==='пра')add('Прайсы','Услуги и цены','',atlas.goPrices,110);
   if(raw.includes('молчан')||raw.includes('твоего'))for(const [title,id,key,desc] of e.pairs||[])if(rec(id))add(title,desc,'',()=>show(key),85);
   const folder=records.find(x=>x.details?.folders&&!x.archived);
   if(folder)add('Карта папок ChatGPT','Входящие','сверка переноса архива переписок',()=>route(folder.id),6);
   if(rec(e.profile)&&/диалог|переписк/.test(raw))add('Весь диалог с Аней','Моя распаковка','полный разговор о работе',()=>route(e.profile,'full'),28);
   if(/прайс|цен|тариф/.test(raw))add('Сравнить прайсы','Услуги и цены','тарифы прайс',atlas.goPrices,14)
 }
 function localSearch(r,ts,add){
   if(!cfg().docs||!ts.length)return;
   revision.index(add,r.id);const matches=new Set();
   for(const [k,values] of Object.entries(cfg().sources))if(k.startsWith(r.id+'/'))for(const [id,no,title] of values){
    matches.add(id);add(title,cfg().docs[id].title,'',()=>show(id,no),3)
   }
   for(const [id,m]of Object.entries(cfg().docs))if(m.route===r.id){
    matches.add(id);add(m.title,'Текст документа',cfg().aliases[id],()=>show(id))
   }
   if(!docs||ts.join('').length<4)return;
   for(const [id,j,txt]of hitWords)if(matches.has(id)&&ts.every(t=>txt.includes(t))){
    const m=cfg().docs[id];
    if(m.route!==r.id)continue;
    add(m.title,'В тексте · стр. '+(j+1),txt,()=>show(id,j+1,ts.join(' ')),-2);matches.delete(id)
   }
 }
 function report(host){
  const c=cfg();if(!c.review)return;
  const content=folder('Что вошло в базу и чего пока нет');
  for(const [title,copy] of c.review)content.append(el('h3','caption',title),text(copy));
  const listing=folder('Опись по проектам на момент сборки');
  for(const [id,[n,m,s,t,q]]of Object.entries(c.report)){
   const r=rec(id);if(!r)continue;
   listing.append(row('stat',action(titleFor(r),()=>route(id)),text('Тем · '+n+'   /   Материалов · '+m+'   /   Источников · '+s+'   /   Задач · '+t+'   /   Вопросов · '+q)))
  }
  content.append(listing);host.append(content)
 }
 return {report,find,localSearch,init,record,profile,identity,docLink,cite,load,show,pricing,pick,trail,start,more,section,excerptIndex,
 ready:()=>!!docs,file:(p)=>byPath.get(p),warning:n=>cfg().warning?.[n.split('/').pop()]}
})();

