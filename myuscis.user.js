// ==UserScript==
// @name         myUSCIS JSON Viewer (unofficial)
// @namespace    local.myuscis.viewer
// @version      0.3.0
// @description  Inspect a same-origin case API response on demand.
// @match        https://my.uscis.gov/account/*
// @run-at       document-idle
// @noframes
// @grant        none
// ==/UserScript==

(() => {
  'use strict';
  // NIEM 5.0 scr:BenefitDocumentStatusCategoryCodeSimpleType.
  // Same-code references only. No equivalence to the account API is assumed.
  const codes = new Map(Object.entries({
    AALB:'Lockbox 收件', IAA:'已寄发收件通知', IAF:'已通过电邮发送收件信',
    IAE:'已发送指纹费收据通知', IC:'已发出拒收通知', ID:'已发送重新提交确认',
    IG:'已补发通知', IH:'已发出修订通知', PA:'标记为加急处理',
    FSA0:'已请求数据库核查', FTA0:'已收到数据库核查结果',
    FN:'已申请指纹或机构核查', FNA:'已安排生成指纹预约通知',
    IMAF:'已发送指纹预约通知', FNB:'已采集指纹', FNI:'指纹状态已调整',
    FJ:'已安排面谈并要求生成通知', FM:'重新安排面谈', IM:'已发出面谈通知',
    FS:'暂停裁决', FR:'解除裁决暂停', FT:'解除处理暂停', FT0:'工作人员开始处理',
    HA:'已收到对请求通知的回复', IK:'已发出补件请求', IKE:'通过电子系统请求初始证据',
    IKF:'已邮件提醒提交初始证据', IKP:'发出补件请求并暂停加急计时',
    HAP:'收到证据并重置加急计时', II:'已发出拟拒绝通知',
    IO:'已发送重新开启通知', IP:'已发出转案通知', IT:'已发送撤回确认',
    DA:'批准并要求生成通知', DC:'部分批准并要求生成通知', EA:'已要求生成拒绝通知',
    QAB:'姓名核查待处理', QAC:'姓名核查出错', QAD:'重复的姓名核查', QAF:'需重新提交姓名核查'
  }));
  const host = document.createElement('div');
  host.id = "myuscis-viewer";
  const root = host.attachShadow({mode:'open'});
  root.innerHTML = `
    <style>
      :host { all:initial; position:fixed; right:16px; bottom:16px; z-index:2147483646;
        color:#183049; font:15px/1.5 system-ui,sans-serif; }
      * { box-sizing:border-box }
      [hidden] { display:none!important }
      section { background:white; border:1px solid #ccd8df; border-radius:14px;
        padding:18px; width:min(580px,100vw - 32px); max-height:calc(100dvh - 32px);
        overflow:auto; box-shadow:0 12px 48px #06294b38 }
      :host([data-inline]) { position:static; display:block; width:100%; margin:14px 0; flex-basis:100% }
      :host([data-inline]) section { width:100%; max-height:none; box-shadow:none;
        border-top:4px solid #005ea8; border-radius:3px; padding:16px 20px }
      :host([data-inline]) p, :host([data-inline]) form { display:none }
      :host([data-inline]) header { color:#005ea8; font-size:16px }
      @media(max-width:500px) { header,#actions { flex-wrap:wrap } }
      header,form { display:flex; align-items:center; gap:8px }
      header { justify-content:space-between; font-size:18px }
      button,input { font:inherit; padding:8px 12px; border-radius:7px }
      input { flex:1; min-width:0; border:1px solid #8192a2 }
      button { background:#114974; color:white; border:0; cursor:pointer }
      button:hover { background:#073353 }
      button:disabled { opacity:.6 }
      #close { color:#114974; background:#edf3f8; font-size:14px }
      #open { box-shadow:0 3px 16px #06294b33 }
      p { font-size:13px; color:#486178; margin:10px 0 }
      output { display:block; margin-top:8px; font-size:13px }
      pre { margin:10px 0 0; background:#f2f6fa; padding:12px; border-radius:7px;
        white-space:pre-wrap; overflow-wrap:anywhere; font:13px/1.6 monospace }
      summary { cursor:pointer; padding:9px 0; font-weight:600; overflow-wrap:anywhere }
      details { border-top:1px solid #dce5eb }
      #summary { margin:10px 0; overflow-wrap:anywhere }
      #summary b { font-size:18px }
      #summary small { display:block; color:#415b70; margin:4px 0 }
      article { padding:5px 0 5px 12px; border-left:3px solid #16827b; margin:9px 0 }
      article summary { padding:2px 0; font-weight:500 }
      #actions { display:flex; gap:6px; margin:8px 0 }
      #actions button { font-size:13px }
      #raw pre { max-height:48vh; overflow:auto }
      mark { background:#ffe596 }
    </style>
    <button id="open">Case API</button>
    <section hidden aria-label="Case API">
      <header><strong>Case API · 非官方工具</strong><button id="close">关闭并清空</button></header>
      <p>选择页面上的案件或输入自己的收据号。结果含个人信息，请勿公开分享。</p>
      <form autocomplete="off">
        <input required list="receipts" aria-label="收据号" placeholder="IOE + 10 位数字" spellcheck="false">
        <datalist id="receipts"></datalist>
        <button id="load">读取</button>
      </form>
      <output role="status"></output>
      <div id="summary"></div>
      <details id="raw" hidden>
        <summary>完整 JSON</summary>
        <div id="actions">
          <input type="search" placeholder="搜索字段或值" aria-label="搜索 JSON">
          <button id="copy">复制完整 JSON</button>
        </div>
        <small id="matches"></small>
        <pre tabindex="0"></pre>
      </details>
    </section>`;
  const get = selector => root.querySelector(selector);
  const panel = get('section'), input = get('input'), status = get('output');
  const result = get('#raw pre'), open = get('#open'), load = get('#load');
  let active, current;
  input.addEventListener('input', clear);
  function clear() {
    get('#summary').replaceChildren();
    get('#raw').hidden = true;
    get('#raw').open = false;
    get('#matches').textContent = '';
    get('#actions input').value = '';
    get('#copy').textContent = '复制完整 JSON';
    formatted = '';
    result.textContent = '';
    status.textContent = '';
  }
  function close() {
    active?.abort();
    active = undefined;
    load.disabled = false;
    input.readOnly = false;
    get('#receipts').replaceChildren();
    input.value = '';
    clear();
    panel.hidden = true;
    open.hidden = false;
    if (current) {
      current.button.setAttribute('aria-expanded','false');
      current = undefined;
      host.removeAttribute('data-inline');
      document.body.append(host);
    }
  }
  open.onclick = () => {
    open.hidden = true;
    panel.hidden = false;
    const candidates = new Set(document.body.innerText.toUpperCase().match(/\b[A-Z]{3}\d{10}\b/g) || []);
    for (const receipt of candidates) get('#receipts').append(new Option(receipt, receipt));
    if (candidates.size === 1) input.value = [...candidates][0];
    input.focus();
  };
  get('#close').onclick = close;
  root.addEventListener('keydown', e => { if (e.key === 'Escape') close(); });
  window.addEventListener('pagehide', close);
  function endpoint(value) {
    const receipt = value.toUpperCase();
    if (!/^[A-Z]{3}\d{10}$/.test(receipt)) return null;
    return new URL('/account/case-service/api/cases/' + receipt, location.href).href;
  }

  let formatted = '';
  get('#actions input').oninput = event => {
    const query = event.target.value;
    const count = get('#matches');
    count.textContent = '';
    result.textContent = formatted;
    if (!query) return;
    const pattern = new RegExp(query.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'gi');
    const fragment = document.createDocumentFragment();
    let end = 0, total = 0;
    for (const match of formatted.matchAll(pattern)) {
      fragment.append(formatted.slice(end, match.index));
      add(fragment, 'mark', match[0]);
      end = match.index + match[0].length;
      if (++total === 1000) break;
    }
    fragment.append(formatted.slice(end));
    result.replaceChildren(fragment);
    count.textContent = total === 1000 ? '已高亮前 1000 处' : '匹配 ' + total + ' 处';
    result.scrollTop = 0;
    if (total) result.scrollTop = result.querySelector('mark').getBoundingClientRect().top - result.getBoundingClientRect().top - 24;
  };
  get('#copy').onclick = async event => {
    const button = event.currentTarget;
    const text = formatted;
    try {
      await navigator.clipboard.writeText(text);
      if (formatted === text) button.textContent = '已复制，含隐私信息';
    } catch {
      if (formatted === text) button.textContent = '请手动复制';
    }
  };
  function add(parent, tag, text) {
    const node = document.createElement(tag);
    if (text != null) node.textContent = text;
    parent.append(node);
    return node;
  }
  function details(parent, title, value) {
    const block = add(parent, 'details');
    add(block, 'summary', title);
    if (value !== undefined) add(block, 'pre', JSON.stringify(value, null, 2));
    return block;
  }
  function render(data) {
    const box = get('#summary');
    add(box, 'b', [data.formType, data.receiptNumber].filter(Boolean).join(' · '));
    add(box, 'small', data.formName);
    add(box, 'small', '提交 ' + (data.submissionDate ?? '—') + '　更新 ' + (data.updatedAtTimestamp ?? data.updatedAt ?? '—'));
    const flag = value => value === true ? '是' : value === false ? '否' : '—';
    add(box, 'small', '已关闭 ' + flag(data.closed) + '　需要操作 ' + flag(data.actionRequired));
    const list = key => Array.isArray(data[key]) ? data[key] : [];
    const events = list('events').slice();
    const timestamp = e => e?.eventTimestamp || e?.eventDateTime || e?.createdAtTimestamp || e?.createdAt;
    const time = e => Date.parse(timestamp(e)) || 0;
    events.sort((a,b) => time(b) - time(a));
    const timeline = details(box, '事件时间线 · ' + events.length);
    timeline.open = true;
    add(timeline, 'small', '下列释义仅参考 NIEM 5.0 同名代码，未确认与本接口一致。案件结果请以 USCIS 正式通知为准。');
    for (const entry of events) {
      const row = add(timeline, 'article');
      const code = entry?.eventCode;
      details(row, (code || '—') + ' · ' + (timestamp(entry) || '时间未知'), entry);
      add(row, 'small', codes.get(code) ?? '未核实含义，保留原始代码');
    }
    const notices = list('notices');
    const letters = details(box, '通知 · ' + notices.length);
    letters.open = !!notices.length;
    for (const notice of notices) {
      details(letters, [notice?.actionType || '通知', notice?.appointmentDateTime || notice?.generationDate].join(' · '), notice);
    }
    for (const [key, label] of Object.entries({
      evidenceRequests:'补件请求', documents:'文件', concurrentCases:'关联案件', addendums:'附录'
    })) {
      if (key in data) details(box, label + (Array.isArray(data[key]) ? ' · ' + data[key].length : ''), data[key]);
    }
  }
  // Add whitespace without rounding large numbers or dropping duplicate keys.
  function format(raw) {
    let level = 0, previous = '', out = '';
    const line = () => '\n' + '  '.repeat(level);
    for (const [token] of raw.matchAll(/"(?:[^"\\]|\\.)*"|[^\s]/g)) {
      if (token === '}' || token === ']') {
        level--;
        if (previous !== '[' && previous !== '{') out += line();
      } else if (previous === '[' || previous === '{' || previous === ',') {
        out += line();
      }
      out += token === ':' ? ': ' : token;
      if (token === '[' || token === '{') level++;
      previous = token;
    }
    return out;
  }
  get('form').onsubmit = async event => {
    event.preventDefault();
    if (active) return;
    clear();
    const requested = input.value.trim().toUpperCase();
    const url = endpoint(requested);
    if (!url) {
      status.textContent = '请输入 3 个英文字母和 10 位数字组成的收据号。';
      return;
    }
    const request = active = new AbortController();
    const timer = setTimeout(() => request.abort(), 30000);
    load.disabled = true;
    input.readOnly = true;
    status.textContent = '读取中…';
    try {
      const response = await fetch(url, {
        method:'GET', credentials:'same-origin', mode:'same-origin', redirect:'error',
        cache:'no-store', headers:{Accept:'application/json'}, signal:request.signal
      });
      const raw = await response.text();
      if (active !== request) return;
      const code = 'HTTP ' + response.status;
      try {
        const data = JSON.parse(raw)?.data;
        if (data?.receiptNumber && String(data.receiptNumber).toUpperCase() !== requested) {
          status.textContent = '返回的收据号与所选案件不一致，已停止展示。';
          return;
        }
        formatted = format(raw);
        result.textContent = formatted;
        get('#raw').hidden = false;
        if (response.ok && data && typeof data === 'object' && !Array.isArray(data)) {
          render(data);
        } else {
          get('#raw').open = true;
        }
        status.textContent = code + (response.ok ? ' · 完整 JSON' : ' · 请求失败，以下为错误响应');
      } catch {
        status.textContent = code + ' · 未返回有效 JSON，请检查登录状态和收据号。';
      }
    } catch {
      if (active === request) status.textContent = request.signal.aborted ?
        '请求超时。' : '请求失败或发生重定向，请检查登录状态和网络。';
    } finally {
      clearTimeout(timer);
      if (active === request) {
        active = undefined;
        load.disabled = false;
        input.readOnly = false;
      }
    }
  };
  document.body.append(host);

  // A concurrent filing can contain multiple Case Actions menus. Only use
  // the nearest enclosing header with one menu and one labeled receipt.
  const bindings = new Map();
  function scan() {
    const actions = [...document.querySelectorAll('button,a,[role="button"],summary,[aria-haspopup]')]
      .filter(el => el.getClientRects().length &&
        /^case\s+actions\b/i.test((el.innerText || el.getAttribute('aria-label') || '').trim()));
    const found = new Map();
    for (const action of actions) {
      let anchor = action;
      for (let box = action.parentElement; box && box !== document.body; box = box.parentElement) {
        if (actions.some(other => other !== action && box.contains(other))) break;
        const text = box.innerText || '';
        const receipts = [...text.matchAll(/\breceipt\s*(?:number|no\.?)?\s*[:#]*\s*([a-z]{3}\d{10})\b/gi)];
        if (receipts.length) {
          const ids = new Set(receipts.map(m => m[1].toUpperCase()));
          if (ids.size === 1) found.set(action, {receipt:[...ids][0], anchor});
          break;
        }
        if (/\breceipt\s*(?:number|#)/i.test(text)) break;
        if (!/case status|case history/i.test(text)) anchor = box;
      }
    }
    for (const [action, binding] of bindings) {
      const match = found.get(action);
      if (match?.receipt === binding.receipt && match.anchor === binding.anchor &&
          binding.button.isConnected && binding.button.previousElementSibling === action) continue;
      if (binding === current) close();
      binding.button.remove();
      bindings.delete(action);
    }
    if (current && !host.isConnected) close();
    for (const [action, match] of found) {
      if (bindings.has(action)) continue;
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'myuscis-case-api';
      button.textContent = 'Case API';
      button.setAttribute('aria-expanded','false');
      button.title = '查看本案 API 数据（非官方工具）';
      button.style.cssText = 'display:inline-block;width:auto;margin:0 0 0 16px;padding:3px 6px;border:0;border-radius:3px;background:#e7f3fa;color:#005ea8;font:600 14px/1.4 system-ui;cursor:pointer';
      const binding = {...match, button};
      bindings.set(action, binding);
      button.onclick = event => {
        event.stopPropagation();
        scan();
        if (bindings.get(action) !== binding) return;
        const toggle = current === binding;
        close();
        if (toggle) return;
        current = binding;
        button.setAttribute('aria-expanded','true');
        host.setAttribute('data-inline','');
        (match.anchor === action ? button : match.anchor).after(host);
        open.hidden = true;
        panel.hidden = false;
        input.value = binding.receipt;
        get('form').requestSubmit();
      };
      action.after(button);
    }
  }
  let scheduled = false;
  function scheduleScan() {
    if (scheduled) return;
    scheduled = true;
    requestAnimationFrame(() => {
      scheduled = false;
      scan();
    });
  }
  scan();
  new MutationObserver(scheduleScan).observe(document.body, {
    childList:true, subtree:true, characterData:true, attributes:true, attributeFilter:['hidden','class','style']
  });
  window.addEventListener('resize', scheduleScan);
})();
