# Tìm lộ trình xe theo đường OSM (chiều một chiều). Chạy trong thư mục có a1.json, a2.json (api.openstreetmap.org/api/0.6/map.json?bbox=106.738,10.782,106.766,10.798 và 106.742,10.798,106.764,10.814) → r.json
import json,math,heapq,collections
N={};W={}
for f in('a1.json','a2.json'):
    for e in json.load(open(f))['elements']:
        if e['type']=='node':N[e['id']]=(e['lon'],e['lat'])
        elif e['type']=='way' and 'highway' in e.get('tags',{}):W[e['id']]=e
G=256*2**14;Y=lambda la:(1-math.log(math.tan(math.radians(la))+1/math.cos(math.radians(la)))/math.pi)/2*G
OX,OY=(106.66+180)/360*G,Y(10.93);q=lambda p:(round((p[0]+180)/360*G-OX,2),round(Y(p[1])-OY,2))
E=collections.defaultdict(list);M={'motorway','motorway_link','trunk','trunk_link','primary','primary_link','secondary','secondary_link','tertiary'}
for w in W.values():
    t=w['tags']
    if t['highway'] not in M: continue
    for a,b in zip(w['nodes'],w['nodes'][1:]):
        if a in N and b in N:
            l=math.dist(q(N[a]),q(N[b]));E[a].append((b,l,w['id']))
            if t.get('oneway')!='yes':E[b].append((a,l,w['id']))
def gan(lon,lat):return min(E,key=lambda n:math.dist(q(N[n]),q((lon,lat))))
def di(a,b,cam=()):
    D={a:0};P={};H=[(0,a)]
    while H:
        d,u=heapq.heappop(H)
        if u==b:break
        if d>D[u]:continue
        for v,l,w in E[u]:
            if w in cam:continue
            if d+l<D.get(v,1e9):D[v]=d+l;P[v]=(u,w);heapq.heappush(H,(d+l,v))
    if b not in D:return None
    L=[b];ws=[]
    while L[-1]!=a:u,w=P[L[-1]];L.append(u);ws.append(w)
    return L[::-1],D[b],list(dict.fromkeys(ws[::-1]))
R={}
def ten(ws):return [(w,W[w]['tags'].get('name','')[:22],W[w]['tags']['highway']) for w in ws]
n11=W[1124624504]['nodes'][0]
print('n11 start',N[n11], q(N[n11]))
# Vo Nguyen Giap -> n11
E2=gan(106.7563,10.8101)
near=min((n for n in E),key=lambda n:math.dist(q(N[n]),q(N[n11])) if N[n][1]>N[n11][1]-1e-5 and N[n][0]<106.7526 else 1e9)
r=di(E2,near); print('vao',r and (r[1],ten(r[2])))
if r:R['vao']=[q(N[i]) for i in r[0]]+[q(N[n11])]
# cao toc -> MCT bac -> quay dau -> LDC
a=gan(106.7565,10.7941)
for lat in (10.8015,10.8025,10.803,10.8038):
    v=[n for n in E if abs(N[n][1]-lat)<4e-4 and 106.7505<N[n][0]<106.7545]
    print(lat,[(n,N[n]) for n in v][:12])
b=gan(106.7475,10.7916);json.dump(R,open('r.json','w'))
sb=[ (w['id'],w['tags'].get('name'),w['tags']['highway'],N[w['nodes'][0]],N[w['nodes'][-1]]) for w in W.values() if w['tags']['highway'] in M and any(n in N and 10.7995<N[n][1]<10.8065 and 106.750<N[n][0]<106.7565 for n in w['nodes'])]
for x in sb:print(x)
print('-----')
n=lambda w,i:W[w]['nodes'][i]
def chuoi(*P):
    o=[]
    for a,b in zip(P,P[1:]):
        r=di(a,b)
        if not r: print('LOI',N[a],N[b]);continue
        print(round(r[1]*9.39),'m',ten(r[2])); o+=r[0] if not o else r[0][1:]
    return [q(N[i]) for i in o]
R['vao']=chuoi(E2,n(703783690,0),near)+[q(N[n11])]
# LDC huong ra (ve phia tay)
ld=[(w['id'],N[w['nodes'][0]],N[w['nodes'][-1]]) for w in W.values() if 'Lương Định Của' in w['tags'].get('name','') and w['tags']['highway']!='construction']
for x in ld:
    if x[1][0]>106.744:print(x)
R['ngoai']=chuoi(n(631423242,0),n(974596352,-1),n(1282427415,0),n(604475813,-1),n(172513446,-1),n(703783690,-1))
R['thang']=chuoi(n(631423242,0),n(974596352,-1))
R['mctB']=chuoi(n(1282427415,0),n(1282427415,-1));R['mctN']=chuoi(n(703783690,0),n(703783690,-1))
json.dump(R,open('r.json','w'))
