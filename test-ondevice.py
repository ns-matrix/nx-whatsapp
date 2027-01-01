"""UI checks for the native AI bridge. All prompt data and downloads here are synthetic."""
from playwright.sync_api import sync_playwright,expect
from pathlib import Path
import os
assets=Path(os.environ.get('NX_ASSETS','termux/public'))
def serve(r):
    path=assets/(r.request.url.split('/')[-1] or 'index.html')
    if path.name=='index.html':
        r.fulfill(content_type='text/html',body=path.read_text().replace('/client.js','/app.js'))
    elif path.is_file(): r.fulfill(path=path)
    else: r.abort()
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=os.getenv('CHROME','chromium'),args=['--disable-gpu'])
    for connected,w in [(False,320),(True,390)]:
        page=browser.new_page(viewport=dict(width=w,height=670))
        page.on("pageerror",lambda x:print(x));page.on("dialog",lambda d:(print("DIALOG",d.message),d.dismiss()))
        page.route('**/*',serve)
        page.set_default_timeout(3500);expect.set_options(timeout=3500)
        page.add_init_script("""
        let fixture={accepted:true,numbers:[{id:'a',name:'Test shop'}],contacts:[{name:'Priya',phone:'a/100@lid',stage:'New',notes:''}],
        messages:[{phone:'a/100@lid',text:'Any gifts?',time:Date.now(),out:false}],jobs:[],rules:[],base:'',model:''}
        window.remote=0
        if(location.hostname==='nx.invalid')localStorage.setItem('nx.desktop.2',JSON.stringify(fixture))
        else window.nxDesktop={phone:true,read:()=>JSON.stringify(fixture),write:async()=>{},listen:()=>()=>{},state:async()=>[],
          health:async()=>({}),backups:async()=>[],models:async()=>[],draft:async()=>{window.remote++;return 'remote'}}
        window.s={state:'Stopped',error:'',active:-1,selected:-1,received:0,total:100,small:false,large:false}
        window.nxLocalAI={status:()=>JSON.stringify(s),action:(cmd,i)=>{
          if(cmd==='start')Object.assign(s,{state:'Downloading',selected:i,received:50,error:''})
          if(cmd==='stop')Object.assign(s,{state:'Stopped',active:-1,partialSmall:s.small?0:50})
          if(cmd==='remove')s.small=false
        },ask:p=>{window.promptText=p;return 'ticket'},read:()=> 'Mock device reply'}
        """)
        page.goto('http://127.0.0.1:4173/' if connected else 'https://nx.invalid/')
        def nav(name):
            if not page.locator('aside').count():page.get_by_label('Toggle navigation').click()
            page.locator('nav [title="'+name+'"]').click()
        nav('AI assistant')
        panel=page.locator('.nativeAI')
        panel.get_by_text('Download & start').first.click()
        expect(panel.locator('progress')).to_have_attribute('value','50')
        panel.get_by_text('Cancel',exact=True).click()
        panel.get_by_text('Resume download').click()
        page.evaluate("Object.assign(s,{state:'Stopped',partialSmall:50,error:'Check network'})")
        panel.get_by_text('Check network').wait_for()
        panel.get_by_text('Resume download').click()
        page.evaluate("Object.assign(s,{state:'Ready',active:0,small:true})")
        panel.get_by_text('Using local AI',exact=False).wait_for()
        assert page.locator('main').evaluate('m=>m.scrollWidth<=m.clientWidth+1')
        panel.get_by_text('Test local reply').click()
        panel.get_by_text('Mock device reply').wait_for()
        nav('Chats')
        page.locator('.threadLink').first.click()
        page.wait_for_timeout(400)
        page.get_by_role('button',name='AI draft',exact=True).click()
        expect(page.get_by_label('Message',exact=True)).to_have_value('Mock device reply')
        assert page.evaluate("remote===0 && promptText.includes('Any gifts?')")
        nav('AI assistant')
        panel.get_by_text('Stop',exact=True).click()
        panel.get_by_label('Remove 0.5B').click()
        expect(panel.get_by_text('Download & start')).to_have_count(2)
        print('PASS on-device manager and local draft, connected',connected)
        page.close()
    browser.close()
