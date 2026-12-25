(() => {
  'use strict';
  const root = document.querySelector('[data-assessment]');
  if (!root) return;
  const live = root.dataset.version === 'production' &&
    location.origin === 'https://www.comix.co.jp' &&
    location.pathname === '/' + root.dataset.assessment;
  const get = (selector, parent = root) => parent.querySelector(selector);
  const all = (selector, parent = root) => Array.from(parent.querySelectorAll(selector));
  const load = async src => new Promise((resolve, reject) => {
    const el = document.createElement('script');
    el.src = src;
    el.onload = resolve;
    el.onerror = reject;
    document.head.appendChild(el);
  });
  const form = get('#surveyForm');
  if (!form) {
    const slider = get('[data-meter] input');
    if (!slider) return;
    if (!live) {
      const setMeter = () => {
        get('#barFill').style.width = slider.value + '%';
        get('#barPct').textContent = slider.value + '%';
      };
      slider.addEventListener('input',setMeter);
      setMeter();
      return;
    }
    get('[data-preview]').hidden = true;
    get('[data-meter]').hidden = true;
    get('[data-intro]').textContent = '診断結果の準備ができると、自動的に画面が切り替わります。';
    get('#statusMsg').textContent = '進行状況を確認しています。';
    (async () => {
      try {
        await load('../assets/processing-logic.js');
        await load('../assets/gtm.js').catch(()=>{});
        if (window.RELAY && typeof window.RELAY.relayPush !== 'function') {
          window.RELAY.relayPush = () => {};
        }
        await load('../assets/processing.js');
      } catch {
        get('#failMsg').style.display = 'block';
      }
      if (get('#failMsg').style.display === 'block') get('#statusMsg').textContent = '';
    })();
    return;
  }
  const parts = all('[data-page]');
  const steps = all('[data-step]');
  const summary = get('[data-summary]');
  const controls = get('.as-controls');
  const sample = get('[data-fill]');
  const reset = get('[data-reset]');
  const back = get('[data-back]');
  const next = get('[data-next]');
  const send = get('#submitBtn');
  const last = parts.length - 1;
  const values = {
    '氏名':'見本 花子', 'メールアドレス':'sample@example.com', '会社名':'株式会社サンプル', '部署・役職':'営業部 課長',
    '電話番号':'000-0000-0000', 'これまでの利用経験':'会議の要点をまとめるときに生成AIを使っています。',
    '主な業務内容・課題感':'営業を担当しています。打ち合わせ後の報告や資料作成を効率化したいです。',
    '補足・具体的に解決したいこと':'日々の提案資料の作成にかかる時間を短くしたいです。',
    '特に相談したいこと・知りたいこと':'どの講座から始めるとよいか知りたいです。'
  };
  let active = 0;
  const choices = field => all('input[type="radio"],input[type="checkbox"]',field);
  const sync = () => {
    for (const input of all('[data-other-toggle]')) {
      const detail = get('.other-inp',input.closest('.fld'));
      if (!detail) continue;
      detail.hidden = !input.checked;
      detail.disabled = !input.checked;
      if (!input.checked) detail.value = '';
    }
  };
  function error(field, message) {
    get('.as-error', field).textContent = message;
    const node = get('.opts, .inp', field);
    node.setAttribute('aria-invalid', String(!!message));
  }
  function validate(part) {
    let first;
    for (const field of all('.fld',part)) {
      const control = get('input,textarea',field);
      const options = choices(field);
      let message = '';
      if (field.dataset.required === 'yes') {
        if (options.length && !options.some(o=>o.checked)) message = options.length === 1 ? '確認事項をお読みのうえ、チェックしてください。' : '項目を選択してください。';
        if (!options.length && !control.value.trim()) message = '入力してください。';
      }
      if (!message && control.type==='email' && control.validity.typeMismatch) message = 'メールアドレスの形式をご確認ください。';
      error(field, message);
      if (message && !first) first = control;
    }
    if (first) first.focus();
    return !first;
  }
  function element(tag, text) {
    const el = document.createElement(tag);
    el.textContent = text;
    return el;
  }
  function review() {
    summary.replaceChildren();
    for (const part of parts.slice(0,last)) {
      const title = element('h3',steps[Number(part.dataset.page)].textContent);
      const edit = element('button','修正する');
      edit.type = 'button';
      edit.className = 'as-text-btn';
      edit.setAttribute('aria-label', title.textContent + 'を修正する');
      edit.addEventListener('click',()=>show(Number(part.dataset.page)));
      title.append(edit);
      const dl = element('dl','');
      for (const field of all('.fld',part)) {
        const label = get('.lbl',field).firstChild.textContent.trim();
        const answers = all('input,textarea',field)
          .filter(input=>!input.disabled && (!['checkbox','radio'].includes(input.type) || input.checked))
          .map(input=>input.value.trim()).filter(Boolean);
        if (!answers.length && get('.opts',field)) continue;
        dl.append(element('dt',label), element('dd',answers.join('、') || '記入なし'));
      }
      summary.append(title,dl);
    }
  }
  function show(index, focus=true) {
    active = index;
    const reviewing = active === last;
    parts.forEach((part,i)=>{part.hidden=i!==active;});
    steps.forEach((button,i)=>{
      button.disabled = i >= active;
      if (i===active) button.setAttribute('aria-current','step');
      else button.removeAttribute('aria-current');
    });
    get('[data-number]').textContent = String(active+1).padStart(2,'0');
    get('progress').value = active+1;
    get('[data-reading]').textContent = 'ステップ' + (active+1) + '、' + steps[active].textContent;
    get('[data-preview]').hidden = live;
    sample.hidden = reviewing;
    get('[data-review-info]').textContent = live ? '内容をご確認のうえ、診断にお進みください。' : '確認用の画面です。回答の送信や診断は行われていません。';
    next.hidden = reviewing;
    get('span',next).textContent = active===last-1 ? '回答を確認する' : '次へ進む';
    back.hidden = !active;
    if (send) {
      send.hidden = !reviewing || !live;
      send.disabled = send.hidden;
    }
    reset.hidden = live || !reviewing;
    get('[data-demo-link]').hidden = live || !reviewing;
    summary.replaceChildren();
    if (reviewing) review();
    if (focus) {
      const heading = get('legend,h2',parts[active]);
      heading.tabIndex = -1;
      heading.focus({preventScroll:true});
      get('.as-layout').scrollIntoView({block:'start',behavior:'instant'});
    }
  }
  function fill() {
    if (live) return;
    for (const field of all('.fld')) {
      const control = get('input,textarea',field);
      const options = choices(field);
      if (control.name === 'プライバシーポリシー同意') continue;
      if (options.length) {
        if (!options.some(o=>o.checked) && (field.dataset.required==='yes' || ['会議・ミーティング','文書作成・編集','活用してみたい分野'].includes(control.name))) {
          const i = control.name==='生成AIの認知度・理解度' ? 3 : 0;
          options[i].checked = true;
        }
      } else if (!control.value.trim()) control.value = values[control.name] || '';
      error(field,'');
    }
    sync();
    get('[data-reading]').textContent = 'サンプルを入力しました。';
    sample.textContent = 'サンプル入力済み';
    next.focus();
  }
  next.addEventListener('click', () => {
    if (active < last && validate(parts[active])) show(active+1);
  });
  back.addEventListener('click', () => { if (active>0) show(active-1); });
  steps.forEach((button,i)=>button.addEventListener('click',()=>{if(i<active)show(i);}));
  sample.addEventListener('click',fill);
  reset.addEventListener('click',()=>{
    for (const el of all('input,textarea',form)) {
      if (el.type==='checkbox' || el.type==='radio') el.checked=false;
      else el.value='';
    }
    all('.fld').forEach(field=>error(field,''));
    sample.textContent='サンプルを入力';
    sync();
    show(0);
  });
  form.addEventListener('change',sync);
  form.addEventListener('input',event=>{
    const field = event.target.closest('.fld');
    if (field) error(field,'');
  });
  form.addEventListener('submit',event=>{
    event.preventDefault();
    if (!live || active!==last || !send || send.disabled || event.submitter!==send) {
      event.stopImmediatePropagation();
      return;
    }
    parts.slice(0,last).some((part,i)=>{
      if (validate(part)) return false;
      event.stopImmediatePropagation();
      show(i);
      validate(part);
      return true;
    });
  });
  async function init() {
    if (live) {
      get('[data-preview]').hidden = true;
      if (root.dataset.assessment==='academy_cp/form/' && new URLSearchParams(location.search).has('rid')) document.documentElement.classList.add('rid-pending');
      try {
        await load('assets/form-logic.js');
        await load('assets/form.js');
      } catch {
        document.documentElement.classList.remove('rid-pending');
        const notice = get('[data-failure]');
        notice.hidden = false;
        notice.textContent = '診断の準備ができませんでした。しばらく経ってから、ページを再読み込みしてください。';
        return;
      }
    }
    sample.disabled = live;
    controls.disabled = false;
    sync();
    show(0,false);
  }
  init();
})();
