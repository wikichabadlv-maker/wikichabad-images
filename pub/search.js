/* === חיפוש: הצעות לפי כל מילה בכותרת (לא רק תחילית) === */
(function(){
  if(window.__wcSearchPatched) return; window.__wcSearchPatched=true;
  var of=window.fetch.bind(window);
  var api=mw.util.wikiScript('api');
  function norm(t){return t.replace(/_/g,' ');}
  window.fetch=function(input,init){
    var url=typeof input==='string'?input:(input&&input.url)||'';
    if(url.indexOf('/v1/search/title')===-1) return of(input,init);
    var u=new URL(url,location.href), q=(u.searchParams.get('q')||'').trim(), lim=+u.searchParams.get('limit')||10;
    var sig=init&&init.signal;
    return of(input,init).then(function(r){
      if(!r.ok||q.length<2) return r;
      return r.clone().json().then(function(base){
        var pages=(base&&base.pages)||[];
        if(pages.length>=lim) return r;
        var p=new URLSearchParams({action:'query',format:'json',formatversion:'2',generator:'search',gsrsearch:(/[\u0590-\u05FFA-Za-z0-9]$/.test(q)?q+'*':q),gsrwhat:'title',gsrnamespace:'0',gsrlimit:'50',redirects:'1',prop:'description|pageimages',piprop:'thumbnail',pithumbsize:'200',pilimit:'50'});
        return of(api+'?'+p,{signal:sig}).then(function(x){return x.json();}).then(function(d){
          var have={}; pages.forEach(function(pg){have[norm(pg.title)]=1;});
          var extra=((d.query&&d.query.pages)||[]).filter(function(pg){return !pg.missing&&!have[pg.title];});
          var ql=q.toLowerCase();
          extra.sort(function(a,b){
            var sa=(a.title.toLowerCase().split(/[\s\-–־]+/).some(function(w){return w.indexOf(ql)===0;})?0:1);
            var sb=(b.title.toLowerCase().split(/[\s\-–־]+/).some(function(w){return w.indexOf(ql)===0;})?0:1);
            return sa-sb||(a.index||0)-(b.index||0);
          });
          extra.slice(0,lim-pages.length).forEach(function(pg){
            pages.push({id:pg.pageid,key:pg.title.replace(/ /g,'_'),title:pg.title,excerpt:pg.title,matched_title:null,description:pg.description||null,
              thumbnail:pg.thumbnail?{mimetype:null,width:pg.thumbnail.width,height:pg.thumbnail.height,duration:null,url:pg.thumbnail.source}:null});
          });
          return new Response(JSON.stringify({pages:pages}),{status:200,headers:{'Content-Type':'application/json'}});
        });
      }).catch(function(){return r;});
    });
  };
})();
