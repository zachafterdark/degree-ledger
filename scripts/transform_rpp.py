import csv,zipfile,io,json,sys
z=zipfile.ZipFile(sys.argv[1]);out=[]
for f,c,kind in [('SARPP_STATE_2008_2023.csv','5','State'),('MARPP_MSA_2008_2023.csv','3','Metro')]:
 for x in csv.DictReader(io.TextIOWrapper(z.open(f),encoding='utf-8-sig')):
  if x.get('LineCode')!=c:continue
  try:v=float(x['2023'])
  except (ValueError,TypeError):continue
  out.append({'id':kind+':'+x['GeoFIPS'].strip().strip('"'),'name':x['GeoName'].replace(' (Metropolitan Statistical Area)',''),'type':kind,'index':v})
json.dump({'year':2023,'source':'BEA regional price parities, all items, archived RPP release','regions':out},open('dist/regions.json','w'),separators=(',',':'));print(len(out))
