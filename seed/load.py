"""Generate deterministic daily exports, copy to Next and optionally provision DB."""
import csv,json,calendar,shutil,sys
from pathlib import Path
base=Path(__file__).resolve().parent
clients=[]
sources=dict(analytics="users sessions engaged_sessions converting_sessions key_events revenue currency tracking_status",search_console="clicks impressions average_position landing_page query_group",google_ads="campaign_id impressions clicks spend conversions conversion_value currency")
rows={k:[] for k in sources}
for i,(name,industry,goal) in enumerate([
 ("BloomNest","Home decor","Grow online sales and organic visibility"),
 ("UrbanBite","Food delivery","Increase online food orders"),
 ("FitSphere","Fitness & wellness","Win memberships more efficiently"),
 ("TechBridge","B2B technology","Increase qualified enquiries"),
 ("GlowCart","Beauty & personal care","Improve advertising profitability")]):
 id=name.lower()
 clients.append(dict(id=id,name=name,industry=industry,goal=goal,manager="Aarav Shah",website=name.lower()+".example",currency="INR",enabled=True))
 for m in range(6):
  days=calendar.monthrange(2025,m+1)[1]
  s=[14000+m*900,10000+m*500,[9000,14500,11000,18000,16000,24000][m],[7600,8100,8300,9700,10200,13100][m],[15500,18500,15000,20600,19800,23700][m]][i]
  a,b,c=(80000+i*7000+m*3200,140+i*23+m*6,225000+i*26000+m*12000)
  if i==2 and m>=4:a,b,c=[(100000,200,300000),(110000,330,550000)][m-4]
  if i==4 and m==5:a=170000
  for d in range(1,days+1):
   def part(n):return n*d//days-n*(d-1)//days
   key=[id,f"2025-{m+1:02}-{d:02}"]
   if i!=1 or m!=5 or d<=12:
    v=part(s)
    if i==1 and m==5:v=400
    conv=part([220+m*40,400+m*20,200+m*21,201-m*6,530+m*8][i])
    if i==1 and m==5:conv=part(413)
    rows["analytics"].append(key+[int(.8*v),v,int(.64*v),conv,conv+3,conv*1700,"INR","outage" if i==1 and m==5 else "ok"])
   clicks=part(2600+150*m if i==1 else int(s*.32))
   rows["search_console"].append(key+[clicks,clicks*23+d,round(11-m*.6+i+d*.02,2),"/","brand"])
   rows["google_ads"].append(key+["paid",4000+d*4,160+d,part(a),part(b),part(c),"INR"])
for k in sources:
 with (base/(k+".csv")).open("w") as f:
  w=csv.writer(f,lineterminator="\n")
  w.writerow(["client_id","date"]+sources[k].split())
  w.writerows(rows[k])
(base/"clients.json").write_text(json.dumps(clients,indent=2))
if "--db" in sys.argv:
 from app.models.schema import engine,tables
 from sqlalchemy.dialects.postgresql import insert
 with engine.begin() as conn:
  for client in clients:
   conn.execute(insert(tables["clients"]).values(id=client["id"],name=client["name"],industry=client["industry"],website=client["website"],business_objectives=client["goal"],reporting_currency="INR",reporting_timezone="Asia/Kolkata").on_conflict_do_nothing())
else:
 for file in [*base.glob("*.csv"),base/"clients.json"]:shutil.copy(file,base.parent/"frontend/public")
