/* Builds quackers/ducks.js (every duck and its art) from the Quackers game code.
   Run from this repo: node tools/quackers-ducks.js ../quackersgame/src quackers/ducks.js
   It only reads the game's art and duck lists; no game code is copied into this site. */
const fs=require("fs"),vm=require("vm"),p=require("path");
const b=process.argv[2];
const R=f=>fs.readFileSync(p.join(b,f),"utf8");
/* Read the world files and art files in the same order as the game's own build.py, so new worlds show up by themselves. */
const bp=R("build.py");
const files=line=>[...((bp.split("\n").find(l=>l.startsWith(line+"="))||"").matchAll(/b\/"([\w-]+\.js)"/g))].map(m=>m[1]);
const worldFiles=files("worlds"); if(!worldFiles.length) throw new Error("no world files found in build.py");
const artFiles=files("js").filter(f=>!/^(name-check|quackers-stats)\.js$/.test(f));
const worlds=worldFiles.map(x=>R(x).trimEnd().replace(/,$/,"")).join(",\n");
const soon=R("soon.js").trimEnd().replace(/,$/,"");
let game=R("game.js").replace("/*WORLDS*/",worlds).replace("/*SOON*/",soon);
game=game.slice(0,game.indexOf("/* ---------- UI helpers"));
/* Stand-ins for screen code the art files hook into; the Dex only needs the duck lists and art. */
let mini="const \$=id=>document.getElementById(id);\nfunction goHome(){}\nfunction enterWorld(){}\nfunction catchDuck(){}\nfunction rerender(){}\n"+R("mini.js")+(fs.existsSync(p.join(b,"goose.js"))?"\n"+R("goose.js"):"");
/* Newer duck lists, cut straight out of their files: Duck of the Day visitors (daily.js) and the mystery egg ducks (pest.js). */
const cut=(f,a,b)=>{ if(!fs.existsSync(p.join(b0,f))) return ""; const t=R(f), i=t.indexOf(a), j=t.indexOf(b,i); return i<0||j<0?"":t.slice(i,j); };
const b0=b;
mini+="\n"+cut("daily.js","const DOTD=[","const DOTD_PTS")+"\n"+cut("pest.js","const PEST_ID","const EGG_BY");
/* Pest Control's star duck: its name comes from the MINI.push line in pest.js. */
{ const m=fs.existsSync(p.join(b0,"pest.js"))&&R("pest.js").match(/MINI\.push\(\{id:PEST_ID,n:"([^"]+)",star:"([^"]+)"/);
  if(m) mini+=`\nif(!MINI.some(x=>x.id===PEST_ID)) MINI.splice(MINI.findIndex(x=>x.secret)<0?MINI.length:MINI.findIndex(x=>x.secret),0,{id:PEST_ID,n:${JSON.stringify(m[1])},star:${JSON.stringify(m[2])},a:()=>toyChuckin()});`; }
const code=artFiles.map(R).join("\n")+"\n"+game+"\n"+mini+
 "\n;globalThis.__OUT={WORLDS,SOON,BRIDGES:(typeof BRIDGES!==\"undefined\"?BRIDGES:[]),CYPAIR:(typeof CY_PAIR!==\"undefined\"?CY_PAIR:null),HOL,SHOP,MINI,GR,toyDuck,COLORS,YEL,buddyArt:(typeof errorDuck===\"function\"?errorDuck:null),\n NIGHT:(typeof NIGHT_DUCKS!==\"undefined\"?NIGHT_DUCKS:[]),DOTD:(typeof DOTD!==\"undefined\"?DOTD:[]),EGG:(typeof EGGDUCKS!==\"undefined\"?EGGDUCKS:[]),EGGTIER:(typeof EGGTIER!==\"undefined\"?EGGTIER:[])};";
const el=()=>({innerHTML:"",style:{},classList:{add(){},remove(){},toggle(){}},addEventListener(){},appendChild(){},querySelector(){return el()},querySelectorAll(){return []},setAttribute(){}});
const ctx={console,location:{search:""},localStorage:{getItem(){return null},setItem(){}},
 document:{getElementById:()=>el(),createElement:()=>el(),querySelector:()=>el(),querySelectorAll:()=>[],addEventListener(){},body:el()},
 matchMedia:()=>({matches:false}),setTimeout,clearTimeout,addEventListener(){},navigator:{},URLSearchParams,performance:{now:()=>0},requestAnimationFrame(){}};
ctx.window=ctx;ctx.globalThis=ctx;vm.createContext(ctx);
vm.runInContext(code,ctx,{filename:"q.js"});
const O=ctx.__OUT;
const out={worlds:[],holiday:[],shop:[],stars:[]};
const art=d=>d.art?d.art():O.toyDuck(d.c,d.acc);
for(const w of O.WORLDS){ const ds=(w.ducks||[]).slice(); if(w.special&&!ds.some(d=>d.id===w.special.id)) ds.push(Object.assign({},w.special,{special:true}));
  out.worlds.push({id:w.id,name:w.name,n:w.n,ducks:ds.map(d=>Object.assign({id:d.id,name:d.name,tier:d.tier,hint:d.hint,helper:!!d.helper,op:d.opacity||1,svg:art(d)},d.special?{special:true}:{}))}); }
const WN=Object.fromEntries(O.WORLDS.map(w=>[w.id,w.name]));
/* Areas between two worlds, like the Courtyard. Their ducks count toward the total, so they get a page right after the later of their two worlds. */
const pairOf=c=>{ const src=c.id==="courtyard"&&O.CYPAIR?O.CYPAIR:null; if(src) return src.slice();
  const ex=Object.values(c.areas||{}).flatMap(a=>Object.keys(a.exits||{}).map(k=>a.exits[k]).filter(v=>typeof v==="string"&&v.includes(":")).map(v=>v.split(":")[0]));
  return [...new Set(ex)].filter(id=>WN[id]); };
out.bridges=O.BRIDGES.map(c=>{ const pair=pairOf(c);
  return {id:c.id,name:c.name,between:pair.map(id=>WN[id]),after:pair.map(id=>O.WORLDS.findIndex(w=>w.id===id)).reduce((a,b)=>Math.max(a,b),-1),
   ducks:(c.ducks||[]).map(d=>({id:d.id,name:d.name,tier:d.tier,hint:d.hint,helper:!!d.helper,op:d.opacity||1,svg:art(d)}))}; });
out.night=O.NIGHT.map(d=>({id:d.id,name:d.name,world:WN[d.world]||"",hint:d.hint,svg:d.art()}));
out.guests=O.DOTD.map(d=>({id:"dd_"+d.k,name:d.name,svg:O.toyDuck(d.c,d.acc)}));
out.eggs=O.EGG.map(d=>({id:d.id,name:d.name,rarity:O.EGGTIER[d.t]||"",svg:O.toyDuck(d.c,d.acc)}));
for(const h of O.HOL) out.holiday.push({id:h.id,name:h.name,tier:h.tier,holiday:h.holiday,month:h.month,hint:h.hint,svg:art(h)});
for(const s of O.SHOP.filter(i=>i.kind==="duck")) out.shop.push({id:s.id,name:s.name,tier:s.tier,cost:s.cost,svg:art(s)});
for(const m of O.MINI) out.stars.push(Object.assign({id:m.id,game:m.n,name:m.star,svg:m.a?m.a():""},m.secret?{secret:true,hint:m.hint||""}:{}));
out.friend=O.buddyArt?{id:"friend",name:"Error Code Duck",svg:O.buddyArt()}:null;
out.soon=O.SOON.map(w=>({id:w.id,name:w.name}));
out.defs=[...O.GR.values()].join("");
fs.writeFileSync(process.argv[3],"/* Made by tools/quackers-ducks.js from the Quackers game. Do not edit by hand. */\nwindow.QUACKERS_DUCKS="+JSON.stringify(out)+";\n");
console.log(out.worlds.map(w=>w.name+": "+w.ducks.length).join("\n"),"\nholiday",out.holiday.length,"shop",out.shop.length,"stars",out.stars.map(s=>s.game+"/"+s.name),"soon",JSON.stringify(out.soon),"night",out.night.length,"guests",out.guests.length,"eggs",out.eggs.length,"bridges",out.bridges.map(c=>c.name+" "+c.ducks.length+" after "+c.after+" "+c.between),"defs",out.defs.length);
