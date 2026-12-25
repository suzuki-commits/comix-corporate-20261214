'use strict';
(()=>{
 const $=s=>document.querySelector(s),form=$('#browseNews');
 if(form){
  const search=$('#findNews'),year=$('#findYear'),found=$('#foundNews'),status=$('#foundCount'),list=$('#publishedNews');
  const data=window.COMIX_NEWS||[];
  const normalize=s=>String(s).normalize('NFKC').toLowerCase().replace(/\s+/g,' ');
  const params=new URLSearchParams(location.search);
  search.value=(params.get('q')||'').slice(0,100);
  if([...year.options].some(o=>o.value===params.get('year')))year.value=params.get('year');
  function update(change){
    const keys=normalize(search.value).trim().split(' ').filter(Boolean);
    const selected=!!(year.value||keys.length);
    found.hidden=!selected;list.hidden=selected;found.replaceChildren();
    if(selected){
      const hits=data.filter(row=>(!year.value||row[0].startsWith(year.value))&&keys.every(s=>normalize(row[1]+' '+row[3]).includes(s)));
      status.textContent=hits.length?'検索結果　'+hits.length+'件':'一致する記事はありません。年やキーワードを変えてください。';
      const tpl=$('#rowModel').content;
      for(const row of hits){
        const copy=tpl.cloneNode(true),date=copy.querySelector('time'),target=copy.querySelector('a');
        date.dateTime=row[0];date.textContent=row[0].replaceAll('-','.');
        copy.querySelector('span').textContent=row[1];
        target.href=form.dataset.root+row[2]+(form.dataset.suffix||'');found.append(copy);
      }
    }else status.textContent='';
    if(change&&location.protocol!=='file:'){
      const current=new URL(location.href);
      for(let [k,v] of [['q',search.value.trim()],['year',year.value]]){if(v)current.searchParams.set(k,v);else current.searchParams.delete(k)}
      try{history.replaceState(null,'',current.href)}catch{}
    }
  }
  search.addEventListener('input',()=>update(true));year.addEventListener('change',()=>update(true));
  form.addEventListener('submit',e=>{e.preventDefault();update(true);status.focus()});
  $('#clearNews').addEventListener('click',()=>{search.value='';year.value='';update(true);search.focus()});
  update(false);window.addEventListener('pageshow',()=>update(false));
 }
 const cp=$('#copyArticle');
 if(cp)cp.addEventListener('click',async()=>{
  const value=cp.dataset.url,area=$('#articleStatus');
  try{
   if(!navigator.clipboard||location.protocol==='file:')throw Error();
   await navigator.clipboard.writeText(value);
   area.textContent='記事のURLをコピーしました。';
  }catch{
   area.textContent=value;
   const r=document.createRange();r.selectNodeContents(area);
   const sel=window.getSelection();sel.removeAllRanges();sel.addRange(r);
   try{if(document.execCommand('copy')){sel.removeAllRanges();area.textContent='記事のURLをコピーしました。'}}catch{}
  }
 });
 const toggle=$('#siteJump'),menu=$('#siteGroups');
 if(toggle&&menu)toggle.addEventListener('click',()=>{const open=toggle.getAttribute('aria-expanded')!=='true';toggle.setAttribute('aria-expanded',String(open));menu.hidden=!open});
})();
