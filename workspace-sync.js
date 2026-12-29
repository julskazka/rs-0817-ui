'use strict';
/* Private data only. Credentials are scoped to this browser, never sent to frames or Git. */
window.SkazkaSync=(()=>{
 const repo='julskazka/rs-0817-data', api='https://api.github.com/repos/'+repo;
 const key='skazka.rs-0817-data.access.v2';
 const legacyKeys=['skazka.rs-0817-data.write-remembered.v1','skazka.rs-0817-data.write-session.v1','skazka.rs-0817-data.read-token.v1'];
 let chain=Promise.resolve(),pendingConnect=null,sessionFallback='';
 const get=(store,k)=>{try{return store.getItem(k)||''}catch{return ''}};
 const set=(store,k,v)=>{try{if(v)store.setItem(k,v);else store.removeItem(k);return true}catch{return false}};
 function migrate(){if(get(localStorage,key)||get(sessionStorage,key))return;
  for(const old of legacyKeys){const persistent=get(localStorage,old),session=get(sessionStorage,old),t=persistent||session;if(!t)continue;
   if(persistent){if(!set(localStorage,key,t))sessionFallback=t}else if(!set(sessionStorage,key,t))sessionFallback=t;
   if(get(localStorage,key)||get(sessionStorage,key))for(const k of legacyKeys){set(localStorage,k,'');set(sessionStorage,k,'')}
   return
  }
 }
 migrate();
 const reader=()=>get(sessionStorage,key)||get(localStorage,key)||sessionFallback;
 const writer=reader;
 const cacheName='skazka.private.tab26';
 async function tabPack(text,token=reader()){
  if(!token||!globalThis.crypto?.subtle)return null;
  try{
   const enc=new TextEncoder(),sub=crypto.subtle;
   const k=await sub.importKey('raw',await sub.digest('SHA-256',enc.encode('skazka/tab26/'+token)),'AES-GCM',false,['encrypt','decrypt']);
   if(text===undefined){
    const raw=Uint8Array.from(atob(sessionStorage.getItem(cacheName)||''),v=>v.charCodeAt(0));
    if(raw.length<29)return null;
    const value=await sub.decrypt({name:'AES-GCM',iv:raw.slice(0,12)},k,raw.subarray(12));
    return reader()===token?JSON.parse(new TextDecoder().decode(value)):null
   }
   const iv=crypto.getRandomValues(new Uint8Array(12)),bytes=new Uint8Array(await sub.encrypt({name:'AES-GCM',iv},k,enc.encode(JSON.stringify(text))));
   let bin=String.fromCharCode(...iv);for(let i=0;i<bytes.length;i+=16384)bin+=String.fromCharCode(...bytes.subarray(i,i+16384));
   if(token===reader())set(sessionStorage,cacheName,btoa(bin))
  }catch{return null}
 }
 function rememberAccess(t,{remember=true}={}){if(!t)throw Error('Ключ не введён.');if(reader()!==t)set(sessionStorage,cacheName,'');sessionFallback=t;
  const ok=remember?set(localStorage,key,t):set(sessionStorage,key,t);
  if(ok){set(remember?sessionStorage:localStorage,key,'');for(const k of legacyKeys){set(localStorage,k,'');set(sessionStorage,k,'')}sessionFallback=''}
  return ok
 }
 function forgetAll(){set(sessionStorage,cacheName,'');sessionFallback='';for(const k of [key,...legacyKeys]){set(sessionStorage,k,'');set(localStorage,k,'')}}
 function isRemembered(){const t=reader();return !!t&&get(localStorage,key)===t}
 function rememberCurrent(){const t=reader();return !!t&&rememberAccess(t,{remember:true})}
 const validPath=p=>typeof p==='string'&&/^(?:index|projects|clients|cases|education|solutions|important-files|profile|inbox|archive|ideas|work-journal|tasks|materials|grimoire)\/[a-zA-Z0-9_/-]+\.(?:json|txt|md)$/.test(p)&&!p.includes('..')&&!p.includes('//');
 const validReadPath=p=>typeof p==='string'&&/^(?:index|projects|clients|cases|education|solutions|important-files|profile|inbox|archive|ideas|work-journal|tasks|materials|grimoire)\//.test(p)&&/\.(?:json|txt|md)$/i.test(p)&&!/[\\?#%\u0000-\u001f\u007f]/.test(p)&&p.split('/').every(x=>x&&x!=='.'&&x!=='..');
 function readPath(p){if(!validReadPath(p))throw Error('Недопустимый путь к материалу');return p.split('/').map(encodeURIComponent).join('/')}
 function path(p){if(!validPath(p))throw Error('Недопустимый путь записи');return p.split('/').map(encodeURIComponent).join('/')}
 async function req(endpoint,{method='GET',body,token=reader(),raw=false,binary=false}={}){
  if(!token)throw Error('Подключите ключ GitHub.');
  const ctrl=method==='GET'&&!binary?new AbortController():null;
  const timer=ctrl?setTimeout(()=>ctrl.abort(),25000):null;
  try{
  const res=await fetch(api+endpoint,{signal:ctrl?.signal,method,headers:{Authorization:'Bearer '+token,Accept:raw?'application/vnd.github.raw+json':'application/vnd.github+json','X-GitHub-Api-Version':'2022-11-28',...(body?{'Content-Type':'application/json'}:{})},...(body?{body:JSON.stringify(body)}:{}),cache:'no-store',credentials:'omit',referrerPolicy:'no-referrer',redirect:'error'});
  if(!res.ok){const explanation=res.status===401?' — ключ недействителен или срок действия истёк.':res.status===403?' — GitHub отклонил запрос. Если чтение доступно, менять ключ не требуется; проверьте право Contents: Read and write и ограничения репозитория.':res.status===409||res.status===422?' — конфликт записи, изменения не перезаписаны.':'';const e=Error('GitHub: '+res.status+explanation);e.status=res.status;throw e}
  return await (binary?res.arrayBuffer():raw?res.text():res.json());
  }catch(e){if(ctrl?.signal.aborted)throw Error('GitHub не ответил за 25 секунд. Повторите загрузку.');throw e}
  finally{if(timer)clearTimeout(timer)}
 }
 async function verify(token){const r=await req('',{token});if(r.full_name!==repo||r.private!==true)throw Error('Ожидался закрытый rs-0817-data.');return r}
 function connect({replace=false}={}){
  if(!replace&&reader())return Promise.resolve(true);
  if(pendingConnect)return pendingConnect;
  pendingConnect=new Promise((resolve,reject)=>{
   const d=document.createElement('dialog'),f=document.createElement('form'),h=document.createElement('h2'),p=document.createElement('p'),i=document.createElement('input'),err=document.createElement('p'),save=document.createElement('button'),cancel=document.createElement('button'),a=document.createElement('a');
   d.className='skazka-access-dialog';f.className='skazka-access-form';h.textContent=replace?'Заменить ключ SKAZKA':'Вход в SKAZKA';
   p.textContent='Один ключ для всех разделов и Гримуара. Fine-grained ключ только для rs-0817-data, Contents: Read and write.';
   i.type='password';i.required=true;i.autocomplete='off';i.placeholder='Ключ GitHub';i.setAttribute('aria-label','Ключ GitHub');
   save.textContent='Войти';save.type='submit';cancel.textContent='Отмена';cancel.type='button';
   a.href='https://github.com/settings/personal-access-tokens';a.target='_blank';a.rel='noopener noreferrer';a.textContent='Настройки ключей GitHub';
   const label=document.createElement('label'),remember=document.createElement('input');remember.type='checkbox';remember.checked=true;label.className='skazka-access-remember';label.append(remember,document.createTextNode(' Запомнить на личном устройстве'));
   const note=document.createElement('small');note.textContent='Ключ хранится в браузере и доступен скриптам этого домена. На общем компьютере снимите галочку. Никому не передавайте ключ.';
   err.setAttribute('role','alert');err.className='skazka-access-error';f.append(h,p,a,i,label,note,err,save,cancel);d.append(f);document.body.append(d);
   let done=false;const finish=(ok,e)=>{if(done)return;done=true;i.value='';d.close();d.remove();ok?resolve(true):reject(e||Error('Вход отменён'))};
   cancel.onclick=()=>finish(false);d.oncancel=e=>{e.preventDefault();finish(false)};
   f.onsubmit=async e=>{e.preventDefault();save.disabled=true;err.textContent='Проверяем доступ…';try{const t=i.value.trim();await verify(t);if(!rememberAccess(t,{remember:remember.checked}))alert('Браузер не разрешил запомнить ключ. Он действует до перезагрузки страницы.');finish(true)}catch(e){err.textContent=e.message;save.disabled=false}};
   d.showModal();i.focus();
  }).finally(()=>{pendingConnect=null});return pendingConnect
 }
 function disconnect(){forgetAll()}
 async function readText(p,ref='main',token=reader()){const safe=p==='grimoire/grimoire_library_clean.html'?p:readPath(p);return req('/contents/'+safe+'?ref='+encodeURIComponent(ref),{token,raw:true})}
 async function read(p,ref='main',token=reader()){return JSON.parse(await readText(p,ref,token))}
 const canon=v=>JSON.stringify(v,(_k,x)=>x&&typeof x==='object'&&!Array.isArray(x)?Object.fromEntries(Object.keys(x).sort().map(k=>[k,x[k]])):x);
 const equal=(a,b)=>canon(a)===canon(b);
 const clone=v=>JSON.parse(JSON.stringify(v));
 const id=()=>crypto.randomUUID();
 function exclusive(fn){const run=chain.catch(()=>{}).then(fn);chain=run;return run}
 async function transact(build,message){
  return exclusive(async()=>{
   const token=writer();if(!token)throw Error('Подключите ключ с правом записи.');
   await verify(token);
   for(let attempt=0;attempt<3;attempt++){
    const ref=await req('/git/ref/heads/main',{token}),head=ref.object.sha;
    const commit=await req('/git/commits/'+head,{token});
    const result=await build((p)=>read(p,head,token),token);
    if(!result.entries.length)return result.value;
    const tree=await req('/git/trees',{method:'POST',token,body:{base_tree:commit.tree.sha,tree:result.entries.map(e=>({path:e.path,mode:'100644',type:'blob',content:JSON.stringify(e.value,null,2)+'\n'}))}});
    const next=await req('/git/commits',{method:'POST',token,body:{message,tree:tree.sha,parents:[head]}});
    try{const updated=await req('/git/refs/heads/main',{method:'PATCH',token,body:{sha:next.sha,force:false}});if(updated.object.sha!==next.sha)throw Error('GitHub не подтвердил запись');return result.value}
    catch(e){if(![409,422].includes(e.status)||attempt===2)throw e}
   }
  });
 }
 async function saveWorkspace(changes){
  return transact(async at=>{
   const ix=await at('index/workspace.json');if(ix.schemaVersion!==1||!Array.isArray(ix.records)||!Array.isArray(ix.clients))throw Error('Неизвестный формат индекса.');
   const entries=[],saved=[],now=new Date().toISOString();
   for(const ch of changes){
    const list=ch.kind==='client'?ix.clients:ix.records;
    let item=list.find(x=>x.id===ch.value.id), current=null;
    if(item){current=await at(item.path);if(!ch.base||!equal(current,ch.base))throw Error('Запись «'+ch.value.title+'» изменена в другом месте. Не перезаписана; сохраните черновик и обновите страницу.')}
    else if(ch.base)throw Error('Запись исчезла из индекса; данные не перезаписаны.');
    else {const v=ch.value;const p=ch.kind==='client'?'clients/'+v.id+'.json':v.type+'/'+v.id+'.json';path(p);item={id:v.id,...(ch.kind==='client'?{}:{type:v.type}),path:p};list.push(item)}
    const value={...clone(ch.value),schemaVersion:1,version:(current?.version||0)+1,createdAt:current?.createdAt||ch.value.createdAt||now,updatedAt:now,rights:current?.rights||ch.value.rights||{visibility:'private',publicationApproved:false},source:current?.source||ch.value.source||{description:'Создано в SKAZKA Workspace'}};
    entries.push({path:item.path,value});saved.push({kind:ch.kind,value});
   }
   if(entries.length){ix.updatedAt=now;ix.revision=id();ix.history=[...(ix.history||[]),{id:id(),at:now,action:'workspace-save',recordIds:saved.map(x=>x.value.id)}];entries.push({path:'index/workspace.json',value:ix})}
   return {entries,value:saved}
  },'Save private Workspace changes');
 }
 async function saveGrimoire(base,value){
  return transact(async at=>{const p='grimoire/progress.json',current=await at(p);if(!equal(current,base))throw Error('Гримуар изменён на другом устройстве. Локальная копия сохранена; откройте заново для сверки.');return {entries:equal(current,value)?[]:[{path:p,value}],value:clone(value)}},'Save private Grimoire progress');
 }
 function backup(value,name){const a=document.createElement('a'),u=URL.createObjectURL(new Blob([JSON.stringify(value,null,2)],{type:'application/json'}));a.href=u;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(u),1000)}
 async function readAsset(path){
  if(typeof path!=='string'||!/^(projects|profile|solutions|cases|materials|education|important-files)\//.test(path)||/[\\?#%\x00-\x1f]/.test(path)||path.split('/').some(s=>!s||s==='.'||s==='..'))throw Error('Недопустимый путь');
  return req('/contents/'+path.split('/').map(encodeURIComponent).join('/')+'?ref=main',{raw:true,binary:true})
 }
 return Object.freeze({tabSession:()=>{const token=reader();return {current:()=>!!token&&token===reader(),read:()=>tabPack(undefined,token),save:v=>tabPack(v,token),exists:()=>!!get(sessionStorage,cacheName)}},rootIndex:()=>req('/git/trees/main'),fileIndex:()=>req('/git/trees/main?recursive=1'),readAsset,hasWriter:()=>!!writer(),hasReader:()=>!!reader(),connect,disconnect,verify,rememberAccess,rememberCurrent,isRemembered,forgetAll,readText,read,saveWorkspace,saveGrimoire,equal,clone,backup,id});
})();
