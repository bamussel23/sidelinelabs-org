"""Run against local Wrangler with the synthetic bindings in README."""
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    browser=p.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox'])
    ctx=browser.new_context(permissions=['clipboard-read','clipboard-write'])
    page=ctx.new_page()
    page.set_default_timeout(5000)
    errors=[]
    page.on('pageerror',lambda e:errors.append(str(e)))
    root='http://127.0.0.1:8788'
    for token in ('','b'*32):
        r=ctx.request.post(root+'/api/owner',headers={'Authorization':'Bearer '+token})
        assert r.status==403 and 'no-store' in r.headers['cache-control']
    page.goto(root)
    page.wait_for_selector('article')
    page.evaluate('navigator.serviceWorker.ready.then(()=>true)')
    count=page.locator('article').count()
    for width in (320,375,390,430,820,1440):
        page.set_viewport_size(dict(width=width,height=844))
        for i in range(2):
            assert page.evaluate('document.documentElement.scrollWidth<=innerWidth'),width
            page.click('#view')
    page.set_viewport_size(dict(width=375,height=812))
    page.fill('#search','atman')
    assert page.locator('article').count()==2
    page.select_option('#category','Tools')
    assert page.locator('article').count()==0
    page.select_option('#category','')
    page.fill('#search','')
    page.locator('.top button').first.click()
    page.get_by_text('Favorites',exact=True).click()
    assert page.locator('article').count()==1
    page.click('.actions button')
    page.get_by_text('Copy URL').click()
    url=page.locator('.actions a').first.get_attribute('href')
    page.wait_for_selector('text=Copied')
    assert page.evaluate('navigator.clipboard.readText()')==url
    page.keyboard.press('Escape')
    ctx.route('https://**/*',lambda route:route.fulfill(body='test'))
    with page.expect_popup() as pop:
        page.click('.actions a')
    assert pop.value.url==url
    page.get_by_text('Recent',exact=True).click()
    assert page.locator('article').count()==1
    page.click('#manage')
    with page.expect_download() as export:
        page.click('text=Export JSON')
    page.locator('dialog input').set_input_files(str(export.value.path()))
    page.wait_for_selector('dialog',state='hidden')
    assert page.locator('article').count()==count
    page.click('#owner')
    page.fill('dialog input','a'*32)
    page.click('text=Unlock')
    page.wait_for_selector('text=Restricted')
    assert 'sample' not in page.evaluate('JSON.stringify(localStorage)')
    page.click('#owner')
    page.wait_for_selector('article')
    ctx.set_offline(True)
    page.reload()
    page.wait_for_selector('article')
    assert page.locator('article').count()==count
    assert not errors,errors
    print('PASS',count,'apps, 6 widths, 2 layouts, filters, favorites, copy, launch, recent, owner controls, offline')
