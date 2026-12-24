# Helsinki çevresi tren kayıtlarını hel/ klasörüne indirir (öğrenme: 22 Aralık, sınav: 21 Aralık).
import os;os.makedirs('hel',exist_ok=True)
import json,urllib.request,gzip,concurrent.futures as cf,collections,time
def get(u):
    for k in range(3):
        try:
            r=urllib.request.urlopen(urllib.request.Request(u,headers={'Accept-Encoding':'gzip'}),timeout=30);b=r.read()
            return json.loads(gzip.decompress(b) if r.headers.get('Content-Encoding')=='gzip' else b)
        except Exception as e:time.sleep(2);err=e
    raise err
A='https://rata.digitraffic.fi/api/v1/'
PAIR=[(l,a,b) for l,a,b in[('A','HKI','LPV'),('A','LPV','HKI'),('E','HKI','KLH'),('E','KLH','HKI'),('U','HKI','KKN'),('U','KKN','HKI'),('P','HKI','HKI'),('I','HKI','HKI'),('K','HKI','KE'),('K','KE','HKI'),('R','HKI','RI'),('R','RI','HKI'),('Z','HKI','LH'),('Z','LH','HKI')]]
json.dump({x['stationShortCode']:x for x in get(A+'metadata/stations')},open('hel/st.json','w'))
jobs=[]
for D,n in(('2026-12-22',6),('2026-12-21',3)):
    T=get(A+'trains/'+D)
    for l,a,b in PAIR:
        v=[t for t in T if t.get('commuterLineID')==l and not t['cancelled'] and t['timeTableRows'][0]['stationShortCode']==a and t['timeTableRows'][-1]['stationShortCode']==b]
        v.sort(key=lambda t:t['timeTableRows'][0]['scheduledTime'])
        for k in range(n):
            t=v[int((k+.5)*len(v)/n)]
            rows=[(r['stationShortCode'],r['type'],r['scheduledTime'],r.get('actualTime')) for r in t['timeTableRows'] if r.get('trainStopping') and r.get('commercialStop',True)]
            jobs.append(dict(day=D,line=l,a=a,b=b,num=t['trainNumber'],rows=rows))
def loc(j):
    j['fix']=[[x['timestamp'],*x['location']['coordinates'],x['speed']] for x in get(A+f"train-locations/{j['day']}/{j['num']}")];j['fix'].sort();return j
with cf.ThreadPoolExecutor(5) as e:R=list(e.map(loc,jobs))
json.dump(R,open('hel/rec2.json','w'));print(len(R))
