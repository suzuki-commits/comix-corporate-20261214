(() => {
  'use strict';
  const root = document.querySelector('.cx-inquiry');
  if (!root) return;
  const byId = id => document.getElementById(id);
  const form = byId('form'), controls = byId('cx-controls'), service = byId('cx-service'), note = byId('menu_other');
  const sample = byId('cx-sample'), insert = byId('cx-insert');
  const fields = ['name','tantou','tel','email'];
  form.addEventListener('submit', event => event.preventDefault());
  let lastBrief = '';
  function selectedBrief() { return service.selectedOptions[0]?.dataset.brief || ''; }
  function syncBrief() {
    const brief = selectedBrief();
    if (!note.value.trim() || note.value === lastBrief) { note.value = brief; lastBrief = brief; }
    insert.hidden = !brief || note.value.includes(brief);
  }
  const initial = new URLSearchParams(location.search).get('service');
  if (initial && Array.from(service.options).some(opt => opt.value === initial)) service.value = initial;
  syncBrief();
  service.addEventListener('change', syncBrief);
  note.addEventListener('input', () => { insert.hidden = !selectedBrief() || note.value.includes(selectedBrief()); });
  insert.addEventListener('click', () => {
    note.value = [note.value, selectedBrief()].filter(Boolean).join('\n');
    insert.hidden = true;
    note.focus();
  });
  form.addEventListener('submit', () => {
    const name = service.value ? service.selectedOptions[0].textContent : '';
    byId('c-service').textContent = name;
  });
  controls.disabled = false;
  sample.disabled = false;
  sample.addEventListener('click', () => {
    ['株式会社サンプル','見本 花子','000-0000-0000','sample@example.com'].forEach((value,i) => {
      if (!byId(fields[i]).value) byId(fields[i]).value = value;
    });
    if (!note.value) note.value = '社内の業務に生成AIを取り入れる方法について相談したいです。';
    byId('submit').focus();
  });
  function show(confirm) {
    byId('viewConfirm').hidden = !confirm;
    byId('viewInput').hidden = confirm;
    const next = confirm ? byId('viewConfirm').querySelector('h2') : service;
    next.focus({preventScroll:true});
    next.scrollIntoView({block:'start',behavior:'instant'});
  }
  form.addEventListener('submit', () => {
    let firstError;
    fields.forEach(id => {
      const field = byId(id);
      let msg = field.value.trim() ? '' : '入力してください。';
      if (!msg && id === 'email' && field.validity.typeMismatch) msg = 'メールアドレスの形式をご確認ください。';
      if (!msg && id === 'tel' && !/^(\(?0[0-9]{1,5}[)\-]?)?[0-9]{1,4}-?[0-9]{4}$/.test(field.value)) msg = '電話番号の形式をご確認ください。';
      byId('err-'+id).textContent = msg;
      field.setAttribute('aria-invalid',String(Boolean(msg)));
      if (msg && !firstError) firstError = field;
    });
    if (firstError) { firstError.focus(); return; }
    [...fields,'menu_other'].forEach(id => { byId('c-'+id).textContent = byId(id).value; });
    ['menu1','menu2','menu3'].forEach(group => {
      byId('c-'+group).textContent = Array.from(form.querySelectorAll('input[name="'+group+'[]"]:checked'), el=>el.nextElementSibling.textContent).join('、');
    });
    show(true);
  });
  byId('back').addEventListener('click', () => show(false));
  byId('cx-reset').addEventListener('click', () => {
    form.reset(); lastBrief = ''; syncBrief();
    byId('viewConfirm').querySelectorAll('dd').forEach(el=>{el.textContent='';});
    show(false);
  });
})();
