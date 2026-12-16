'use strict';
/* Read-only access to the private Workspace data. The owner supplies a repository-scoped read token in Grimoire. No data or credentials in the public repository. */
window.SkazkaData=(()=>{
 const keyName='skazka.rs-0817-data.read-token.v1', api='https://api.github.com/repos/julskazka/rs-0817-data/contents/';
 function hasKey(){try{return !!localStorage.getItem(keyName)}catch{return false}}
 function allowed(path){return typeof path==='string'&&/^(?:index|projects|cases|education|solutions|important-files|profile|inbox|archive|ideas|work-journal)\/[a-zA-Z0-9_/-]+\.(?:json|txt|md)$/.test(path)&&!path.includes('..')&&!path.includes('//')}
 async function readText(path){if(!allowed(path))throw Error('Недопустимый путь к материалу.');let key;try{key=localStorage.getItem(keyName)}catch{}if(!key)throw Error('Сначала откройте Гримуар и запомните ключ для закрытой базы.');const response=await fetch(api+path.split('/').map(encodeURIComponent).join('/')+'?ref=main',{headers:{Accept:'application/vnd.github.raw+json',Authorization:'Bearer '+key},cache:'no-store',credentials:'omit',referrerPolicy:'no-referrer',redirect:'error'});key='';if(!response.ok)throw Error('GitHub не предоставил данные (код '+response.status+'). Проверьте доступ к rs-0817-data.');return response.text()}
 async function json(path){const data=JSON.parse(await readText(path));if(!data||typeof data!=='object'||Array.isArray(data))throw Error('Некорректный формат записи.');return data}
 async function index(){const data=await json('index/workspace.json');if(data.schemaVersion!==1||!Array.isArray(data.records)||!Array.isArray(data.clients??[]))throw Error('Неподдерживаемая версия индекса.');return data}
 async function load(){const ix=await index();const clients=await Promise.all((ix.clients||[]).map(async entry=>{const c=await json(entry.path);if(c.id!==entry.id||typeof c.title!=='string')throw Error('Некорректная карточка заказчика.');return c}));const records=await Promise.all(ix.records.map(async entry=>{const r=await json(entry.path);if(r.id!==entry.id||r.type!==entry.type||typeof r.title!=='string'||(r.type==='projects'&&r.client&&!clients.some(c=>c.id===r.client)))throw Error('Некорректная карточка проекта.');return r}));return {index:ix,clients,records}}
 return Object.freeze({hasKey,index,load,readText});
})();
