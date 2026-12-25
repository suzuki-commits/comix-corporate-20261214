'use strict';
(()=>{
 const byId=id=>document.getElementById(id);
 const choose=document.querySelector('.cm-checks');
 if(choose){
   const outputs=byId('cm-guidance').querySelectorAll('a');
   const show=()=>choose.querySelectorAll('input').forEach((input,i)=>{outputs[i].hidden=!input.checked});
   choose.addEventListener('change',show);
   show();
 }
 const filters=byId('cm-filters');
 if(!filters)return;
 const role=byId('cm-role'),cat=byId('cm-cat'),key=byId('cm-query'),sample=byId('cm-samples');
 const more=byId('cm-more'),status=byId('jobs-result'),page=10;
 const normal=s=>s.normalize('NFKC').toLowerCase().replace(/[,、　]/g,' ').trim();
 const groups=[...document.querySelectorAll('details.cm-course')].map(node=>({
   node,category:node.dataset.cmCat,text:normal(node.querySelector('summary span').textContent),
   count:node.querySelector('[data-cm-amount]'),
   rows:[...node.querySelectorAll('li')].map(li=>({li,text:normal(li.textContent),roles:li.dataset.cmRoles.split(' '),id:li.dataset.cmSample}))
 }));
 let start=0,found=[];
 function expand(advance){
   const first=found[start];
   for(const item of found.slice(start,start+page))item.node.hidden=false;
   start+=page;
   const remain=found.length-start;
   more.hidden=remain<=0;
   if(remain>0)more.firstChild.textContent='次の'+Math.min(page,remain)+'コースを見る';
   if(advance&&first)first.node.querySelector('summary').focus();
 }
 function apply(){
   const terms=normal(key.value).split(/\s+/).filter(Boolean);
   found=[];start=0;let lessons=0;
   for(const group of groups){
     let count=0;
     const matchesCategory=!cat.value||cat.value===group.category;
     for(const item of group.rows){
       const ok=matchesCategory&&(!role.value||item.roles.includes(role.value))&&(!sample.checked||item.id)&&terms.every(q=>group.text.includes(q)||item.text.includes(q));
       item.li.hidden=!ok;
       if(ok)count++;
     }
     group.node.hidden=true;group.node.open=false;
     if(!count)continue;
     lessons+=count;group.count.textContent=count+'本';found.push(group);
   }
   status.textContent=found.length.toLocaleString('ja-JP')+'コース・'+lessons.toLocaleString('ja-JP')+'本の動画';
   byId('cm-empty').hidden=Boolean(lessons);
   expand(false);
 }
 const q=new URLSearchParams(location.search).get('role');
 if(q&&Array.from(role.options).some(o=>o.value===q))role.value=q;
 for(const el of [role,cat,sample])el.addEventListener('change',apply);
 key.addEventListener('input',e=>{if(!e.isComposing)apply()});
 key.addEventListener('compositionend',apply);
 byId('cm-clear').addEventListener('click',()=>{role.value=cat.value=key.value='';sample.checked=false;apply();role.focus()});
 more.addEventListener('click',()=>expand(true));
 const area=byId('sample-video');
 const player=document.createElement('video');
 const available=Boolean(player.canPlayType('application/vnd.apple.mpegurl')||player.canPlayType('application/x-mpegURL'));
 const note=document.createElement('p');
 note.textContent=available?'サンプルのある動画は、コースを開いて試聴できます。':'この環境ではサンプルの再生に対応していません。試聴にはSafariなどHLS対応のブラウザーをお使いください。';
 area.append(note);area.hidden=false;
 let previous;
 function pause(){
   if(!previous)return;
   player.pause();player.removeAttribute('src');player.load();player.remove();
   previous.textContent='サンプルを視聴する';previous.setAttribute('aria-expanded','false');previous=undefined;
 }
 for(const g of groups){
   g.node.addEventListener('toggle',()=>{if(!g.node.open&&g.node.contains(player))pause()});
   for(const item of g.rows){
     if(!item.id)continue;
     const btn=item.li.querySelector('.cm-preview');
     if(!available){
       const label=document.createElement('span');label.className='cm-label';label.textContent='サンプルあり';btn.replaceWith(label);continue;
     }
     btn.hidden=false;btn.setAttribute('aria-expanded','false');
     btn.addEventListener('click',()=>{
       const same=previous===btn;pause();if(same)return;
       previous=btn;btn.textContent='サンプルを閉じる';btn.setAttribute('aria-expanded','true');
       const id=encodeURIComponent(item.id);
       player.controls=true;player.playsInline=true;player.preload='none';
       player.setAttribute('aria-label',item.li.querySelector('strong').textContent);
       player.src='https://academy-video.comix.co.jp/sample/'+id+'/'+id+'.m3u8';
       btn.after(player);
     });
   }
 }
 filters.addEventListener('input',pause);
 filters.addEventListener('click',e=>{if(e.target===byId('cm-clear'))pause()});
 filters.hidden=false;apply();
})();
