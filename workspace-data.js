'use strict';
/* Read-only access to the private Workspace data. The owner supplies a repository-scoped read token in Grimoire. No data or credentials in the public repository. */
window.SkazkaData=(()=>{
 const keyName='skazka.rs-0817-data.read-token.v1', api='https://api.github.com/repos/julskazka/rs-0817-data/contents/';
 function hasKey(){return window.SkazkaSync.hasReader()}
 const validReadPath=p=>typeof p==='string'&&/^(?:index|projects|clients|cases|education|solutions|important-files|profile|inbox|archive|ideas|work-journal|tasks|materials|grimoire)\//.test(p)&&/\.(?:json|txt|md)$/i.test(p)&&!/[\\?#%\u0000-\u001f\u007f]/.test(p)&&p.split('/').every(x=>x&&x!=='.'&&x!=='..');
 function allowed(path){return validReadPath(path)}
 async function readText(path){if(!allowed(path))throw Error('Недопустимый путь к материалу.');return window.SkazkaSync.readText(path)}
 async function json(path){const data=await window.SkazkaSync.read(path);if(!data||typeof data!=='object'||Array.isArray(data))throw Error('Некорректный формат записи.');return data}
 async function index(){const data=await json('index/workspace.json');if(data.schemaVersion!==1||!Array.isArray(data.records)||!Array.isArray(data.clients??[]))throw Error('Неподдерживаемая версия индекса.');return data}
 async function fullLoad(){const ix=await index();const clients=await Promise.all((ix.clients||[]).map(async entry=>{const c=await json(entry.path);if(c.id!==entry.id||typeof c.title!=='string')throw Error('Некорректная карточка заказчика.');return c}));const records=await Promise.all(ix.records.map(async entry=>{const r=await json(entry.path);if(r.id!==entry.id||r.type!==entry.type||typeof r.title!=='string'||(r.type==='projects'&&r.client&&!clients.some(c=>c.id===r.client)))throw Error('Некорректная карточка проекта.');return r}));return installBoards({index:ix,clients,records})}

function installBoards(payload){
 payload.initial=new Map();
 for(const r of payload.records){
  const example=payload.index.readingGuide?.[r.id]?.blueprint;
  if(!example||!r.space)continue;
  const list=r.space.boards||[];
  if(list.some(x=>x.id===example.id||x.nodes?.length))continue;
  payload.initial.set(r.id,JSON.parse(JSON.stringify(r)));r.space.boards=list;
  const copy=JSON.parse(JSON.stringify(example));
  if(list.length===1&&list[0].title==='Общая доска'&&!list[0].links?.length)list.splice(0,1,copy);else list.unshift(copy)
 }
 return payload
}
 async function load(){
   const api=window.SkazkaSync;
   if(!api.fileIndex||!window.fflate)return fullLoad();
   let paths,stored;
   try{
     const [tree,pack]=await Promise.all([api.fileIndex(),api.read('index/quick5.json')]);
     if(tree.truncated||pack.v!==1)throw Error('Неполная опись');
     paths=new Map(tree.tree.filter(x=>x.type==='blob').map(x=>[x.path,x.sha]));
     const encoded=atob(pack.data),zip=Uint8Array.from(encoded,x=>x.charCodeAt(0));
     const rows=JSON.parse(new TextDecoder().decode(window.fflate.gunzipSync(zip)));
     stored=new Map(rows.map(([path,sha,value])=>[path,{sha,value}]));
     if(pack.indexCache?.sha===paths.get('index/workspace.json'))stored.set('index/workspace.json',pack.indexCache);
   }catch{return fullLoad()}
   const one=async path=>{
     if(!allowed(path))throw Error('Путь вне библиотеки');
     const found=stored.get(path);
     if(found&&found.sha&&found.sha===paths.get(path))return found.value;
     return json(path)
   };
   const ix=await one('index/workspace.json');
   if(ix.schemaVersion!==1||!Array.isArray(ix.records)||!Array.isArray(ix.clients))return fullLoad();
   const readList=arr=>Promise.all(arr.map(async item=>{
     const x=await one(item.path);
     if(x.id!==item.id||typeof x.title!=='string'||(item.type&&x.type!==item.type))throw Error('Проверьте запись '+item.id);
     return x
   }));
   const [clients,records]=await Promise.all([readList(ix.clients),readList(ix.records)]);
   if(records.some(x=>x.type==='projects'&&x.client&&!clients.some(c=>c.id===x.client)))throw Error('Не найден заказчик');
   return installBoards({index:ix,clients,records})
 }
 return Object.freeze({hasKey,index,load,readText});
})();
