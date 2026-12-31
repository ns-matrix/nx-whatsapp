"""Run after node termux/build.cjs with Playwright and Chromium. No live data."""
import os
from pathlib import Path
from playwright.sync_api import sync_playwright
from shutil import which
assets=Path(__file__).parent/'termux/public'
fixture="""
const phone='flowers/10000@lid'
let saved=JSON.stringify({accepted:true,numbers:[{name:'Bloom Studio',id:'flowers'},{name:'Karma Fire',id:'fire',kb:{info:'',agent:''}}],
 contacts:[{name:'Riya Desai',stage:'New',phone,notes:'',created:Date.now()}],
 messages:[{phone,text:'Could I see the rose bouquet?',time:Date.now(),out:false}],
 products:[{id:'rose',name:'Rose bouquet',price:1250,photo:''}],
 jobs:[],rules:[],base:'',model:''})
setTimeout(()=>{const s=document.createElement('script');s.src='/app.js';document.body.append(s)},0)
window.nxDesktop={phone:true,health:async()=>({}),backups:async()=>[],models:async()=>[],read:()=>saved,write:async s=>{saved=s},listen:()=>()=>{},state:async()=>[],
 draft:async()=>{await new Promise(r=>setTimeout(r,450));if(!window.ok)throw Error('Test unavailable');return 'OK'}}
"""
def serve(route):
    name=route.request.url.split('/')[-1] or 'index.html'
    if name=='client.js':route.fulfill(content_type='text/javascript',body=fixture)
    elif name in ('app.css','app.js','mobile.css','index.html'):route.fulfill(path=assets/name)
    else:route.abort()
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=os.getenv('CHROME') or which('chromium'),args=['--disable-gpu'])
    for w,h,size in [(320,640,16),(390,844,24),(1440,900,16)]:
        page=browser.new_page(viewport=dict(width=w,height=h),reduced_motion='reduce')
        page.set_default_timeout(3000)
        errors=[]
        page.on('pageerror',lambda e:(print(str(e)[:180]),errors.append(str(e)[:180])))
        page.route('**/*',serve)
        page.goto('http://localhost:4567/')
        page.evaluate("size=>document.documentElement.style.fontSize=size+'px'",size)
        def navigate(title):
            if not page.locator('aside').count():page.get_by_label('Toggle navigation').click()
            page.locator('nav [title="'+title+'"]').click()
        def check(title):
            over=page.locator('main').evaluate('(m)=>m.scrollWidth-m.clientWidth')
            assert over<=1,(title,w,over)
            if os.getenv("NX_SNAP") and w<500:page.screenshot(path=f"/tmp/{w}-{title}.png")
            assert not errors,errors
        check('Dashboard')
        navigate('Numbers')
        titles=page.evaluate("Array.from(document.querySelectorAll('nav button'),b=>b.title)")
        if not titles:
            page.get_by_label('Toggle navigation').click()
            titles=page.evaluate("Array.from(document.querySelectorAll('nav button'),b=>b.title)")
        assert len(titles)==30
        for title in titles:
            navigate(title)
            check(title)
        for title in ['Numbers','Settings','Knowledge','Products']:
            navigate(title)
            check(title)
        page.locator('.library input[name=name]').fill('Gift hamper')
        page.locator('.library input[name=price]').fill('1499')
        upload=page.locator('.upload input')
        upload.set_input_files(dict(name='wrong.txt',mimeType='text/plain',buffer=b'wrong'))
        page.locator('.library [role=alert]').wait_for()
        upload.set_input_files(dict(name='catalog.pdf',mimeType='application/pdf',buffer=b'%PDF-1.5'))
        page.locator('.preview').wait_for()
        page.locator('.library .dark').click()
        page.get_by_text('Catalog saved',exact=True).wait_for()
        assert page.locator('.catalogGrid article').count()==2
        assert page.locator('.library .dark').evaluate('b=>b.offsetHeight>=44')
        page.locator('.catalogGrid article').last.get_by_text('Edit').click()
        page.get_by_text('Remove attachment',exact=True).click()
        page.get_by_role('button',name='Save changes').click()
        page.locator('.catalogGrid article').last.get_by_text('Text only').wait_for()
        navigate('AI assistant')
        page.get_by_label('API base URL').fill('https://example.invalid/v1')
        page.get_by_label('Model ID').fill('fixture')
        test=page.get_by_role('button',name='Test connection')
        test.click()
        page.get_by_text('Testing…').wait_for()
        page.locator('.connection.error').wait_for()
        page.evaluate('window.ok=true')
        test.click()
        page.locator('.connection.ok').wait_for()
        check('Provider')
        navigate('Chats')
        check('Chats')
        page.locator('.threadLink').first.click()
        if w<500:
            page.get_by_label('Back to chats').click()
            page.locator('.threadLink').first.click()
        composer=page.get_by_label('Message',exact=True)
        composer.focus()
        page.set_viewport_size(dict(width=w,height=360))
        page.wait_for_timeout(180)
        box=composer.bounding_box()
        assert box['y']>=0 and box['y']+box['height']<=361,box
        assert page.locator('.composer .dark').evaluate("b=>getComputedStyle(b).transitionDuration")=='0s'
        check('Keyboard')
        print('PASS',w,size)
        page.close()
    browser.close()
