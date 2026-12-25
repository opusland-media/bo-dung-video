import json,math
import sys;S=sys.argv[1].rstrip('/')+'/'  # thư mục nháp chứa osm/a1.json, a2.json, r.json (tim-lo-trinh.py) và w/bt.json (Nominatim)
H=json.load(open('src/compositions/CBDSAnPhuHinh.json'));R=json.load(open(S+'osm/r.json'))
W={};N={}
for f in('a1.json','a2.json'):
    for e in json.load(open(S+'osm/'+f))['elements']:
        if e['type']=='node':N[e['id']]=(e['lon'],e['lat'])
        elif e['type']=='way':W[e['id']]=e
G=256*2**14;Y=lambda la:(1-math.log(math.tan(math.radians(la))+1/math.cos(math.radians(la)))/math.pi)/2*G
OX,OY=(106.66+180)/360*G,Y(10.93);q=lambda p:[round((p[0]+180)/360*G-OX,3),round(Y(p[1])-OY,3)]
w=lambda *I:[q(N[n]) for i in I for n in W[i]['nodes']]
def gon(L):
    o=[L[0]]
    for p in L[1:]:
        if math.dist(o[-1],p)>.05:o.append(p)
    return o
ldc=w(57533832,57533903,1165555917)
O=dict(n11=H['n11'],n12=H['n12'],noi=H['noi'],n2=H['n2'],n3=H['n3'],n4=H['n4'],vao=gon(R['vao']),ngoai=gon(R['ngoai']+ldc),thang=gon(R['thang']+[ldc[0]]+ldc),mctB=gon(R['mctB']),mctN=gon(R['mctN']),ldc=ldc,
 ham=gon(w(1184135566,1124624502,1169297921,1279536542,1279536541,1279536539)))
bt=[x for x in json.load(open(S+'w/bt.json')) if x['osm_id']==7364739][0]['geojson']['coordinates'][0]
z=[q(p) for p in bt];o=[z[0]]
for p in z[1:]:
    if math.dist(p,o[-1])>2:o.append(p)
O['binhtrung']=o
json.dump(O,open('src/compositions/CBDSAnPhuHinh.json','w'))
for k,v in O.items():
    if k!='noi':print(k,len(v),v[0],v[-1],round(sum(math.dist(a,b) for a,b in zip(v,v[1:]))*9.39),'m')
for x in ('n11',):
    c=0
    for a,b in zip(O[x],O[x][1:]):
        c+=math.dist(a,b);print(round(c,1),b,end=' ')
