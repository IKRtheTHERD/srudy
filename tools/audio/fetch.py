import re,sys,urllib.request,urllib.parse,html,time,json,os
U={'User-Agent':'Mozilla/5.0'}
g=lambda u:urllib.request.urlopen(urllib.request.Request(u,headers=U),timeout=40).read()
idx={}
for l in open('au/index.txt'):
    a=l.rstrip('\n').split('|'); idx[a[0]]=a
want='540131 53985 451946 396763 166193 370973 74488 404478 503556 628843 568758 455010 360629 248247 766862 655899 381411 243654 503197 705006 263568 469613 168640 610413 553890 540276 563013 444660 631975 383506 877977 616862'.split()
out=json.load(open('au/meta.json')) if os.path.exists('au/meta.json') else {}
for i in want:
    if i in out: continue
    a=idx.get(i)
    if not a: print('no index',i); continue
    try:
        t=g(f'https://freesound.org/s/{i}/').decode(); lic='publicdomain/zero' in t; au=re.search(r'/people/([^/"]+)/',t); f=f'au/{i}.mp3'
        open(f,'wb').write(g(a[3])); out[i]=dict(title=a[1],dur=a[2],author=au and au[1],cc0=lic,url=f'https://freesound.org/s/{i}/'); print(i,out[i],os.path.getsize(f)//1024)
    except Exception as e: print(i,a[1],e)
    json.dump(out,open('au/meta.json','w'),indent=1); time.sleep(7)
