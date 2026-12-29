function skazkaScrollTop(){
 const doc=document,root=doc.scrollingElement||doc.documentElement;
 if(doc.getElementById('sk-up17'))return;
 const mount=doc.createElement('div');
 mount.id='sk-up17';
 const shadow=mount.attachShadow({mode:'open'});
 shadow.innerHTML=`<style>
 :host{all:initial;display:block;position:fixed;z-index:18;right:max(14px,env(safe-area-inset-right));bottom:calc(18px + env(safe-area-inset-bottom));width:44px;height:44px}
 :host([hidden]){display:none!important}
 button{box-sizing:border-box;display:grid;place-items:center;width:44px;height:44px;padding:0;border:1px solid #d9c390;border-radius:50%;background:#183c36;color:#fff6dc;box-shadow:0 3px 12px #0e292844,inset 0 0 0 3px #183c36,inset 0 0 0 4px #c7b17c88;cursor:pointer;touch-action:manipulation}
 button:hover{background:#28594f;color:white}
 button:focus-visible{outline:3px solid #d9ac53;outline-offset:3px}
 </style><button type="button" aria-label="Наверх" title="Наверх"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 20V6m-7 7 7-7 7 7M5 3h14"/></svg></button>`;
 let panel=null,frame=0;
 function active(){
  const dialogs=doc.querySelectorAll('dialog[open]');
  return dialogs[dialogs.length-1]||doc.fullscreenElement||doc.body
 }
 function refresh(){
  frame=0;
  const layer=active();
  if(mount.parentNode!==layer)layer.append(mount);
  if(panel&&(!layer.contains(panel)||!panel.getClientRects().length||panel.scrollTop<1))panel=null;
  const target=panel||(layer===doc.body?root:layer);
  const hide=target.scrollTop<Math.min(100,target.clientHeight*.28,Math.max(1,target.scrollHeight-target.clientHeight))||target.scrollTop<=0;
  if(mount.hidden!==hide)mount.hidden=hide
 }
 function schedule(){if(!frame)frame=requestAnimationFrame(refresh)}
 doc.addEventListener('scroll',e=>{
  const t=e.target;
  if(t===doc||t===root||t===doc.body)panel=null;
  else if(t instanceof Element&&!t.closest('textarea,select,input,nav,#sidebar,.sidebar')&&t.scrollHeight>t.clientHeight)panel=t;
  schedule()
 },{capture:true,passive:true});
 shadow.querySelector('button').addEventListener('click',()=>{
  const layer=active(),target=panel&&layer.contains(panel)?panel:layer===doc.body?window:layer;
  target.scrollTo({top:0,behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'})
 });
 new MutationObserver(schedule).observe(doc.body,{subtree:true,childList:true,attributes:true,attributeFilter:['open','hidden']});
 doc.addEventListener('fullscreenchange',schedule);
 window.addEventListener('resize',schedule);
 window.addEventListener('pageshow',schedule);
 refresh()
}
skazkaScrollTop();
