'use strict';
/* Private data only. Credentials are scoped to this browser, never sent to frames or Git. */
window.SkazkaSync=(()=>{
 const repo='julskazka/rs-0817-data', api='https://api.github.com/repos/'+repo;
 const readKey='skazka.rs-0817-data.read-token.v1', writeKey='skazka.rs-0817-data.write-session.v1', rememberedWriteKey='skazka.rs-0817-data.write-remembered.v1';
 let memory='', chain=Promise.resolve();
 const get=(store,k)=>{try{return store.getItem(k)||''}catch{return ''}};
 const writer=()=>memory||get(sessionStorage,writeKey)||get(localStorage,rememberedWriteKey);
 const reader=()=>writer()||get(sessionStorage,readKey)||get(localStorage,readKey);
 const set=(store,k,v)=>{try{if(v)store.setItem(k,v);else store.removeItem(k);return true}catch{return false}};
 function rememberAccess(t,{write=false,remember=true}={}){if(!t)throw Error('Ключ не введён.');if(write){memory=t;set(sessionStorage,writeKey,t);const ok=set(localStorage,rememberedWriteKey,remember?t:'');return !remember||ok}set(sessionStorage,readKey,t);const ok=set(localStorage,readKey,remember?t:'');return !remember||ok}
 function forgetAll(){disconnect();set(sessionStorage,readKey,'');set(localStorage,readKey,'');}
 function isRemembered(){const t=reader();return !!t&&(writer()?get(localStorage,rememberedWriteKey)===t:get(localStorage,readKey)===t)}
 function rememberCurrent(){const t=reader();return !!t&&rememberAccess(t,{write:!!writer(),remember:true})}
 const validPath=p=>typeof p==='string'&&/^(?:index|projects|clients|cases|education|solutions|important-files|profile|inbox|archive|ideas|work-journal|tasks|materials|grimoire)\/[a-zA-Z0-9_/-]+\.(?:json|txt|md)$/.test(p)&&!p.includes('..')&&!p.includes('//');
 function path(p){if(!validPath(p))throw Error('Недопустимый путь записи');return p.split('/').map(encodeURIComponent).join('/')}
 async function req(endpoint,{method='GET',body,token=reader(),raw=false}={}){
  if(!token)throw Error('Подключите ключ GitHub.');
  const res=await fetch(api+endpoint,{method,headers:{Authorization:'Bearer '+token,Accept:raw?'application/vnd.github.raw+json':'application/vnd.github+json','X-GitHub-Api-Version':'2022-11-28',...(body?{'Content-Type':'application/json'}:{})},...(body?{body:JSON.stringify(body)}:{}),cache:'no-store',credentials:'omit',referrerPolicy:'no-referrer',redirect:'error'});
  if(!res.ok){const e=Error('GitHub: '+res.status+([401,403].includes(res.status)?' — проверьте ключ и Contents: Read and write.':res.status===409||res.status===422?' — конфликт записи, повторите после сверки.':''));e.status=res.status;throw e}
  return raw?res.text():res.json();
 }
 async function verify(token){const r=await req('',{token});if(r.full_name!==repo||r.private!==true)throw Error('Ожидался закрытый rs-0817-data.');return r}
 function connect(){
  return new Promise((resolve,reject)=>{
   const d=document.createElement('dialog'),f=document.createElement('form'),h=document.createElement('h2'),p=document.createElement('p'),i=document.createElement('input'),err=document.createElement('p'),save=document.createElement('button'),cancel=document.createElement('button'),a=document.createElement('a');
   d.style.cssText='max-width:min(440px,90vw);border:1px solid #aebcaf;border-radius:12px;padding:24px;color:#283c37;background:#fffdf6';f.style.cssText='display:grid;gap:12px';h.textContent='Подключить сохранение в GitHub';p.textContent='Ключ GitHub только для rs-0817-data, Contents: Read and write. Не отправляйте его в чат.';i.type='password';i.required=true;i.autocomplete='off';i.placeholder='Ключ GitHub';i.setAttribute('aria-label','Ключ для записи');save.textContent='Подключить';save.type='submit';cancel.textContent='Отмена';cancel.type='button';a.href='https://github.com/settings/personal-access-tokens';a.target='_blank';a.rel='noopener noreferrer';a.textContent='Настройки ключей GitHub';const label=document.createElement('label'),remember=document.createElement('input');remember.type='checkbox';remember.checked=true;label.append(remember,document.createTextNode(' Запомнить на этом личном устройстве'));const note=document.createElement('small');note.textContent='При запоминании ключ записи хранится в браузере и доступен скриптам этого домена. На общем компьютере снимите галочку.';err.setAttribute('role','alert');f.append(h,p,a,i,label,note,err,save,cancel);d.append(f);document.body.append(d);
   let done=false;const finish=(ok,e)=>{if(done)return;done=true;i.value='';d.close();d.remove();ok?resolve(true):reject(e||Error('Подключение отменено'))};
   cancel.onclick=()=>finish(false);d.oncancel=e=>{e.preventDefault();finish(false)};
   f.onsubmit=async e=>{e.preventDefault();save.disabled=true;err.textContent='Проверяем доступ…';try{const t=i.value.trim();await verify(t);const saved=rememberAccess(t,{write:true,remember:remember.checked});if(!saved)alert('Браузер не разрешил запомнить ключ. Он действует в текущей вкладке.');finish(true)}catch(e){err.textContent=e.message;save.disabled=false}};
   if(reader()&&!writer()){const reuse=document.createElement('button');reuse.type='button';reuse.textContent='Использовать уже сохранённый ключ';reuse.onclick=()=>{const t=reader();if(!t)return;const saved=rememberAccess(t,{write:true,remember:remember.checked});if(!saved)alert('Браузер не разрешил запомнить ключ.');finish(true)};f.insertBefore(reuse,cancel)}d.showModal();i.focus();
  });
 }
 function disconnect(){memory='';set(sessionStorage,writeKey,'');set(localStorage,rememberedWriteKey,'')}
 async function readText(p,ref='main',token=reader()){const safe=p==='grimoire/grimoire_library_clean.html'?p:path(p);return req('/contents/'+safe+'?ref='+encodeURIComponent(ref),{token,raw:true})}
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
 return Object.freeze({hasWriter:()=>!!writer(),hasReader:()=>!!reader(),connect,disconnect,verify,rememberAccess,rememberCurrent,isRemembered,forgetAll,readText,read,saveWorkspace,saveGrimoire,equal,clone,backup,id});
})();
