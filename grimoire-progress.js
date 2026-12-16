'use strict';
/* Private progress, with opaque sandbox and an explicit parent bridge. */
window.SkazkaGrimoireProgress=(function createProgress(){
 const api=window.SkazkaSync, KEY='grimoire-library-v1', BASE='skazka.grimoire.last-remote.v1', PATH='grimoire/progress.json';
 const empty=()=>({posts:[],personal:{},imports:{}});
 const valid=v=>v&&Array.isArray(v.posts)&&v.personal&&typeof v.personal==='object'&&!Array.isArray(v.personal)&&v.imports&&typeof v.imports==='object'&&!Array.isArray(v.imports);
 const normalized=v=>{if(!valid(v))throw Error('Некорректный файл прогресса');return {posts:v.posts,personal:v.personal,imports:v.imports}};
 function readLocal(k){try{const v=JSON.parse(localStorage.getItem(k)||'null');return valid(v)?normalized(v):null}catch{return null}}
 function store(k,v){try{localStorage.setItem(k,JSON.stringify(v));return true}catch{return false}}
 function merge(base,local,remote){
  const conflicts=[];
  function mapMerge(b,l,r,label){
   const out=Object.create(null),keys=new Set([...Object.keys(b),...Object.keys(l),...Object.keys(r)]);
   for(const k of keys){let x=b[k],y=l[k],z=r[k],v;if(api.equal(y,z))v=y;else if(api.equal(y,x))v=z;else if(api.equal(z,x))v=y;else {conflicts.push(label+': '+k);v=y}if(v!==undefined)out[k]=v}
   return out;
  }
  const byId=a=>Object.fromEntries(a.filter(p=>p&&typeof p.id==='string').map(p=>[p.id,p]));
  const value={posts:Object.values(mapMerge(byId(base.posts),byId(local.posts),byId(remote.posts),'материал')),personal:mapMerge(base.personal,local.personal,remote.personal,'заметка/статус'),imports:mapMerge(base.imports,local.imports,remote.imports,'импорт')};
  return {value,conflicts};
 }
 let local=empty(),remote=empty(),nonce='',frame,status,action,backup,reset,busy=false,dirty=false,blocked=false,err='',authError=false,timer;
 function update(){
  dirty=!api.equal(local,remote);
  status.textContent=err?'Не синхронизировано · '+err:busy?'Сохраняем в закрытый GitHub…':dirty?'Локальная копия · ожидает сохранения':'Прогресс сохранён в GitHub';
  action.textContent=authError?'Заменить ключ записи':api.hasWriter()?'Сохранить сейчас':'Подключить запись';action.disabled=busy;
  backup.hidden=!dirty&&!err;reset.hidden=!blocked;
 }
 function prepare(html,value){
  const safe=JSON.stringify(JSON.stringify(value)).replace(/</g,'\\u003c').replace(/\u2028/g,'\\u2028').replace(/\u2029/g,'\\u2029');
  const oldGet='localStorage.getItem(KEY)',oldSet='localStorage.setItem(KEY,JSON.stringify({...db,posts:db.posts.filter(p=>!seedIds.has(p.id)||p!==seedById.get(p.id))}))';
  if(!html.includes(oldGet)||!html.includes(oldSet))throw Error('Формат сохранения Гримуара изменился.');
  return html.replace(oldGet,()=>safe).replace(oldSet,()=>`parent.postMessage({type:'skazka-grimoire-progress-v1',nonce:${JSON.stringify(nonce)},value:{...db,posts:db.posts.filter(p=>!seedIds.has(p.id)||p!==seedById.get(p.id))}},'*')`).replace("toast('Запись сохранена')","toast('Изменение принято. Статус синхронизации — сверху.')");
 }
 function open(html,cloud,ui){
  ({frame,status,action,backup,reset}=ui);remote=normalized(cloud);const prior=readLocal(KEY),baseline=readLocal(BASE);
  const result=prior?merge(baseline||empty(),prior,remote):{value:remote,conflicts:[]};
  local=normalized(result.value);blocked=result.conflicts.length>0;err=blocked?'Есть различия с другой копией. Скачайте черновик перед выбором версии.':'';
  nonce=crypto.randomUUID();frame.removeAttribute('src');frame.setAttribute('sandbox','allow-scripts allow-modals allow-downloads allow-popups allow-popups-to-escape-sandbox');
  frame.srcdoc=prepare(html,local);
  if(!store(KEY,local)&&!err)err='Браузер не смог сохранить локальную копию. Скачайте резервную копию.';
  if(!blocked)store(BASE,remote);
  action.onclick=async()=>{try{if(blocked){update();return}if(!api.hasWriter()||authError)await api.connect({replace:authError});authError=false;err='';await flush()}catch(e){err=e.message;update()}};
  backup.onclick=()=>api.backup({version:1,...local},'grimoire-unsynced-backup.json');
  reset.onclick=()=>{if(!confirm('Скачать локальную копию и открыть версию из GitHub? Локальные изменения останутся в скачанном файле.'))return;api.backup({version:1,...local},'grimoire-conflict-backup.json');local=api.clone(remote);blocked=false;err='';store(KEY,local);store(BASE,remote);nonce=crypto.randomUUID();frame.srcdoc=prepare(html,local);update()};
  update();if(dirty&&!blocked&&api.hasWriter())schedule();
 }
 function schedule(){clearTimeout(timer);if(!busy&&!blocked&&!authError&&api.hasWriter())timer=setTimeout(flush,450)}
 async function flush(){
  if(!frame||busy||blocked)return;update();if(!dirty||!api.hasWriter())return;busy=true;err='';update();
  const sent=api.clone(local);
  try{const saved=await api.saveGrimoire(remote,sent);remote=normalized(saved);store(BASE,remote);store(KEY,local)}
  catch(e){authError=[401,403,404].includes(e.status);err=e.message;try{const latest=normalized(await api.read(PATH));if(!api.equal(latest,remote)){remote=latest;blocked=true;err='Прогресс изменён на другом устройстве. Скачайте черновик и откройте Гримуар заново для сверки.'}}catch{}}
  finally{busy=false;update();if(dirty&&!err)schedule()}
 }
 window.addEventListener('message',e=>{if(!frame||e.source!==frame.contentWindow||e.origin!=='null'||e.data?.type!=='skazka-grimoire-progress-v1'||e.data.nonce!==nonce||!valid(e.data.value))return;local=normalized(e.data.value);if(!store(KEY,local))err='Браузер не смог сохранить локальную копию. Скачайте резервную копию.';else if(!blocked&&!authError)err='';update();schedule()});
 window.addEventListener('beforeunload',e=>{if(dirty||busy){e.preventDefault();e.returnValue=''}});
 return Object.freeze({open,merge});
})();
