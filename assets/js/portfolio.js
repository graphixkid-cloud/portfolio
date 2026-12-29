/* Preserve only public campaign labels on internal routes. No cross-session identifiers. */
(function(){
  var params = new URLSearchParams(location.search);
  var campaign = params.get("utm_campaign") || "";
  var source = params.get("utm_source") || "";
  var valid = /^[a-z0-9_-]{1,90}$/i;
  var focus = location.pathname.split("/")[1];
  var files = {consumer:"consumer",fintech:"fintech","ai-systems":"ai-systems"};
  var version = files[focus] || files[params.get("focus")];
  if(!version && valid.test(campaign) && focus==="work"){
    var cases={"verizon-family":"consumer","gizmo-watch":"consumer","care-smart":"consumer","tick-games":"consumer",ebs:"fintech",finfront:"ai-systems","portfolio-assistant":"ai-systems"};
    version=cases[location.pathname.split("/")[2]];
  }
  var tagged=valid.test(campaign) && /^(www\.)?rickhollandsworth\.com$/.test(location.hostname);
  function record(action){
    if(!tagged || !window.goatcounter || typeof window.goatcounter.count!=="function")return;
    window.goatcounter.count({path:"application/"+campaign+"/"+action,title:"Application link · "+action,event:true});
  }
  if(tagged){
    window.addEventListener("load",function(){record("view"+location.pathname);},{once:true});
    document.addEventListener("click",function(e){
      var a=e.target.closest("a[data-goatcounter-click]");
      if(a)record(a.dataset.goatcounterClick);
    },true);
  }
  document.querySelectorAll('a[href]').forEach(function(a){
    if(a.origin!==location.origin || a.getAttribute("href").startsWith("#"))return;
    var u=new URL(a.href);
    if(Object.values(files).includes(version) && u.pathname.endsWith("/rick-hollandsworth-resume.pdf")){
      u.pathname=u.pathname.replace("-resume.pdf","-"+version+".pdf");
      a.dataset.goatcounterClick="pdf-resume-"+version;
      a.dataset.goatcounterTitle="Résumé PDF · "+version;
    }
    if(u.pathname.includes("/work/") && !a.dataset.goatcounterClick && !a.closest(".case-nav")){
      a.dataset.goatcounterClick="open-case-"+u.pathname.split("/")[2];
      a.dataset.goatcounterTitle="Case study · "+u.pathname.split("/")[2];
    }
    if(u.pathname.endsWith("/")){
      if(valid.test(campaign)){u.searchParams.set("utm_campaign",campaign);if(valid.test(source))u.searchParams.set("utm_source",source);}
      if(Object.values(files).includes(version)&&u.pathname.startsWith("/work/"))u.searchParams.set("focus",version);
    }
    if(a.href!==u.href)a.href=u.href;
  });
})();
