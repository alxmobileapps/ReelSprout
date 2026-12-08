# AppReel "simple mode" capture: open web build at phone size, dismiss popups,
# follow Play/Start buttons, then record gameplay with light random input.
import asyncio,base64,json,random,re,sys,os,time
from playwright.async_api import async_playwright
URL=sys.argv[1]; OUT=sys.argv[2]; SECS=int(sys.argv[3]) if len(sys.argv)>3 else 20
os.makedirs(OUT,exist_ok=True)
DISMISS=r'^\W*(close|ok|okay|skip|later|not now|no thanks|got it|claim.*|collect|×|x|✕)\W*$'
ADVANCE=r'(play|start|battle|begin|let.?s go|^go\\b|fight|deploy|mission|campaign|story|level ?1\\b|^1$|choose|select|next|ready|confirm|continue|▶|►)'
AVOID=r'(multi|wi-?fi|online|host|join|store|shop|buy|settings|options|back|profile|upgrade|leader|share|rate|privacy|sign|login|ads?\\b|remove ads|restore|tanks$)'
PRIO=['▶','►','play','start','mission','campaign','level','choose','select','ready','go','battle','next','continue']
JS_BTNS="""(re)=>{const R=new RegExp(re,'i');return [...document.querySelectorAll('button,a,[role=button],[onclick],.btn,div,span')]
 .filter(e=>{if(!e.offsetParent&&getComputedStyle(e).position!=='fixed')return false;const r=e.getBoundingClientRect();if(r.width<24||r.height<24||r.bottom<0||r.top>innerHeight)return false;
   const t=(e.innerText||e.getAttribute('aria-label')||'').trim();if(!t||t.length>40||!R.test(t))return false;
   const cs=getComputedStyle(e);const clicky=e.matches('button,a,[role=button],[onclick],.btn')||cs.cursor==='pointer';if(!clicky)return false;
   const el=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);return el&&(el===e||e.contains(el))})
 .map(e=>{const r=e.getBoundingClientRect();return{t:(e.innerText||'').trim().replace(/\\s+/g,' '),x:r.x+r.width/2,y:r.y+r.height/2,a:r.width*r.height}})}"""
JS_LEVEL="""()=>{const c=[...document.querySelectorAll('[class*=node],[class*=level],[class*=lvl],[class*=stage],[data-level],[data-l]')]
 .filter(e=>{const r=e.getBoundingClientRect();if(r.width<10||r.height<10||r.bottom<0||r.top>innerHeight||r.right<0||r.left>innerWidth)return false;
   if(/lock/i.test(e.getAttribute('class')||''))return false;if(e.children.length>12)return false;
   const el=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);return el&&(el===e||e.contains(el))});
 const num=e=>{const m=(e.textContent||'').match(/\\d+/)||[(e.dataset&&(e.dataset.level||e.dataset.l))||'999'];return +m[0]};
 c.sort((a,b)=>num(a)-num(b));return c.slice(0,1).map(e=>{const r=e.getBoundingClientRect();return{t:'level '+num(e),x:r.x+r.width/2,y:r.y+r.height/2}})}"""
JS_CARD="""()=>{const c=[...document.querySelectorAll('[class*=card],[class*=tile],[class*=item],[class*=slot]')]
 .filter(e=>{const r=e.getBoundingClientRect();if(r.width<40||r.height<40||r.bottom<0||r.top>innerHeight)return false;
   if(/lock|disabled/i.test((e.getAttribute('class')||'')+' '+e.innerHTML.slice(0,400)))return false;
   const el=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);return el&&(el===e||e.contains(el))});
 return c.slice(0,1).map(e=>{const r=e.getBoundingClientRect();return{t:'card '+(e.innerText||'').trim().split('\\n')[0].slice(0,20),x:r.x+r.width/2,y:r.y+r.height/2}})}"""
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(args=['--autoplay-policy=no-user-gesture-required','--use-gl=angle','--use-angle=swiftshader'])
    ctx=await b.new_context(viewport={'width':432,'height':768},device_scale_factor=2.5,has_touch=True,is_mobile=True)
    pg=await ctx.new_page()
    cdp=await ctx.new_cdp_session(pg)
    frames=[];rec={'on':False}
    def onframe(f):
      asyncio.ensure_future(cdp.send('Page.screencastFrameAck',{'sessionId':f['sessionId']}))
      if rec['on']: frames.append((f['metadata']['timestamp'],f['data']))
    cdp.on('Page.screencastFrame',onframe)
    log=[];shots=[]
    async def snap(tag):
      n=f'{len(shots):02d}_{tag}.png';await pg.screenshot(path=f'{OUT}/{n}');shots.append(n);log.append('shot '+n)
    async def buttons(rx): return await pg.evaluate(JS_BTNS,rx)
    await pg.goto(URL);await pg.wait_for_timeout(3500)
    await cdp.send('Page.startScreencast',{'format':'jpeg','quality':88,'maxWidth':1080,'maxHeight':1920,'everyNthFrame':1})
    rec['on']=True
    await snap('first')
    last={}
    for step in range(14):
      d=await buttons(DISMISS)
      if d:
        btn=max(d,key=lambda e:e['a']);log.append('dismiss '+btn['t']);await pg.mouse.click(btn['x'],btn['y']);await pg.wait_for_timeout(1200);continue
      a=[e for e in await buttons(ADVANCE) if not re.search(AVOID,e['t'],re.I) and (e['t'],round(e['x']),round(e['y']))!=last.get('k')]
      if a:
        def score(e):
          t=e['t'].lower();pr=next((i for i,w in enumerate(PRIO) if w in t),len(PRIO));return (pr,-e['a'])
        btn=min(a,key=score);last['k']=(btn['t'],round(btn['x']),round(btn['y']));await snap('screen');log.append('advance '+btn['t']);await pg.mouse.click(btn['x'],btn['y']);await pg.wait_for_timeout(1800);continue
      lv=await pg.evaluate(JS_LEVEL)
      if lv and last.get('lv')!=lv[0]['t']:
        last['lv']=lv[0]['t'];await snap('screen');log.append('pick '+lv[0]['t']);await pg.mouse.click(lv[0]['x'],lv[0]['y']);await pg.wait_for_timeout(1800);continue
      cd=await pg.evaluate(JS_CARD)
      if cd and last.get('cd')!=cd[0]['t']:
        last['cd']=cd[0]['t'];await snap('screen');log.append('pick '+cd[0]['t']);await pg.mouse.click(cd[0]['x'],cd[0]['y']);await pg.wait_for_timeout(1500);continue
      break
    await pg.wait_for_timeout(1500);await snap('play')
    # gameplay: light random input for SECS seconds
    keys=['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','w','a','s','d']
    t0=time.time();held=None;k=0
    while time.time()-t0<SECS:
      if held: await pg.keyboard.up(held)
      held=random.choice(keys[:4]);await pg.keyboard.down(held)
      if random.random()<.6: await pg.keyboard.press('Space')
      if random.random()<.25:
        await pg.mouse.click(random.uniform(60,372),random.uniform(420,720))
      await pg.wait_for_timeout(random.randint(300,900));k+=1
      if k%8==0: await snap('play')
    if held: await pg.keyboard.up(held)
    rec['on']=False;await cdp.send('Page.stopScreencast')
    os.makedirs(OUT+'/frames',exist_ok=True)
    t_first=frames[0][0] if frames else 0;lst=[]
    for i,(ts,data) in enumerate(frames):
      fn=f'frames/{i:05d}.jpg';open(f'{OUT}/{fn}','wb').write(base64.b64decode(data));lst.append((fn,ts-t_first))
    with open(f'{OUT}/frames.txt','w') as f:
      for i,(fn,ts) in enumerate(lst):
        dur=(lst[i+1][1]-ts) if i+1<len(lst) else 1/30
        f.write(f"file '{fn}'\nduration {max(dur,0.001):.4f}\n")
    json.dump({'log':log,'shots':shots,'frames':len(frames)},open(f'{OUT}/log.json','w'),indent=1)
    print('\n'.join(log));print('frames',len(frames))
    await b.close()
asyncio.run(main())
