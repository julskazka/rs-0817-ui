'use strict';
/* Private metadata is supplied after authorized read. */
window.SkazkaCatalog=Object.freeze({decorate:function decorate(html,catalog){
 if(!catalog||catalog.schemaVersion!==1||!catalog.channels||typeof catalog.channels!=='object')throw Error('Не удалось прочитать описания Гримуара.');
 const metadata=JSON.stringify(catalog.channels).replace(/</g,'\\u003c').replace(/\u2028/g,'\\u2028').replace(/\u2029/g,'\\u2029');
 const replace=(from,to)=>{if(!html.includes(from))throw Error('Изменился формат Гримуара: '+from.slice(0,55));html=html.replace(from,()=>to)};
 replace('const seedPosts=',"const courseMetadata="+metadata+";for(const c of channels){const m=courseMetadata[c.id];if(m){c.courseDescription=m.description;c.courseTags=Array.isArray(m.tags)?m.tags:[];c.keywords=[c.keywords,c.courseDescription,...c.courseTags].join(' ')}};\nconst seedPosts=");
 replace("function stats(){","function courseDetails(c){if(!c.courseDescription)return '';return '<p class=\"course-description\">'+esc(c.courseDescription)+'</p><div class=\"tags course-tags\">'+(c.courseTags||[]).map(t=>'<button type=\"button\" class=\"tag course-tag\" data-course-tag=\"'+esc(t)+'\">'+esc(t)+'</button>').join('')+'</div>'}\nfunction stats(){");
 replace("</div>${tab==='channels'?`<p class=\"source\">","</div>${tab==='channels'?courseDetails(c):''}${tab==='channels'?`<p class=\"source\">");
 replace("${scoped.inventoryNotes?","${courseDetails(scoped)}${scoped.inventoryNotes?");
 replace("</style>"," .course-description{font-size:14px;line-height:1.55;margin:10px 0;color:var(--ink)}.course-tags{display:flex;flex-wrap:wrap;gap:5px;margin:8px 0 14px}.course-tag{font:inherit;font-size:12px;line-height:1.25;color:inherit;cursor:pointer;border:1px solid var(--line);white-space:normal;text-align:left}.course-tag:hover{border-color:var(--green)} </style>");
 replace("finally{e.target.value=''}};render();\n</script>","finally{e.target.value=''}};document.addEventListener('click',e=>{const b=e.target.closest('[data-course-tag]');if(!b)return;resetScope();tab='channels';category='Все разделы';$('q').value=b.dataset.courseTag;$('status').value='all';$('favorite').value='all';$('coverage').value='all';render();$('catalog').scrollIntoView({behavior:'smooth'})});render();\n</script>");
 return html;
}});
