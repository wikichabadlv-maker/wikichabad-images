window.__publish=async function(name,res){
 const d=await (await fetch('https://raw.githubusercontent.com/wikichabadlv-maker/wikichabad-images/main/pub/'+name+'?t='+Date.now())).json();
 const api=async(params,post)=>{if(!post)return (await fetch('/api.php?format=json&formatversion=2&'+new URLSearchParams(params))).json();const fd=new FormData();for(const [k,v] of Object.entries(params))fd.append(k,v);fd.append('format','json');fd.append('formatversion','2');return (await fetch('/api.php',{method:'POST',body:fd})).json();};
 const T=async()=>(await api({action:'query',meta:'tokens'})).query.tokens.csrftoken;
 for(const [s,v] of Object.entries(d)){
  if(res[s]&&(res[s]==='EXISTS'||res[s].rev))continue;
  try{
   const ex=await api({action:'query',titles:v.title});
   if(!ex.query.pages[0].missing){res[s]='EXISTS';continue}
   const up=[];
   for(const u of v.uploads){
     const fi=await api({action:'query',titles:'קובץ:'+u.file});
     if(!fi.query.pages[0].missing){up.push('reused');continue}
     const r=await fetch(u.url); if(!r.ok){up.push('NOFETCH '+r.status);continue}
     const blob=await r.blob();
     const j=await api({action:'upload',filename:u.file,file:new File([blob],u.file,{type:blob.type||'image/webp'}),text:u.desc,comment:'תמונה עבור הערך '+v.title,ignorewarnings:'1',token:await T()},true);
     up.push(j.upload?.result||('ERR '+JSON.stringify(j.error||j).slice(0,120)));
   }
   if(up.some(x=>x.startsWith('ERR')||x.startsWith('NOFETCH'))){res[s]={held:'image',up};continue}
   const e=await api({action:'edit',title:v.title,text:window.__kfix(await window.__addNav(v.title,await window.__linkTesh(v.wikitext))),summary:'פרסום ערך מסביבת העבודה לאחר בדיקה',createonly:'1',token:await T()},true);
   if(!e.edit){res[s]={err:JSON.stringify(e.error).slice(0,150),up};continue}
   const p=await api({action:'parse',page:v.title,prop:'text|templates'});
   const html=p.parse.text;const errs=(html.match(/class="[^"]*(error|cite-error)[^"]*"/g)||[]).length;
   const mt=p.parse.templates.filter(t=>!t.exists).map(t=>t.title);
   const bad=[...html.matchAll(/class="new"[^>]*title="(קובץ:[^"]+)"/g)].map(m=>m[1]);
   res[s]={rev:e.edit.newrevid,n:up.length,errs,missingTpl:mt,missingFiles:bad};
  }catch(x){res[s]={exc:String(x).slice(0,150)}}
  try{localStorage.setItem('__pubres',JSON.stringify(res))}catch(_){}
 }};

window.__linkTesh=async function(wt){
 if(!window.__TC){const r=await fetch('/api.php?action=query&prop=revisions&rvprop=content&rvslots=main&format=json&formatversion=2&titles='+encodeURIComponent('משתמש:הנהלה/קישורי תשורות - נוסחי הערות.json')).then(r=>r.json());window.__TC=JSON.parse(r.query.pages[0].revisions[0].slots.main.content);window.__TK=Object.keys(window.__TC).sort((a,b)=>b.length-a.length)}
 const C=window.__TC,keys=window.__TK;const core=s=>s.trim().replace(/[.\s]+$/,'').replace(/,\s*(בעמ'|עמ'|עמודים|עמוד|פרק|דף|סימן|סעיף|פסקה)\s.*$/,'').trim();
 return wt.replace(/(<ref[^>\/]*>)([\s\S]*?)(<\/ref>)/g,(m,a,body,z)=>{const parts=body.split(/(;\s*)/);for(let i=0;i<parts.length;i+=2){const seg=parts[i];if(!/תשור/.test(seg)||/\[https?:/.test(seg))continue;const k=core(seg);const kk=C[k]?k:keys.find(x=>seg.includes(x));if(kk&&seg.includes(kk))parts[i]=seg.replace(kk,'['+C[kk]+' '+kk+']')}return a+parts.join('')+z})};

// Adds every navbox (category תבניות ניווט, built on ניווט קבוצות) whose source links to the new entry's title or one of its redirects.
window.__addNav=async function(title,text){
 const q=async p=>(await fetch('/api.php?format=json&formatversion=2&'+new URLSearchParams(p))).json();
 const cm=await q({action:'query',list:'categorymembers',cmtitle:'קטגוריה:תבניות ניווט',cmnamespace:10,cmlimit:'max'});
 const tpl=cm.query.categorymembers.map(x=>x.title).filter(t=>!/ניווט קבוצות|^תבנית:ניווט$/.test(t));
 const ct=await q({action:'query',prop:'revisions',rvprop:'content',rvslots:'main',titles:tpl.join('|')});
 const rd=await q({action:'query',prop:'redirects',rdlimit:'max',titles:title});
 const n=s=>s.replace(/_/g,' ').replace(/״/g,'"').replace(/׳/g,"'").trim();
 const names=new Set([title,...((rd.query.pages[0].redirects)||[]).map(x=>x.title)].map(n));
 const add=[];
 for(const p of ct.query.pages){const w=p.revisions?.[0]?.slots?.main?.content||'';if(!w.includes('ניווט קבוצות'))continue;
  const tg=[...w.matchAll(/\[\[([^\]|#]+)/g)].map(m=>n(m[1]));
  if(tg.some(t=>names.has(t))){const nm=p.title.replace(/^תבנית:/,'');if(!text.includes('{{'+nm))add.push(nm)}}
 if(!add.length)return text;
 const ins=add.map(a=>'{{'+a+'}}').join('\n');const m=text.match(/\n\[\[קטגוריה:/);
 return m?text.slice(0,m.index)+'\n'+ins+text.slice(m.index):text.replace(/\s*$/,'')+'\n\n'+ins+'\n'};


window.__kfix=function(w){const L='[[כפר חב"ד (שבועון)|כפר חב"ד]]';
 const seg=s=>s.split(/(\[\[[^\]]*\]\]|\[https?:[^\]]*\])/).map((x,i)=>i%2?x:x.replace(/כפר חב"ד \(שבועון\)/g,L).replace(/(שבועון ['"]*)כפר חב"ד(?![^\s,.;:)'"])/g,'$1'+L).replace(/'''כפר חב"ד'''(?=[,:]? ?(גיליון|גיליונות|גליון))/g,"'''"+L+"'''")).join('');
 let o=w.replace(/(<ref[^>\/]*>)([\s\S]*?)(<\/ref>)/g,(m,a,b,c)=>a+seg(b)+c);
 o=o.replace(/(==\s*(?:לקריאה נוספת|קישורים חיצוניים)\s*==\n)([\s\S]*?)(?=\n==[^=]|\n\{\{|\n\[\[קטגוריה|$)/g,(m,h,body)=>h+body.split('\n').map(l=>l.startsWith('*')?l.replace(/^([^<]*)/,x=>seg(x)):l).join('\n'));
 return o};
