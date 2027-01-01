exec(open("/tmp/claude-0/s/251708844144/scratchpad/dz/r2/look.py").read().split("    p.goto(")[0]+'''    p.set_viewport_size({"width":1180,"height":780}); p.goto(r["shellUrl"]); p.wait_for_timeout(4000); T=time.time()
    a=next(f for f in p.frames if f.url.startswith(r["contentOrigin"]+"/_f/")); f0=fs[0]; k="r2-flow-"+f0[:-8]; t=cv["boards"][f0]["title"]
    a.locator(f'role=button[name="Open artboard {t} full window"]').focus(); p.keyboard.press("Enter"); p.wait_for_timeout(1500)
    F=[f for f in p.frames if (lambda f: f.evaluate("!!document.querySelector('main h1')"))(f)]; f=F[-1]; print(len(F))
    seen=set()
    def shot(n):
      if n not in seen: seen.add(n); p.screenshot(path=Z+"shots/"+k+"-"+n+".png"); print(n,round(time.time()-T,1),flush=True)
    phone="phone" in f0; raised=False
    while time.time()-T<34 and "over" not in seen:
      s1=f.evaluate("""()=>{const q=s=>document.querySelector(s),b=[...document.querySelectorAll('button')],h=t=>b.some(x=>x.textContent.trim()===t);
        const st=q('[role=status]');return {pass:h('Pass'),start:h('Start'),over:h('Deal again'),rev:st&&+getComputedStyle(st).opacity>.95?st.textContent:'',can:b.filter(x=>x.getAttribute('aria-disabled')==='false').map(x=>x.getAttribute('aria-label'))}}""")
      if s1["over"]: p.wait_for_timeout(500); shot("over")
      elif s1["rev"]: shot("reveal"); print(s1["rev"]); p.wait_for_timeout(500)
      elif s1["start"]:
        shot("trump"); f.locator("button[aria-label^='Teammate card suit: hearts']").click(); f.locator("button[aria-label='A of hearts']").click(); p.wait_for_timeout(150); shot("trump2"); f.locator("text=Start").last.click(); p.wait_for_timeout(1200)
      elif s1["pass"]:
        if not raised: f.locator("button[aria-label='Raise my bid']").click(); raised=True; p.wait_for_timeout(100)
        f.locator("button:has-text('Bid ')").click(); p.wait_for_timeout(200)
      elif s1["can"]:
        c=f.locator(f'button[aria-disabled=false][aria-label="{s1["can"][-1]}"]').first; bb=c.bounding_box(); x,y=bb["x"]+bb["width"]*.6,min(bb["y"]+bb["height"]*.5,770)
        p.mouse.move(x,y); p.wait_for_timeout(180); shot("hover"); p.mouse.down(); p.mouse.up()
        if phone: p.wait_for_timeout(150); p.mouse.down(); p.mouse.up()
        p.wait_for_timeout(250)
      else: p.wait_for_timeout(80)
    print("played, hand left",len(s1["can"]),errs[-1:] and [e for e in errs if "path" not in e][:3])
finally: s.terminate(); s.wait(10)
''')
