"""Build focused introductions, retaining the canonical case URLs and the existing home fragments."""
import re,html,json
from pathlib import Path
from urllib.parse import urljoin

audiences={
 '':('Principal Product Designer · 15+ years','Clarity. Loyalty.<br>Growth.','I led design across five squads to bring five apps together in Verizon Family. At EBS BrokerTec, I designed the screen traders use to watch prices and place orders.','verizon-family ebs tick-games finfront portfolio-assistant gizmo-watch care-smart','Selected work',''),
 'consumer':('Consumer products · Mobile and wearables','One family, five apps, one shared view.','I led the design of Verizon Family. We organized alerts and locations around people, so a parent could find a child whether they carried a phone or wore a watch.','verizon-family gizmo-watch care-smart tick-games portfolio-assistant','Consumer product design','family'),
 'fintech':('Financial products · Institutional trading','Place an order without losing sight of the market.','I designed spot and forwards trading at EBS BrokerTec. I worked with traders and the CTO to put prices, orders and credit checks in one view.','ebs finfront portfolio-assistant verizon-family','Financial product design','ebs-after'),
 'ai-systems':('AI interfaces · Design systems','What happens when an AI answer stops halfway?','I designed interruption and recovery states for FinFront, a 75-component fintech prototype. I also shipped the assistant on this site so you can check its answers against my work.','finfront portfolio-assistant verizon-family ebs','AI and design systems','finfront-fx-terminal-poster')
}
def intro(key):
 tag,title,lede,order,heading,image=audiences[key]
 lead=order.split()[0]
 visual=f'<img class="stage-main" src="assets/img/{image}.webp" alt="{html.escape(heading)}" fetchpriority="high">' if key else '<img class="stage-main" src="assets/img/hero-trio.webp" width="1400" height="1000" alt="An EBS BrokerTec trading screen, the Verizon Family app on a phone and a Gizmo Watch on a video call" fetchpriority="high">'
 label={'':'Explore my work','fintech':'View EBS BrokerTec','consumer':'View Verizon Family','ai-systems':'View FinFront'}[key]
 href=f'work/{lead}/' if key else '#work'
 return f'''<section class="hero" aria-labelledby="hero-title">
 <div class="wrap front">
  <div class="intro-copy">
   <p class="label">{tag}</p>
   <h1 id="hero-title"{' class="statement"' if not key else ''}>{title}</h1>
   <p class="lede">{lede}</p>
   <div class="hero-actions"><a class="btn btn-light" href="{href}">{label}</a><a class="btn btn-ghost" href="assets/pdf/rick-hollandsworth-resume.pdf" data-goatcounter-click="pdf-resume" data-goatcounter-title="Résumé PDF" target="_blank" rel="noopener">View résumé</a></div>
  </div>
  <div class="stage {key or 'overview'}">{visual}</div>
 </div>
</section>'''
def nav(key):
 links=[]
 for path,title in [('','All work'),('consumer','Consumer'),('fintech','Fintech'),('ai-systems','AI &amp; systems')]:
  href='/'+path+'/' if path else '/'
  active='aria-current="page"' if key==path else ''
  links.append(f'<a href="{href}" {active}>{title}</a>')
 return '<nav class="lenses" aria-label="Portfolio focus">'+''.join(links)+'</nav>'
def build(root,home):
 cards={k:s for s,k in re.findall(r'(<article class="case case-card" id="([^"]+)">.*?</article>)',home,re.S)}
 for key,(tag,title,lede,order,heading,image) in audiences.items():
  if not key:continue
  url='https://rickhollandsworth.com/'+key+'/'
  page=home.replace(intro(''),intro(key)).replace(nav(''),nav(key)).replace('Selected work</h2>',heading+'</h2>')
  a=page.index('<!-- cases:start');b=page.index('<!-- cases:end -->',a)
  more=''
  if key=='ai-systems':
   more='<aside class="adoption"><h3>Digital Secure at Verizon</h3><p>I designed scan progress and results screens and wrote guidelines for applying those patterns across the mobile app. A scan needed a consistent way to show what was running, what had finished and what needed attention.</p><a href="/guardrails/">Read my AI design checklist</a></aside>'
  page=page[:a]+'\n'.join(cards[k] for k in order.split())+more+page[b+len('<!-- cases:end -->'):]
  page=page.replace('Rick Hollandsworth — Principal Product Designer',heading+' · Rick Hollandsworth')
  page=re.sub(r'(<meta (?:name="(?:twitter:)?description"|property="og:description") content=")[^"]*"',lambda m:m[1]+html.escape(lede)+'"',page)
  page=page.replace('href="https://rickhollandsworth.com/"','href="'+url+'"').replace('property="og:url" content="https://rickhollandsworth.com/"','property="og:url" content="'+url+'"').replace('"url": "https://rickhollandsworth.com/"','"url": "'+url+'"',1)
  page=page.replace('data-page="home"',f'data-page="{key}"').replace('rick-hollandsworth-resume.pdf',f'rick-hollandsworth-{key}.pdf').replace('data-goatcounter-click="pdf-resume"',f'data-goatcounter-click="pdf-resume-{key}"').replace('aria-label="Rick Hollandsworth, back to top"','aria-label="Rick Hollandsworth, all work"').replace('class="brand" href="#top"','class="brand" href="/"')
  page=re.sub(r'((?:href|poster|src)=")(assets/|work/)',r'\1/\2',page)
  page=page.replace('url("assets/','url("/assets/')
  (root/key).mkdir(exist_ok=True)
  (root/key/'index.html').write_text(page)
