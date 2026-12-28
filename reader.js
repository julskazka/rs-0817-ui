'use strict';
(()=>{
const base='https://github.com/julskazka/rs-0817-data/blob/main/';
const textTypes=/\.(md|txt|css|m?js|py|json|csv|xml|ya?ml|html?)$/i;
const supported=/\.(md|txt|css|m?js|py|json|csv|xml|ya?ml|html?|png|jpe?g|gif|webp|pdf|zip|docx|pptx)$/i;
function objectLink(bytes,type){
 const url=URL.createObjectURL(new Blob([bytes],{type}));
 dlg.addEventListener('close',()=>URL.revokeObjectURL(url),{once:true});return url
}
function staticView(input,host,name){
 const tpl=node('template');tpl.innerHTML=input;
 const extCss=[...tpl.content.querySelectorAll('style')].map(x=>x.textContent).join('\n');
 const allowed=new Set(('article aside main section header footer nav h1 h2 h3 h4 h5 h6 div p a em span b small i strong big sup sub pre code table tbody td thead th tr caption summary details figure figcaption picture img source blockquote dl dt dd hr br ul ol li label time button mark u s address q center abbr del').split(' '));
 const safeDoc=document.implementation.createHTMLDocument('');
 const rules=['html,body{max-width:100%;overflow-x:hidden}img{max-width:100%}*{animation:none!important;transition:none!important;scroll-behavior:auto!important}'];
 function copy(src,parent){
  for(const n of src.childNodes){
   if(n.nodeType===3){if(!n.nodeValue.includes('function installNotibotIntegration'))parent.append(safeDoc.createTextNode(n.nodeValue));continue}
   if(n.nodeType!==1||!allowed.has(n.localName)||n.namespaceURI!=='http://www.w3.org/1999/xhtml')continue;
   const a=safeDoc.createElement(n.localName);
   for(const attr of ['id','class','alt','lang','dir','colspan','rowspan','open'])if(n.hasAttribute(attr))a.setAttribute(attr,n.getAttribute(attr));
   if(n.localName==='img'&&/^data:image\/(png|gif|jpeg|webp);base64,/i.test(n.getAttribute('src')||''))a.src=n.getAttribute('src');
   if(n.hasAttribute('style')){
    const k='n'+rules.length;a.dataset.fo=k;
    rules.push('[data-fo="'+k+'"]{'+n.getAttribute('style')+'}')
   }
   parent.append(a);copy(n,a)
  }
 }
 copy(tpl.content,safeDoc.body);
 safeDoc.body.querySelectorAll('.toolbar,#mode,.builder-toolbar').forEach(x=>x.remove());
 if(!safeDoc.body.textContent.trim()&&!safeDoc.body.querySelector('img'))return false;
 rules.push('body,main,#app,.app,.content,.page{filter:none!important;backdrop-filter:none!important;opacity:1!important;visibility:visible!important}body,html{overflow-y:auto!important}*{filter:none!important;backdrop-filter:none!important;animation:none!important}button,a{pointer-events:none!important}');
 const styles='data:text/css;charset=utf-8,'+encodeURIComponent([extCss,...rules].join('\n').replace(/@import[^;]*(;|$)/gi,'').replace(/url\s*\([^)]*\)/gi,'none'));
 const markup='<!doctype html><html lang="ru"><head><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="default-src \'none\';style-src data:;img-src data:;form-action \'none\';base-uri \'none\'"><meta name="viewport" content="width=device-width, initial-scale=1"><link rel="stylesheet" href="'+styles+'"></head>'+safeDoc.body.outerHTML+'</html>';
 const view=node('iframe','fo-visual');view.title=name;view.setAttribute('sandbox','');view.referrerPolicy='no-referrer';
 view.src=objectLink(markup,'text/html;charset=utf-8');
 host.append(node('p','fo-caption','Макет без внешних изображений и интерактивных действий.'),view);return true
}

function show(bytes,name,host,depth=0){
 const ext=name.split('.').pop().toLowerCase(),mime={pdf:'application/pdf',png:'image/png',jpg:'image/jpeg',jpeg:'image/jpeg',gif:'image/gif',webp:'image/webp'}[ext];
 host.replaceChildren();
 const download=node('a','pv-btn','Скачать файл');download.download=name;download.href=objectLink(bytes,'application/octet-stream');host.append(download);
 if(ext==='pdf'){
   if(!new TextDecoder().decode(bytes.slice(0,5)).startsWith('%PDF-'))throw Error('Некорректный PDF');
   const frame=node('iframe','sk-frame');frame.title=name;frame.src=objectLink(bytes,mime);host.append(frame);return
 }
 if(mime){const img=node('img','sk-image');img.alt=name;img.src=objectLink(bytes,mime);host.append(img);return}
 if(textTypes.test(name)){
   let value=new TextDecoder().decode(bytes);
   if(/html?$/.test(ext)){
     let visual=false;try{visual=!!staticView(value,host,name)}catch{}
     const template=node('template');template.innerHTML=value;
     template.content.querySelectorAll('script,style,noscript,svg,template,head,iframe,object').forEach(x=>x.remove());
     template.content.querySelectorAll('p,br,section,h1,h2,h3,div,li,tr').forEach(x=>x.after('\n'));
     value=template.content.textContent.replace(/\s*\n\s*/g,'\n').trim()||'В этом HTML нет статического текста.';
     const words=node('details','lv-fold');words.open=!visual;words.append(node('summary','lv-summary','Читать текст страницы'),node('pre','sk-plain',value));host.append(words);return
   }
   host.append(node('pre','sk-plain',value));return
 }
 if(depth>2||!['zip','docx','pptx'].includes(ext))return;
 let total=0;
 const docs=fflate.unzipSync(bytes,{filter:f=>{
   if(f.name.startsWith('__MACOSX/')||f.name.split('/').includes('..'))return false;
   if(ext==='zip'?!supported.test(f.name):!/^word\/document\.xml$|^ppt\/slides\/slide\d+\.xml$/.test(f.name))return false;
   if(f.originalSize>40000000||(total+=f.originalSize)>85000000)throw Error('Архив слишком большой для просмотра');
   return true
 }});
 const files=Object.keys(docs).sort((a,b)=>a.localeCompare(b,'ru',{numeric:true}));
 if(!files.length)host.append(node('p','','Нет доступных для чтения документов.'));
 for(const file of files){
   if(ext==='zip'){
     const item=node('details','sk-fold'),panel=node('div','sk-view');item.append(node('summary','',file),panel);
     const note=folio.warning(file);if(note){item.append(node('p','fo-disclaimer',note));item.open=true;host.append(item);continue}
     item.ontoggle=()=>{if(item.open&&!panel.children.length)try{show(docs[file],file.split('/').pop(),panel,depth+1)}catch(e){panel.textContent=e.message}};
     host.append(item)
   }else{
     const doc=new DOMParser().parseFromString(new TextDecoder().decode(docs[file]),'application/xml');
     if(ext==='pptx')host.append(node('h3','','Слайд '+file.match(/\d+/)[0]));
     for(const p of doc.getElementsByTagNameNS('*','p')){
       const t=Array.from(p.getElementsByTagNameNS('*','t'),n=>n.textContent).join('');
       if(t)host.append(node('p','',t))
     }
   }
 }
}
async function openFile(path,entry,title){
 const b=modal(title);b.classList.add('pj-source-modal');const area=node('div','sk-view','Открываю материал…');b.append(area);
 try{
  path=desk.edition?.mirrors?.[path]||path;
   const parts=entry?.parts?.length?entry.parts:[{path}];const chunks=[];
  for(const part of parts){
   if(!area.isConnected||!dlg.open)return;
   const data=await window.SkazkaSync.readAsset(part.path);
   if(part.size&&data.byteLength!==part.size)throw Error('Размер файла не совпадает с описью');
   chunks.push(data)
  }
  const bytes=new Uint8Array(await new Blob(chunks).arrayBuffer());
  if(entry?.sha256){
   const sum=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),v=>v.toString(16).padStart(2,'0')).join('');
   if(sum!==entry.sha256)throw Error('Не удалось подтвердить целостность файла')
  }
  if(area.isConnected&&dlg.open)show(bytes,entry?.name||path.split('/').pop(),area)
 }catch(e){area.textContent='Не удалось показать файл. '+e.message}
}
document.addEventListener('click',e=>{
 const a=e.target.closest('a[href]');if(!a||a.download||e.defaultPrevented)return;
 const url=new URL(a.href),title=a.textContent.trim();
 if(url.href.startsWith(base)){
   let path;try{path=url.pathname.split('/blob/main/')[1].split('/').map(decodeURIComponent).join('/')}catch{return}
   if(!supported.test(path))return;
   if(desk.fieldbook?.year&&path===desk.fieldbook.year.file){e.preventDefault();leaves.goYear(0);return}
   e.preventDefault();
   if(/\.(md|txt)$/i.test(path))window.SkazkaReadText(path,title);
   else openFile(path,null,title);
 }else if(url.origin==='https://chatgpt.com'&&url.pathname==='/library'){
   const key=url.searchParams.get('file_id');if(!key)return;
   const entry=records.flatMap(r=>r.details?.storedFiles||[]).find(x=>x.libraryFileId===key);
   if(!entry)return;
   e.preventDefault();openFile(entry.path,entry,entry.name)
 }else if(url.origin===location.origin&&url.pathname===location.pathname&&url.searchParams.get('record')){
   const r=records.find(x=>x.id===url.searchParams.get('record')&&!x.archived);if(r){e.preventDefault();close();go(r.type,r.client||null,r.id)}
 }
});
})();