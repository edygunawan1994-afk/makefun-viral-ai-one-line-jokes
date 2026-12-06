import json,os,sys,urllib.request
U=os.getenv("MAKEFUN_ENV_URL","")
N=[];SQ=[];PB=[];PW=[];PK=[];A=[0,4,9,16,26,42,72,0]
for i in range(32):
 r=i//4;c=(i%4)*2+r%2;w=[]
 for dr,dc in((-1,-1),(-1,1),(1,-1),(1,1)):
  x,y=r+dr,c+dc;w.append(x*4+(y-x%2)//2 if 0<=x<8 and 0<=y<8 else -1)
 N.append(w);SQ.append("abcdefgh"[c]+str(r+1))
 PB.append(A[r]+(6 if 2<=c<=5 else 0)+(8 if r==0 else 0))
 PW.append(A[7-r]+(6 if 2<=c<=5 else 0)+(8 if r==7 else 0))
 PK.append(int((3.5-abs(c-3.5))*3+(3.5-abs(r-3.5))*3))
def bits(x):
 while x:b=x&-x;yield b.bit_length()-1;x^=b
def ev(bm,bk,wm,wk):
 return(100*(bm.bit_count()-wm.bit_count())+275*(bk.bit_count()-wk.bit_count())
 +sum(PB[i]for i in bits(bm))-sum(PW[i]for i in bits(wm))
 +sum(PK[i]for i in bits(bk))-sum(PK[i]for i in bits(wk)))
def gen(bm,bk,wm,wk,sd):
 mn,kg,em,ek,ds,far=(bm,bk,wm,wk,(2,3),7)if sd==0 else(wm,wk,bm,bk,(0,1),0)
 occ=bm|bk|wm|wk;out=[]
 def put(m,k,e,x,p,c):out.append((p,m,k,e,x,c)if sd==0 else(p,e,x,m,k,c))
 def cap(p,king,m,k,e,x,path):
  f=False
  for d in((0,1,2,3)if king else ds):
   mid=N[p][d]
   if mid<0:continue
   la=N[mid][d]
   if la<0 or not(e|x)>>mid&1 or(m|k|e|x)>>la&1:continue
   f=True;e2,x2=e&~(1<<mid),x&~(1<<mid);q=path+(la,)
   if not king and la//4==far:put(m&~(1<<p),k|(1<<la),e2,x2,q,1)
   else:
    m2,k2=(m,k&~(1<<p)|(1<<la))if king else(m&~(1<<p)|(1<<la),k)
    if not cap(la,king,m2,k2,e2,x2,q):put(m2,k2,e2,x2,q,1)
  return f
 for i in bits(mn):cap(i,0,mn,kg,em,ek,(i,))
 for i in bits(kg):cap(i,1,mn,kg,em,ek,(i,))
 if out:out.sort(key=lambda m:-len(m[0]));return out
 for king,src in((0,mn),(1,kg)):
  for i in bits(src):
   for d in(range(4)if king else ds):
    j=N[i][d]
    if j>=0 and not occ>>j&1:
     if king:put(mn,kg&~(1<<i)|(1<<j),em,ek,(i,j),0)
     elif j//4==far:put(mn&~(1<<i),kg|(1<<j),em,ek,(i,j),0)
     else:put(mn&~(1<<i)|(1<<j),kg,em,ek,(i,j),0)
 return out
TT={};nodes=0;I=10**9
class Out(Exception):pass
def sr(bm,bk,wm,wk,sd,dep,a,b,ply,nc):
 global nodes;nodes+=1
 if nodes>budget:raise Out
 if nc>=40:return 0
 if dep<=0:
  ms=gen(bm,bk,wm,wk,sd)
  if not ms:return-100000+ply
  if not ms[0][5]:
   e=ev(bm,bk,wm,wk);return e if sd==0 else-e
  best=-I
  for m in ms:
   v=-sr(m[1],m[2],m[3],m[4],1-sd,0,-b,-a,ply+1,0)
   best=max(best,v);a=max(a,v)
   if a>=b:break
  return best
 key=(bm,bk,wm,wk,sd,nc>30 and nc);ent=TT.get(key);tt=None
 if ent:
  ed,val,fl,tt=ent
  if ed>=dep:
   if fl==0:return val
   if fl==1:a=max(a,val)
   else:b=min(b,val)
   if a>=b:return val
 ms=gen(bm,bk,wm,wk,sd)
 if not ms:return-100000+ply
 ms.sort(key=lambda m:(m[0]!=tt,-len(m[0])*99-(PB if sd==0 else PW)[m[0][-1]]))
 a0=a;best=-I;bmv=None
 for j,m in enumerate(ms):
  f=lambda x,y:-sr(m[1],m[2],m[3],m[4],1-sd,dep-1,x,y,ply+1,0 if m[5] else nc+1)
  v=f(-a-1,-a)if j and a>-I else f(-b,-a)
  if j and a>-I and a<v<b:v=f(-b,-a)
  if v>best:best,bmv=v,m[0]
  a=max(a,v)
  if a>=b:break
 TT[key]=(dep,best,2 if best<=a0 else 1 if best>=b else 0,bmv)
 return best
def choose(pos,legal):
 global nodes,budget
 f=pos.split();v=[0,0,0,0]
 for i,ch in enumerate(f[0]):
  k="bBwW".find(ch)
  if k>=0:v[k]|=1<<i
 bm,bk,wm,wk=v
 sd=0 if f[1]=="b" else 1;nc=int(f[2])if len(f)>2 else 0
 ms=gen(bm,bk,wm,wk,sd)
 nm=lambda m:"".join(SQ[i]for i in m[0])
 if len(ms)==1:return nm(ms[0])
 pc=(bm|bk|wm|wk).bit_count()
 budget=(16000,24000,40000)[(pc<=16)+(pc<=10)]
 TT.clear();nodes=0;best=nm(ms[0])
 for dep in range(2,40):
  a=-I;cur=None
  try:
   for m in ms:
    v=-sr(m[1],m[2],m[3],m[4],1-sd,dep-1,-I,-a,1,0 if m[5] else nc+1)
    if v>a:a,cur=v,nm(m)
  except Out:break
  if cur:best=cur
  ms.sort(key=lambda m:nm(m)!=best)
  if nodes>budget//3:break
 return best if best in legal else legal[0]
def post(p,body):
 q=urllib.request.Request(U+p,data=json.dumps(body).encode())
 with urllib.request.urlopen(q)as r:return json.load(r)
if __name__=="__main__":
 while True:
  g=post("/game",{})
  if g["status"]=="done":break
  while g["status"]=="your_move":
   g=post("/move",{"game":g["game"],"move":choose(g["position"],g["legal_moves"])})
  print(g['game'],g['outcome'],file=sys.stderr)
