import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

// Two-phase Rubik's cube solver written from geometric first principles.
// Cubies are defined by 3D coordinates; face turns are rotations; coordinates
// (twist, flip, UD-slice, corner/edge/slice permutations) and pruning tables
// are generated at startup. Search: iterative-deepening phase 1 enumeration,
// bounded greedy phase 2, over 6 views (3 axes x normal/inverse) plus
// pre-move sampling. Deterministic node budgets only; no clock reads.
const FACES = 'URFDLB';
const DIR = [[0,1,0],[1,0,0],[0,0,1],[0,-1,0],[-1,0,0],[0,0,-1]];
const dirIndex = v => DIR.findIndex(d => d[0]===v[0] && d[1]===v[1] && d[2]===v[2]);
const CPOS = [[1,1,1],[-1,1,1],[-1,1,-1],[1,1,-1],[1,-1,1],[-1,-1,1],[-1,-1,-1],[1,-1,-1]];
const CDIR = [[0,1,2],[0,2,4],[0,4,5],[0,5,1],[3,2,1],[3,4,2],[3,5,4],[3,1,5]];
const EPOS = [[1,1,0],[0,1,1],[-1,1,0],[0,1,-1],[1,-1,0],[0,-1,1],[-1,-1,0],[0,-1,-1],[1,0,1],[-1,0,1],[-1,0,-1],[1,0,-1]];
const EDIR = [[0,1],[0,2],[0,4],[0,5],[3,1],[3,2],[3,4],[3,5],[2,1],[2,4],[5,4],[5,1]];

function faceletIndex(pos, face) {
  const x=pos[0], y=pos[1], z=pos[2]; let row, col;
  if (face===0){ row=z+1; col=x+1; }
  else if (face===3){ row=1-z; col=x+1; }
  else if (face===1){ row=1-y; col=1-z; }
  else if (face===2){ row=1-y; col=x+1; }
  else if (face===4){ row=1-y; col=z+1; }
  else { row=1-y; col=1-x; }
  return face*9 + row*3 + col;
}
const C_HOME = CDIR.map(t=>t.map(f=>FACES[f]).join(''));
const E_HOME = EDIR.map(t=>t.map(f=>FACES[f]).join(''));
function parseFacelets(s) {
  s = s.trim();
  if (!/^[URFDLB]{54}$/.test(s)) return null;
  const cp=new Array(8), co=new Array(8), ep=new Array(12), eo=new Array(12);
  for (let i=0;i<8;i++){
    const cols = CDIR[i].map(f=>s[faceletIndex(CPOS[i],f)]);
    let ori=-1;
    for(let k=0;k<3;k++) if(cols[k]==='U'||cols[k]==='D') ori=k;
    if(ori<0) return null;
    const j = C_HOME.indexOf(cols[ori]+cols[(ori+1)%3]+cols[(ori+2)%3]);
    if(j<0) return null;
    cp[i]=j; co[i]=ori;
  }
  for (let i=0;i<12;i++){
    const a=s[faceletIndex(EPOS[i],EDIR[i][0])], b=s[faceletIndex(EPOS[i],EDIR[i][1])];
    let j=E_HOME.indexOf(a+b), o=0;
    if(j<0){ j=E_HOME.indexOf(b+a); o=1; }
    if(j<0) return null;
    ep[i]=j; eo[i]=o;
  }
  return {cp,co,ep,eo};
}
// clockwise rotation seen from tip of axis a: v' = -a x v + a(a.v)
function rotCW(v,a){
  const cx=a[1]*v[2]-a[2]*v[1], cy=a[2]*v[0]-a[0]*v[2], cz=a[0]*v[1]-a[1]*v[0];
  const d=a[0]*v[0]+a[1]*v[1]+a[2]*v[2];
  return [-cx+a[0]*d, -cy+a[1]*d, -cz+a[2]*d];
}
const MOVES = [];
for(let face=0;face<6;face++){
  const axis=DIR[face];
  const inLayer = p => p[0]*axis[0]+p[1]*axis[1]+p[2]*axis[2]===1;
  for(let power=0;power<3;power++){
    const times=power+1;
    const rot = v=>{ let r=v; for(let k=0;k<times;k++) r=rotCW(r,axis); return r; };
    const mcp=new Array(8), mco=new Array(8), mep=new Array(12), meo=new Array(12);
    for(let j=0;j<8;j++){
      const dp = inLayer(CPOS[j]) ? rot(CPOS[j]) : CPOS[j];
      const i = CPOS.findIndex(p=>p[0]===dp[0]&&p[1]===dp[1]&&p[2]===dp[2]);
      mcp[i]=j;
      const pd = inLayer(CPOS[j]) ? rot(DIR[CDIR[j][0]]) : DIR[CDIR[j][0]];
      mco[i]=CDIR[i].indexOf(dirIndex(pd));
    }
    for(let j=0;j<12;j++){
      const dp = inLayer(EPOS[j]) ? rot(EPOS[j]) : EPOS[j];
      const i = EPOS.findIndex(p=>p[0]===dp[0]&&p[1]===dp[1]&&p[2]===dp[2]);
      mep[i]=j;
      const pd = inLayer(EPOS[j]) ? rot(DIR[EDIR[j][0]]) : DIR[EDIR[j][0]];
      meo[i]=EDIR[i].indexOf(dirIndex(pd));
    }
    MOVES.push({cp:mcp,co:mco,ep:mep,eo:meo});
  }
}
function applyMove(st,m){
  const mv=MOVES[m];
  const cp=new Array(8),co=new Array(8),ep=new Array(12),eo=new Array(12);
  for(let i=0;i<8;i++){ const j=mv.cp[i]; cp[i]=st.cp[j]; co[i]=(st.co[j]+mv.co[i])%3; }
  for(let i=0;i<12;i++){ const j=mv.ep[i]; ep[i]=st.ep[j]; eo[i]=(st.eo[j]+mv.eo[i])&1; }
  return {cp,co,ep,eo};
}
function applyMoves(st,ms){ let s=st; for(const m of ms) s=applyMove(s,m); return s; }
const isSolved = st => st.cp.every((v,i)=>v===i&&st.co[i]===0) && st.ep.every((v,i)=>v===i&&st.eo[i]===0);
const moveName = m => FACES[(m/3)|0] + ['', '2', "'"][m%3];
const invMove = m => ((m/3)|0)*3 + (2 - m%3);

function inverseState(st){
  const cp=new Array(8),co=new Array(8),ep=new Array(12),eo=new Array(12);
  for(let i=0;i<8;i++){ cp[st.cp[i]]=i; co[st.cp[i]]=(3-st.co[i])%3; }
  for(let i=0;i<12;i++){ ep[st.ep[i]]=i; eo[st.ep[i]]=st.eo[i]; }
  return {cp,co,ep,eo};
}
const C_BY_SET=new Map(), E_BY_SET=new Map();
CDIR.forEach((t,i)=>C_BY_SET.set([...t].sort().join(','),i));
EDIR.forEach((t,i)=>E_BY_SET.set([...t].sort().join(','),i));
function transformState(st,rho){
  const cp=new Array(8),co=new Array(8),ep=new Array(12),eo=new Array(12);
  for(let i=0;i<8;i++){
    const c=st.cp[i], r=rho(CPOS[i]);
    const ip=CPOS.findIndex(p=>p[0]===r[0]&&p[1]===r[1]&&p[2]===r[2]);
    const newCols=CDIR[c].map(f=>dirIndex(rho(DIR[f])));
    const c2=C_BY_SET.get([...newCols].sort().join(','));
    cp[ip]=c2;
    let n=0; while(newCols[n]!==CDIR[c2][0]) n++;
    co[ip]=CDIR[ip].indexOf(dirIndex(rho(DIR[CDIR[i][(n+st.co[i])%3]])));
  }
  for(let i=0;i<12;i++){
    const c=st.ep[i], r=rho(EPOS[i]);
    const ip=EPOS.findIndex(p=>p[0]===r[0]&&p[1]===r[1]&&p[2]===r[2]);
    const newCols=EDIR[c].map(f=>dirIndex(rho(DIR[f])));
    const c2=E_BY_SET.get([...newCols].sort().join(','));
    ep[ip]=c2;
    let n=0; while(newCols[n]!==EDIR[c2][0]) n++;
    eo[ip]=EDIR[ip].indexOf(dirIndex(rho(DIR[EDIR[i][(n+st.eo[i])%2]])));
  }
  return {cp,co,ep,eo};
}
const ROTS=[
  {rho:v=>v, inv:v=>v},
  {rho:([x,y,z])=>[-y,x,z], inv:([x,y,z])=>[y,-x,z]},
  {rho:([x,y,z])=>[x,-z,y], inv:([x,y,z])=>[x,z,-y]},
];

// ---- coordinates and tables ----
const FACT=[1,1,2,6,24,120,720,5040,40320];
const POP=new Uint8Array(256); for(let i=1;i<256;i++) POP[i]=POP[i>>1]+(i&1);
function permRank(p,n,off=0,sub=0){
  let rank=0, used=0;
  for(let i=0;i<n;i++){ const c=p[off+i]-sub; rank+=POP[(~used)&((1<<c)-1)&255]*FACT[n-1-i]; used|=1<<c; }
  return rank;
}
function permUnrank(rank,n){
  const avail=[...Array(n).keys()], p=new Array(n);
  for(let i=0;i<n;i++){ const f=FACT[n-1-i], k=(rank/f)|0; rank-=k*f; p[i]=avail.splice(k,1)[0]; }
  return p;
}
const sliceRankByMask=new Int16Array(4096).fill(-1);
const sliceMasks=[];
for(let a=0;a<12;a++)for(let b=a+1;b<12;b++)for(let c=b+1;c<12;c++)for(let d=c+1;d<12;d++){
  const mask=(1<<a)|(1<<b)|(1<<c)|(1<<d); sliceRankByMask[mask]=sliceMasks.length; sliceMasks.push(mask);
}
const SLICE_GOAL=sliceRankByMask[0b1111<<8];
const twistOf=co=>{ let t=0; for(let i=6;i>=0;i--) t=t*3+co[i]; return t; };
const flipOf=eo=>{ let t=0; for(let i=10;i>=0;i--) t=(t<<1)|eo[i]; return t; };
const sliceOf=ep=>{ let mask=0; for(let i=0;i<12;i++) if(ep[i]>=8) mask|=1<<i; return sliceRankByMask[mask]; };

const twistMove=new Uint16Array(2187*18), flipMove=new Uint16Array(2048*18), sliceMove=new Uint16Array(495*18);
const PHASE2=[0,1,2,9,10,11,4,7,13,16];
const cornerMove=new Uint16Array(40320*10), udEdgeMove=new Uint16Array(40320*10), slicePermMove=new Uint8Array(24*10);
let pruneTS, pruneFS, pruneCS, pruneES, pruneTF;

function init(){
  const co=new Array(8), eo=new Array(12), ep=new Array(12), cp=new Array(8);
  for(let t=0;t<2187;t++){
    let x=t,sum=0;
    for(let i=0;i<7;i++){ co[i]=x%3; sum+=co[i]; x=(x/3)|0; }
    co[7]=(3-(sum%3))%3;
    for(let m=0;m<18;m++){ const mv=MOVES[m], nc=new Array(8);
      for(let i=0;i<8;i++) nc[i]=(co[mv.cp[i]]+mv.co[i])%3;
      twistMove[t*18+m]=twistOf(nc); }
  }
  for(let t=0;t<2048;t++){
    let sum=0;
    for(let i=0;i<11;i++){ eo[i]=(t>>i)&1; sum+=eo[i]; }
    eo[11]=sum&1;
    for(let m=0;m<18;m++){ const mv=MOVES[m], ne=new Array(12);
      for(let i=0;i<12;i++) ne[i]=(eo[mv.ep[i]]+mv.eo[i])&1;
      flipMove[t*18+m]=flipOf(ne); }
  }
  for(let s=0;s<495;s++){
    const mask=sliceMasks[s]; let si=8, ui=0;
    for(let i=0;i<12;i++) ep[i]=((mask>>i)&1)?si++:ui++;
    for(let m=0;m<18;m++){ const mv=MOVES[m], ne=new Array(12);
      for(let i=0;i<12;i++) ne[i]=ep[mv.ep[i]];
      sliceMove[s*18+m]=sliceOf(ne); }
  }
  for(let r=0;r<40320;r++){
    const p=permUnrank(r,8);
    for(let mi=0;mi<10;mi++){ const mv=MOVES[PHASE2[mi]];
      for(let i=0;i<8;i++) cp[i]=p[mv.cp[i]];
      cornerMove[r*10+mi]=permRank(cp,8); }
  }
  for(let r=0;r<40320;r++){
    const p=permUnrank(r,8);
    for(let i=0;i<8;i++) ep[i]=p[i];
    ep[8]=8;ep[9]=9;ep[10]=10;ep[11]=11;
    for(let mi=0;mi<10;mi++){ const mv=MOVES[PHASE2[mi]], ne=new Array(12);
      for(let i=0;i<12;i++) ne[i]=ep[mv.ep[i]];
      udEdgeMove[r*10+mi]=permRank(ne,8); }
  }
  for(let r=0;r<24;r++){
    const p=permUnrank(r,4);
    for(let i=0;i<8;i++) ep[i]=i;
    for(let i=0;i<4;i++) ep[8+i]=p[i]+8;
    for(let mi=0;mi<10;mi++){ const mv=MOVES[PHASE2[mi]], ne=new Array(12);
      for(let i=0;i<12;i++) ne[i]=ep[mv.ep[i]];
      slicePermMove[r*10+mi]=permRank(ne,4,8,8); }
  }
  pruneTS=bfsPair(2187,495,SLICE_GOAL,twistMove,sliceMove,18);
  pruneFS=bfsPair(2048,495,SLICE_GOAL,flipMove,sliceMove,18);
  pruneCS=bfsPair(40320,24,0,cornerMove,slicePermMove,10);
  pruneES=bfsPair(40320,24,0,udEdgeMove,slicePermMove,10);
  pruneTF=bfsPair(2187,2048,0,twistMove,flipMove,18);
}
function bfsPair(nA,nB,startB,moveA,moveB,nMoves){
  const size=nA*nB, dist=new Uint8Array(size).fill(255), q=new Int32Array(size);
  let qh=0,qt=0; dist[startB]=0; q[qt++]=startB;
  while(qh<qt){
    const cur=q[qh++], d=dist[cur]+1, a=(cur/nB)|0, b=cur-a*nB, ab=a*nMoves, bb=b*nMoves;
    for(let m=0;m<nMoves;m++){
      const nxt=moveA[ab+m]*nB+moveB[bb+m];
      if(dist[nxt]===255){ dist[nxt]=d; q[qt++]=nxt; }
    }
  }
  return dist;
}

// ---- search ----
class Budget extends Error {}
class LeafAbort extends Error {}
const FACE_OF=new Int8Array(18); for(let m=0;m<18;m++) FACE_OF[m]=(m/3)|0;
// allowed moves per previous face (-1 encoded as index 6)
const ALLOWED=[];
for(let prev=-1;prev<6;prev++){
  const list=[];
  for(let m=0;m<18;m++){ const f=FACE_OF[m]; if(f!==prev && f!==prev-3) list.push(m); }
  ALLOWED.push(Int8Array.from(list));
}
let best, bestSol, budgetLeft, initState;
const path1=new Int8Array(32), path2=new Int8Array(32);
const LEAF_CAP=4000;
let leafNodes=0;

function h2(c,e,s){ const a=pruneCS[c*24+s], b=pruneES[e*24+s]; return a>b?a:b; }
function dfs2(c,e,s,rem,prevFace,depth){
  if(--budgetLeft<0) throw new Budget();
  if(++leafNodes>LEAF_CAP) throw new LeafAbort();
  const h=h2(c,e,s);
  if(h===0) return depth;
  if(rem===0||h>rem) return -1;
  const cand=[];
  for(let mi=0;mi<10;mi++){
    const m=PHASE2[mi], face=FACE_OF[m];
    if(face===prevFace||face===prevFace-3) continue;
    const nc=cornerMove[c*10+mi], ne=udEdgeMove[e*10+mi], ns=slicePermMove[s*10+mi];
    const ch=h2(nc,ne,ns);
    if(ch<=rem-1) cand.push([ch,mi,nc,ne,ns,face]);
  }
  cand.sort((a,b)=>a[0]-b[0]);
  for(let k=0;k<cand.length;k++){
    const cnd=cand[k];
    path2[depth]=PHASE2[cnd[1]];
    const r=dfs2(cnd[2],cnd[3],cnd[4],rem-1,cnd[5],depth+1);
    if(r>=0) return r;
  }
  return -1;
}
function leaf(d1){
  // replay phase-1 moves on cp/ep only
  let cp=initState.cp, ep=initState.ep;
  for(let i=0;i<d1;i++){
    const mv=MOVES[path1[i]], ncp=new Array(8), nep=new Array(12);
    for(let j=0;j<8;j++) ncp[j]=cp[mv.cp[j]];
    for(let j=0;j<12;j++) nep[j]=ep[mv.ep[j]];
    cp=ncp; ep=nep;
  }
  const c=permRank(cp,8), e=permRank(ep,8), s=permRank(ep,4,8,8);
  if(d1+h2(c,e,s)>=best) return;
  leafNodes=0;
  let len2;
  try{ len2=dfs2(c,e,s,best-1-d1,d1>0?FACE_OF[path1[d1-1]]:-1,0); }
  catch(err){ if(err instanceof LeafAbort) return; throw err; }
  if(len2>=0 && d1+len2<best){
    best=d1+len2;
    bestSol=[...path1.slice(0,d1),...path2.slice(0,len2)];
  }
}
function dfs1(tw,fl,sl,rem,prevFace,depth){
  if(--budgetLeft<0) throw new Budget();
  let h=pruneTS[tw*495+sl]; const b=pruneFS[fl*495+sl]; if(b>h)h=b; const c=pruneTF[tw*2048+fl]; if(c>h)h=c;
  if(h>rem) return;
  if(rem===0){ if(h===0) leaf(depth); return; }
  if(h===0) return;
  const allowed=ALLOWED[prevFace+1], tb=tw*18, fb=fl*18, sb=sl*18;
  for(let k=0;k<allowed.length;k++){
    const m=allowed[k];
    path1[depth]=m;
    dfs1(twistMove[tb+m],flipMove[fb+m],sliceMove[sb+m],rem-1,FACE_OF[m],depth+1);
  }
}
// Find a solution shorter than startBest within node budget; phase-1 depth at most maxD1.
function solveState(st,budget,startBest,maxD1){
  initState=st; best=startBest; bestSol=null; budgetLeft=budget;
  const tw=twistOf(st.co), fl=flipOf(st.eo), sl=sliceOf(st.ep);
  let lb=pruneTS[tw*495+sl]; const b=pruneFS[fl*495+sl]; if(b>lb)lb=b; const c=pruneTF[tw*2048+fl]; if(c>lb)lb=c;
  try{
    for(let d1=lb;d1<=maxD1 && d1<best;d1++) dfs1(tw,fl,sl,d1,-1,0);
  }catch(err){ if(!(err instanceof Budget)) throw err; }
  return {best:bestSol?best:null,sol:bestSol};
}

// Pre-move sequences of length 2 (canonical: no same face, opposite faces in order)
const PRE2=[];
for(let m1=0;m1<18;m1++) for(let m2=0;m2<18;m2++){
  const f1=FACE_OF[m1], f2=FACE_OF[m2];
  if(f2!==f1 && f2!==f1-3) PRE2.push([m1,m2]);
}

// Full solve with a schedule of deterministic node budgets.
// cfg: {viewBudget, preBudget, preViews} preViews: 'idinv' | 'all' | 'none'
function solveCube(st,cfg){
  let best=23, bestSol=null;
  const consider=(sol,len)=>{
    if(sol && len<best){ best=len; bestSol=sol; }
  };
  for(const rot of ROTS) for(const inv of [false,true]){
    if(best<=14) break;
    const vst=transformState(inv?inverseState(st):st,rot.rho);
    const r=solveState(vst,cfg.viewBudget,best,14);
    if(r.sol){
      let sol=r.sol.map(m=>dirIndex(rot.inv(DIR[FACE_OF[m]]))*3+(m%3));
      if(inv) sol=sol.reverse().map(invMove);
      consider(sol,r.best);
    }
  }
  if(cfg.preBudget>0 && best>14){
    const bases=[];
    if(cfg.preViews==='all'){
      for(const rot of ROTS) for(const inv of [false,true])
        bases.push({rot,inv,base:transformState(inv?inverseState(st):st,rot.rho)});
    }else{
      bases.push({rot:ROTS[0],inv:false,base:st});
      bases.push({rot:ROTS[0],inv:true,base:inverseState(st)});
    }
    for(const {rot,inv,base} of bases){
      for(const seq of PRE2){
        if(best<=14) break;
        const pst=applyMoves(base,seq);
        const r=solveState(pst,cfg.preBudget,best-2,12);
        if(r.sol){
          let sol=[...seq,...r.sol].map(m=>dirIndex(rot.inv(DIR[FACE_OF[m]]))*3+(m%3));
          if(inv) sol=sol.reverse().map(invMove);
          consider(sol,2+r.best);
        }
      }
    }
  }
  return {best:bestSol?best:null,sol:bestSol};
}


// ---- entry point: solve every instance in the set ----
const INPUT = process.env.MAKEFUN_INPUT_DIR ?? '/input';
const OUTPUT = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';
init();
for (const id of readdirSync(INPUT).sort()) {
  const st = parseFacelets(readFileSync(join(INPUT, id, 'cube.txt'), 'utf8'));
  let sol = [];
  if (st !== null && !isSolved(st)) {
    const r = solveCube(st, { viewBudget: 3000000, preBudget: 12000, preViews: 'idinv' });
    sol = r.sol ?? [];
    if (!r.sol) {
      // Fallback (not expected): one long single-view search.
      const f = solveState(st, 8000000, 23, 14);
      sol = f.sol ?? [];
    }
  }
  mkdirSync(join(OUTPUT, id), { recursive: true });
  writeFileSync(join(OUTPUT, id, 'solution.txt'), sol.map(moveName).join(' ') + '\n');
}
