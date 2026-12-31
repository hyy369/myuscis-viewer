(async () => {
  const mock = window.fetch;
  const report = document.querySelector('#test');
  const root = document.querySelector('#myuscis-viewer').shadowRoot;
  const get = s => root.querySelector(s);
  const check = (ok, name) => { if (!ok) throw Error(name); };
  async function submit(path) {
    get('input').value = path;
    await get('form').onsubmit({preventDefault(){}});
  }
  try {
    const second = document.querySelector('#second');
    const buttons = [...document.querySelectorAll('.myuscis-case-api')];
    const waitBatch = async () => {
      for (let i = 0; i < 80 && get('#all').disabled; i++) await new Promise(r => setTimeout(r, 10));
    };
    const dashboard = document.getElementById('myuscis-overview').shadowRoot;
    const find = selector => dashboard.querySelector(selector);
    check(buttons.length === 2 && calls.length > 0, 'sequential start');
    await waitBatch();
    check(calls.length === 2 && maxReads === 1 && !get('#auto') && find('tbody').rows.length === 14,'default comparison');
    check(find('strong').textContent === 'Case overview' && find('#lang').textContent === '中文', 'English default');
    check(dashboard.querySelectorAll('.silent').length === 1 && find('.silent').textContent.includes('after last event'), 'overview highlight');
    find('#lang').click();
    check(find('#stats').textContent.includes('数据已加载') && find('#cards em').textContent === 'API 记录未关闭', 'data vs record status');
    check(!find('#cards').textContent.includes('IOE0000000000'),'masked receipts');
    find('#only').click();
    check(find('tbody').rows.length > 0 && !find('tbody tr:not(.diff)'), 'differences');
    find('#only').click();
    find('#cards input').click();
    check(find('#scroll').hidden, 'single selection');
    find('#cards input').click();
    find('#cards button').click();
    find('#lang').click();
    check(find('strong').textContent === 'Case overview' && find('#stats').textContent.includes('Data loaded') && find('#cards em').textContent === 'API record open' && get('article').textContent.includes('Database check results') && get('#load').textContent === 'Load', 'English');
    get('#lang').click();
    check(get('#load').textContent === '读取' && calls.length === 2,'cached view and Chinese');
    get('#close').click();
    calls.length = 0;
    get('#open').click();
    check(get('datalist').options.length === 2, 'region and menu discovery');
    for (const path of ['//other/api/a','/api/../x','/api/a?secret=x','/logout']) await submit(path);
    check(!calls.length,'path validation');
    await submit('ioe0000000000');
    check(calls.length === 1 && calls[0].options.redirect === 'error','request');
    check(get('#raw pre').textContent === JSON.stringify(sample,null,2) && !get('#raw pre b'),'format');
    check(calls[0].url.endsWith('/account/case-service/api/cases/IOE0000000000'), 'route');
    const rows = [...root.querySelectorAll('article.event')];
    check(rows.length === 4 && rows[0].textContent.includes('00.466') && rows[1].textContent.includes('00.465'), 'order');
    check(rows.every(row => !row.querySelector('details,summary,pre') && row.children.length === 3 &&
      row.querySelectorAll('small').length === 2 && !row.textContent.includes('eventId')), 'compact timeline');
    check(rows[2].textContent.includes('电邮') && rows[3].textContent.includes('未核实'), 'codes');
    check(get('#summary').textContent.includes('Appointment Scheduled'), 'notices');
    const search = get('#actions input');
    search.value = 'fta0';
    search.dispatchEvent(new Event('input'));
    check(root.querySelectorAll('mark').length === 2 && get('#raw pre').textContent === JSON.stringify(sample,null,2), 'search');
    window.fetch = async () => new Response('{"id":9007199254740993}',{status:403});
    await submit('ioe0000000000');
    check(get('#raw pre').textContent.includes('9007199254740993') && get('output').textContent.includes('403'),'error JSON');
    window.fetch = async () => new Response('<html>');
    await submit('ioe0000000000');
    check(get('#raw').hidden && !get('#raw pre').textContent,'invalid JSON');
    const pending = submit('ioe0000000000');
    get('#close').click();
    await pending;
    check(!get('input').readOnly && !get('input').value && !get('output').textContent,'reset');
    get('#open').click();
    check(!get('input').value && get('datalist').options.length === 2,'multiple cases');
    get('#close').click();
    window.fetch = mock;
    const settle = async () => {
      for (let i = 0; i < 50 && get('#load').disabled; i++) {
        await new Promise(resolve => setTimeout(resolve, 10));
      }
    };
    buttons[0].click();
    await settle();
    check(get('#summary b')?.textContent.startsWith('I-485 ·'), 'first receipt');
    second.querySelector('.myuscis-case-api').click();
    await settle();
    check(get('#summary b')?.textContent.startsWith('I-485J ·') && second.contains(root.host), 'second receipt');
    second.querySelector('.myuscis-case-api').click();
    check(get('section').hidden && !get('#summary').textContent, 'collapse');
    get('#close').click();
    window.fetch = async () => new Response(JSON.stringify(sample));
    second.querySelector('.myuscis-case-api').click();
    await settle();
    check(get('output').textContent.includes('不一致') && get('#raw').hidden, 'mismatch');
    get('#close').click();
    let finish;
    window.fetch = () => new Promise(resolve => { finish = resolve; });
    buttons[0].click();
    window.fetch = mock;
    second.querySelector('.myuscis-case-api').click();
    finish(new Response(JSON.stringify(sample)));
    await settle();
    check(get('#summary b')?.textContent.startsWith('I-485J ·'), 'stale response');
    get('#close').click();
    check(document.querySelectorAll('.myuscis-case-api').length === 2, 'duplicate controls');
    get('#open').click();
    const before = calls.length;
    get('#all').click();
    await waitBatch();
    check(calls.length === before + 2 && find('#cards').childElementCount === 2,'batch');
    find('#cards button').click();
    check(get('.hint') && get('#official').textContent.includes('Case Was Received'), 'derived and official');
    get('#zone').value = 'America/Chicago';
    get('#zone').dispatchEvent(new Event('change'));
    check(get('article').textContent.includes('06:00:00.466'), 'central time');
    get('#zone').value = 'UTC';
    get('#close').click();
    check(!find('tbody'),'clear batch');
    let limited = 0;
    window.fetch = async () => { limited++; return new Response('{}',{status:429}); };
    get('#open').click();
    get('#all').click();
    await waitBatch();
    check(limited === 1 && find('#cards').textContent.includes('429'), 'rate limit');
    window.fetch = async () => new Response('{"data":{}}');
    await submit('IOE0000000000');
    check(get('#raw').hidden && get('#refresh').textContent === '重试','missing ID');
    get('#close').click();
    window.fetch = mock;
    find('#reload').click();
    await waitBatch();
    check(find('tbody').rows.length === 14,'restore demo');
    find('#cards button').click();
    const mode = document.getElementById('scenario');
    for (const value of ['sa','closed','approved','produced','lda','pending']) {
      mode.value = value;
      mode.dispatchEvent(new Event('change'));
      await waitBatch();
      const approved = value === 'approved' || value === 'produced';
      check(!!find('#cards .approved') === approved && !!get('.approval') === approved, 'badge ' + value);
      check(find('tbody').textContent.includes('案件已获批') === approved, 'comparison ' + value);
      if (value === 'sa') check(get('#summary').textContent.includes('尚未满足'), 'SA alone');
      if (value === 'produced') {
        check(get('.event strong').textContent.includes('卡片已制作完成'), 'LDA translation');
        find('#lang').click();
        check(find('.approved').textContent === 'Case Approved (inferred)' &&
          get('.event strong').textContent.includes('Card Produced'), 'English approval');
        find('#lang').click();
      }
    }
    const last = Date.parse(sample.data.events[2].eventTimestamp);
    for (const [delta, expected] of [[599999,false],[600000,true],[600001,true],[-600000,false]]) {
      window.fetch = async () => new Response(JSON.stringify({data:{...sample.data,
        updatedAtTimestamp:new Date(last + delta).toISOString()}}));
      await submit('IOE0000000000');
      check(!!get('.hint') === expected && !!find('.silent') === expected,'threshold ' + delta);
      if (expected) check(find('.silent').textContent.includes('可能的静默更新') && get('.hint').textContent.includes('可能的静默更新') && find('.silent').textContent.includes('10分钟'),'Chinese silent update and duration');
    }
    for (const [events, expected] of [[[],false],[[{eventTimestamp:'2026-01-01'}],false],
      [[{createdAtTimestamp:'2026-01-01T00:00:00Z'}],true]]) {
      window.fetch = async () => new Response(JSON.stringify({data:{...sample.data,events}}));
      await submit('IOE0000000000');
      check(!!get('.hint') === expected && !!find('.silent') === expected,'event fallback');
    }
    window.fetch = mock;
    find('#reload').click();
    await waitBatch();
    buttons[0].click();
    find('#lang').click();
    window.scrollTo(0,0);
    report.textContent = 'PASS';
  } catch(e) { report.textContent = 'FAIL ' + e.message + ' ' + get('output').textContent; }
  finally { window.fetch = mock; }
})();
