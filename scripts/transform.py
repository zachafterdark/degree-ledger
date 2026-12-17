import csv,zipfile,io,json,sys
def num(s):
 try: return float(s) if '.' in s else int(s)
 except (ValueError,TypeError): return None
def choose(*v): return next((i for i in v if i is not None),None)
z=zipfile.ZipFile(sys.argv[1]); r=csv.DictReader(io.TextIOWrapper(z.open('Most-Recent-Cohorts-Institution.csv'),encoding='utf-8-sig'))
schools=[]
for x in r:
 if x['CURROPER']!='1' or int(x['PREDDEG'] or 0) not in [1,2,3,4]: continue
 def n(s): return num(x.get(s))
 s=dict(id=n('UNITID'),name=x['INSTNM'],city=x['CITY'],state=x['STABBR'],url=x['INSTURL'],sector=n('CONTROL'),degree=n('PREDDEG'),size=n('UGDS'),instate=n('TUITIONFEE_IN'),outstate=n('TUITIONFEE_OUT'),price=choose(n('NPT4_PUB'),n('NPT4_PRIV'),n('NPT4_PROG'),n('NPT4_OTHER')),accept=choose(n('ADM_RATE_SUPP'),n('ADM_RATE')),completion=choose(n('C150_4_POOLED_SUPP'),n('C150_L4_POOLED_SUPP')),earn=n('MD_EARN_WNE_P10'),earn6=n('MD_EARN_WNE_P6'),earn8=n('MD_EARN_WNE_P8'),retention=choose(n('RET_FT4'),n('RET_FTL4')),debt=n('GRAD_DEBT_MDN_SUPP'),coa=choose(n('COSTT4_A'),n('COSTT4_P')),roomOn=n('ROOMBOARD_ON'),roomOff=n('ROOMBOARD_OFF'),lat=n('LATITUDE'),lon=n('LONGITUDE'),source='Scorecard bulk release',sourceDate='2026-11-02')
 schools.append(s)
schools.sort(key=lambda x:x['name'].lower())
json.dump(schools,open('dist/institutions.json','w'),separators=(',',':'))
print('Saved',len(schools),'active institutions',sum(s['instate'] is not None for s in schools),'with tuition',sum(s['earn'] is not None for s in schools),'with earnings')
