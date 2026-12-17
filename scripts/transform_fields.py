import csv,zipfile,io,json,sys,collections
def n(s):
 try: return float(s) if '.' in s else int(s)
 except (ValueError,TypeError): return None
active={s['id'] for s in json.load(open('dist/institutions.json'))}
z=zipfile.ZipFile(sys.argv[1]);r=csv.DictReader(io.TextIOWrapper(z.open('Most-Recent-Cohorts-Field-of-Study.csv'),encoding='utf-8-sig'))
programs={};names={};credentials={};national={}
for x in r:
 id=n(x['UNITID']);cip=x['CIPCODE'];cred=n(x['CREDLEV'])
 if id not in active or not cip or not cred:continue
 names[cip]=x['CIPDESC'].rstrip('.');credentials[cred]=x['CREDDESC']
 key=(cip,cred)
 benchmark=[n(x['EARN_MDN_1YR_NAT']),n(x['EARN_MDN_5YR_NAT']),n(x['EARN_MDN_7YR_NAT']),n(x['EARN_P25_5YR_NAT']),n(x['EARN_P75_5YR_NAT'])]
 if key not in national or sum(v is not None for v in benchmark)>sum(v is not None for v in national[key]):national[key]=benchmark
 values=[n(x[k]) for k in ['EARN_MDN_1YR','EARN_MDN_5YR','EARN_MDN_7YR','DEBT_ALL_STGP_EVAL_MDN','EARN_COUNT_WNE_5YR','IPEDSCOUNT1','IPEDSCOUNT2']]
 row=[id,cip,cred,*values]
 key2=(id,cip,cred)
 if key2 not in programs or sum(v is not None for v in row[3:])>sum(v is not None for v in programs[key2][3:]):programs[key2]=row
data={'source':'College Scorecard field-of-study release 2026-10-15','columns':['unitid','cip4','credential','earn1','earn5','earn7','debt_at_school','earn5_n','completions_1','completions_2'],'names':names,'credentials':credentials,'national':{cip+'|'+str(cred):v for (cip,cred),v in national.items()},'rows':list(programs.values())}
json.dump(data,open('dist/programs.json','w'),separators=(',',':'))
print('program rows',len(programs),'unique CIP',len(names),'credentials',credentials,'schools',len(set(x[0] for x in programs.values())),'with 5-year earnings',sum(x[4]!=None for x in programs.values()))
print('UMD example',[x for x in programs.values() if x[0]==163286 and x[1]=='1107'])
