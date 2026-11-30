(function attach(factory) {
  "use strict";
  const api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  if (typeof window !== "undefined") {
    window.StoryspaceViewingInsights = api;
    api.mount(window);
  }
})(function createViewingInsights() {
  "use strict";

  const DAY_MS=86400000,MAX_EVENTS=1000;
  const clamp=(value,min,max)=>Math.max(min,Math.min(max,Number(value)||0));
  const timestamp=value=>{
    let result=Number(value);
    if(!Number.isFinite(result)||result<=0)return 0;
    if(result<1e12)result*=1000;
    return Math.floor(result);
  };
  const dayStamp=date=>[date.getFullYear(),String(date.getMonth()+1).padStart(2,"0"),String(date.getDate()).padStart(2,"0")].join("-");
  const localMidnight=date=>new Date(date.getFullYear(),date.getMonth(),date.getDate());

  function normalizeActivityLog(raw,legacyHistory=[],now=Date.now()){
    const source=Array.isArray(raw)?raw:(Array.isArray(legacyHistory)?legacyHistory.map(item=>({...item,legacy:true})):[]);
    const seen=new Set();
    return source.filter(item=>item&&typeof item==="object"&&(typeof item.id==="string"||typeof item.id==="number"))
      .map(item=>{
        const id=String(item.id).trim(),kind=String(item.kind||"details").toLowerCase().replace(/[^a-z0-9-]/g,"").slice(0,24);
        const at=timestamp(item.at??item.time);
        return id&&kind&&at&&at<=now+300000?{id:id.slice(0,120),kind,at,legacy:!!item.legacy}:null;
      }).filter(item=>{
        if(!item)return false;
        const key=[item.id,item.kind,item.at].join("|");
        if(seen.has(key))return false;
        seen.add(key);return true;
      }).sort((a,b)=>b.at-a.at).slice(0,MAX_EVENTS);
  }

  function titleGenres(title){
    const raw=Array.isArray(title?.genres)?title.genres:[title?.genre||title?.genres||""];
    return [...new Set(raw.flatMap(value=>String(value||"").split(/[,|]/)).map(value=>value.trim()).filter(Boolean))];
  }

  function progressFor(movie,resumePoints){
    let progress=Number(movie?.progress);
    if(!Number.isFinite(progress)||progress<=0){
      const ids=[movie?.apiId,movie?.id].filter(value=>value!==undefined&&value!==null).map(String);
      const point=ids.map(id=>resumePoints?.[id]).find(Boolean);
      const current=Number(point?.currentTime),duration=Number(point?.duration);
      if(duration>0&&current>0)progress=current/duration*100;
    }
    return clamp(progress,0,100);
  }

  function summarize(options={}){
    const now=timestamp(options.now)||Date.now(),periodDays=[7,30].includes(Number(options.periodDays))?Number(options.periodDays):7;
    const catalog=Array.isArray(options.catalog)?options.catalog:[];
    const history=Array.isArray(options.history)?options.history:[];
    const events=normalizeActivityLog(options.activityLog,history,now);
    const legacy=!Array.isArray(options.activityLog)||events.some(event=>event.legacy);
    const resumePoints=options.resumePoints&&typeof options.resumePoints==="object"?options.resumePoints:{};
    const byId=new Map();
    catalog.forEach(movie=>{
      if(!movie||typeof movie!=="object")return;
      [movie.id,movie.apiId].forEach(id=>{if(id!==undefined&&id!==null&&String(id).trim())byId.set(String(id),movie)});
    });
    const savedIds=[...new Set((Array.isArray(options.savedIds)?options.savedIds:[])
      .filter(id=>typeof id==="string"||typeof id==="number").map(String).filter(Boolean))];
    const savedMovies=savedIds.map(id=>byId.get(id)).filter(Boolean);
    const completedEvents=new Set(events.filter(event=>event.kind==="complete").map(event=>event.id));
    let inProgress=0,completed=0;
    savedMovies.forEach(movie=>{
      const progress=progressFor(movie,resumePoints),ids=[movie.id,movie.apiId].filter(id=>id!==undefined&&id!==null).map(String);
      if(progress>=95||ids.some(id=>completedEvents.has(id)))completed+=1;
      else if(progress>0)inProgress+=1;
    });

    const today=localMidnight(new Date(now));
    const firstDay=new Date(today.getFullYear(),today.getMonth(),today.getDate()-(periodDays-1));
    const previousStart=new Date(today.getFullYear(),today.getMonth(),today.getDate()-(periodDays*2-1));
    const startAt=firstDay.getTime(),previousAt=previousStart.getTime();
    const inRange=events.filter(event=>event.at>=startAt&&event.at<=now);
    const previous=events.filter(event=>event.at>=previousAt&&event.at<startAt);
    const dayKeys=Array.from({length:periodDays},(_,index)=>{
      const date=new Date(firstDay.getFullYear(),firstDay.getMonth(),firstDay.getDate()+index);
      return {date,key:dayStamp(date)};
    });
    const dayMap=new Map(dayKeys.map(entry=>[entry.key,{day:entry.key,label:periodDays===7?entry.date.toLocaleDateString(undefined,{weekday:"short"}).slice(0,2):(indexLabel(entry.date,firstDay)),count:0,titles:new Set()}]));
    inRange.forEach(event=>{
      const key=dayStamp(new Date(event.at)),day=dayMap.get(key);
      if(day){day.count+=1;day.titles.add(event.id)}
    });
    const activity=dayKeys.map(entry=>{
      const day=dayMap.get(entry.key);
      return {day:day.day,label:day.label,count:day.count,titleCount:day.titles.size};
    });

    const mapGenres=list=>{
      const totals=new Map();
      list.forEach(event=>{
        const movie=byId.get(event.id);
        if(!movie)return;
        titleGenres(movie).forEach(name=>{
          const key=name.toLocaleLowerCase();
          const row=totals.get(key)||{name,count:0};
          row.count+=1;totals.set(key,row);
        });
      });
      return totals;
    };
    const currentGenres=mapGenres(inRange),previousGenres=mapGenres(previous);
    const topGenres=[...currentGenres.values()].sort((a,b)=>b.count-a.count||a.name.localeCompare(b.name)).slice(0,4);
    const genreKeys=new Set([...currentGenres.keys(),...previousGenres.keys()]);
    const genreMomentum=[...genreKeys].map(key=>{
      const current=currentGenres.get(key)||{name:previousGenres.get(key)?.name||key,count:0};
      const old=previousGenres.get(key)?.count||0;
      const change=old===0?100:Math.round((current.count-old)/old*100);
      const direction=current.count===0?"down":old===0?"new":change>=20?"up":change<=-20?"down":"steady";
      return {name:current.name,current:current.count,previous:old,change,direction};
    }).sort((a,b)=>Math.abs(b.current-b.previous)-Math.abs(a.current-a.previous)||b.current-a.current).slice(0,3);

    const titleCounts=new Map();
    inRange.forEach(event=>{
      const movie=byId.get(event.id);
      if(!movie)return;
      const key=String(movie.apiId??movie.id),row=titleCounts.get(key)||{title:String(movie.title||movie.name||"Untitled story"),count:0};
      row.count+=1;titleCounts.set(key,row);
    });
    const topTitles=[...titleCounts.values()].sort((a,b)=>b.count-a.count||a.title.localeCompare(b.title)).slice(0,3);
    const recent=inRange.slice().sort((a,b)=>b.at-a.at).filter(event=>byId.has(event.id)).slice(0,5).map(event=>{
      const movie=byId.get(event.id),age=Math.max(0,now-event.at);
      const when=age<60000?"Just now":age<3600000?Math.floor(age/60000)+"m ago":age<DAY_MS?Math.floor(age/3600000)+"h ago":age<7*DAY_MS?Math.floor(age/DAY_MS)+"d ago":new Date(event.at).toLocaleDateString();
      const action=({save:"Added to My Universe",unsave:"Removed from My Universe",play:"Started a preview",details:"Explored",complete:"Completed a preview",resume:"Resumed a preview"})[event.kind]||"Story activity";
      return {id:event.id,title:String(movie.title||movie.name||"Untitled story"),when,action,movie,at:event.at,kind:event.kind};
    });
    const activeDays=activity.filter(day=>day.count>0).length;
    const peakDay=activity.slice().sort((a,b)=>b.count-a.count)[0]||null;
    const topGenre=topGenres[0]||null;
    return {
      periodDays,events:inRange.length,explored:new Set(inRange.map(event=>event.id)).size,activeDays,
      saved:savedIds.length,inProgress,completed,topGenres,genreMomentum,topTitles,recent,
      activity,peakDay:peakDay?.count?peakDay:null,topGenre,source:legacy?"legacy":"event-log",
      previousEvents:previous.length,retainedEvents:events.length,exportEvents:events
    };
  }

  function indexLabel(date,firstDay){
    const day=date.getDate();
    if(day===firstDay.getDate()||day===1||day%5===0)return String(day);
    return "";
  }

  function csvCell(value){
    let text=String(value??"");
    if(/^[=+\-@]/.test(text))text="'"+text;
    return '"'+text.replace(/"/g,'""')+'"';
  }

  function mount(target){
    const doc=target?.document,root=doc?.getElementById("viewingInsights");
    if(!root||root.dataset.mounted==="true")return;
    root.dataset.mounted="true";
    const metrics=doc.getElementById("viewingInsightsMetrics"),bars=doc.getElementById("viewingInsightsActivity");
    const genres=doc.getElementById("viewingInsightsGenres"),recent=doc.getElementById("viewingInsightsRecent");
    const trends=doc.getElementById("viewingInsightsTrends"),topTitles=doc.getElementById("viewingInsightsTopTitles");
    const subtitle=doc.getElementById("viewingInsightsSubtitle"),weekNote=doc.getElementById("viewingInsightsWeekNote");
    const selectedDay=doc.getElementById("viewingInsightsSelectedDay"),refresh=doc.getElementById("viewingInsightsRefresh");
    const rangeButtons=[...root.querySelectorAll("[data-insight-range]")];
    const chartSwipe=doc.getElementById("viewingInsightsChart");
    let periodDays=7,model=null,selectedDayKey="";

    const make=(tag,className,text)=>{
      const node=doc.createElement(tag);
      if(className)node.className=className;
      if(text!==undefined)node.textContent=text;
      return node;
    };
    const source=()=>({
      history:typeof personalized!=="undefined"?personalized.history:[],
      activityLog:typeof personalized!=="undefined"?personalized.activityLog:[],
      catalog:typeof movies!=="undefined"&&Array.isArray(movies)?movies:[],
      savedIds:typeof state!=="undefined"&&state.list?[...state.list]:[],
      resumePoints:typeof resumePoints!=="undefined"?resumePoints:{},
      now:Date.now(),periodDays
    });
    const setPeriod=days=>{
      periodDays=days===30?30:7;
      selectedDayKey="";
      rangeButtons.forEach(button=>{
        const active=Number(button.dataset.insightRange)===periodDays;
        button.setAttribute("aria-pressed",String(active));
      });
      render();
    };

    function exportAnalytics(format){
      const current=source();
      const exportModel=summarize(current);
      const catalogMap=new Map();
      current.catalog.forEach(movie=>{
        [movie.id,movie.apiId].forEach(id=>{if(id!==undefined&&id!==null)catalogMap.set(String(id),movie)});
      });
      const records=exportModel.exportEvents.map(event=>{
        const movie=catalogMap.get(event.id);
        return {at:new Date(event.at).toISOString(),title:movie?.title||movie?.name||"Unknown title",
          genre:titleGenres(movie||{}).join(", "),action:event.kind,titleId:event.id};
      });
      let body,type,name;
      if(format==="csv"){
        body=["Timestamp,Title,Genre,Action,Title ID",...records.map(row=>[row.at,row.title,row.genre,row.action,row.titleId].map(csvCell).join(","))].join("\r\n");
        type="text/csv;charset=utf-8";name="storyspace-viewing-activity.csv";
      }else{
        body=JSON.stringify({format:"storyspace-viewing-insights",version:1,exportedAt:new Date().toISOString(),
          profile:typeof activeLocalProfile!=="undefined"?activeLocalProfile?.name||"Local profile":"Local profile",
          periodDays:exportModel.periodDays,summary:{events:exportModel.events,explored:exportModel.explored,
            activeDays:exportModel.activeDays,saved:exportModel.saved,inProgress:exportModel.inProgress,
            completed:exportModel.completed,topGenres:exportModel.topGenres,genreMomentum:exportModel.genreMomentum},
          activity:records,privacy:"This file is generated from this device's local profile activity."},null,2);
        type="application/json;charset=utf-8";name="storyspace-viewing-insights.json";
      }
      const blob=new Blob([format==="csv"?"\ufeff":"",body],{type}),url=URL.createObjectURL(blob),link=doc.createElement("a");
      link.href=url;link.download=name;doc.body.append(link);link.click();link.remove();
      target.setTimeout(()=>URL.revokeObjectURL(url),1000);
    }

    function render(){
      const current=source();
      model=summarize(current);
      const profileName=typeof activeLocalProfile!=="undefined"?activeLocalProfile?.name:"";
      if(subtitle)subtitle.textContent=(profileName?"Private snapshot for "+profileName:"Private profile snapshot")+" · last "+periodDays+" days";
      if(metrics){
        metrics.replaceChildren();
        [
          ["Recorded actions",model.events,"Actions in this period"],
          ["Stories explored",model.explored,"Distinct titles with activity"],
          ["Active days",model.activeDays,"Days with a recorded action"],
          ["In My Universe",model.saved,"Saved titles on this profile"],
          ["In progress",model.inProgress,"Saved stories underway"],
          ["Completed",model.completed,"Saved stories at 95% or more"]
        ].forEach(([label,value,note])=>{
          const card=make("article","viewing-insight-metric");
          card.append(make("span","viewing-insight-label",label),make("strong","viewing-insight-value",String(value)),make("small","viewing-insight-note",note));
          metrics.append(card);
        });
      }
      if(bars){
        bars.replaceChildren();
        bars.style.setProperty("--viewing-day-count",String(periodDays));
        const maximum=Math.max(1,...model.activity.map(item=>item.count));
        model.activity.forEach(item=>{
          const button=make("button","viewing-insight-day");
          button.type="button";
          const track=make("span","viewing-insight-track"),fill=make("span","viewing-insight-fill");
          fill.style.height=item.count?Math.max(8,item.count/maximum*100)+"%":"0%";
          track.append(fill);
          const label=make("small","viewing-insight-day-label",item.label);
          button.append(track,label);
          button.title=item.day+": "+item.count+" actions across "+item.titleCount+" titles";
          button.setAttribute("aria-label",item.day+": "+item.count+" actions across "+item.titleCount+" titles");
          button.setAttribute("aria-pressed",String(selectedDayKey===item.day));
          button.addEventListener("click",()=>{
            selectedDayKey=selectedDayKey===item.day?"":item.day;
            if(selectedDay)selectedDay.textContent=selectedDayKey?item.day+": "+item.count+" recorded actions across "+item.titleCount+" titles.":"Select a day to inspect its activity.";
            renderChartOnly();
          });
          bars.append(button);
        });
        bars.setAttribute("role","group");
        bars.setAttribute("aria-label",periodDays+" day activity chart. Select a day for details.");
      }
      if(weekNote){
        weekNote.textContent=model.source==="legacy"
          ?"Older profile data has no event-by-event timeline yet. New activity will build more detailed trends. This is not watch-time tracking."
          :"Based on up to "+model.retainedEvents+" recent events saved on this profile. This is not watch-time tracking.";
      }
      if(selectedDay&&(!selectedDayKey||!model.activity.some(day=>day.day===selectedDayKey))){
        selectedDayKey="";selectedDay.textContent="Select a day to inspect its activity.";
      }
      if(genres){
        genres.replaceChildren();
        if(!model.topGenres.length)genres.append(make("p","viewing-insight-empty","Explore stories to reveal your genre signals."));
        model.topGenres.forEach(item=>{
          const chip=make("span","viewing-insight-chip",item.name+" · "+item.count);
          chip.title=item.count+" recorded title interactions in this period";
          genres.append(chip);
        });
      }
      if(trends){
        trends.replaceChildren();
        if(!model.genreMomentum.length)trends.append(make("p","viewing-insight-empty","Genre momentum will appear as your activity grows."));
        model.genreMomentum.forEach(item=>{
          const label=item.direction==="new"?"New":item.direction==="up"?"↑ "+item.change+"%":item.direction==="down"?"↓ "+Math.abs(item.change)+"%":"Steady";
          const chip=make("span","viewing-insight-trend "+item.direction);
          chip.append(make("strong","",item.name),make("small","",label));
          trends.append(chip);
        });
      }
      if(topTitles){
        topTitles.replaceChildren();
        if(!model.topTitles.length)topTitles.append(make("p","viewing-insight-empty","Your most revisited stories will appear here."));
        model.topTitles.forEach((item,index)=>{
          const row=make("div","viewing-insight-top-title");
          row.append(make("span","viewing-insight-rank",String(index+1).padStart(2,"0")),make("strong","",item.title),make("small","",item.count+" actions"));
          topTitles.append(row);
        });
      }
      if(recent){
        recent.replaceChildren();
        if(!model.recent.length)recent.append(make("p","viewing-insight-empty","Your recent story activity will appear here."));
        model.recent.forEach(item=>{
          const button=make("button","viewing-insight-recent-item");
          button.type="button";
          button.append(make("strong","viewing-insight-recent-title",item.title),make("span","viewing-insight-recent-meta",item.action+" · "+item.when));
          button.addEventListener("click",()=>{if(typeof openDetails==="function")openDetails(item.movie)});
          recent.append(button);
        });
      }
      const status=doc.getElementById("viewingInsightsExportStatus");
      if(status)status.textContent=model.retainedEvents+" recent events available for export.";
      renderChartOnly();
    }

    function renderChartOnly(){
      if(!bars)return;
      bars.querySelectorAll(".viewing-insight-day").forEach(button=>{
        button.setAttribute("aria-pressed",String(button.title.startsWith(selectedDayKey+":")&&!!selectedDayKey));
      });
    }

    rangeButtons.forEach(button=>button.addEventListener("click",()=>setPeriod(Number(button.dataset.insightRange))));
    refresh?.addEventListener("click",render);
    doc.getElementById("viewingInsightsExportCsv")?.addEventListener("click",()=>exportAnalytics("csv"));
    doc.getElementById("viewingInsightsExportJson")?.addEventListener("click",()=>exportAnalytics("json"));
    doc.addEventListener("storyspace:profile-data-updated",render);
    doc.addEventListener("storyspace:profile-updated",render);
    doc.addEventListener("storyspace:universe-rendered",render);
    doc.addEventListener("storyspace:view-changed",event=>{root.hidden=event.detail?.view!=="home";if(!root.hidden)render()});
    target.addEventListener?.("storage",event=>{if(event.key==="storyspace.localProfiles"||event.key===null)render()});

    if(chartSwipe){
      let pointer=null;
      chartSwipe.addEventListener("pointerdown",event=>{
        if(event.pointerType==="mouse")return;
        pointer={x:event.clientX,y:event.clientY};
      },{passive:true});
      chartSwipe.addEventListener("pointerup",event=>{
        if(!pointer)return;
        const dx=event.clientX-pointer.x,dy=event.clientY-pointer.y;pointer=null;
        if(Math.abs(dx)>55&&Math.abs(dy)<36)setPeriod(dx<0?30:7);
      },{passive:true});
      chartSwipe.addEventListener("pointercancel",()=>{pointer=null},{passive:true});
    }
    const rangeGroup=doc.getElementById("viewingInsightsRange");
    rangeGroup?.addEventListener("keydown",event=>{
      if(!["ArrowLeft","ArrowRight"].includes(event.key))return;
      const current=rangeButtons.findIndex(button=>button.getAttribute("aria-pressed")==="true");
      const next=event.key==="ArrowRight"?Math.min(rangeButtons.length-1,current+1):Math.max(0,current-1);
      if(next!==current){event.preventDefault();rangeButtons[next].focus();setPeriod(Number(rangeButtons[next].dataset.insightRange))}
    });

    target.StoryspaceViewingInsights={summarize,normalizeActivityLog,export:exportAnalytics,setPeriod,refresh:render};
    render();
  }

  return {summarize,normalizeActivityLog,timestamp,dayStamp,csvCell,mount};
});