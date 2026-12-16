'use strict';
/* Private metadata is supplied only after authorized read. */
window.SkazkaCatalog=Object.freeze({decorate:function decorate(html,catalog){
 if(!catalog||catalog.schemaVersion!==1||!catalog.channels||typeof catalog.channels!=='object')throw Error('Не удалось прочитать описания Гримуара.');
 const metadata=JSON.stringify(catalog.channels).replace(/</g,'\\u003c').replace(/\u2028/g,'\\u2028').replace(/\u2029/g,'\\u2029');
 const replace=(from,to)=>{if(!html.includes(from))throw Error('Изменился формат Гримуара: '+from.slice(0,55));html=html.replace(from,()=>to)};
 // A fragment link in an opaque srcdoc frame resolves against the parent page URL.
 // Use a real button so opening the catalogue cannot navigate to the login page.
 replace("<a class=\"btn primary\" href=\"#catalog\">Открыть библиотеку <span aria-hidden=\"true\">↘</span></a>","<button class=\"btn primary\" id=\"openCatalog\" type=\"button\">Открыть библиотеку <span aria-hidden=\"true\">↘</span></button>");
 replace('const seedPosts=',"const courseMetadata="+metadata+";for(const c of channels){const m=courseMetadata[c.id];if(m){if(typeof m.category==='string'&&m.category)c.category=m.category;c.courseDescription=m.description;c.courseTags=Array.isArray(m.tags)?m.tags:[];c.courseModules=Array.isArray(m.modules)?m.modules:[];c.courseModuleHay=c.courseModules.map(g=>[g.title,g.description,...(g.lessons||[])].join(' ')).join(' ');c.keywords=[c.keywords,c.courseDescription,...c.courseTags].join(' ')}};\nconst seedPosts=");
 replace("function stats(){",`let moduleScope=null;
function courseDetails(c){if(!c.courseDescription)return '';return '<p class="course-description">'+esc(c.courseDescription)+'</p><div class="tags course-tags">'+(c.courseTags||[]).map(t=>'<button type="button" class="tag course-tag" data-course-tag="'+esc(t)+'">'+esc(t)+'</button>').join('')+'</div>'}
function moduleDetails(c,scoped=false){
 const all=c.courseModules||[];if(!all.length)return '';
 const selected=scoped&&moduleScope&&moduleScope.channelId===c.id;
 const list=selected?all.filter(g=>g.id===moduleScope.id):all;
 const body=list.map(g=>'<details class="module-card" '+(selected?'open':'')+'><summary><span>'+esc(g.title)+'</span><small>'+g.counts.records+' записей</small></summary><div class="module-body">'+(g.description?'<p>'+esc(g.description)+'</p>':'')+(g.lessons?.length?'<div class="module-caption">Что есть по названиям материалов</div><ul>'+g.lessons.map(t=>'<li>'+esc(t)+'</li>').join('')+'</ul>':'<p class="module-caption">Названия уроков не раскрыты.</p>')+'<p class="module-caption">'+[g.counts.video+' видео',g.counts.audio?g.counts.audio+' аудио':'',g.counts.files?g.counts.files+' файлов':''].filter(Boolean).join(' · ')+'</p><button type="button" class="btn" data-module-course="'+esc(c.id)+'" data-module-id="'+esc(g.id)+'">Открыть материалы ('+g.counts.records+')</button></div></details>').join('');
 return '<details class="module-outline" '+(scoped?'open':'')+'><summary>'+(selected?'Выбранный раздел':'Содержание: '+all.length+' разделов')+'</summary><p class="module-caption">Темы восстановлены по описи, заголовкам и подписанным файлам; это не пересказ видео и документов. Числа включают все записи раздела, не только уроки.</p>'+(selected?'<button class="btn" type="button" data-module-all="true">Все материалы курса</button>':'')+body+'</details>';
}
function stats(){`);
 replace("</div>\${tab==='channels'?\`<p class=\"source\">","</div>\${tab==='channels'?courseDetails(c):''}\${tab==='channels'?\`<p class=\"source\">");
 const oldOutline="\${c.sections.length||c.topics.length?\`<details><summary>Модули и темы</summary><ul class=\"course-scope-list\">\${[...c.sections,...c.topics.map(t=>t.name+' ('+t.count+')')].map(t=>\`<li>\${esc(t)}</li>\`).join('')}</ul></details>\`:''}";
 replace(oldOutline,"\${moduleDetails(c)}");
 replace("\${scoped.inventoryNotes?","\${courseDetails(scoped)}\${moduleDetails(scoped,true)}\${scoped.inventoryNotes?");
 replace("function resetScope(){scopeId='';topicScope='';sectionScope='';page=1}","function resetScope(){scopeId='';topicScope='';sectionScope='';moduleScope=null;page=1}");
 replace("if(scopeId&&c.id!==scopeId||topicScope&&x.topic!==topicScope||sectionScope&&x.section!==sectionScope)return false;","if(scopeId&&c.id!==scopeId||topicScope&&x.topic!==topicScope||sectionScope&&x.section!==sectionScope||moduleScope&&!moduleScope.members.has(x.id))return false;");
 replace("c.inventoryName,c.inventoryNotes,p.notes","c.inventoryName,c.inventoryNotes,c.courseModuleHay,p.notes");
 replace("if(e.target.id==='topicScope')","if(['topicScope','sectionScope'].includes(e.target.id))moduleScope=null;if(e.target.id==='topicScope')");
 replace("</style>",` .course-description{font-size:14px;line-height:1.55;margin:10px 0;color:var(--ink)}.course-tags{display:flex;flex-wrap:wrap;gap:5px;margin:8px 0 14px}.course-tag{font:inherit;font-size:12px;line-height:1.25;color:inherit;cursor:pointer;border:1px solid var(--line);white-space:normal;text-align:left}.course-tag:hover{border-color:var(--green)}.module-outline{margin:12px 0}.module-card{margin:8px 0;padding:8px 10px;border:1px solid var(--line);border-radius:8px;overflow-wrap:anywhere}.module-card summary{display:flex;flex-wrap:wrap;gap:5px 12px;align-items:baseline;color:var(--green);font-weight:600;cursor:pointer}.module-card summary:before{content:'▸';font-size:12px}.module-card[open] summary:before{content:'▾'}.module-card summary small{font-weight:400;color:var(--muted);font-size:12px}.module-body p,.module-body ul{margin:8px 0}.module-body ul{padding-left:20px;line-height:1.5}.module-body li{margin:5px 0}.module-caption{font-size:12px;color:var(--muted);line-height:1.5}.module-body button{margin-top:5px} </style>`);
 replace("finally{e.target.value=''}};render();\n</script>",`finally{e.target.value=''}};document.addEventListener('click',e=>{
 const b=e.target.closest('[data-course-tag],[data-module-id],[data-module-all]');if(!b)return;
 if(b.dataset.moduleAll){moduleScope=null;topicScope='';sectionScope='';page=1;render();return}
 if(b.dataset.moduleId){const c=channel(b.dataset.moduleCourse),g=c?.courseModules?.find(x=>x.id===b.dataset.moduleId);if(!g)return;resetScope();scopeId=c.id;moduleScope={channelId:c.id,id:g.id,members:new Set(g.members||[])};tab='posts';category='Все разделы';$('q').value='';$('status').value='all';$('favorite').value='all';$('typeFilter').value='all';$('coverage').value='all';render();$('catalog').scrollIntoView({behavior:'smooth'});return}
 resetScope();tab='channels';category='Все разделы';$('q').value=b.dataset.courseTag;$('status').value='all';$('favorite').value='all';$('coverage').value='all';render();$('catalog').scrollIntoView({behavior:'smooth'})
 });$('openCatalog').addEventListener('click',()=>{$('catalog').scrollIntoView({behavior:'smooth',block:'start'})});render();\n</script>`);
 return html;
}});
