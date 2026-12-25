'use strict';
(() => {
  const q=s=>document.querySelector(s);
  const choices=[...document.querySelectorAll('[data-compare]')];
  const log=(action,topic,placement)=>{
    if (Array.isArray(window.dataLayer)) window.dataLayer.push({event:'comix_action',action,topic,placement});
  };
  if(choices.length===2){
    const entry=new URLSearchParams(location.search);
    const ids=[...choices[0].options].map(el=>el.value);
    function compare(changed){
      const other=choices[1-choices.indexOf(changed)];
      if (other.value===changed.value) other.value=ids.find(x=>x!==changed.value);
      const cards=choices.map(sel=>document.getElementById('compare-'+sel.value).content.cloneNode(true));
      q('#comparisonOutput').replaceChildren(...cards);
    }
    choices.forEach((sel,i)=>{
      const value=entry.get(i?'right':'left');
      if(ids.includes(value))sel.value=value;
      sel.addEventListener('change',()=>{compare(sel);log('service_compare',sel.value,'directory');});
    });
    compare(choices[0]);
  }
  const page=document.body.dataset.page;
  document.addEventListener('click',e=>{
    const a=e.target.closest('a[data-action]');
    if(a)log(a.dataset.action,page,a.closest('.mast')?'header':a.closest('#hero')?'hero':a.closest('#contact')?'contact':'detail');
  });
  const body=q('#messageText'), copy=q('#copyMessage'), share=q('#sendMessage'), status=q('#messageStatus');
  if(!body||!copy)return;
  const t=body.textContent;
  copy.addEventListener('click',async ()=>{
    let ok=false;
    try{if(navigator.clipboard?.writeText && location.protocol!=='file:'){await navigator.clipboard.writeText(t);ok=true;}}catch{}
    if(!ok){
      const range=document.createRange();range.selectNodeContents(body);
      const selection=window.getSelection();selection.removeAllRanges();selection.addRange(range);
      try{ok=document.execCommand('copy');}catch{}
      if(ok)selection.removeAllRanges();
    }
    if(ok)log('intro_copy',page,'detail');
    status.textContent=ok?'紹介文とURLをコピーしました。':'選択した文章をコピーしてお使いください。';
  });
  if(window.isSecureContext&&typeof navigator.share==='function'){
    share.hidden=false;
    share.addEventListener('click',async()=>{
      const parts=t.split('\n'),url=parts.pop();
      try{await navigator.share({title:q('h1').textContent,text:parts.join('\n'),url});log('intro_share',page,'detail');}
      catch(error){if(error.name!=='AbortError')status.textContent='共有できませんでした。コピーしてお使いください。';}
    });
  }
})();


/* 選び方・比較への直接リンクもキーボードで利用できます。 */
(()=>{
 const target=document.getElementById('selection');
 const show=()=>{if(target&&location.hash==='#selection'){target.open=true}};
 show();window.addEventListener('hashchange',show);
 document.querySelectorAll('[data-open-guide]').forEach(a=>a.addEventListener('click',()=>{if(target)target.open=true}));
 const change=document.getElementById('all-services');
 if(change)change.addEventListener('toggle',()=>{if(change.open&&Array.isArray(window.dataLayer))window.dataLayer.push({event:'comix_action',action:'view_service_guide',topic:'services',placement:'directory'})});
})();
