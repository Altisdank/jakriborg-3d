import json,math
from PIL import Image,ImageDraw,ImageFont
E=json.load(open('data/osm.json',encoding='utf8'))['elements']
LAT0,LON0=55.6749,13.1356; K=111320
def xy(g): return ((g['lon']-LON0)*K*math.cos(math.radians(LAT0)),-(g['lat']-LAT0)*K)
S=4.2; W=H=1500
im=Image.new('RGB',(W,H),'white'); d=ImageDraw.Draw(im); f=ImageFont.truetype('arial.ttf',11)
P=lambda g:(xy(g)[0]*S+W/2,xy(g)[1]*S+H/2)
for e in E:
    t=e['tags']; g=e.get('geometry') or [p for m in e.get('members',[]) if m['role']=='outer' for p in m['geometry']]
    if len(g)<2: continue
    q=[P(p) for p in g]
    if 'building' in t: d.polygon(q,fill='#e8b48c',outline='#803'); c=(sum(a for a,_ in q[:-1])/len(q[:-1]),sum(b for _,b in q[:-1])/len(q[:-1])); d.text((c[0]-8,c[1]-6),(t.get('addr:street','')[:2]+t.get('addr:housenumber','')),fill='black',font=f)
    elif t.get('place')=='square' or t.get('leisure'): d.polygon(q,outline='green')
    elif 'highway' in t: d.line(q,fill='#88f',width=3)
    elif 'barrier' in t: d.line(q,fill='red',width=3)
    elif 'railway' in t: d.line(q,fill='black',width=2)
im.save('data/plan.png')
for e in E:
    t=e['tags']
    if t.get('building:levels') or t.get('building:colour') or t.get('roof:shape') or t.get('place'): print(e['id'],{k:v for k,v in t.items() if not k.startswith('addr:c') and k!='addr:postcode'})
