"""Capture owner-site text for migration review; never write into public/ or dist/."""
import concurrent.futures, datetime, json, pathlib, re, urllib.request, xml.etree.ElementTree as ET
from html.parser import HTMLParser
ROOT = pathlib.Path(__file__).resolve().parents[1]
class Capture(HTMLParser):
    def __init__(self):
        super().__init__(); self.skip=[]; self.lines=[]; self.heading=[]; self.h1=[]; self.title=''; self.description=''
    def handle_starttag(self,tag,attrs):
        a=dict(attrs)
        if tag=='meta':
            if a.get('property')=='og:title': self.title=a.get('content','')
            if a.get('name')=='description' or a.get('property')=='og:description': self.description=a.get('content','')
        if tag in ('script','style','header','footer','nav','form','select','button'): self.skip.append(tag)
        if tag=='h1' and not self.skip:self.heading=[]
    def handle_endtag(self,tag):
        if self.skip and tag==self.skip[-1]: self.skip.pop()
        if tag=='h1' and self.heading:self.h1.append(' '.join(self.heading));self.heading=[]
    def handle_data(self,d):
        if not self.skip and d.strip():
            t=re.sub(r'\s+',' ',d).strip();self.lines.append(t);self.heading.append(t)
def capture(url):
    slug=url.rstrip('/').split('/')[-1]
    record={'slug':slug,'sourceUrl':url,'capturedAt':datetime.datetime.now(datetime.timezone.utc).isoformat(),'approvedForPublication':False,'reviewRequired':['current availability/status','display permissions','description/price accuracy','archive or redirect decision']}
    try:
        request=urllib.request.Request(url,headers={'User-Agent':'PRIME website migration review'})
        with urllib.request.urlopen(request,timeout=25) as r:
            data=r.read(1500000).decode('utf-8','replace');record['httpStatus']=r.status
        p=Capture();p.feed(data)
        record.update(title=p.title,description=p.description,sourceHeadings=p.h1,
                      sourceText='\n'.join(p.lines),observedStatusLabels=sorted(set(t for t in p.lines if t.upper() in ('SOLD','LEASED','EXCLUSIVE','PENDING','ACTIVE'))),
                      classification='legacy sample/template' if re.search(r'(^|-)sample(-|$)|template',slug) else 'property/project review')
    except Exception as e:record['error']=type(e).__name__
    return record
if __name__=='__main__':
    ns={'s':'http://www.sitemaps.org/schemas/sitemap/0.9'}
    sitemap=ROOT.parent/'prime-website-review'/'aios-listings-sitemap.xml'
    urls=[e.text for e in ET.parse(sitemap).findall('.//s:url/s:loc',ns)]
    with concurrent.futures.ThreadPoolExecutor(max_workers=2) as pool: records=list(pool.map(capture,urls))
    out=ROOT/'content'/'legacy-properties-review.json'
    out.write_text(json.dumps({'publicationState':'unpublished review material','records':records},ensure_ascii=False,indent=2))
    print(json.dumps({'captured':sum(r.get('httpStatus')==200 for r in records),'failed':sum('error' in r for r in records),'templates':sum(r.get('classification')=='legacy sample/template' for r in records),'file':str(out)}))
