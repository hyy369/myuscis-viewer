// ==UserScript==
// @name         myUSCIS JSON Viewer (unofficial)
// @namespace    local.myuscis.viewer
// @version      0.4.0
// @homepageURL  https://github.com/hyy369/myuscis-viewer
// @supportURL   https://github.com/hyy369/myuscis-viewer/issues
// @description:zh-CN  在 myUSCIS 案件页查看事件、通知、补件和完整 JSON。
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
      #tools, #batch { display:flex; flex-wrap:wrap; align-items:center; gap:8px; margin-top:10px }
      #tools button,#batch button { font-size:13px; padding:6px 10px }
      #tools label { font-size:13px }
      #tools input { vertical-align:middle }
      #tools select { font:inherit; color:#114974; padding:4px; max-width:100% }
      .hint { background:#fff6df; padding:10px; font-size:14px; border-left:4px solid #ba6915 }
      .facts { display:grid; grid-template-columns:repeat(auto-fit,minmax(min(240px,100%),1fr)); gap:2px; margin:12px 0 }
      .facts div { padding:10px; background:#f0f6fa; white-space:pre-wrap }
      .facts span { font-size:12px; display:block; color:#496078 }
      #batch button { background:#e4f4f1; color:#164c4e; text-align:left }
      #batch { max-height:180px; overflow:auto }
      #progress { font-size:13px }
      #official { padding:0 0 10px }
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
      <div id="tools">
        <button id="refresh" hidden>刷新本案</button>
        <button id="all">刷新全部</button>
        <label><input type="checkbox" id="auto"> 自动读取全部</label>
        <label>时区 <select id="zone"><option value="UTC">UTC</option><option value="local">本地</option><option value="America/Chicago">美国中部</option></select></label>
      </div>
      <div id="progress" role="status"></div>
      <div id="batch"></div>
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
  let active, current, displayed, batchJob;
  const auto = get('#auto');
  const preference = 'myuscis-viewer.auto';
  const remember = location.origin === 'https://my.uscis.gov';
  try { auto.checked = remember && localStorage.getItem(preference) === 'yes'; } catch {}
  function reset() {
    open.textContent = 'Case API';
    batchJob?.abort();
    batchJob = null;
    autoQueue.clear();
    get('#batch').replaceChildren();
    get('#progress').textContent = '';
    get('#all').disabled = false;
    close();
  }
  auto.onchange = () => {
    try { if (remember) localStorage.setItem(preference, auto.checked ? 'yes' : 'no'); }
    catch { get('#progress').textContent = '浏览器禁止保存偏好，本页有效。'; }
    if (auto.checked) refreshAll();
    else {
      batchJob?.abort();
      batchJob = null;
      autoQueue.clear();
      get('#all').disabled = false;
      get('#progress').textContent = '已停用自动读取。';
    }
  };
  get('#all').onclick = () => refreshAll();
  get('#refresh').onclick = () => get('form').requestSubmit();
  get('#zone').onchange = () => {
    if (displayed) render(displayed);
  };
  input.addEventListener('input', clear);
  function clear() {
    displayed = null;
    get('#refresh').hidden = true;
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
    open.textContent = 'Case API';
    open.hidden = true;
    panel.hidden = false;
    const candidates = new Set([...visibleIds(), ...(document.body.innerText.toUpperCase().match(/\b[A-Z]{3}\d{10}\b/g) || [])]);
    for (const receipt of candidates) get('#receipts').append(new Option(receipt, receipt));
    if (candidates.size === 1) input.value = [...candidates][0];
    input.focus();
  };
  get('#close').onclick = reset;
  root.addEventListener('keydown', e => { if (e.key === 'Escape') reset(); });
  window.addEventListener('pagehide', reset);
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
  function dateText(value) {
    if (!value) return '—';
    if (typeof value !== 'string' || !/^\d{4}-\d\d-\d\dT/.test(value) ||
        !/(Z|[+-]\d\d:?\d\d)$/i.test(value) || !Number.isFinite(Date.parse(value))) return String(value);
    const zone = get('#zone').value;
    return new Intl.DateTimeFormat('sv-SE', {
      timeZone:zone === 'local' ? undefined : zone, dateStyle:'short',
    }).format(new Date(value)) + ' ' + new Intl.DateTimeFormat('en-GB', {
      timeZone:zone === 'local' ? undefined : zone, hourCycle:'h23', hour:'2-digit',
      minute:'2-digit', second:'2-digit', fractionalSecondDigits:3, timeZoneName:'short'
    }).format(new Date(value));
  }
  function age(date) {
    const now = new Date();
    const today = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
    const days = (today - Date.parse(date)) / 86400000;
    return Number.isInteger(days) && days >= 0 ? days + ' 天' : '—';
  }
  function facts(parent, entries) {
    const grid = add(parent, 'div');
    grid.className = 'facts';
    for (const [key, value] of entries) {
      const cell = add(grid, 'div');
      add(cell, 'span', key);
      cell.append(value == null ? '—' : typeof value === 'object' ?
        JSON.stringify(value, null, 2) : typeof value === 'boolean' ? (value ? '是' : '否') : dateText(String(value)));
    }
  }
  // Only quote text already rendered by the account. Never infer a decision from a code.
  function updateOfficial() {
    const block = get('#official');
    if (!block || !displayed) return;
    const region = document.getElementById('region_' + displayed.receiptNumber) ||
      [...bindings.values()].find(binding => binding.receipt === displayed.receiptNumber)?.region;
    const lines = [];
    if (region) {
      for (const tab of region.querySelectorAll('[role="tab"]')) {
        const body = document.getElementById(tab.getAttribute('aria-controls'));
        if (!body || !region.contains(body)) continue;
        const name = tab.textContent.trim();
        if (/^Case Status$/i.test(name)) {
          const title = body.querySelector('h2,h3,[role="heading"]');
          if (title) lines.push([name, [title.previousElementSibling?.textContent.trim(), title.textContent.trim()].filter(Boolean).join(' · ')]);
        }
        if (/^Case History$/i.test(name)) {
          for (const row of body.querySelectorAll('tr')) {
            if (row.querySelector('td')) lines.push([name, [...row.cells].map(c => c.textContent.trim()).join(' · ')]);
          }
        }
      }
    }
    const signature = JSON.stringify(lines);
    if (block.dataset.signature === signature) return;
    block.dataset.signature = signature;
    block.replaceChildren();
    if (lines.length) facts(block, lines);
    else add(block, 'small', '尚未读取到官网记录。请在该案件中打开 Case Status 或 Case History。');
  }
  function render(data) {
    displayed = data;
    const box = get('#summary');
    box.replaceChildren();
    add(box, 'b', [data.formType, data.receiptNumber].filter(Boolean).join(' · '));
    add(box, 'small', data.formName);
    const submitted = data.submissionDate || data.submissionTimestamp?.slice(0,10);
    facts(box, [['提交日期',submitted],['距提交',age(submitted)],['最后更新',data.updatedAtTimestamp || data.updatedAt],
      ['已关闭',data.closed],['需要操作',data.actionRequired],['提交渠道',data.elisChannelType]]);
    const list = key => Array.isArray(data[key]) ? data[key] : [];
    const events = list('events').slice();
    const occurred = e => e?.eventTimestamp || e?.eventDateTime;
    const recorded = e => e?.createdAtTimestamp || e?.createdAt;
    const time = e => Date.parse(occurred(e) || recorded(e)) || 0;
    events.sort((a,b) => time(b) - time(a));
    const latest = events.reduce((max,e) => Math.max(max, Date.parse(e?.eventTimestamp || e?.createdAtTimestamp) || 0), 0);
    if (latest && Date.parse(data.updatedAtTimestamp) > latest) {
      add(box,'div','可能的 Silent Update · 案件更新时间晚于最新事件时间。仅为时间比较，无法确定更新原因或审批结果。').className = 'hint';
    }
    const source = details(box, '官网记录 · 当前已加载的标签页');
    add(source,'div').id = 'official';
    updateOfficial();
    const timeline = details(box, '事件时间线 · ' + (Array.isArray(data.events) ? events.length : '未返回'));
    timeline.open = true;
    add(timeline,'small','时间按发生时间倒序，缺失时使用记录时间。NIEM 5.0 同名代码仅供参考，请以官方通知为准。');
    for (const entry of events) {
      const row = add(timeline,'article');
      const code = entry?.eventCode;
      details(row, (code || '—') + ' · ' + (entry?.eventDescription || entry?.description || codes.get(code) || '未核实含义'), entry);
      add(row,'small','发生 · ' + dateText(occurred(entry)));
      add(row,'small','记录 · ' + dateText(recorded(entry)));
    }
    const groups = {notices:'通知', evidenceRequests:'补件请求', documents:'文件', concurrentCases:'关联案件', addendums:'附录'};
    for (const [key, label] of Object.entries(groups)) {
      const rows = list(key);
      const group = details(box, label + ' · ' + (Array.isArray(data[key]) ? rows.length : '未返回'));
      if (key === 'notices') group.open = !!rows.length;
      rows.forEach((record,i) => {
        const card = add(group,'article');
        add(card,'strong',record?.actionType || record?.documentName || label + ' ' + (i + 1));
        facts(card,record && typeof record === 'object' ? Object.entries(record) : [['值',record]]);
      });
    }
    const fields = details(box,'案件字段 · 含个人信息');
    facts(fields,Object.entries(data).filter(([key]) => key !== 'events' && !Object.hasOwn(groups,key)));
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
  // Batch results live only on this page. Always validate successful responses.
  const autoQueue = new Set();
  const visibleIds = () => [...new Set([...bindings.values()].map(b => b.receipt))];
  const errors = {
    401:'登录已过期，请重新登录。', 403:'无权访问，请核对账户和收据号。',
    404:'未找到案件。', 429:'请求过于频繁，请稍后再试。'
  };
  async function read(receipt, signal) {
    const controller = new AbortController();
    const cancel = () => controller.abort();
    signal.addEventListener('abort', cancel, {once:true});
    const timer = setTimeout(cancel, 30000);
    try {
      const response = await fetch(endpoint(receipt), {
        method:'GET', credentials:'same-origin', mode:'same-origin', redirect:'error',
        cache:'no-store', headers:{Accept:'application/json'}, signal:controller.signal
      });
      const raw = await response.text();
      const http = response.status;
      const message = 'HTTP ' + http + ' · ' + (response.ok ? '已读取' : errors[http] || '请求失败，请稍后重试。');
      let data;
      try { data = JSON.parse(raw)?.data; }
      catch { return {http,message:response.ok ? '未返回有效 JSON，请检查登录状态。' : message, stop:true}; }
      if ((response.ok || data?.receiptNumber) && data?.receiptNumber !== receipt) {
        return {message:'返回的收据号缺失或不一致，已停止展示。',stop:true};
      }
      return {message, raw, data:response.ok ? data : null, http, stop:[401,403,429].includes(http)};
    } catch {
      return {message:controller.signal.aborted ? '请求超时。' : '网络异常或登录重定向，请检查登录状态。',stop:true};
    } finally {
      clearTimeout(timer);
      signal.removeEventListener('abort',cancel);
    }
  }
  function show(record) {
    clear();
    get('#refresh').hidden = false;
    get('#refresh').textContent = record.data ? '刷新本案' : '重试';
    status.textContent = record.message;
    if (record.raw) {
      formatted = format(record.raw);
      result.textContent = formatted;
      get('#raw').hidden = false;
      get('#raw').open = !record.data;
    }
    if (record.data) render(record.data);
  }
  async function refreshAll(ids = visibleIds(), append = false) {
    if (batchJob) return;
    if (!ids.length) {
      get('#progress').textContent = '未识别到可批量读取的案件，请手动输入。';
      return;
    }
    const job = batchJob = new AbortController();
    get('#all').disabled = true;
    if (!append) get('#batch').replaceChildren();
    let count = 0;
    for (const id of ids) {
      autoQueue.delete(id);
      get('#progress').textContent = '读取中 ' + (count + 1) + ' / ' + ids.length;
      const record = await read(id, job.signal);
      if (job.signal.aborted) return;
      count++;
      const label = [record.data?.formType, '••••' + id.slice(-4),
        record.data ? (record.data.updatedAt || record.data.updatedAtTimestamp || '已读取') : record.message].filter(Boolean).join(' · ');
      const choice = add(get('#batch'),'button',label);
      choice.onclick = () => {
        if (current) {
          close();
          open.click();
        }
        active?.abort();
        active = null;
        input.readOnly = load.disabled = false;
        input.value = id;
        show(record);
      };
      if (!active && input.value.toUpperCase() === id) show(record);
      if (record.stop) {
        autoQueue.clear();
        break;
      }
    }
    batchJob = null;
    get('#all').disabled = false;
    get('#progress').textContent = '已请求 ' + count + ' / ' + ids.length + '，点击下方结果查看。';
    if (panel.hidden) open.textContent = 'Case API · ' + get('#batch').childElementCount;
    if (autoQueue.size) refreshAll([...autoQueue],true);
  }
  get('form').onsubmit = async event => {
    event.preventDefault();
    if (active) return;
    clear();
    const requested = input.value.trim().toUpperCase();
    if (!endpoint(requested)) {
      status.textContent = '请输入 3 个英文字母和 10 位数字组成的收据号。';
      return;
    }
    const request = active = new AbortController();
    load.disabled = input.readOnly = true;
    status.textContent = '读取中…';
    try {
      const record = await read(requested,request.signal);
      if (active === request) show(record);
    } finally {
      if (active === request) {
        active = undefined;
        load.disabled = input.readOnly = false;
      }
    }
  };
  document.body.append(host);

  // Prefer an explicit case region. Fall back to a single menu and receipt
  // in one container to avoid combining concurrent filings.
  const bindings = new Map();
  function scan() {
    const previous = visibleIds();
    const actions = [...document.querySelectorAll('button,a,[role="button"],summary,[aria-haspopup]')]
      .filter(el => el.getClientRects().length &&
        /^case\s+actions\b/i.test((el.innerText || el.getAttribute('aria-label') || '').trim()));
    const found = new Map();
    for (const region of document.querySelectorAll('[id^="region_"]')) {
      const receipt = /^region_([A-Z]{3}\d{10})$/.exec(region.id)?.[1];
      if (!receipt || !region.getClientRects().length) continue;
      const action = actions.find(el => el.closest('[id^="region_"]') === region) ||
        region.querySelector('h3,h2');
      if (action) found.set(action,{receipt,anchor:action,region});
    }
    for (const action of actions) {
      if (found.has(action)) continue;
      let anchor = action;
      for (let box = action.parentElement; box && box !== document.body; box = box.parentElement) {
        if (actions.some(other => other !== action && box.contains(other))) break;
        const text = box.innerText || '';
        const receipts = [...text.matchAll(/\breceipt\s*(?:number|no\.?)?\s*[:#]*\s*([a-z]{3}\d{10})\b/gi)];
        if (receipts.length) {
          const ids = new Set(receipts.map(m => m[1].toUpperCase()));
          if (ids.size === 1) found.set(action, {receipt:[...ids][0], anchor, region:box});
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
        if (toggle) { reset(); return; }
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
    const ids = visibleIds();
    if (previous.some(id => !ids.includes(id))) reset();
    updateOfficial();
    if (auto.checked) {
      for (const id of ids) if (!previous.includes(id)) autoQueue.add(id);
      if (autoQueue.size && !batchJob) refreshAll([...autoQueue],true);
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
    childList:true, subtree:true, characterData:true, attributes:true, attributeFilter:['hidden','class','style','id','aria-selected']
  });
  window.addEventListener('resize', scheduleScan);
})();
