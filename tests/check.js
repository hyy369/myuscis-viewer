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
    check(buttons.length === 2 && !calls.length, 'two independent menus');
    second.hidden = true;
    get('#open').click();
    check(get('input').value === 'IOE0000000000', 'auto detection');
    for (const path of ['//other/api/a','/api/../x','/api/a?secret=x','/logout']) await submit(path);
    check(!calls.length,'path validation');
    await submit('ioe0000000000');
    check(calls.length === 1 && calls[0].options.redirect === 'error','request');
    check(get('#raw pre').textContent === JSON.stringify(sample,null,2) && !get('#raw pre b'),'format');
    check(calls[0].url.endsWith('/account/case-service/api/cases/IOE0000000000'), 'route');
    const rows = [...root.querySelectorAll('article')];
    check(rows.length === 4 && rows[0].textContent.includes('demo-b') && rows[1].textContent.includes('demo-a'), 'order');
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
    second.hidden = false;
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
    report.textContent = 'PASS';
  } catch(e) { report.textContent = 'FAIL ' + e.message + ' ' + get('output').textContent; }
  finally { window.fetch = mock; }
})();
