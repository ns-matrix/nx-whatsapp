"""Run after node termux/build.cjs with Playwright and Chromium. No live data."""
import os
from pathlib import Path
from playwright.sync_api import sync_playwright
from shutil import which
assets=Path(__file__).parent/'termux/public'
fixture="""
const phone='flowers/10000@lid'
let saved=JSON.stringify({accepted:true,numbers:[{name:'Bloom Studio',id:'flowers'},{name:'Karma Fire',id:'fire',kb:{info:'',agent:''}}],
 contacts:[{name:'Riya Desai',stage:'New',phone,notes:'',consent:true,created:Date.now()},{name:'Maya Patel',phone:'919000000001',consent:true,stage:'New',notes:''}],
 messages:[{phone,text:'Could I see the rose bouquet?',time:Date.now(),out:false}],
 products:[{id:'rose',name:'Rose bouquet',price:1250,photo:''}],
 jobs:[],rules:[],base:'',model:''})
setTimeout(()=>{const s=document.createElement('script');s.src='/app.js';document.body.append(s)},0)
let writes=Promise.resolve()
window.nxDesktop={phone:true,health:async()=>({}),backups:async()=>[],models:async()=>[],read:()=>saved,write:s=>writes=writes.catch(()=>{}).then(async()=>{
 if(window.delayWrite)await new Promise(r=>setTimeout(r,400))
 if(window.failWrite)throw Error('storage test')
 saved=s;window.persisted=JSON.parse(s)
}),listen:()=>()=>{},state:async()=>[],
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
        navigate('Knowledge')
        page.get_by_label('Knowledge options').click()
        page.get_by_text('Edit business notes',exact=True).click()
        page.get_by_label('Business notes',exact=True).fill('Shared fixture')
        page.get_by_label('Reply instructions',exact=True).fill('Friendly')
        page.locator('.kbHeader').get_by_text('Autosaved at',exact=False).wait_for()
        page.evaluate('window.delayWrite=true')
        page.locator('.kbHeader button.dark').click()
        assert page.locator('.kbHeader button.dark').is_disabled()
        page.locator('.kbHeader').get_by_text('Knowledge saved at',exact=False).wait_for()
        page.evaluate('window.delayWrite=false')
        page.locator('.knowledge select').select_option('fire')
        page.get_by_label('Knowledge options').click()
        page.get_by_text('Edit reply instructions',exact=True).click()
        page.get_by_label('Reply instructions',exact=True).fill('Specific reply')
        page.evaluate('window.failWrite=true')
        page.locator('.kbHeader button.dark').click()
        page.get_by_text('Retry save',exact=True).wait_for()
        assert not page.locator('.kbHeader').get_by_text('Knowledge saved at',exact=False).count()
        page.evaluate('window.failWrite=false')
        page.get_by_text('Retry save',exact=True).click()
        page.locator('.kbHeader').get_by_text('Knowledge saved at',exact=False).wait_for()
        assert page.evaluate("window.persisted.numbers[1].kb.agent==='Specific reply' && window.persisted.agent==='Friendly' && window.persisted.info==='Shared fixture'")
        check('Knowledge save')
        navigate('Products')
        navigate('Flows')
        page.locator('.flowTemplates button').first.click()
        assert page.get_by_text('Enable menu',exact=True).is_disabled()
        page.get_by_label('Flow number',exact=True).select_option('fire')
        page.get_by_text('Enable menu',exact=True).click()
        page.get_by_text('Pause menu',exact=True).wait_for()
        check('Karma menu')
        page.locator('.flowTemplates button').last.click()
        page.get_by_label('Flow number',exact=True).select_option('flowers')
        page.locator('.flowStudio').get_by_role('button',name='3',exact=True).click()
        page.get_by_placeholder('Type a choice').fill('400050')
        page.get_by_text('Test reply',exact=True).click()
        page.get_by_text('Handed over to staff',exact=True).wait_for()
        check('Gift menu')
        navigate('Products')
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
        page.get_by_role('button',name='Phone AI',exact=True).click()
        assert page.get_by_label('API base URL').input_value()=='http://127.0.0.1:8081/v1'
        assert page.get_by_label('Model ID').input_value()=='nx-phone'
        check('Phone AI')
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
        navigate('Contacts')
        page.on('dialog',lambda d:d.accept())
        page.get_by_text('Select all (2)').click()
        page.get_by_label('Label name').fill('Family')
        page.get_by_role('button',name='Add label',exact=True).click()
        assert page.locator('.directory .tag').count()==2
        navigate('Campaigns')
        choice=page.get_by_label('Audience',exact=True)
        choice.select_option('Selected')
        page.locator('.pickAudience input[type=checkbox]').first.check()
        page.get_by_text('1 recipient',exact=True).wait_for()
        check('Manual audience')
        choice.select_option('Labels')
        page.get_by_text('0 recipients',exact=True).wait_for()
        page.locator('.pickAudience').get_by_label('Family').check()
        page.get_by_placeholder('Campaign name').fill('Family wishes')
        page.locator('form textarea').first.fill('Happy New Year, {name}!')
        page.get_by_role('button',name='Exclude',exact=True).first.click()
        page.get_by_text('1 eligible',exact=False).wait_for()
        page.get_by_role('button',name='Restore',exact=True).click()
        page.get_by_text('Set time to now').click()
        page.get_by_text('Save simulation',exact=True).click()
        page.get_by_text('0 simulated · 2 left').wait_for()
        page.get_by_text('Manage remaining (2)').click()
        check('Campaign queue')
        page.locator('.campaignRow').get_by_role('button',name='Remove',exact=True).first.click()
        page.get_by_text('0 simulated · 1 left').wait_for()
        page.locator('.campaignRow').get_by_text('Open Outbox').click()
        page.get_by_text('Simulate send',exact=True).click()
        navigate('Campaigns')
        page.get_by_text('1 simulated · 0 left').wait_for()
        assert page.locator('progress').evaluate('bar=>bar.position')==1
        page.get_by_text('Delete campaign',exact=True).click()
        assert page.locator('.campaignRow').count()==0
        navigate('Contacts')
        page.get_by_label('Archive Maya Patel').click()
        page.get_by_text('Archived (1)').click()
        page.get_by_label('Restore Maya Patel').click()
        page.get_by_text('Active contacts',exact=True).click()
        page.get_by_label('Delete Maya Patel').click()
        assert page.locator('.directory .line').count()==1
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
