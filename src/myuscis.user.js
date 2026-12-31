// ==UserScript==
// @name         myUSCIS JSON Viewer (unofficial)
// @namespace    local.myuscis.viewer
// @version      0.6.1
// @license      MIT
// @updateURL    https://raw.githubusercontent.com/hyy369/myuscis-viewer/main/src/myuscis.user.js
// @downloadURL  https://raw.githubusercontent.com/hyy369/myuscis-viewer/main/src/myuscis.user.js
// @homepageURL  https://github.com/hyy369/myuscis-viewer
// @supportURL   https://github.com/hyy369/myuscis-viewer/issues
// @description:zh-CN  自动读取并对比 myUSCIS 页面上的案件、事件、通知和完整 JSON。
// @description  Automatically load and compare cases on your myUSCIS account page.
// @match        https://my.uscis.gov/account/*
// @run-at       document-idle
// @noframes
// @grant        GM_getValue
// @grant        GM_setValue
// @grant        GM_deleteValue
// ==/UserScript==

/*
MIT License

Copyright (c) 2026 hyy369

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
*/

(() => {
  'use strict';
  // NIEM 5.0 scr:BenefitDocumentStatusCategoryCodeSimpleType.
  // Same-code references only. No equivalence to the account API is assumed.
  const codes = new Map(Object.entries({
    LDA:'卡片已制作完成', AALB:'Lockbox 收件', IAA:'已寄发收件通知', IAF:'已通过电邮发送收件信',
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
  const english = {
    '管辖机构':'Jurisdiction','当前操作代码':'Current action code','官方当前状态':'Current USCIS status',
    '历史记录显示曾获批':'Approval recorded in history','官方说明与历史':'Official description and history',
    '时区未提供':'Time zone unspecified','官方状态':'Official status','管辖机构变化':'Jurisdiction changed',
    '在本机记录此案管辖机构变化':'Save jurisdiction changes for this case on this device',
    '首次读取建立基准。JUR 时间表示首次观察到变化，不代表实际转案时间。':'The first code sets a baseline. JUR marks when a change was observed, not the actual transfer time.',
    '停止并删除管辖机构记录':'Stop and delete jurisdiction history',
    '停止并删除本案的管辖机构记录？':'Stop tracking and delete jurisdiction history for this case?',
    '来源：当前官方状态':'Source: current USCIS status','来源：官方历史，请查看当前状态':'Source: USCIS history. Check the current status.',
    '部分数据不可用':'Partial data','数据源':'Data source',
    '当前推断':'Current inference','历史推断':'Saved inference','当前推断，已保存':'Current inference, saved',
    '静默更新':'Silent update',
    '静默更新历史':'Silent update history',
    '在本机记录此案件的静默更新':'Save silent updates for this case on this device',
    '仅保存读到的时间信息。关闭面板或暂停记录不会删除历史。':'Only observed timestamps are saved. Closing the panel or pausing recording keeps the history.',
    '停止并删除本案历史':'Stop and delete history for this case',
    '停止记录并永久删除此案件的全部静默更新历史？':'Stop recording and permanently delete all silent update history for this case?',
    '无法使用本地存储。请检查脚本权限。':'Local storage unavailable. Check script permissions.',
    '保存失败，请检查本地存储。':'Could not update history. Check local storage.',
    '首次发现':'First seen','当时的最新事件':'Latest event at the time','案件更新':'Case updated',
    '可能的静默更新':'Possible silent update',
    '时间差仅供参考，无法确定更新原因或审批结果。':'Timing alone cannot establish a reason or a decision.',
    '案件已获批':'Case Approved','案件已获批（推断）':'Case Approved (inferred)',
    '审批提示':'Decision indicator','代码释义，尚未满足获批显示条件':'Code label only. Approval criteria not met.',
    '依据 SA 事件和已关闭标记推断，请以 USCIS 正式通知为准。':'Inferred from SA and a closed API record. Check your official USCIS notice.',
    '案件概览':'Case overview','案件':'Case','只看差异':'Differences only','收起对比':'Hide comparison',
    '对比案件':'Compare cases','查看详情':'View details','未读取':'Not loaded','对比项目':'Field',
    '勾选至少两个案件进行对比':'Select at least two cases to compare',
    '— 表示未返回该字段':'— means the field was unavailable','所选字段均相同':'All compared fields match',
    'API 记录未关闭':'API record open','API 记录已关闭':'API record closed','数据已加载':'Data loaded','正在加载数据':'Loading data','状态未知':'Status unknown','最近事件':'Latest event','事件时间':'Event time',
    '事件数量':'Event count','加急处理':'Premium processing','Case API · 非官方工具':'Case API · Unofficial',
    '关闭并清空':'Close and clear','选择页面上的案件或输入自己的收据号。结果含个人信息，请勿公开分享。':'Select a case or enter your receipt number. Keep personal information private.',
    '收据号':'Receipt number','IOE + 10 位数字':'IOE + 10 digits','读取':'Load','刷新本案':'Refresh case',
    '刷新全部':'Refresh all','时区':'Time zone','本地':'Local','美国中部':'US Central','完整 JSON':'Full JSON',
    '搜索字段或值':'Search fields or values','搜索 JSON':'Search JSON','复制完整 JSON':'Copy full JSON',
    '已高亮前 1000 处':'First 1,000 matches highlighted','匹配 ':'Matches ',' 处':'',
    '已复制，含隐私信息':'Copied, includes private data','请手动复制':'Copy manually',' 天':' days','是':'Yes','否':'No',
    '提交日期':'Filed','距提交':'Time since filing','最后更新':'Last updated','已关闭':'Closed','需要操作':'Action required','提交渠道':'Filing channel',
    '事件时间线 · ':'Event timeline · ','未返回':'Unavailable',
    '时间按发生时间倒序，缺失时使用记录时间。NIEM 5.0 同名代码仅供参考，请以官方通知为准。':'Newest occurrence first, falling back to recording time. NIEM 5.0 labels are for reference only. Check official notices.',
    '未核实含义':'Meaning unverified','发生 · ':'Occurred · ','记录 · ':'Recorded · ','通知':'Notices','补件请求':'Evidence requests',
    '文件':'Documents','关联案件':'Concurrent cases','附录':'Addenda','值':'Value','案件字段 · 含个人信息':'Case fields · Includes personal data',
    '登录已过期，请重新登录。':'Session expired. Sign in again.','无权访问，请核对账户和收据号。':'Access denied. Check your account and receipt number.',
    '未找到案件。':'Case not found.','请求过于频繁，请稍后再试。':'Rate limited. Try again later.','请求失败，请稍后重试。':'Request failed. Try again later.',
    '未返回有效 JSON，请检查登录状态。':'Invalid JSON. Check your sign-in.','返回的收据号缺失或不一致，已停止展示。':'Missing or mismatched receipt number. Response hidden.',
    '请求超时。':'Request timed out.','网络异常或登录重定向，请检查登录状态。':'Network error or redirect. Check your sign-in.',
    '重试':'Retry','未识别到可批量读取的案件，请手动输入。':'No cases detected. Enter a receipt number manually.',
    '请输入 3 个英文字母和 10 位数字组成的收据号。':'Enter three letters followed by ten digits.',
    '正在加载数据…':'Loading data…','查看本案 API 数据（非官方工具）':'View case API data (unofficial)'
  };
  const englishCodes = {
    LDA:'Card Produced', AALB:'Received at lockbox', IAA:'Receipt notice issued', IAF:'Receipt letter emailed',
    IAE:'Fingerprint fee receipt sent', IC:'Rejection notice sent', ID:'Resubmission acknowledged',
    IG:'Duplicate notice sent', IH:'Amended notice sent', PA:'Premium processing marked',
    FSA0:'Database checks requested', FTA0:'Database check results received', FN:'Fingerprint or agency checks requested',
    FNA:'Fingerprint appointment notice ordered', IMAF:'Fingerprint appointment notice sent', FNB:'Fingerprints taken',
    FNI:'Fingerprint status adjusted', FJ:'Interview scheduled and notice ordered', FM:'Interview rescheduling',
    IM:'Interview notice sent', FS:'Adjudication on hold', FR:'Adjudication hold lifted', FT:'Processing hold lifted',
    FT0:'Officer processing started', HA:'Response to notice received', IK:'Additional evidence requested',
    IKE:'Initial evidence requested electronically', IKF:'Initial evidence reminder emailed',
    IKP:'Evidence requested and premium clock stopped', HAP:'Evidence received and premium clock reset',
    II:'Intent to deny notice sent', IO:'Reopening notice sent', IP:'Transfer notice sent', IT:'Withdrawal acknowledged',
    DA:'Approval and notice ordered', DC:'Partial approval and notice ordered', EA:'Denial notice ordered',
    QAB:'Name check pending', QAC:'Name check error', QAD:'Duplicate name check', QAF:'Name check resubmission required'
  };
  let language = 'en';
  const preference = 'myuscis-viewer.language';
  const remember = location.origin === 'https://my.uscis.gov';
  try { if (remember && localStorage.getItem(preference) === 'zh') language = 'zh'; } catch {}
  const t = key => language === 'en' ? english[key] ?? key : key;
  // Keep the two payloads separate. Only use status records validated for this receipt.
  const statuses = new WeakMap();
  const officialFor = data => statuses.get(data);
  const clean = value => typeof value === 'string' ? value.trim().replace(/\s+/g,' ') : '';
  function historyRows(info) {
    return Array.isArray(info?.historicalCaseStatuses) ? info.historicalCaseStatuses.filter(Boolean) : [];
  }
  const approvalTitle = text => /^(?:case (?:was |has been )?approved|approval case decision rendered|we approved your (?:form|application|petition)\b.*)\.?$/i.test(clean(text));
  const cardTitle = text => /^(?:new |your )?card (?:was |has been )?(?:produced|mailed|delivered|picked up|is being produced)\b/i.test(clean(text));
  function decision(data) {
    const info = officialFor(data);
    const title = clean(info?.statusTitle);
    if (approvalTitle(title)) return 'current';
    if (historyRows(info).some(row => approvalTitle(row.statusTitle))) return 'past';
    // Unrecognized current titles cannot confirm an approval. Preserve the title instead.
    if (title && !cardTitle(title)) return null;
    const action = clean(info?.currentActionCode);
    if (!title && action && !['SA','DA','LDA'].includes(action)) return null;
    if (data.closed === true && Array.isArray(data.events) &&
        data.events.some(event => event?.eventCode === 'SA')) return 'inferred';
    return null;
  }
  function decisionText(kind) {
    if (kind === 'current') return t('案件已获批');
    if (kind === 'past') return t('历史记录显示曾获批');
    if (kind === 'inferred') return t('案件已获批（推断）');
    return null;
  }
  // Legacy history dates carry no offset. Preserve the displayed wall clock.
  function statusDate(value) {
    const match = /^(\d{2})-(\d{2})-(\d{4})(?: (\d{2}:\d{2}:\d{2}))?$/.exec(clean(value));
    if (match) {
      const day = match[3] + '-' + match[1] + '-' + match[2];
      const time = Date.parse(day + 'T' + (match[4] || '00:00:00') + 'Z');
      if (Number.isFinite(time) && new Date(time).toISOString().startsWith(day)) {
        return {day,time,label:value + ' · ' + t('时区未提供')};
      }
      return null;
    }
    const time = instant(value);
    if (Number.isFinite(time)) return {day:new Date(time).toISOString().slice(0,10),time,label:dateText(value)};
    if (/^\d{4}-\d\d-\d\d$/.test(value) && Number.isFinite(Date.parse(value))) {
      return {day:value,time:Date.parse(value),label:value};
    }
    return null;
  }
  function milestone(title) {
    if (approvalTitle(title)) return 'approved';
    if (cardTitle(title)) return /mailed|picked up|delivered/i.test(title) ? 'mail' : 'production';
    if (/interview.*schedul/i.test(title)) return 'interview';
    if (/request.*evidence|evidence.*request/i.test(title)) return 'evidence';
    if (/^case (?:was )?(denied|reopened|transferred|withdrawn|revoked|rejected|closed)\b/i.test(title)) return title.toLowerCase();
    return null;
  }
  function officialItems(data) {
    const info = officialFor(data);
    if (!info) return [];
    const rows = [{date:info.currentActionCodeDate,actionCode:info.currentActionCode,statusTitle:info.statusTitle},
      ...historyRows(info)];
    const seen = new Set();
    const items = [];
    for (const row of rows) {
      const title = clean(row.statusTitle);
      const kind = milestone(title);
      const date = statusDate(row.date);
      if (!kind || !date) continue;
      const code = clean(row.actionCode);
      const key = [date.day,kind,title.toLowerCase().replace(/\.$/,'')].join('|');
      if (seen.has(key)) continue;
      seen.add(key);
      const matched = Array.isArray(data.events) && data.events.some(event => {
        const day = statusDate(occurred(event) || recorded(event))?.day;
        if (day !== date.day) return false;
        const existing = clean(event?.eventCode);
        return (code && code === existing) ||
          (kind === 'approved' && ['SA','DA'].includes(existing)) ||
          (kind === 'production' && existing === 'LDA') ||
          (kind === 'interview' && existing === 'FJ' && !/cancel/i.test(title)) ||
          (kind === 'evidence' && existing === 'IK' && !/received/i.test(title));
      });
      if (!matched) items.push({time:date.time,official:{title,code,label:date.label}});
    }
    return items;
  }
  function plainStatus(value) {
    // Convert formatting into plain text. Never insert HTML or load remote content.
    return clean(value).replace(/<br\s*\/?>/gi,'\n').replace(/<[^>]*>/g,'')
      .replace(/&nbsp;/gi,' ').replace(/&quot;/gi,'"').replace(/&#39;/g,"'")
      .replace(/&lt;/gi,'<').replace(/&gt;/gi,'>').replace(/&amp;/gi,'&');
  }
  function renderStatus(box,data) {
    const info = officialFor(data);
    if (!info) return;
    const title = add(box,'div');
    title.id = 'currentStatus';
    add(title,'strong',clean(info.statusTitle) || t('官方当前状态'));
    add(title,'small',[info.currentActionCode,dateText(info.currentActionCodeDate),
      info.jurisdiction,info.jurisdictionDescription].filter(Boolean).join(' · '));
    const rows = historyRows(info);
    const block = details(box,t('官方说明与历史') + ' · ' + rows.length);
    block.id = 'statusHistory';
    if (info.statusText) add(block,'div',plainStatus(info.statusText));
    for (const item of rows) {
      const row = add(block,'article');
      add(row,'strong',clean(item.statusTitle) || '—');
      add(row,'small',[item.actionCode,statusDate(item.date)?.label || clean(item.date)].filter(Boolean).join(' · '));
    }
  }
  function eventLabel(entry) {
    const code = entry?.eventCode;
    if (code === 'SA') return t('案件已获批');
    if (code === 'LDA') return codeMeaning(code);
    return entry?.eventDescription || entry?.description || codeMeaning(code) || t('未核实含义');
  }
  const codeMeaning = code => language === 'en' ? (Object.hasOwn(englishCodes,code) ? englishCodes[code] : null) : codes.get(code);
  function localize() {
    host.lang = language;
    for (const [selector,key] of Object.entries({
      'header strong':'Case API · 非官方工具','#close':'关闭并清空',
      'p':'选择页面上的案件或输入自己的收据号。结果含个人信息，请勿公开分享。','#load':'读取',
      '#all':'刷新全部','#zoneLabel':'时区','#zone option[value="local"]':'本地',
      '#zone option:last-child':'美国中部','#raw summary':'完整 JSON','#copy':'复制完整 JSON'
    })) get(selector).textContent = t(key);
    get('#rawSource').setAttribute('aria-label',t('数据源'));
    input.placeholder = t('IOE + 10 位数字');
    input.setAttribute('aria-label',t('收据号'));
    get('#actions input').placeholder = t('搜索字段或值');
    get('#actions input').setAttribute('aria-label',t('搜索 JSON'));
    get('#lang').textContent = language === 'zh' ? 'English' : '中文';
    for (const {button} of bindings.values()) button.title = t('查看本案 API 数据（非官方工具）');
  }
  function switchLanguage() {
    if (get('#progress').textContent) get('#progress').textContent = '';
    language = language === 'zh' ? 'en' : 'zh';
    try { if (remember) localStorage.setItem(preference,language); } catch {}
    localize();
    if (displayed) render(displayed);
    if (shown) {
      status.textContent = responseLabel(shown);
      get('#refresh').textContent = t(shown.data ? '刷新本案' : '重试');
    } else if (active) status.textContent = t('正在加载数据…');
    else if (status.textContent) status.textContent = batchJob ? t('正在加载数据…') : t('请输入 3 个英文字母和 10 位数字组成的收据号。');
    if (get('#actions input').value) get('#actions input').dispatchEvent(new Event('input'));
    drawOverview();
  }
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
      article { padding:5px 0 5px 12px; border-left:3px solid #7993b2; margin:9px 0 }
      .event strong { font-weight:600 }
      #actions { display:flex; gap:6px; margin:8px 0 }
      #actions button { font-size:13px }
      #raw pre { max-height:48vh; overflow:auto }
      mark { background:#ffe596 }
      #tools { display:flex; flex-wrap:wrap; align-items:center; gap:8px; margin-top:10px }
      #tools button { font-size:13px; padding:6px 10px }
      #tools label { font-size:13px }
      #tools input { vertical-align:middle }
      #tools select { font:inherit; color:#114974; padding:4px; max-width:100% }
      .approval { margin:12px 0; padding:10px 14px; background:#eef8f1; border-left:4px solid #24814d; color:#145633 }
      .hint { background:#f5f1ff; color:#57368d; padding:10px; font-size:14px; border-left:4px solid #8260bb }
      .facts { display:grid; grid-template-columns:repeat(auto-fit,minmax(min(240px,100%),1fr)); gap:2px; margin:12px 0 }
      .facts div { padding:10px; background:#f0f6fa; white-space:pre-wrap }
      .facts span { font-size:12px; display:block; color:#496078 }
      #progress { font-size:13px }
      #timeline .su-event { border-color:#8260bb; background:#f7f4ff; padding:8px 12px }
      #timeline .su-event strong { color:#58368b; font-weight:600 }
      #currentStatus { padding:10px 14px; background:#f1f6fc; border-left:4px solid #426a94 }
      #jurTracking { margin:10px 0 }
      #timeline .jur-event { border-color:#527388; background:#eef5fa; padding:8px 12px }
      #timeline .official-event { border-color:#315bb9 }
      .past { padding:10px 14px; background:#eff3f8; color:#3d5973 }
      #rawSource { font:inherit; color:#114974; margin-bottom:6px; padding:4px }
      #jurTracking label, #suHistory label { display:flex; align-items:center; gap:6px; cursor:pointer }
      #jurTracking input, #suHistory input { flex:none; width:16px; height:16px; accent-color:#285e99 }
      #jurTracking .deleteHistory, #suHistory .deleteHistory { font-size:13px; color:#95362e; background:#fff3f1; margin:6px 0 }
      #suHistory article { border-color:#8260bb }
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
        <button id="lang">English</button>
        <label><span id="zoneLabel">时区</span> <select id="zone"><option value="UTC">UTC</option><option value="local">本地</option><option value="America/Chicago">美国中部</option></select></label>
      </div>
      <div id="progress" role="status"></div>

      <output role="status"></output>
      <div id="summary"></div>
      <details id="raw" hidden>
        <summary>完整 JSON</summary>
        <select id="rawSource"><option value="cases">/cases/</option><option value="status">/case_status/</option></select>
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
  let shown;
  function reset() {
    open.textContent = 'Case API';
    batchJob?.abort();
    batchJob = null;
    autoQueue.clear();
    records.clear();
    excluded.clear();
    get('#progress').textContent = '';
    get('#all').disabled = false;
    close();
    drawOverview();
  }
  get('#lang').onclick = switchLanguage;
  get('#all').onclick = () => refreshAll();
  get('#refresh').onclick = () => get('form').requestSubmit();
  get('#zone').onchange = () => {
    if (displayed) render(displayed);
    drawOverview();
  };
  input.addEventListener('input', clear);
  function clear() {
    displayed = shown = null;
    get('#refresh').hidden = true;
    get('#summary').replaceChildren();
    get('#raw').hidden = true;
    get('#raw').open = false;
    get('#matches').textContent = '';
    get('#actions input').value = '';
    get('#copy').textContent = t('复制完整 JSON');
    formatted = '';
    get('#rawSource').value = 'cases';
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
  function endpoint(value, service = 'cases') {
    const receipt = value.toUpperCase();
    if (!/^[A-Z]{3}\d{10}$/.test(receipt)) return null;
    return new URL('/account/case-service/api/' + service + '/' + receipt, location.href).href;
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
    count.textContent = total === 1000 ? t('已高亮前 1000 处') : t('匹配 ') + total + t(' 处');
    result.scrollTop = 0;
    if (total) result.scrollTop = result.querySelector('mark').getBoundingClientRect().top - result.getBoundingClientRect().top - 24;
  };
  get('#copy').onclick = async event => {
    const button = event.currentTarget;
    const text = formatted;
    try {
      await navigator.clipboard.writeText(text);
      if (formatted === text) button.textContent = t('已复制，含隐私信息');
    } catch {
      if (formatted === text) button.textContent = t('请手动复制');
    }
  };
  function add(parent, tag, text) {
    const node = document.createElement(tag);
    if (text != null) node.textContent = text;
    parent.append(node);
    return node;
  }
  function details(parent, title) {
    const block = add(parent, 'details');
    add(block, 'summary', title);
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
    return Number.isInteger(days) && days >= 0 ? days + t(' 天') : '—';
  }
  function facts(parent, entries) {
    const grid = add(parent, 'div');
    grid.className = 'facts';
    for (const [key, value] of entries) {
      const cell = add(grid, 'div');
      add(cell, 'span', key);
      cell.append(value == null ? '—' : typeof value === 'object' ?
        JSON.stringify(value, null, 2) : typeof value === 'boolean' ? (value ? t('是') : t('否')) : dateText(String(value)));
    }
  }
  const occurred = e => e?.eventTimestamp || e?.eventDateTime;
  const recorded = e => e?.createdAtTimestamp || e?.createdAt;
  const eventTime = e => Date.parse(occurred(e) || recorded(e)) || 0;
  function sortedEvents(data) {
    return Array.isArray(data.events) ? data.events.slice().sort((a,b) => eventTime(b) - eventTime(a)) : [];
  }
  // Elapsed time, independent of the display zone. Ignore date-only fields.
  const SILENT_THRESHOLD_MS = 10 * 60 * 1000;
  function instant(value) {
    return typeof value === 'string' && /^\d{4}-\d\d-\d\dT.+(?:Z|[+-]\d\d:?\d\d)$/i.test(value)
      ? Date.parse(value) : NaN;
  }
  function silentGap(data) {
    const updated = instant(data.updatedAtTimestamp);
    if (!Number.isFinite(updated) || !Array.isArray(data.events)) return null;
    let latest = -Infinity;
    for (const event of data.events) {
      const occurredAt = instant(event?.eventTimestamp);
      const time = Number.isFinite(occurredAt) ? occurredAt : instant(event?.createdAtTimestamp);
      if (Number.isFinite(time)) latest = Math.max(latest,time);
    }
    const delta = updated - latest;
    return Number.isFinite(delta) && delta >= SILENT_THRESHOLD_MS ? delta : null;
  }
  function silentLabel(ms) {
    const minutes = Math.floor(ms / 60000);
    const units = language === 'en' ? ['d','h','m'] : ['天','小时','分钟'];
    const duration = [Math.floor(minutes / 1440), Math.floor(minutes / 60) % 24, minutes % 60]
      .map((n,i) => n ? n + units[i] : '').filter(Boolean).join(' ');
    return t('可能的静默更新') + ' · ' +
      (language === 'en' ? duration + ' after last event' : '距最后事件 ' + duration);
  }
  // Only validated responses get a key. Keep receipt numbers out of saved data.
  const historyKeys = new WeakMap();
  const storageErrors = new WeakSet();
  async function prepareHistory(data) {
    try {
      const encoded = new TextEncoder().encode('myuscis-viewer:su:' + data.receiptNumber);
      const digest = new Uint8Array(await crypto.subtle.digest('SHA-256',encoded));
      historyKeys.set(data,'su.v1.' + Array.from(digest,b => b.toString(16).padStart(2,'0')).join(''));
    } catch { storageErrors.add(data); }
  }
  function historyFor(data) {
    const key = historyKeys.get(data);
    if (!key) return null;
    try {
      const state = GM_getValue(key,{enabled:false,entries:[]});
      if (!Array.isArray(state.entries)) return null;
      return state;
    } catch { return null; }
  }
  function recordHistory(data, enabled) {
    const state = historyFor(data);
    if (!state) return;
    const gap = silentGap(data);
    const updated = instant(data.updatedAtTimestamp);
    const changing = typeof enabled === 'boolean';
    if (changing) state.enabled = enabled;
    if (state.enabled && gap && !state.entries.some(e => e.updated === updated)) {
      state.entries.push({updated, event:updated-gap, seen:Date.now()});
      state.entries.sort((a,b) => b.updated - a.updated);
    } else if (!changing) return;
    try {
      GM_setValue(historyKeys.get(data),state);
      storageErrors.delete(data);
    } catch { storageErrors.add(data); }
  }
  // Jurisdiction tracking is separate from SU consent. Store codes and observation times only.
  function jurisdictionState(data) {
    const id = historyKeys.get(data);
    if (!id) return null;
    const key = id.replace(/^su\./,'jur.');
    try {
      const state = GM_getValue(key,{enabled:false,changes:[]});
      if (!Array.isArray(state.changes)) return null;
      return {key,state};
    } catch { return null; }
  }
  const jurisdictionFailures = new WeakSet();
  function trackJurisdiction(data, enabled) {
    const storage = jurisdictionState(data);
    if (!storage) return;
    const {state,key} = storage;
    const code = clean(officialFor(data)?.jurisdiction).toUpperCase();
    const changing = typeof enabled === 'boolean';
    if (changing) {
      state.enabled = enabled;
      // A paused interval is not a known transfer.
      if (!enabled) delete state.last;
    }
    if (state.enabled && /^[A-Z0-9_-]{1,24}$/.test(code) && code !== state.last) {
      if (state.last) state.changes.push({from:state.last,to:code,seen:Date.now()});
      state.last = code;
    } else if (!changing) return;
    try {
      GM_setValue(key,state);
      jurisdictionFailures.delete(data);
    } catch { jurisdictionFailures.add(data); }
  }
  function jurisdictionControls(box,data) {
    const storage = jurisdictionState(data);
    const block = add(box,'div');
    block.id = 'jurTracking';
    if (!storage) {
      add(block,'small',t('无法使用本地存储。请检查脚本权限。'));
      return block;
    }
    const label = add(block,'label');
    const toggle = add(label,'input');
    toggle.type = 'checkbox';
    toggle.checked = storage.state.enabled;
    label.append(' ' + t('在本机记录此案管辖机构变化'));
    add(block,'small',t('首次读取建立基准。JUR 时间表示首次观察到变化，不代表实际转案时间。'));
    const redraw = () => {
      if (displayed !== data) return;
      const wrapper = document.createDocumentFragment();
      block.replaceWith(jurisdictionControls(wrapper,data));
      renderTimeline(get('#timeline'),data);
    };
    toggle.onchange = () => { trackJurisdiction(data,toggle.checked); redraw(); };
    if (jurisdictionFailures.has(data)) add(block,'small',t('保存失败，请检查本地存储。'));
    if (storage.state.enabled || storage.state.changes.length) {
      const remove = add(block,'button',t('停止并删除管辖机构记录'));
      remove.className = 'deleteHistory';
      remove.onclick = () => {
        if (!confirm(t('停止并删除本案的管辖机构记录？'))) return;
        try {
          GM_deleteValue(storage.key);
          jurisdictionFailures.delete(data);
        } catch { jurisdictionFailures.add(data); }
        redraw();
      };
    }
    return block;
  }
  function renderHistory(parent,data) {
    const state = historyFor(data);
    const count = state?.entries.length || 0;
    const block = details(parent,t('静默更新历史') + ' · ' + count);
    block.id = 'suHistory';
    if (!state) {
      add(block,'small',t('无法使用本地存储。请检查脚本权限。'));
      return;
    }
    const label = add(block,'label');
    const toggle = add(label,'input');
    toggle.type = 'checkbox';
    toggle.checked = state.enabled;
    label.append(' ' + t('在本机记录此案件的静默更新'));
    add(block,'small',t('仅保存读到的时间信息。关闭面板或暂停记录不会删除历史。'));
    const redraw = () => {
      if (data !== displayed) return;
      const wrapper = document.createDocumentFragment();
      renderHistory(wrapper,data);
      wrapper.firstChild.open = true;
      block.replaceWith(wrapper);
      renderTimeline(get("#timeline"),data);
    };
    toggle.onchange = () => {
      recordHistory(data,toggle.checked);
      redraw();
    };
    if (storageErrors.has(data)) add(block,'small',t('保存失败，请检查本地存储。'));
    if (count || state.enabled) {
      const remove = add(block,'button',t('停止并删除本案历史'));
      remove.className = 'deleteHistory';
      remove.onclick = () => {
        if (!confirm(t('停止记录并永久删除此案件的全部静默更新历史？'))) return;
        try {
          GM_deleteValue(historyKeys.get(data));
          storageErrors.delete(data);
        } catch { storageErrors.add(data); }
        redraw();
      };
    }
    for (const item of state.entries) {
      const row = add(block,'article');
      add(row,'strong',t('案件更新') + ' · ' + dateText(new Date(item.updated).toISOString()));
      add(row,'small',t('当时的最新事件') + ' · ' + dateText(new Date(item.event).toISOString()));
      add(row,'small',t('首次发现') + ' · ' + dateText(new Date(item.seen).toISOString()));
    }
  }
  // Build a view only. Never inject inferred records into the response or API counts.
  function renderTimeline(timeline,data) {
    const items = (Array.isArray(data.events) ? data.events : []).map(entry => ({
      time:eventTime(entry), entry
    }));
    const updates = new Map();
    for (const saved of historyFor(data)?.entries || []) {
      updates.set(saved.updated,{time:saved.updated, saved});
    }
    const gap = silentGap(data);
    if (gap) {
      const time = instant(data.updatedAtTimestamp);
      updates.set(time,{time, current:true, saved:updates.get(time)?.saved});
    }
    const count = Array.isArray(data.events) ? items.length : t('未返回');
    const changes = jurisdictionState(data)?.state.changes || [];
    const extra = officialItems(data);
    const suffix = ' API' + (updates.size ? ' + ' + updates.size + ' SU' : '') +
      (changes.length ? ' + ' + changes.length + ' JUR' : '') +
      (extra.length ? ' + ' + extra.length + ' ' + t('官方状态') : '');
    items.push(...extra,...changes.map(change => ({time:change.seen,change})));
    timeline.replaceChildren();
    add(timeline,'summary',t('事件时间线 · ') + count + suffix);
    add(timeline,'small',t('时间按发生时间倒序，缺失时使用记录时间。NIEM 5.0 同名代码仅供参考，请以官方通知为准。'));
    items.push(...updates.values());
    items.sort((a,b) => b.time - a.time);
    for (const {time,entry,current,saved,change,official} of items) {
      const row = add(timeline,'article');
      if (change) {
        row.className = 'jur-event';
        add(row,'strong','JUR · ' + t('管辖机构变化') + ' · ' + change.from + ' → ' + change.to);
        add(row,'small',t('首次发现') + ' · ' + dateText(new Date(time).toISOString()));
        continue;
      }
      if (official) {
        row.className = 'official-event';
        add(row,'strong',[t('官方状态'),official.code,official.title].filter(Boolean).join(' · '));
        add(row,'small',official.label);
        continue;
      }
      if (current || saved) {
        row.className = 'su-event';
        const source = current ? (saved ? '当前推断，已保存' : '当前推断') : '历史推断';
        add(row,'strong','SU · ' + t('静默更新') + ' · ' + t(source));
        add(row,'small',t('案件更新') + ' · ' + dateText(new Date(time).toISOString()));
        const reference = saved ? saved.seen : time - gap;
        add(row,'small',t(saved ? '首次发现' : '当时的最新事件') + ' · ' + dateText(new Date(reference).toISOString()));
        continue;
      }
      const code = entry?.eventCode;
      row.className = 'event';
      const explanation = code === 'SA' && !decision(data)
        ? eventLabel(entry) + ' · ' + t('代码释义，尚未满足获批显示条件')
        : eventLabel(entry);
      add(row,'strong',(code || '—') + ' · ' + explanation);
      add(row,'small',t('发生 · ') + dateText(occurred(entry)));
      add(row,'small',t('记录 · ') + dateText(recorded(entry)));
    }
  }
  function render(data) {
    displayed = data;
    const box = get('#summary');
    box.replaceChildren();
    add(box, 'b', [data.formType, data.receiptNumber].filter(Boolean).join(' · '));
    add(box, 'small', data.formName);
    renderStatus(box,data);
    const kind = decision(data);
    if (kind) {
      const banner = add(box,'div');
      banner.className = kind === 'past' ? 'past' : 'approval';
      add(banner,'strong',decisionText(kind));
      add(banner,'small',t(kind === 'current' ? '来源：当前官方状态' : kind === 'past' ?
        '来源：官方历史，请查看当前状态' : '依据 SA 事件和已关闭标记推断，请以 USCIS 正式通知为准。'));
    }
    const submitted = data.submissionDate || data.submissionTimestamp?.slice(0,10);
    facts(box, [[t('提交日期'),submitted],[t('距提交'),age(submitted)],[t('最后更新'),data.updatedAtTimestamp || data.updatedAt],
      [t('已关闭'),data.closed],[t('需要操作'),data.actionRequired],[t('提交渠道'),data.elisChannelType]]);
    const list = key => Array.isArray(data[key]) ? data[key] : [];
    const gap = silentGap(data);
    if (gap) {
      const hint = add(box,'div');
      hint.className = 'hint';
      add(hint,'strong',silentLabel(gap));
      add(hint,'small',t('时间差仅供参考，无法确定更新原因或审批结果。'));
    }
    jurisdictionControls(box,data);
    renderHistory(box,data);
    const timeline = add(box,'details');
    timeline.id = 'timeline';
    timeline.open = true;
    renderTimeline(timeline,data);
    const groups = {notices:t('通知'), evidenceRequests:t('补件请求'), documents:t('文件'), concurrentCases:t('关联案件'), addendums:t('附录')};
    for (const [key, label] of Object.entries(groups)) {
      const rows = list(key);
      const group = details(box, label + ' · ' + (Array.isArray(data[key]) ? rows.length : t('未返回')));
      if (key === 'notices') group.open = !!rows.length;
      rows.forEach((record,i) => {
        const card = add(group,'article');
        add(card,'strong',record?.actionType || record?.documentName || label + ' ' + (i + 1));
        facts(card,record && typeof record === 'object' ? Object.entries(record) : [[t('值'),record]]);
      });
    }
    const fields = details(box,t('案件字段 · 含个人信息'));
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
  function messageFor(record) {
    return (record.http ? 'HTTP ' + record.http + ' · ' : '') + t(record.message);
  }
  async function readService(receipt, signal, service) {
    const controller = new AbortController();
    const cancel = () => controller.abort();
    signal.addEventListener('abort', cancel, {once:true});
    const timer = setTimeout(cancel, 30000);
    try {
      const response = await fetch(endpoint(receipt,service), {
        method:'GET', credentials:'same-origin', mode:'same-origin', redirect:'error',
        cache:'no-store', headers:{Accept:'application/json'}, signal:controller.signal
      });
      const raw = await response.text();
      const http = response.status;
      const message = response.ok ? '数据已加载' : errors[http] || '请求失败，请稍后重试。';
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
  async function read(receipt, signal) {
    const main = await readService(receipt,signal,'cases');
    if (signal.aborted || [401,429].includes(main.http)) return main;
    const statusResult = await readService(receipt,signal,'case_status');
    if (signal.aborted) return main;
    const data = main.data || (statusResult.data && {receiptNumber:receipt,formType:statusResult.data.formType});
    if (data) {
      statuses.set(data,statusResult.data);
      await prepareHistory(data);
    }
    return {...main, data, statusResult, mainOK:!!main.data,
      stop:main.stop || statusResult.stop};
  }
  function responseLabel(record) {
    if (!record.statusResult) return messageFor(record);
    return 'cases · ' + messageFor(record) + '  |  case_status · ' + messageFor(record.statusResult);
  }
  function renderRaw() {
    const source = get('#rawSource').value === 'status' ? shown?.statusResult : shown;
    formatted = source?.raw ? format(source.raw) : '';
    result.textContent = formatted;
    result.scrollTop = 0;
    get('#matches').textContent = get('#actions input').value = '';
    get('#copy').textContent = t('复制完整 JSON');
  }
  get('#rawSource').onchange = renderRaw;
  function show(record) {
    clear();
    get('#refresh').hidden = false;
    get('#refresh').textContent = t(record.data ? '刷新本案' : '重试');
    shown = record;
    status.textContent = responseLabel(record);
    if (record.raw || record.statusResult?.raw) {
      const selector = get('#rawSource');
      selector.options[0].disabled = !record.raw;
      selector.options[1].disabled = !record.statusResult?.raw;
      selector.value = (!record.raw || (record.statusResult?.data && !record.mainOK)) ? 'status' : 'cases';
      renderRaw();
      get('#raw').hidden = false;
      get('#raw').open = !record.data;
    }
    if (record.data) render(record.data);
  }
  // The shared overview contains only masked identifiers and selected fields.
  const records = new Map();
  const excluded = new Set();
  const overview = document.createElement('div');
  overview.id = 'myuscis-overview';
  const dashboard = overview.attachShadow({mode:'open'});
  const find = selector => dashboard.querySelector(selector);
  dashboard.innerHTML = `
    <style>
      :host { display:block; clear:both; margin:18px 0; font:14px/1.5 system-ui,sans-serif; color:#153550 }
      * { box-sizing:border-box }
      [hidden] { display:none!important }
      section { background:#fff; border:1px solid #ccdce7; border-radius:12px; overflow:hidden }
      header,footer,nav { display:flex; align-items:center; flex-wrap:wrap; gap:10px }
      header { background:#123855; color:white; padding:15px 20px }
      strong { font-size:18px }
      #stats { flex:1; font-size:13px; color:#d3e7f4; min-width:120px }
      button,select { cursor:pointer; font:inherit; border:1px solid #bfd4e2; border-radius:6px; padding:6px 11px; color:#114974; background:white }
      button:hover { background:#e8f4fc }
      button:disabled { opacity:.6; cursor:default }
      #cards { display:grid; grid-template-columns:repeat(auto-fit,minmax(min(246px,100%),1fr)); gap:12px; padding:16px 18px 4px }
      article { border:1px solid #dbe5ef; border-radius:9px; padding:12px 14px; min-width:0 }
      article:has(:checked) { border-color:#90aaca; background:#f6f9fe }
      label { cursor:pointer; display:flex; align-items:center; gap:6px }
      input { accent-color:#285e99; margin:0; width:16px; height:16px }
      article b { font-size:16px }
      article small { margin-left:auto; color:#425e72; font-size:13px }
      p { margin:7px 0; color:#445e71; overflow-wrap:anywhere }
      nav { justify-content:space-between }
      nav button { padding:3px 8px }
      em { color:#495c73; font-style:normal; font-weight:600 }
      .approved { background:#e7f6ec; color:#145633; padding:3px 8px; border-radius:5px }
      .silent { display:inline-block; margin:0 0 10px; padding:5px 9px; font-size:13px; font-weight:600;
        color:#58368b; background:#f1ebff; border-left:3px solid #8260bb; border-radius:4px }
      .warn { color:#9c4600 }
      footer { padding:12px 18px 16px; color:#38566b }
      #compare { background:#214f82; color:white; border-color:transparent }
      #note { margin-left:auto; font-size:12px }
      #scroll { overflow:auto; max-height:480px; border-top:1px solid #dce6ed }
      table { border-collapse:separate; border-spacing:0; width:100%; text-align:left; font-size:14px }
      th,td { background:white; padding:10px 18px; min-width:175px; border-bottom:1px solid #e3ebf1; overflow-wrap:anywhere }
      th { background:#eff5fa; position:sticky; left:0; min-width:115px; z-index:1 }
      thead th { top:0; left:auto; z-index:2 }
      thead th:first-child { left:0; z-index:3 }
      tr.diff td { background:#f3f7fd }
      tr.diff th { box-shadow:inset 4px 0 #668bb9 }
      @media(max-width:560px) { th,td { padding:8px; font-size:13px } header { padding:12px } #stats { order:3; flex-basis:100% } }
    </style>
    <section>
      <header><strong></strong><span id="stats" role="status"></span>
        <select id="tz" aria-label="Time zone"></select><button id="lang"></button><button id="reload"></button>
      </header>
      <div id="cards"></div>
      <footer><button id="compare" aria-controls="scroll"></button>
        <label><input id="only" type="checkbox"><span></span></label>
        <span id="note"></span>
      </footer>
      <div id="scroll" tabindex="0"></div>
    </section>`;
  let comparing = true;
  find('#compare').onclick = () => { comparing = !comparing; drawOverview(); };
  find('#only').onchange = drawOverview;
  find('#reload').onclick = () => refreshAll();
  find('#lang').onclick = switchLanguage;
  find('#tz').onchange = () => {
    get('#zone').value = find('#tz').value;
    get('#zone').onchange();
  };
  function statusLabel(data) {
    if (data.actionRequired === true) return t('需要操作');
    if (data.closed === true) return t('API 记录已关闭');
    return data.closed === false ? t('API 记录未关闭') : t('状态未知');
  }
  function compareFields(data) {
    const filed = data.submissionDate || data.submissionTimestamp?.slice(0,10);
    const count = key => Array.isArray(data[key]) ? data[key].length : null;
    const latest = sortedEvents(data)[0];
    return [
      ['审批提示',decisionText(decision(data))],
      ['管辖机构',officialFor(data)?.jurisdiction],['当前操作代码',officialFor(data)?.currentActionCode],
      ['官方当前状态',officialFor(data)?.statusTitle],
      ['需要操作',data.actionRequired], ['已关闭',data.closed],
      ['提交日期',filed], ['距提交',age(filed)], ['最后更新',data.updatedAtTimestamp || data.updatedAt],
      ['最近事件',latest?.eventCode], ['事件时间',occurred(latest) || recorded(latest)],
      ['事件数量',count('events')], ['通知',count('notices')], ['补件请求',count('evidenceRequests')],
      ['文件',count('documents')], ['提交渠道',data.elisChannelType], ['加急处理',data.isPremiumProcessed]
    ];
  }
  function drawOverview() {
    const ids = visibleIds();
    const ready = ids.filter(id => records.get(id)?.data);
    const selected = ready.filter(id => !excluded.has(id));
    const actions = ready.filter(id => records.get(id).data.actionRequired === true).length;
    overview.lang = language;
    find('strong').textContent = t('案件概览');
    find('#stats').textContent = t(batchJob ? '正在加载数据' : '数据已加载') + ' ' + ready.length + '/' + ids.length + '  ·  ' + t('需要操作') + ' ' + actions;
    find('#lang').textContent = language === 'zh' ? 'English' : '中文';
    find('#reload').textContent = t('刷新全部');
    find('#reload').disabled = !!batchJob;
    find('#tz').replaceChildren(...[...get('#zone').options].map(o => o.cloneNode(true)));
    find('#tz').value = get('#zone').value;
    const cards = find('#cards');
    cards.replaceChildren();
    for (const id of ids) {
      const record = records.get(id);
      const data = record?.data;
      const card = add(cards,'article');
      const label = add(card,'label');
      const check = add(label,'input');
      check.type = 'checkbox';
      check.checked = !!data && !excluded.has(id);
      check.disabled = !data;
      check.onchange = () => {
        if (check.checked) excluded.delete(id);
        else excluded.add(id);
        comparing = true;
        drawOverview();
        cards.querySelectorAll('input')[ids.indexOf(id)]?.focus({preventScroll:true});
      };
      add(label,'b',data?.formType || t('案件'));
      add(label,'small','•••• ' + id.slice(-4));
      add(card,'p',data ? t('最后更新') + ' · ' + dateText(data.updatedAtTimestamp || data.updatedAt) :
        record ? messageFor(record) : batchJob ? t('正在加载数据…') : t('未读取'));
      const info = data && officialFor(data);
      if (info) {
        const fields = add(card,'p',t('管辖机构') + ' · ' + (info.jurisdiction || '—') +
          '   |   ' + t('当前操作代码') + ' · ' + (info.currentActionCode || '—'));
        fields.title = clean(info.jurisdictionDescription);
        if (info.statusTitle) add(card,'p',clean(info.statusTitle).replace(/\b[A-Z]{3}\d{10}\b/gi,'••••'));
      }
      if (data && (!info || !record.mainOK)) add(card,'p',t('部分数据不可用')).className = 'warn';
      const gap = data && silentGap(data);
      if (gap) add(card,'div',silentLabel(gap)).className = 'silent';
      const bar = add(card,'nav');
      if (data) {
        const kind = decision(data);
        if (kind) add(bar,'em',decisionText(kind)).className = kind === 'past' ? 'past' : 'approved';
        if (!kind || data.actionRequired === true) {
          const state = add(bar,'em',statusLabel(data));
          if (data.actionRequired === true) state.className = 'warn';
        }
      }
      const view = add(bar,'button',data ? t('查看详情') : t('重试'));
      view.disabled = !data && !!batchJob;
      view.onclick = () => {
        const binding = [...bindings.values()].find(b => b.receipt === id);
        if (!binding) return;
        if (binding !== current) binding.button.click();
        if (!data && record) get('#refresh').click();
        host.scrollIntoView({block:'nearest'});
      };
    }
    const scroll = find('#scroll');
    const enough = selected.length >= 2;
    find('#compare').disabled = !enough;
    find('#compare').textContent = (comparing && enough ? t('收起对比') : t('对比案件')) + ' (' + selected.length + ')';
    find('#compare').setAttribute('aria-expanded',String(comparing && enough));
    find('footer label').hidden = !comparing || !enough;
    find('footer label span').textContent = t('只看差异');
    find('#note').textContent = enough ? t('— 表示未返回该字段') : t('勾选至少两个案件进行对比');
    scroll.replaceChildren();
    scroll.hidden = !comparing || !enough;
    if (scroll.hidden) return;
    const table = add(scroll,'table');
    const heading = add(add(table,'thead'),'tr');
    add(heading,'th',t('对比项目')).scope = 'col';
    const columns = selected.map(id => {
      const data = records.get(id).data;
      add(heading,'th',(data.formType || t('案件')) + ' · ' + id.slice(-4)).scope = 'col';
      return compareFields(data);
    });
    const body = add(table,'tbody');
    columns[0].forEach(([name],i) => {
      const values = columns.map(c => c[i][1] ?? null);
      const diff = new Set(values).size > 1;
      if (!diff && find('#only').checked) return;
      const row = add(body,'tr');
      if (diff) row.className = 'diff';
      add(row,'th',t(name)).scope = 'row';
      for (const value of values) add(row,'td',value == null ? '—' :
        typeof value === 'boolean' ? t(value ? '是' : '否') : dateText(String(value)));
    });
    if (!body.rows.length) add(add(body,'tr'),'td',t('所选字段均相同')).colSpan = columns.length + 1;
  }
  function mountOverview() {
    const first = bindings.values().next().value;
    if (!first) { overview.remove(); return; }
    const heading = [...document.querySelectorAll('h1,h2,h3')].find(node => /^Your Cases$/i.test(node.textContent.trim()));
    const target = heading || first.region;
    if (!target || target === overview) return;
    if (heading) {
      if (heading.nextElementSibling !== overview) heading.after(overview);
    } else if (target.previousElementSibling !== overview) target.before(overview);
  }

  async function refreshAll(ids = visibleIds(), append = false) {
    if (batchJob) return;
    if (!ids.length) {
      get('#progress').textContent = t('未识别到可批量读取的案件，请手动输入。');
      return;
    }
    const job = batchJob = new AbortController();
    get('#all').disabled = true;
    get('#progress').textContent = '';
    if (!append) {
      records.clear();
      if (ids.includes(input.value) && !active) clear();
    }
    drawOverview();
    for (const id of ids) {
      autoQueue.delete(id);
      if (!visibleIds().includes(id)) continue;
      const record = await read(id,job.signal);
      if (job.signal.aborted) return;
      if (!visibleIds().includes(id)) continue;
      if (record.data) { recordHistory(record.data); trackJurisdiction(record.data); }
      records.set(id,record);
      if (!active && input.value.toUpperCase() === id && !panel.hidden) show(record);
      drawOverview();
      if (record.stop) {
        autoQueue.clear();
        break;
      }
    }
    batchJob = null;
    get('#all').disabled = false;
    if (panel.hidden) open.textContent = 'Case API · ' + records.size;
    if (autoQueue.size) refreshAll([...autoQueue],true);
    else drawOverview();
  }
  get('form').onsubmit = async event => {
    event.preventDefault();
    if (active) return;
    clear();
    const requested = input.value.trim().toUpperCase();
    if (!endpoint(requested)) {
      status.textContent = t('请输入 3 个英文字母和 10 位数字组成的收据号。');
      return;
    }
    const request = active = new AbortController();
    load.disabled = input.readOnly = true;
    status.textContent = t('正在加载数据…');
    try {
      const record = await read(requested,request.signal);
      if (active === request) {
        if (record.data) { recordHistory(record.data); trackJurisdiction(record.data); }
        if (visibleIds().includes(requested)) records.set(requested,record);
        show(record);
        drawOverview();
      }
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
      button.title = t('查看本案 API 数据（非官方工具）');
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
        if (records.has(binding.receipt)) show(records.get(binding.receipt));
        else if (batchJob) status.textContent = t('正在加载数据…');
        else get('form').requestSubmit();
      };
      action.after(button);
    }
    const ids = visibleIds();
    const removed = previous.filter(id => !ids.includes(id));
    if (removed.length) {
      // Drop departed receipts without losing the other cases on a partial rerender.
      if (!ids.length || !ids.some(id => previous.includes(id))) reset();
      else {
        if (removed.includes(input.value.toUpperCase())) close();
        for (const id of removed) {
          records.delete(id);
          excluded.delete(id);
          autoQueue.delete(id);
        }
        drawOverview();
      }
    }
    mountOverview();
    for (const id of ids) if (!previous.includes(id)) autoQueue.add(id);
    if (autoQueue.size && !batchJob) refreshAll([...autoQueue],true);
    else if (ids.length !== previous.length) drawOverview();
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
  localize();
  scan();
  new MutationObserver(scheduleScan).observe(document.body, {
    childList:true, subtree:true, characterData:true, attributes:true, attributeFilter:['hidden','class','style','id','aria-selected']
  });
  window.addEventListener('resize', scheduleScan);
})();
