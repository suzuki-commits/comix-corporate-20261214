(() => {
  'use strict';
  const root=document.querySelector('.ce-entry, .ce-finish');
  if (!root) return;
  const q=selector=>root.querySelector(selector);
  const onSite=root.dataset.entryMode==='production' &&
    location.origin==='https://www.comix.co.jp' && location.pathname===root.dataset.entryPath;
  if(root.matches('.ce-finish')){
    if(onSite){
      q('#entry-finish-notice').hidden=true;
      q('.ce-result').hidden=false;
    }else{
      q('.eyebrow').textContent='PREVIEW';
      if(!q('h1').textContent.includes('見本'))q('h1').textContent='完了画面の見本';
    }
    return;
  }
  const form=q('form'),controls=q('#entry-controls'),sample=q('#entry-sample'),again=q('#entry-reset');
  const confirm=q('#viewConfirm'),input=q('#viewInput'),back=q('#back'),send=q('#send');
  const advice=q('.ce-advice'),steps=[...root.querySelectorAll('.ce-guide li')];
  const kind=root.dataset.entryKind;
  const textFields=[...form.querySelectorAll('select,textarea,input:not([type="submit"]):not([type="radio"]):not([type="checkbox"])')];
  const payment=kind==='payment',immediate=kind==='gogo'||kind==='sales';
  const chosen=id=>form.querySelector('input[name="'+id+'"]:checked');
  const switchStep=()=>{
    const active=confirm.hidden?0:1;
    steps.forEach((step,i)=>{if(i===active)step.setAttribute('aria-current','step');else step.removeAttribute('aria-current')});
    const focus=active?q('.ce-confirm'):textFields[0];
    focus.focus({preventScroll:true});
    focus.scrollIntoView({block:'center',behavior:'instant'});
  };
  form.addEventListener('submit',e=>e.preventDefault());
  // When hosted outside the official site this code runs entirely offline.
  if(onSite){
    const slot=q('#turnstileSlot');
    const isReady=slot?.dataset.sitekey.trim() && root.dataset.entryScript &&
      (!payment || (form.dataset.univapayAppId.trim() && Number(form.dataset.univapayAmount)>0));
    sample.hidden=true;
    q('#entry-finish').hidden=true;
    again.hidden=true;
    if(!isReady){
      advice.textContent='現在このフォームからは送信できません。お手数ですが、総合お問い合わせをご利用ください。';
      const a=document.createElement('a');
      a.href='/contact/';a.textContent='総合お問い合わせへ';advice.appendChild(a);
      return;
    }
    const load=url=>new Promise((resolve,reject)=>{
      const tag=document.createElement('script');
      tag.src=url;tag.onload=resolve;tag.onerror=reject;document.head.appendChild(tag);
    });
    advice.textContent='フォームの準備をしています。';
    const scripts=[load('https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit'),load('/js/sending-indicator.js').catch(()=>{})];
    if(payment)scripts.push(load('https://widget.univapay.com/client/checkout.js'));
    Promise.all(scripts).then(()=>load(root.dataset.entryScript)).then(()=>{
      if(payment){
        q('#btn-zip-search').hidden=false;
        q('#credit-card-notice').textContent='内容をご確認いただいた後、カード決済に進みます。';
      }
      if(immediate){
        q('#entry-submit').value='送信する';
        steps[1].hidden=true;
      }else{
        send.disabled=false;send.hidden=false;
        new MutationObserver(switchStep).observe(confirm,{attributes:true,attributeFilter:['hidden']});
      }
      advice.hidden=true;controls.disabled=false;
      form.setAttribute('autocomplete','on');
    }).catch(()=>{advice.textContent='フォームを読み込めませんでした。時間をおいて再度お試しください。'});
    return;
  }
  const invoice=()=>chosen('payment_method')?.value==='invoice';
  const repaintPayment=()=>{
    if(!payment)return;
    q('#invoice-sub-group').style.display=invoice()?'':'none';
    q('#credit-card-notice').style.display=chosen('payment_method')?.value==='credit_card'?'':'none';
    for(const el of q('#invoice-sub-group').querySelectorAll('input'))el.disabled=!invoice();
  };
  function clear(){
    root.querySelectorAll('.ce-error').forEach(e=>{e.textContent=''});
    form.querySelectorAll('[aria-invalid]').forEach(el=>el.removeAttribute('aria-invalid'));
  }
  function validate(){
    clear();
    const errors=new Map();
    for(const el of controls.querySelectorAll('input,textarea,select')){
      if(el.disabled||el.type==='submit')continue;
      const key=el.name.replace('[]','');
      let msg='';
      if(el.type==='radio'){
        if(el.required && !chosen(el.name))msg='選択してください。';
      }else if(el.type==='checkbox'){
        if(el.required&&!el.checked)msg='内容を確認し、チェックを入れてください。';
      }else{
        const v=el.value.trim();
        if(!v&&el.required)msg='入力してください。';
        else if(v&&key==='tel'&&!/^0[0-9]{9,10}$/.test(v.replace(/[-() ]/g,'')))msg='市外局番を含む電話番号をご確認ください。';
        else if(v&&key==='email'&&(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)||el.validity.typeMismatch))msg='メールアドレスの形式をご確認ください。';
        else if(v&&key==='zipcode'&&!/^\d{3}-?\d{4}$/.test(v))msg='郵便番号は7桁でご入力ください。';
      }
      if(msg){
        el.setAttribute('aria-invalid','true');
        q('#ce-error-'+key).textContent=msg;
        if(!errors.has(key))errors.set(key,el);
      }
    }
    if(!errors.size)return true;
    const first=errors.values().next().value;
    first.focus({preventScroll:true});first.scrollIntoView({block:'center',behavior:'instant'});
    return false;
  }
  function fillConfirmation(){
    for(const cell of confirm.querySelectorAll('dd')){
      const key=cell.id.slice(2),field=q('#'+key);
      let value='';
      if(key==='inquiry_content'){
        value=Array.from(controls.querySelectorAll('[name="inquiry_content[]"]:checked'),el=>el.nextElementSibling.textContent).join('、');
      }else if(key==='payment_method'){
        value=invoice()?'請求書払い（'+chosen('invoice_timing').parentElement.textContent.trim()+'）':'クレジットカード払い';
      }else if(field&&!field.disabled){
        value=field.tagName==='SELECT'&&field.value?field.selectedOptions[0].textContent:field.value.trim();
      }
      cell.textContent=value;
      cell.parentElement.hidden=!value;
    }
  }
  function showConfirmation(show){
    if(show)fillConfirmation();
    input.hidden=show;confirm.hidden=!show;
    switchStep();
  }
  sample.addEventListener('click',()=>{
    const values={name:'見本 花子',fullname:'見本 花子',company:'株式会社サンプル',position:'代表取締役',email:'sample@example.com',tel:'03-0000-0000',zipcode:'000-0000',address:'サンプル市見本町1-2-3',consultation:'社内の定型業務を効率化する方法について相談したいです。',message:kind==='club'?'面談での相談内容について伺いたいです。':'社内での活用方法についてご相談したいです。',inquiry_type:'lecture',remarks:'社内での受講について相談したいです。'};
    if(payment){
      if(!chosen('payment_method'))q('[value="invoice"]').checked=true;
      if(invoice()&&!chosen('invoice_timing'))q('[value="end_of_month"]').checked=true;
      repaintPayment();
    }
    for(const el of textFields)if(!el.disabled&&!el.value&&values[el.name])el.value=values[el.name];
    if(kind==='academy'&&!chosen('inquiry_content[]'))q('[value="online_consultation"]').checked=true;
    if(kind==='genai')q('[name="consent[]"]').checked=true;
    clear();
    q('#entry-submit').focus();
  });
  form.addEventListener('change',repaintPayment);
  form.addEventListener('submit',()=>{if(validate())showConfirmation(true)});
  back.addEventListener('click',()=>showConfirmation(false));
  again.addEventListener('click',()=>{
    form.reset();clear();repaintPayment();
    confirm.querySelectorAll('dd').forEach(e=>{e.textContent=''});
    showConfirmation(false);
  });
  controls.disabled=false;sample.disabled=false;
  repaintPayment();
})();
