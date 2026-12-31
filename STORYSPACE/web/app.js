const movies=[
{id:1,title:"Signal Beyond",type:"series",year:2026,rating:"16+",duration:"2 Seasons",genre:"Sci-Fi",score:8.9,featured:true,original:true,description:"Somewhere beyond the edge of everything we know, a signal is waiting to be heard. A small crew follows it into a mystery that reshapes their idea of home.",cast:"Original story ensemble",poster:"https://images.unsplash.com/photo-1462331940025-496dfbfc7564?auto=format&fit=crop&w=1400&q=85",progress:0},
{id:2,title:"Lantern Protocol",type:"series",year:2025,rating:"16+",duration:"1 Season",genre:"Thriller",score:8.1,original:true,description:"A quiet night becomes a race to uncover a mystery hidden in the city's shadows.",cast:"Original story ensemble",poster:"https://images.unsplash.com/photo-1519608487953-e999c86e7455?auto=format&fit=crop&w=900&q=85",progress:64},
{id:3,title:"Tideglass",type:"movie",year:2024,rating:"13+",duration:"2h 08m",genre:"Adventure",score:8.4,original:true,description:"A team of ocean explorers discovers a breathtaking world—and a secret that could change everything.",cast:"Original story ensemble",poster:"https://images.unsplash.com/photo-1518837695005-2083093ee35b?auto=format&fit=crop&w=900&q=85",progress:32},
{id:4,title:"Echo Atlas",type:"series",year:2026,rating:"16+",duration:"1 Season",genre:"Mystery",score:8.7,original:true,description:"In a city where memories can be traded, a detective follows a trail that leads into her own past.",cast:"Original story ensemble",poster:"https://images.unsplash.com/photo-1519608487953-e999c86e7455?auto=format&fit=crop&w=900&q=85",progress:0},
{id:5,title:"Where Maps End",type:"movie",year:2025,rating:"13+",duration:"1h 54m",genre:"Drama",score:8.2,description:"Two strangers take the long road home and discover that the journey is the story they needed.",cast:"Original story ensemble",poster:"https://images.unsplash.com/photo-1470770841072-f978cf4d019e?auto=format&fit=crop&w=900&q=85",progress:0},
{id:6,title:"Circuit at Dusk",type:"movie",year:2026,rating:"18+",duration:"2h 01m",genre:"Action",score:8.0,original:true,description:"One city. One night. A courier carrying a package everyone wants.",cast:"Original story ensemble",poster:"https://images.unsplash.com/photo-1519608487953-e999c86e7455?auto=format&fit=crop&w=900&q=85",progress:0},
{id:7,title:"Paper Constellation",type:"series",year:2025,rating:"13+",duration:"3 Seasons",genre:"Drama",score:9.1,original:true,description:"A family-run publishing house becomes the battleground for ambition, love, and legacy.",cast:"Original story ensemble",poster:"https://images.unsplash.com/photo-1507842217343-583bb7270b66?auto=format&fit=crop&w=900&q=85",progress:72},
{id:8,title:"Rainlight",type:"movie",year:2024,rating:"16+",duration:"1h 48m",genre:"Romance",score:7.9,description:"On a rain-soaked island, two former friends meet again and finally say what they never could.",cast:"Original story ensemble",poster:"https://images.unsplash.com/photo-1500530855697-b586d89ba3ee?auto=format&fit=crop&w=900&q=85",progress:0},
{id:9,title:"Orbit of Glass",type:"series",year:2026,rating:"16+",duration:"1 Season",genre:"Sci-Fi",score:8.8,original:true,description:"A missing astronaut sends a signal that should be impossible to receive.",cast:"Original story ensemble",poster:"https://images.unsplash.com/photo-1446776811953-b23d57bd21aa?auto=format&fit=crop&w=900&q=85",progress:0},
{id:10,title:"A Stranger's Map",type:"movie",year:2025,rating:"16+",duration:"1h 42m",genre:"Thriller",score:8.3,description:"A dinner party guest knows far too much about the people who invited him.",cast:"Original story ensemble",poster:"https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?auto=format&fit=crop&w=900&q=85",progress:0},
{id:11,title:"Nocturne District",type:"series",year:2024,rating:"18+",duration:"2 Seasons",genre:"Crime",score:8.6,original:true,description:"A jazz club owner navigates the changing underworld of a city on the brink.",cast:"Original story ensemble",poster:"https://images.unsplash.com/photo-1514933651103-005eec06c04b?auto=format&fit=crop&w=900&q=85",progress:0},
{id:12,title:"Tiny North",type:"movie",year:2025,rating:"7+",duration:"1h 36m",genre:"Family",score:8.5,description:"A curious kid and a retired inventor turn an ordinary summer into something extraordinary.",cast:"Original story ensemble",poster:"https://images.unsplash.com/photo-1476231682828-37e571bc5bcd?auto=format&fit=crop&w=900&q=85",progress:0},
{id:13,title:"Signal Orchard",type:"series",year:2026,rating:"16+",duration:"1 Season",genre:"Action",score:8.4,original:true,description:"A covert team is activated when every emergency broadcast in the country goes silent.",cast:"Original story ensemble",poster:"https://images.unsplash.com/photo-1519608487953-e999c86e7455?auto=format&fit=crop&w=900&q=85",progress:0},
{id:14,title:"Root & Star",type:"movie",year:2023,rating:"13+",duration:"2h 12m",genre:"Drama",score:8.2,description:"A small-town doctor returns to the forest where his family history began.",cast:"Original story ensemble",poster:"https://images.unsplash.com/photo-1448375240586-882707db888b?auto=format&fit=crop&w=900&q=85",progress:0},
{id:15,title:"Neon Orchard",type:"series",year:2025,rating:"16+",duration:"2 Seasons",genre:"Music",score:8.0,original:true,description:"A group of young artists try to make their sound heard in a city that never sleeps.",cast:"Original story ensemble",poster:"https://images.unsplash.com/photo-1492684223066-81342ee5ff30?auto=format&fit=crop&w=900&q=85",progress:0},
{id:16,title:"Hush Harbor",type:"movie",year:2024,rating:"18+",duration:"1h 58m",genre:"Horror",score:7.8,description:"A new home has a rule: never open the door after midnight.",cast:"Original story ensemble",poster:"https://images.unsplash.com/photo-1518709268805-4e9042af9f23?auto=format&fit=crop&w=900&q=85",progress:0},

{"id":17,"title":"The Glass Meridian","type":"movie","year":2025,"rating":"16+","duration":"1h 52m","genre":"Mystery","score":8.8,"original":true,"description":"A cartographer finds a city that appears on no map, then discovers its streets rearrange around forgotten memories.","cast":"StorySpace original ensemble","progress":0,"network":"StorySpace Originals","releaseDate":"2025-11-27"},
{"id":18,"title":"Emberline","type":"series","year":2026,"rating":"16+","duration":"1 Season","genre":"Thriller","score":8.4,"original":true,"description":"A night-shift firefighter follows a trail of impossible emergency calls across a sleeping metropolis.","cast":"StorySpace original ensemble","progress":0,"network":"Northstar Studio","releaseDate":"2026-12-10"},
{"id":19,"title":"The Quiet Engine","type":"movie","year":2025,"rating":"13+","duration":"1h 52m","genre":"Sci-Fi","score":8.6,"original":true,"description":"An apprentice mechanic restores a machine capable of replaying one lost day.","cast":"StorySpace original ensemble","progress":0,"network":"StorySpace Originals","releaseDate":"2025-11-11","quality":"4K UHD"},
{"id":20,"title":"North of Tomorrow","type":"series","year":2026,"rating":"13+","duration":"1 Season","genre":"Adventure","score":8.7,"original":true,"description":"A remote research crew must choose between a safe return and a discovery that could change the world.","cast":"StorySpace original ensemble","progress":0,"network":"Northstar Studio","releaseDate":"2026-12-12"},
{"id":21,"title":"Velvet Static","type":"movie","year":2024,"rating":"13+","duration":"1h 52m","genre":"Music","score":8.1,"original":true,"description":"A singer rebuilding her life uncovers the story behind a mysterious late-night radio broadcast.","cast":"StorySpace original ensemble","progress":0,"network":"StorySpace Originals","releaseDate":"2024-11-13"},
{"id":22,"title":"The Orchard Below","type":"series","year":2025,"rating":"7+","duration":"1 Season","genre":"Fantasy","score":8.5,"original":true,"description":"A young naturalist discovers a hidden ecosystem beneath an abandoned railway station.","cast":"StorySpace original ensemble","progress":0,"network":"Northstar Studio","releaseDate":"2025-11-14"},
{"id":23,"title":"Blackwater Signal","type":"movie","year":2026,"rating":"18+","duration":"1h 52m","genre":"Horror","score":8.2,"original":true,"description":"A coastal town loses every connection at once, except for one phone ringing beneath the pier.","cast":"StorySpace original ensemble","progress":0,"network":"StorySpace Originals","releaseDate":"2026-12-15"},
{"id":24,"title":"Paper Kingdom","type":"movie","year":2025,"rating":"7+","duration":"1h 52m","genre":"Family","score":8.9,"original":true,"description":"Two siblings inherit a travelling theatre and a map to the stories it has forgotten.","cast":"StorySpace original ensemble","progress":0,"network":"Northstar Studio","releaseDate":"2025-11-16"},
{"id":25,"title":"After the Last Train","type":"series","year":2024,"rating":"13+","duration":"1 Season","genre":"Mystery","score":8.3,"original":true,"description":"A conductor and a passenger investigate why the final train arrives with one extra carriage.","cast":"StorySpace original ensemble","progress":0,"network":"StorySpace Originals","releaseDate":"2024-11-17"},
{"id":26,"title":"City of Small Suns","type":"movie","year":2026,"rating":"13+","duration":"1h 52m","genre":"Drama","score":8,"original":true,"description":"A young architect brings light back to a district where the skyline has slowly gone dark.","cast":"StorySpace original ensemble","progress":0,"network":"Northstar Studio","releaseDate":"2026-12-18"},
{"id":27,"title":"Wild Meridian","type":"series","year":2025,"rating":"7+","duration":"1 Season","genre":"Documentary","score":8.6,"original":true,"description":"A documentary crew follows a river from its mountain source to an ocean delta.","cast":"StorySpace original ensemble","progress":0,"network":"StorySpace Originals","releaseDate":"2025-11-19"},
{"id":28,"title":"The Memory Arcade","type":"movie","year":2026,"rating":"13+","duration":"1h 52m","genre":"Sci-Fi","score":8.7,"original":true,"description":"A game designer discovers that abandoned arcade cabinets contain playable fragments of real lives.","cast":"StorySpace original ensemble","progress":0,"network":"Northstar Studio","releaseDate":"2026-12-20","quality":"4K UHD"},
{"id":29,"title":"Sunday Astronauts","type":"series","year":2024,"rating":"7+","duration":"1 Season","genre":"Family","score":8.2,"original":true,"description":"A group of neighbours build a backyard observatory and find a reason to dream bigger.","cast":"StorySpace original ensemble","progress":0,"network":"StorySpace Originals","releaseDate":"2024-11-21"},
{"id":30,"title":"Red Signal","type":"movie","year":2025,"rating":"16+","duration":"1h 52m","genre":"Crime","score":8.4,"original":true,"description":"An investigative journalist receives recordings that point to a decades-old cover-up.","cast":"StorySpace original ensemble","progress":0,"network":"Northstar Studio","releaseDate":"2025-11-22"},
{"id":31,"title":"A Map of Rain","type":"movie","year":2026,"rating":"13+","duration":"1h 52m","genre":"Romance","score":8.1,"original":true,"description":"Two estranged friends take shelter in a mountain inn as a storm reveals what brought them there.","cast":"StorySpace original ensemble","progress":0,"network":"StorySpace Originals","releaseDate":"2026-12-23"},
{"id":32,"title":"The Last Frequency","type":"series","year":2025,"rating":"16+","duration":"1 Season","genre":"Sci-Fi","score":9,"original":true,"description":"A radio host begins receiving messages from listeners who have not been born yet.","cast":"StorySpace original ensemble","progress":0,"network":"Northstar Studio","releaseDate":"2025-11-24"},
{id:101,title:"Big Buck Bunny · Full Demo",type:"movie",year:2008,rating:"G",duration:"10 min",genre:"Animation",score:8.2,description:"A full-length open animation short from the Blender open movie project. Use this to test longer playback, seeking, resume progress and buffering.",cast:"Blender open movie project",poster:"https://images.unsplash.com/photo-1472396961693-142e6e269027?auto=format&fit=crop&w=900&q=85",progress:0,streamUrl:"https://storage.googleapis.com/gtv-videos-bucket/sample/BigBuckBunny.mp4",demo:true},
{id:102,title:"Elephants Dream · Full Demo",type:"movie",year:2006,rating:"PG",duration:"10 min",genre:"Sci-Fi Animation",score:7.9,description:"An open animated film with a longer runtime for exercising the player controls and playback progress.",cast:"Blender open movie project",poster:"https://images.unsplash.com/photo-1519608487953-e999c86e7455?auto=format&fit=crop&w=900&q=85",progress:0,streamUrl:"https://storage.googleapis.com/gtv-videos-bucket/sample/ElephantsDream.mp4",demo:true},
{id:103,title:"Sintel · Demo Movie",type:"movie",year:2010,rating:"PG",duration:"15 min",genre:"Fantasy Animation",score:8.1,description:"A cinematic open animation short. Great for checking fullscreen, timeline seeking and watch progress.",cast:"Blender open movie project",poster:"https://images.unsplash.com/photo-1462331940025-496dfbfc7564?auto=format&fit=crop&w=900&q=85",progress:0,streamUrl:"https://storage.googleapis.com/gtv-videos-bucket/sample/Sintel.mp4",demo:true},
{id:104,title:"Cosmos Laundromat · Open Film",type:"movie",year:2015,rating:"PG",duration:"12 min 10 sec",genre:"Fantasy",score:8.6,description:"A complete Blender Foundation open-movie pilot. A sheep is offered a chance to experience every possible life. Openly licensed film; credit Blender Foundation.",cast:"Blender Foundation · CC BY 3.0",poster:"https://images.unsplash.com/photo-1462331940025-496dfbfc7564?auto=format&fit=crop&w=900&q=85",progress:0,streamUrl:"https://video.blender.org/static/webseed/f507dfdc-e73e-45a4-9778-d758cbe1ce96-720.mp4",demo:true},
{id:105,title:"Spring · Open Film",type:"movie",year:2019,rating:"PG",duration:"7 min 44 sec",genre:"Fantasy",score:8.5,description:"A shepherd girl and her dog face ancient spirits in a poetic mountain adventure. Blender Open Movie; credit Blender Studio.",cast:"Blender Studio · CC BY 3.0",poster:"https://images.unsplash.com/photo-1470770841072-f978cf4d019e?auto=format&fit=crop&w=900&q=85",progress:0,streamUrl:"https://video.blender.org/static/webseed/3d95fb3d-c866-42c8-9db1-fe82f48ccb95-720.mp4",demo:true},
{id:106,title:"Sprite Fright · Open Film",type:"movie",year:2021,rating:"PG-13",duration:"10 min 30 sec",genre:"Horror Comedy",score:8.4,description:"Five teenagers enter an isolated forest and meet mischievous mushroom creatures. Blender Studio open movie; credit Blender Studio.",cast:"Blender Studio · CC BY 3.0",poster:"https://images.unsplash.com/photo-1518709268805-4e9042af9f23?auto=format&fit=crop&w=900&q=85",progress:0,streamUrl:"https://video.blender.org/download/videos/a69d68a5-a0e0-4a80-9d66-49f093c97aaf-720.mp4",demo:true},
{id:107,title:"Steamboat Willie · Public Domain",type:"movie",year:1928,rating:"G",duration:"7 min 47 sec",genre:"Animation",score:8.0,description:"The classic 1928 animated short, included as a public-domain playback sample. Public-domain status and availability may vary by jurisdiction.",cast:"Walt Disney · Ub Iwerks · Public Domain (US)",poster:"https://images.unsplash.com/photo-1489599849927-2ee91add4f5a?auto=format&fit=crop&w=900&q=85",progress:0,streamUrl:"https://commons.wikimedia.org/wiki/Special:Redirect/file/Steamboat_Willie_%284K_Resolution%29.webm",demo:true},
{id:109,title:"Tears of Steel · Open Film",type:"movie",year:2012,rating:"PG-13",duration:"12 min",genre:"Sci-Fi",score:8.3,description:"Blender Foundation open short film. Creative Commons Attribution 3.0; attribution is required when redistributing.",cast:"Blender Foundation · CC BY 3.0",poster:"https://storage.googleapis.com/gtv-videos-bucket/sample/images/TearsOfSteel.jpg",progress:0,streamUrl:"https://storage.googleapis.com/gtv-videos-bucket/sample/TearsOfSteel.mp4",demo:true},
{id:110,title:"Subaru Outback · Sample",type:"movie",year:2010,rating:"PG",duration:"9 min",genre:"Automotive",score:7.4,description:"Automotive sample footage for testing landscape playback, progress saving and fullscreen.",cast:"Garage419 · sample source",poster:"https://storage.googleapis.com/gtv-videos-bucket/sample/images/SubaruOutbackOnStreetAndDirt.jpg",progress:0,streamUrl:"https://storage.googleapis.com/gtv-videos-bucket/sample/SubaruOutbackOnStreetAndDirt.mp4",demo:true},
{id:111,title:"Volkswagen GTI Review · Sample",type:"movie",year:2010,rating:"PG",duration:"9 min",genre:"Automotive",score:7.5,description:"Longer sample video for player performance and playback controls.",cast:"Garage419 · sample source",poster:"https://storage.googleapis.com/gtv-videos-bucket/sample/images/VolkswagenGTIReview.jpg",progress:0,streamUrl:"https://storage.googleapis.com/gtv-videos-bucket/sample/VolkswagenGTIReview.mp4",demo:true},
{id:113,title:"What Car for $1,000? · Sample",type:"movie",year:2010,rating:"PG",duration:"9 min",genre:"Automotive",score:7.4,description:"Sample video with longer runtime to test seeking and resume.",cast:"Garage419 · sample source",poster:"https://storage.googleapis.com/gtv-videos-bucket/sample/images/WhatCarCanYouGetForAGrand.jpg",progress:0,streamUrl:"https://storage.googleapis.com/gtv-videos-bucket/sample/WhatCarCanYouGetForAGrand.mp4",demo:true},
{id:201,title:"HLS Test · Mux (US CDN)",type:"movie",year:2026,rating:"TEST",duration:"HLS",genre:"Test Stream",score:8.0,description:"Big Buck Bunny via Mux's public player-test stream. Adaptive HLS ladder served from Mux CDN. Legal public test stream published for player testing — not a movie catalog title.",cast:"Mux test stream",progress:0,streamUrl:"https://test-streams.mux.dev/x36xhzz/x36xhzz.m3u8",demo:true},
{id:202,title:"HLS Test · Mux PTS Shift",type:"movie",year:2026,rating:"TEST",duration:"HLS",genre:"Test Stream",score:8.0,description:"Mux timestamp-shift test stream for checking A/V sync and seeking. Legal public test stream published for player testing — not a movie catalog title.",cast:"Mux test stream",progress:0,streamUrl:"https://test-streams.mux.dev/pts_shift/master.m3u8",demo:true},
{id:203,title:"HLS Test · Apple Bipbop Advanced",type:"movie",year:2026,rating:"TEST",duration:"HLS",genre:"Test Stream",score:8.0,description:"Apple's official HLS example stream with multiple renditions and audio. Legal public test stream published for player testing — not a movie catalog title.",cast:"Apple",progress:0,streamUrl:"https://devstreaming-cdn.apple.com/videos/streaming/examples/img_bipbop_adv_example_ts/master.m3u8",demo:true},
{id:204,title:"HLS Test · Apple Bipbop 16:9",type:"movie",year:2026,rating:"TEST",duration:"HLS",genre:"Test Stream",score:8.0,description:"Apple's basic 16:9 HLS example stream. Legal public test stream published for player testing — not a movie catalog title.",cast:"Apple",progress:0,streamUrl:"https://devstreaming-cdn.apple.com/videos/streaming/examples/bipbop_16x9/bipbop_16x9_variant.m3u8",demo:true},
{id:205,title:"HLS Test · Unified Streaming (EU)",type:"movie",year:2026,rating:"TEST",duration:"HLS",genre:"Test Stream",score:8.0,description:"Tears of Steel from Unified Streaming's public demo origin in Europe. Legal public test stream published for player testing — not a movie catalog title.",cast:"Unified Streaming demo",progress:0,streamUrl:"https://demo.unified-streaming.com/k8s/features/stable/video/tears-of-steel/tears-of-steel.ism/.m3u8",demo:true},
{id:206,title:"LIVE Test · Unified Streaming (EU)",type:"movie",year:2026,rating:"TEST",duration:"HLS",genre:"Test Stream",score:8.0,description:"Live HLS test channel from Unified Streaming's public demo origin. Legal public test stream published for player testing — not a movie catalog title.",cast:"Unified Streaming demo",progress:0,streamUrl:"https://demo.unified-streaming.com/k8s/live/stable/live.isml/.m3u8",demo:true},
{id:207,title:"LIVE Test · Akamai",type:"movie",year:2026,rating:"TEST",duration:"HLS",genre:"Test Stream",score:8.0,description:"Akamai's public live HLS test stream. Legal public test stream published for player testing — not a movie catalog title.",cast:"Akamai test",progress:0,streamUrl:"https://cph-p2p-msl.akamaized.net/hls/live/2000341/test/master.m3u8",demo:true},
{id:208,title:"HLS Test · JW Player",type:"movie",year:2026,rating:"TEST",duration:"HLS",genre:"Test Stream",score:8.0,description:"JW Player's public demo HLS stream. Legal public test stream published for player testing — not a movie catalog title.",cast:"JW Player demo",progress:0,streamUrl:"https://content.jwplatform.com/manifests/yp34SRmf.m3u8",demo:true},
{id:209,title:"HLS Test · Shaka Angel One",type:"movie",year:2026,rating:"TEST",duration:"HLS",genre:"Test Stream",score:8.0,description:"Angel One from Google's Shaka Player demo asset bucket. Legal public test stream published for player testing — not a movie catalog title.",cast:"Google Shaka demo assets",progress:0,streamUrl:"https://storage.googleapis.com/shaka-demo-assets/angel-one-hls/hls.m3u8",demo:true}

];
const storage={
  get(key){try{return window.localStorage.getItem(key)}catch{return null}},
  set(key,value){try{window.localStorage.setItem(key,value);return true}catch{return false}},
  remove(key){try{window.localStorage.removeItem(key)}catch{}}
};
const readList=()=>{try{const parsed=JSON.parse(storage.get("storyspace.myUniverse")||"[5,9,12]");return new Set(Array.isArray(parsed)?parsed.filter(v=>typeof v==="number"||typeof v==="string"):[5,9,12])}catch{return new Set([5,9,12])}};
function normalizeResumePoints(raw){
  if(!raw||typeof raw!=="object"||Array.isArray(raw))return {};
  const now=Date.now(),maxAge=180*24*60*60*1000;
  return Object.fromEntries(Object.entries(raw).slice(0,500).flatMap(([id,value])=>{
    if(!id||id.length>128||!value||typeof value!=="object")return [];
    const currentTime=Number(value.currentTime),duration=Number(value.duration),updatedAt=Math.max(0,Number(value.updatedAt)||0);
    if(!Number.isFinite(currentTime)||!Number.isFinite(duration)||currentTime<0||duration<=0||currentTime>=duration||duration>86400)return [];
    if(updatedAt>0&&now-updatedAt>maxAge)return [];
    return [[id,{currentTime:Math.min(currentTime,duration),duration,updatedAt}]];
  }));
}
const resumePoints=(()=>{try{return normalizeResumePoints(JSON.parse(storage.get("storyspace.resumePoints")||"{}"))}catch{return {}}})();
const savedAt=(()=>{try{const raw=JSON.parse(storage.get("storyspace.savedAt")||"{}");return raw&&typeof raw==="object"?raw:{}}catch{return {}}})();
function applyResumePoint(title){
  const key=String(title.apiId||title.id),point=resumePoints[key];
  if(point&&point.currentTime<point.duration-3){
    title.progress=Math.max(1,Math.min(99,Math.round(point.currentTime/point.duration*100)));
    title.resumePoint=point.currentTime;
  }else if(point){delete resumePoints[key]}
  return title;
}
const defaultProgress=Object.fromEntries(movies.map(m=>[String(m.id),Number(m.progress)||0]));
movies.forEach(applyResumePoint);
const state={list:readList(),view:"home",search:"",selected:null,mute:true};
const universeSelection=new Set();let universeSelectMode=false;
let universeVisibleItems=[];
const $=id=>document.getElementById(id);
const escapeHTML=value=>String(value??"").replace(/[&<>"']/g,ch=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[ch]));
function safeAssetUrl(value){const raw=String(value||"");if(raw.startsWith("data:image/svg+xml"))return raw;try{const u=new URL(raw,location.href);if(u.protocol==="https:"||u.origin===location.origin||(u.protocol==="http:"&&["localhost","127.0.0.1"].includes(u.hostname)))return u.href}catch{}return ""}
function catalogueArtwork(title,wide=false){
 const name=String(title?.title||title?.name||"Untitled story"),genre=String(title?.genre||title?.genres||"Drama").split(/[,/|]/)[0].trim().toLowerCase();
 const palettes={"sci-fi":["#071b36","#176b87","#8af4e5"],"thriller":["#160f2b","#633b80","#f3a6bd"],"mystery":["#101b2a","#315b6b","#d7e7a5"],"drama":["#281b26","#8a4c52","#f1c18b"],"adventure":["#102d2b","#267c69","#e8d28a"],"action":["#29151a","#9b3f36","#ffbd77"],"romance":["#321b35","#9c5277","#ffd0c7"],"horror":["#10151b","#46514b","#d3e3b0"],"fantasy":["#211b3d","#62539b","#c4b5ff"],"family":["#173044","#3d8a9b","#f6d68b"],"crime":["#111b2a","#3b5264","#e0b77e"],"music":["#271a37","#8554a5","#f4b8d2"],"documentary":["#132b27","#3c7560","#d2df9e"]};
 const p=palettes[genre]||["#111d31","#45637a","#a8e4dc"],w=wide?1600:600,h=900,words=name.toUpperCase().split(/\s+/).slice(0,4),line=wide?70:44,fs=wide?84:54,tx=wide?110:42,ty=wide?520:650;
 const shapes=wide?'<circle cx="1240" cy="310" r="220" fill="'+p[2]+'" opacity=".17"/><circle cx="1240" cy="310" r="150" fill="none" stroke="'+p[2]+'" stroke-width="2" opacity=".55"/><path d="M850 900 1160 400 1320 640 1450 470 1600 720V900Z" fill="'+p[1]+'" opacity=".58"/>':'<circle cx="430" cy="245" r="150" fill="'+p[2]+'" opacity=".14"/><circle cx="430" cy="245" r="105" fill="none" stroke="'+p[2]+'" stroke-width="2" opacity=".6"/><path d="M0 620 150 470 260 590 390 390 600 650V900H0Z" fill="'+p[1]+'" opacity=".58"/>';
 const titleText=words.map((word,i)=>'<tspan x="'+tx+'" dy="'+(i?line:0)+'">'+word.replace(/[&<>]/g,"")+'</tspan>').join("");
 const svg='<svg xmlns="http://www.w3.org/2000/svg" width="'+w+'" height="'+h+'" viewBox="0 0 '+w+' '+h+'"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop stop-color="'+p[0]+'"/><stop offset="1" stop-color="'+p[1]+'"/></linearGradient><linearGradient id="v" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#050914" stop-opacity=".05"/><stop offset="1" stop-color="#050914" stop-opacity=".94"/></linearGradient></defs><rect width="100%" height="100%" fill="url(#g)"/>'+shapes+'<rect width="100%" height="100%" fill="url(#v)"/><path d="M'+tx+' 74h'+(wide?120:72)+'" stroke="'+p[2]+'" stroke-width="5"/><text x="'+tx+'" y="'+ty+'" fill="#fff" font-family="Arial,sans-serif" font-size="'+fs+'" font-weight="800">'+titleText+'</text><text x="'+tx+'" y="'+(ty+words.length*line+20)+'" fill="'+p[2]+'" font-family="Arial,sans-serif" font-size="'+(wide?22:16)+'" font-weight="700" letter-spacing="4">'+genre.toUpperCase().replace(/[&<>]/g,"")+' / STORYSPACE ORIGINAL</text><text x="'+tx+'" y="'+(h-34)+'" fill="#ffffff99" font-family="Arial,sans-serif" font-size="13" letter-spacing="4">A STORY WORTH FINDING</text></svg>';
 return "data:image/svg+xml;charset=utf-8,"+encodeURIComponent(svg);
}
const art=m=>m.demo?safeAssetUrl(m.poster||m.posterUrl):catalogueArtwork(m,false);
function safeMediaUrl(value){const raw=String(value||"");if(raw.startsWith("data:image/svg+xml"))return raw;try{const url=new URL(raw,location.href);if(url.protocol==="https:"||url.origin===location.origin)return url.href}catch{}return ""}
function persistList(){storage.set("storyspace.myUniverse",JSON.stringify([...state.list]));persistLocalProfiles()}
function showToast(message){const t=$("toast");t.textContent=message;t.classList.add("show");clearTimeout(showToast.timer);showToast.timer=setTimeout(()=>t.classList.remove("show"),2300)}
function card(m){const title=String(m.title||m.name||"Untitled story");const c=document.createElement("article");c.className="movie-card";c.tabIndex=0;c.setAttribute("role","group");c.setAttribute("aria-label",`${title} · story card`);
const poster=document.createElement("div");poster.className="movie-poster poster-loading";
const fallback=document.createElement("div");fallback.className="poster-fallback";fallback.setAttribute("aria-hidden","true");
const initials=title.trim().split(/\s+/).filter(Boolean).slice(0,2).map(word=>word.charAt(0).toUpperCase()).join("");
fallback.textContent=initials||"S";poster.append(fallback);
const posterUrl=art(m);
if(posterUrl){
 const image=document.createElement("img");image.className="movie-poster-image";image.alt="";image.loading="lazy";image.decoding="async";image.fetchPriority="low";image.draggable=false;
 image.addEventListener("load",()=>poster.classList.remove("poster-loading"),{once:true});
 image.addEventListener("error",()=>{image.remove();poster.classList.remove("poster-loading");poster.classList.add("poster-unavailable")},{once:true});
 image.src=posterUrl;poster.append(image);
}else{poster.classList.remove("poster-loading");poster.classList.add("poster-unavailable")}
const shade=document.createElement("div");shade.className="card-shade";
const top=document.createElement("div");top.className="card-topline";if(m.demo){const demoBadge=document.createElement("span");demoBadge.className="card-badge card-demo-badge";demoBadge.textContent="DEMO";top.append(demoBadge)}if(m.original){const badge=document.createElement("span");badge.className="card-badge";badge.textContent="SS";top.append(badge)}
const rating=document.createElement("span");rating.className="card-rating";rating.textContent="✦ "+(Number(m.score||m.communityScore)||"—");top.append(rating);
const name=document.createElement("div");name.className="card-title";name.textContent=title;
if(Number(m.progress)>0){const track=document.createElement("div");track.className="progress-track";const progress=document.createElement("span");progress.style.width=Math.max(0,Math.min(100,Number(m.progress)||0))+"%";track.append(progress);c.append(poster,shade,top,name,track);const point=resumePoints[String(m.apiId||m.id)];if(point&&point.duration>0){const remaining=Math.max(0,Math.ceil((point.duration-point.currentTime)/60));const label=document.createElement("small");label.className="resume-time-label";label.textContent=remaining+" min left";label.setAttribute("aria-label",remaining+" minutes remaining");c.append(label)}}else c.append(poster,shade,top,name);
const overlay=document.createElement("div");overlay.className="card-overlay";const actions=document.createElement("div");actions.className="card-actions";
const actionButton=(action,label,caption,dark=false)=>{const b=document.createElement("button");b.type="button";b.className="mini-action"+(dark?" dark":"");b.dataset.action=action;b.title=caption;b.setAttribute("aria-label",caption);b.textContent=label;actions.append(b)};
if(universeSelectMode&&state.list.has(m.id)){const chosen=universeSelection.has(m.id);c.classList.toggle("universe-selected",chosen);actionButton("select",chosen?"✓":"□",chosen?"Deselect title":"Select title",true);const selectBtn=actions.querySelector('[data-action="select"]');if(selectBtn)selectBtn.classList.add("universe-selection-action");}
actionButton("play","▶","Open story");actionButton("list",state.list.has(m.id)?"✓":"＋","Add/remove from My Universe",true);const listButton=actions.querySelector('[data-action="list"]');if(listButton)listButton.setAttribute("aria-pressed",String(state.list.has(m.id)));actionButton("info","✦","Explore details",true);overlay.append(actions);c.append(overlay);
c.addEventListener("click",e=>{const b=e.target.closest("[data-action]");if(b){e.stopPropagation();const a=b.dataset.action;if(a==="play")playMovie(m);if(a==="list")toggleList(m);if(a==="info")openDetails(m);if(a==="select"){if(universeSelection.has(m.id))universeSelection.delete(m.id);else universeSelection.add(m.id);renderHome();}}else openDetails(m)});
c.addEventListener("keydown",e=>{if((e.key==="Enter"||e.key===" ")&&e.target===c){e.preventDefault();openDetails(m)}});return c}
const KIDS_AGE_RATINGS={
"0-7":["G","TV-Y","TV-G","U","ALL","0+","7+"],
"8-12":["G","TV-Y","TV-G","U","ALL","0+","7+","PG","TV-PG","TV-Y7","10+","12+"],
"13-15":["G","TV-Y","TV-G","U","ALL","0+","7+","PG","TV-PG","TV-Y7","10+","12+","PG-13","TV-14","13+","14+"],
"16-17":["G","TV-Y","TV-G","U","ALL","0+","7+","PG","TV-PG","TV-Y7","10+","12+","PG-13","TV-14","13+","14+","16+","TV-16"]
};
const KIDS_CATEGORIES=["all","family","adventure","animation","fantasy","nature","learning","music","comedy"];
const KIDS_FRIENDLY_GENRES=["family","adventure","animation","fantasy","nature","documentary","educational","education","comedy","music","musical","children","kids"];
function kidsModeEnabled(){return !!activeLocalProfile?.kidsMode}
function kidsSafe(m){
 if(!kidsModeEnabled())return true;
 const band=KIDS_AGE_RATINGS[activeLocalProfile?.kidsAgeBand]||KIDS_AGE_RATINGS["8-12"];
 const rating=String(m?.rating||m?.ageRating||"").replace(/\s+/g,"").toUpperCase();
 const genreTokens=titleTokens(m?.genre||m?.genres);
 return !!rating&&band.includes(rating)&&genreTokens.some(genre=>KIDS_FRIENDLY_GENRES.includes(genre));
}
function visibleCatalog(items){return (items||[]).filter(kidsSafe)}
function kidsCategoryMatches(m,category){
 if(!category||category==="all")return true;
 const genres=titleTokens(m.genre||m.genres);
 const moods=titleTokens(m.moods);
 if(category==="learning")return genres.some(x=>["education","educational","documentary","science"].includes(x))||moods.includes("learning");
 if(category==="nature")return genres.some(x=>["nature","wildlife","documentary"].includes(x));
 return genres.includes(category)||moods.includes(category);
}
function renderKidsHub(){
 const enabled=kidsModeEnabled(),onHome=state.view==="home";
 document.documentElement.classList.toggle("kids-mode",enabled);
 const welcome=$("kidsWelcome"),section=$("kidsSection"),hero=$("hero");
 if(welcome)welcome.hidden=!enabled||!onHome;
 if(section)section.hidden=!enabled||!onHome;
 if(hero&&onHome)hero.hidden=enabled&&!visibleCatalog(movies).length;
 if(!enabled||!onHome)return;
 const category=KIDS_CATEGORIES.includes(activeLocalProfile.kidsCategory)?activeLocalProfile.kidsCategory:"all";
 document.querySelectorAll("[data-kids-category]").forEach(button=>{
  const selected=button.dataset.kidsCategory===category;
  button.classList.toggle("active",selected);
  button.setAttribute("aria-pressed",String(selected));
 });
 const picks=ranked(visibleCatalog(movies).filter(m=>kidsCategoryMatches(m,category)));
 renderRow("kidsPicksRow",picks.slice(0,12));
 const row=$("kidsPicksRow");
 if(row&&!picks.length){const empty=document.createElement("p");empty.className="kids-empty";empty.textContent=category==="all"?"No age-approved family stories are in this catalogue yet.":"No stories in this category for the selected age guide yet.";row.replaceChildren(empty)}
 const count=$("kidsPicksCount");
 if(count)count.textContent=picks.length+" stories";
 if(hero&&enabled&&!visibleCatalog(movies).length)hero.hidden=true;
}
const PARENT_PIN_ITERATIONS=120000;
function bytesToHex(bytes){return Array.from(bytes).map(value=>value.toString(16).padStart(2,"0")).join("")}
async function deriveParentPin(pin,saltHex,iterations=PARENT_PIN_ITERATIONS){
 if(!window.crypto?.subtle)throw new Error("Secure PIN storage needs HTTPS or localhost.");
 const salt=new Uint8Array((saltHex.match(/.{2}/g)||[]).map(value=>parseInt(value,16)));
 const material=await window.crypto.subtle.importKey("raw",new TextEncoder().encode(pin),"PBKDF2",false,["deriveBits"]);
 const bits=await window.crypto.subtle.deriveBits({name:"PBKDF2",salt,iterations,hash:"SHA-256"},material,256);
 return bytesToHex(new Uint8Array(bits));
}
function samePinHash(left,right){
 if(typeof left!=="string"||typeof right!=="string"||left.length!==right.length)return false;
 let diff=0;for(let i=0;i<left.length;i++)diff|=left.charCodeAt(i)^right.charCodeAt(i);
 return diff===0;
}
async function verifyParentPin(){
 const stored=activeLocalProfile?.parentPin;
 if(!stored)return true;
 const entered=window.prompt("Parent PIN required to change Kids Mode settings:");
 if(entered===null)return false;
 if(!/^\d{4,8}$/.test(entered)){showToast("Enter the 4–8 digit parent PIN");return false}
 try{
  const candidate=await deriveParentPin(entered,stored.salt,stored.iterations);
  if(!samePinHash(candidate,stored.hash)){showToast("Incorrect parent PIN");return false}
  return true;
 }catch(error){showToast(error.message||"Could not verify parent PIN");return false}
}
function showProfileAccessGate(profile){
 const gate=$("profileAccessGate");if(!gate||!profile?.profileLock)return;
 gate.dataset.profileId=profile.id;
 $("profileAccessGateName").textContent=profile.name;
 $("profileAccessGatePin").value="";
 $("profileAccessGateError").textContent="";
 const fallback=localProfiles.some(p=>p.id!==profile.id&&!p.profileLock);
 $("profileAccessGateSwitch").disabled=!fallback;
 gate.hidden=false;document.body.style.overflow="hidden";
 $("profileAccessGatePin").focus();
}
function closeProfileAccessGate(){
 const gate=$("profileAccessGate");if(!gate)return;
 gate.hidden=true;gate.dataset.profileId="";document.body.style.overflow="";
}
async function unlockProfileAccessGate(){
 const gate=$("profileAccessGate"),profile=localProfiles.find(p=>p.id===gate?.dataset.profileId);
 if(!profile?.profileLock){closeProfileAccessGate();return}
 const entered=$("profileAccessGatePin").value;
 if(!/^\d{4,8}$/.test(entered)){$("profileAccessGateError").textContent="Enter the 4–8 digit profile PIN.";return}
 try{
  const candidate=await deriveParentPin(entered,profile.profileLock.salt,profile.profileLock.iterations);
  if(!samePinHash(candidate,profile.profileLock.hash)){$("profileAccessGateError").textContent="That PIN is not correct. Try again."; $("profileAccessGatePin").select();return}
  closeProfileAccessGate();showToast(profile.name+" unlocked");
 }catch(error){$("profileAccessGateError").textContent=error.message||"Could not verify this profile."}
}
async function useUnlockedProfileInstead(){
 const gate=$("profileAccessGate"),lockedId=gate?.dataset.profileId;
 const fallback=localProfiles.find(p=>p.id!==lockedId&&!p.profileLock);
 if(!fallback){$("profileAccessGateError").textContent="No other unlocked profile is available. Enter this profile’s PIN.";return}
 if(activeLocalProfile?.parentPin&&!(await verifyParentPin()))return;
 persistLocalProfiles();applyLocalProfile(fallback);showView(state.view);refreshProfileOptions();
 closeProfileAccessGate();showToast("Switched to "+fallback.name);
}
async function verifyProfileAccess(profile){
 const stored=profile?.profileLock;
 if(!stored)return true;
 const entered=window.prompt("Enter the profile access PIN for "+profile.name+":");
 if(entered===null)return false;
 if(!/^\d{4,8}$/.test(entered)){showToast("Enter the 4–8 digit profile PIN");return false}
 try{
  const candidate=await deriveParentPin(entered,stored.salt,stored.iterations);
  if(!samePinHash(candidate,stored.hash)){showToast("Incorrect profile PIN");return false}
  return true;
 }catch(error){showToast(error.message||"Could not verify profile PIN");return false}
}
async function changeProfileAccessPin(){
 if(!window.crypto?.subtle){showToast("Set a profile PIN while using HTTPS or localhost");return}
 if(activeLocalProfile.profileLock&&!(await verifyProfileAccess(activeLocalProfile)))return;
 const pin=window.prompt("Choose a 4–8 digit profile access PIN:");
 if(pin===null)return;
 if(!/^\d{4,8}$/.test(pin)){showToast("Profile PIN must contain 4–8 digits");return}
 const confirmation=window.prompt("Enter the profile PIN again:");
 if(confirmation===null)return;
 if(pin!==confirmation){showToast("Profile PINs did not match");return}
 try{
  const salt=bytesToHex(window.crypto.getRandomValues(new Uint8Array(16)));
  const hash=await deriveParentPin(pin,salt);
  activeLocalProfile.profileLock={salt,hash,iterations:PARENT_PIN_ITERATIONS};
  persistLocalProfiles();refreshProfileOptions();
  showToast("Profile access PIN saved · required when opening this profile");
 }catch(error){showToast(error.message||"Could not save profile PIN")}
}
async function removeProfileAccessPin(){
 if(!activeLocalProfile.profileLock){showToast("This profile has no access PIN");return}
 if(!(await verifyProfileAccess(activeLocalProfile)))return;
 if(!window.confirm("Remove the profile access PIN for "+activeLocalProfile.name+"?"))return;
 activeLocalProfile.profileLock=null;persistLocalProfiles();refreshProfileOptions();
 showToast("Profile access PIN removed");
}
async function changeParentPin(){
 if(!window.crypto?.subtle){showToast("Set a PIN while using HTTPS or localhost");return}
 if(activeLocalProfile.parentPin&&!(await verifyParentPin()))return;
 const pin=window.prompt("Choose a 4–8 digit parent PIN:");
 if(pin===null)return;
 if(!/^\d{4,8}$/.test(pin)){showToast("PIN must contain 4–8 digits");return}
 const confirmPin=window.prompt("Enter the new PIN again:");
 if(confirmPin===null)return;
 if(pin!==confirmPin){showToast("PINs did not match");return}
 try{
  const saltBytes=window.crypto.getRandomValues(new Uint8Array(16)),salt=bytesToHex(saltBytes);
  const hash=await deriveParentPin(pin,salt);
  activeLocalProfile.parentPin={salt,hash,iterations:PARENT_PIN_ITERATIONS};
  persistLocalProfiles();refreshProfileOptions();showToast("Parent PIN saved on this device");
 }catch(error){showToast(error.message||"Could not save parent PIN")}
}
async function removeParentPin(){
 if(!activeLocalProfile.parentPin){showToast("No parent PIN is set");return}
 if(!(await verifyParentPin()))return;
 if(!window.confirm("Remove the parent PIN from this profile?"))return;
 activeLocalProfile.parentPin=null;persistLocalProfiles();refreshProfileOptions();showToast("Parent PIN removed");
}
async function handleKidsModeToggle(enabled){
 if(!enabled&&activeLocalProfile.kidsMode&&activeLocalProfile.parentPin&&!(await verifyParentPin())){
  $("kidsModeToggle").checked=true;return;
 }
 activeLocalProfile.kidsMode=!!enabled;activeLocalProfile.screenTime=normalizeScreenTime(activeLocalProfile.screenTime,!!enabled);persistLocalProfiles();refreshProfileOptions();renderScreenTimeDashboard();
 renderHome();setHero(chooseHero());showView(state.view);renderKidsHub();document.dispatchEvent(new CustomEvent("storyspace:kids-mode-changed",{detail:{enabled:activeLocalProfile.kidsMode,ageBand:activeLocalProfile.kidsAgeBand,category:activeLocalProfile.kidsCategory}}));
 showToast(enabled?"Kids Mode on · family-friendly discovery enabled":"Kids Mode off");
}
async function handleKidsAgeBandChange(value){
 if(!Object.prototype.hasOwnProperty.call(KIDS_AGE_RATINGS,value)){refreshProfileOptions();return}
 if(activeLocalProfile.parentPin&&!(await verifyParentPin())){refreshProfileOptions();return}
 activeLocalProfile.kidsAgeBand=value;persistLocalProfiles();refreshProfileOptions();
 renderHome();setHero(chooseHero());showView(state.view);renderKidsHub();document.dispatchEvent(new CustomEvent("storyspace:kids-mode-changed",{detail:{enabled:activeLocalProfile.kidsMode,ageBand:activeLocalProfile.kidsAgeBand,category:activeLocalProfile.kidsCategory}}));showToast("Kids content age guide updated");
}
function handleKidsCategoryChange(category){
 if(!KIDS_CATEGORIES.includes(category))return;
 activeLocalProfile.kidsCategory=category;persistLocalProfiles();renderKidsHub();document.dispatchEvent(new CustomEvent("storyspace:kids-mode-changed",{detail:{enabled:activeLocalProfile.kidsMode,ageBand:activeLocalProfile.kidsAgeBand,category:activeLocalProfile.kidsCategory}}));
}
function renderRow(id,items){const el=$(id);if(!el)return;const fragment=document.createDocumentFragment();visibleCatalog(items).forEach(m=>fragment.append(card(m)));el.replaceChildren(fragment)}
function syncUniverseBulkControls(visible){const wrap=$("universeBulkActions"),toggle=$("universeSelectToggle"),remove=$("universeRemoveSelected"),count=$("universeSelectedCount");if(wrap)wrap.hidden=!universeSelectMode;if(toggle){toggle.setAttribute("aria-pressed",String(universeSelectMode));toggle.textContent=universeSelectMode?"Done selecting":"Select titles"}const shown=new Set(visible.map(m=>m.id));const selectedVisible=[...universeSelection].filter(id=>shown.has(id));if(count)count.textContent=selectedVisible.length;if(remove)remove.disabled=selectedVisible.length===0;const selectAll=$("universeSelectAll");if(selectAll)selectAll.textContent=visible.length>0&&visible.every(m=>universeSelection.has(m.id))?"Deselect visible":"Select all visible";}
function renderHome(){refreshContinueRow();if(window.storyspaceResumeHub)window.storyspaceResumeHub.refresh();renderRow("trendingRow",ranked(movies.filter(m=>!m.demo)).slice(0,12));renderRow("demoCinemaRow",movies.filter(m=>m.demo));renderRow("originalsRow",ranked(movies.filter(m=>m.original&&!m.demo)).slice(0,10));renderRow("topRow",ranked(movies.filter(m=>!m.demo)).slice(0,10));let universe=movies.filter(m=>state.list.has(m.id));const savedOrder=[...state.list];const sort=$("universeSort")?.value||"saved",genre=$("universeGenre")?.value||"all";if(genre!=="all")universe=universe.filter(m=>titleTokens(m.genre||m.genres).includes(genre));if(sort==="saved")universe.sort((a,b)=>savedOrder.indexOf(a.id)-savedOrder.indexOf(b.id));else if(sort==="title")universe.sort((a,b)=>String(a.title||a.name).localeCompare(String(b.title||b.name)));else if(sort==="rating")universe.sort((a,b)=>Number(b.score||b.communityScore||0)-Number(a.score||a.communityScore||0));else if(sort==="year")universe.sort((a,b)=>Number(b.year||b.releaseYear||0)-Number(a.year||a.releaseYear||0));else if(sort==="oldest")universe.sort((a,b)=>Number(savedAt[String(a.id)]||0)-Number(savedAt[String(b.id)]||0));const count=$("universeCount");if(count)count.textContent=universe.length+" title"+(universe.length===1?"":"s");universe=universe.filter(m=>!universeSelectMode||state.list.has(m.id));universeSelection.forEach(id=>{if(!state.list.has(id))universeSelection.delete(id)});renderRow("mylistRow",universe);syncUniverseLayout();syncUniverseBulkControls(universe);syncUniverseCollectionAssignment();$("mylistSection").hidden=state.view==="home"&&state.list.size===0}
function syncUniverseLayout(){const grid=storage.get("storyspace.universeLayout")==="grid",row=$("mylistRow"),button=$("universeLayoutToggle");if(row)row.classList.toggle("universe-grid",grid);if(button){button.setAttribute("aria-pressed",String(grid));button.textContent=grid?"Rail layout":"Grid layout"}}
function heroMovie(){return movies.find(m=>!m.demo)||movies[0]}
function surpriseHero(){const current=state.featured||heroMovie(),pool=movies.filter(m=>!m.demo&&kidsSafe(m)&&m.id!==current?.id);if(!pool.length){showToast("Add more stories to discover a surprise");return}const next=pool[Math.floor(Math.random()*pool.length)];setHero(next);showToast("Surprise pick · "+next.title)}
function setHero(m){
 state.featured=m;
 const title=$("heroTitle"),words=String(m.title||m.name||"Featured story").trim().toUpperCase().split(/\s+/),titleParts=[];
 words.forEach((word,index)=>{if(index)titleParts.push(document.createElement("br"));titleParts.push(document.createTextNode(word))});title.replaceChildren(...titleParts);
 $("heroDescription").textContent=String(m.description||"Discover a new story.");
 const poster=m.demo?safeMediaUrl(m.poster):catalogueArtwork(m,true);$("heroArt").style.backgroundImage=poster ? 'url("'+poster+'")' : "none";
 const meta=$("hero").querySelector(".hero-meta");meta.replaceChildren();
 const addMeta=(value,className)=>{if(value===undefined||value===null||String(value).trim()==="")return;const span=document.createElement("span");if(className)span.className=className;span.textContent=String(value);meta.append(span)};
 addMeta("FEATURED","top10");addMeta(m.year||m.releaseYear);addMeta(m.rating,"maturity");addMeta(m.duration);
 const quality=String(m.quality||m.resolution||m.videoQuality||m.maxResolution||"");if(/\b(4k|uhd|2160p?)\b/i.test(quality))addMeta(quality,"quality");
 const score=Number(m.score||m.communityScore),rating=$("hero").querySelector(".hero-rating b"),ratingLabel=$("hero").querySelector(".hero-rating small");if(rating)rating.textContent=Number.isFinite(score)&&score>0?score.toFixed(1):"—";if(ratingLabel)ratingLabel.textContent=" / "+String(m.genre||m.genres||"Featured");
 $("heroPlay").onclick=()=>playMovie(m);$("heroInfo").onclick=()=>openDetails(m)
}
$("heroSurprise")?.addEventListener("click",surpriseHero);
function openDetails(m){
state.selected=m;
const modalPoster=m.demo?safeMediaUrl(m.poster):catalogueArtwork(m,false),modalBackdrop=m.demo?safeMediaUrl(m.backdrop):catalogueArtwork(m,true);
const modalArt=$('modalArt');
modalArt.style.backgroundImage=modalBackdrop ? 'linear-gradient(90deg,rgba(7,9,14,.08),rgba(7,9,14,.3)),url("'+modalBackdrop+'")' : modalPoster ? 'url("'+modalPoster+'")' : 'none';
$('modalArtTitle').textContent=String(m.title||m.name||'Untitled story').toUpperCase();
$('modalYear').textContent=String(m.year||m.releaseYear||'');
$('modalMaturity').textContent=String(m.rating||m.ageRating||'');
$('modalDuration').textContent=String(m.duration||m.runtime||'');
$('modalDescription').textContent=String(m.description||m.synopsis||'No synopsis has been added yet.');
$('modalCast').textContent=m.type==='series'?'Series':m.type==='movie'?'Film':(m.format||'Story');
const genreValue=m.genre||m.genres||'Unclassified';$('modalGenres').textContent=Array.isArray(genreValue)?genreValue.join(' · '):String(genreValue);
const modalQuality=$('modalBackdrop').querySelector('.modal-meta .quality'),qualityValue=String(m.quality||m.resolution||m.videoQuality||m.maxResolution||'').trim();
if(modalQuality){modalQuality.hidden=!qualityValue;modalQuality.textContent=qualityValue;}
const modalMatch=$('modalBackdrop').querySelector('.modal-meta .match');if(modalMatch)modalMatch.textContent=m.original?'STORYSPACE ORIGINAL':'STORYSPACE TITLE';
const detailMain=$("modalDescription")?.parentElement;
if(detailMain){
  let facts=$("modalCatalogFacts");
  if(!facts){facts=document.createElement("div");facts.id="modalCatalogFacts";facts.className="modal-catalog-facts";facts.setAttribute("aria-label","Title information");$("modalDescription").insertAdjacentElement("afterend",facts)}
  facts.replaceChildren();
  const fact=(label,value,kind="")=>{if(value===undefined||value===null||String(value).trim()==="")return;const chip=document.createElement("span");chip.className="modal-catalog-fact"+(kind?" "+kind:"");const strong=document.createElement("b");strong.textContent=String(value);const small=document.createElement("small");small.textContent=label;chip.append(strong,small);facts.append(chip)};
  const score=Number(m.score||m.communityScore);
  if(Number.isFinite(score)&&score>0)fact("STORYSPACE SCORE",score.toFixed(1),"score");
  fact("FORMAT",m.type==="series"?"SERIES":m.type==="movie"?"FILM":m.format);
  fact("RELEASE",m.year||m.releaseYear);
  fact("LANGUAGE",m.language);
  fact("RUNTIME",m.duration);
  if(m.original)fact("COLLECTION","STORYSPACE ORIGINAL","original");
  const seasons=Array.isArray(m.seasons)?m.seasons.length:Number(m.seasonCount||0);
  const episodes=Array.isArray(m.episodes)?m.episodes.length:Number(m.episodeCount||0);
  if(m.type==="series"&&seasons>0)fact("SEASONS",seasons);
  if(m.type==="series"&&episodes>0)fact("EPISODES",episodes);
  fact("NETWORK",m.network||m.provider||m.studio);
  fact("COUNTRY",m.country||m.originCountry);
  fact("AUDIO",m.audioLanguage||m.audio);
  fact("SUBTITLES",Array.isArray(m.subtitles)?m.subtitles.join(", "):m.subtitles);
  fact("STATUS",m.status||m.releaseStatus);
  if(m.demo)fact("LIBRARY","PLAYBACK SAMPLE","sample");
}
const existingGuide=$("modalEpisodeGuide");existingGuide?.remove();
if(m.type==="series"&&!m.demo){
  const seasons=Array.isArray(m.seasons)?m.seasons:[];
  const flatEpisodes=Array.isArray(m.episodes)?m.episodes:[];
  const normalized=seasons.length?seasons.map((season,index)=>({
    number:Number(season.seasonNumber||season.number||season.season||index+1),
    title:String(season.name||season.title||"Season "+(season.seasonNumber||season.number||index+1)),
    episodes:Array.isArray(season.episodes)?season.episodes:[]
  })): [...new Set(flatEpisodes.map(ep=>Number(ep.seasonNumber||ep.season||1)))].sort((a,b)=>a-b).map(number=>({number,title:"Season "+number,episodes:flatEpisodes.filter(ep=>Number(ep.seasonNumber||ep.season||1)===number)}));
  const valid=normalized.map(season=>({...season,episodes:season.episodes.filter(ep=>ep&&typeof ep==="object"&&String(ep.title||ep.name||"").trim())})).filter(season=>season.episodes.length);
  if(valid.length){
    const guide=document.createElement("section");guide.id="modalEpisodeGuide";guide.className="modal-episode-guide";guide.setAttribute("aria-labelledby","modalEpisodeGuideTitle");
    const heading=document.createElement("div");heading.className="modal-episode-guide-heading";
    const title=document.createElement("h3");title.id="modalEpisodeGuideTitle";title.textContent="Episodes";
    const select=document.createElement("select");select.className="modal-season-select";select.setAttribute("aria-label","Choose season");
    valid.forEach((season,index)=>{const option=document.createElement("option");option.value=String(index);option.textContent=season.title;select.append(option)});
    heading.append(title,select);const list=document.createElement("ol");list.className="modal-episode-list";list.setAttribute("aria-live","polite");guide.append(heading,list);
    const renderEpisodes=()=>{const season=valid[Number(select.value)||0];list.replaceChildren(...season.episodes.map((episode,index)=>{const item=document.createElement("li");item.className="modal-episode-item";const number=document.createElement("span");number.className="modal-episode-number";number.textContent=String(episode.episodeNumber||episode.number||index+1).padStart(2,"0");const copy=document.createElement("div");copy.className="modal-episode-copy";const name=document.createElement("strong");name.textContent=String(episode.title||episode.name);copy.append(name);const description=String(episode.description||episode.synopsis||"").trim();if(description){const summary=document.createElement("p");summary.textContent=description;copy.append(summary)}const meta=document.createElement("small");const details=[episode.duration||episode.runtime,episode.airDate||episode.releaseDate].filter(Boolean);if(details.length){meta.textContent=details.join(" · ");copy.append(meta)}const action=document.createElement("button");action.type="button";action.className="secondary-button modal-episode-play";action.textContent=episode.id||episode.episodeId?"Play episode":"Playback unavailable";action.disabled=!(episode.id||episode.episodeId);action.addEventListener("click",()=>{const all=valid.flatMap(entry=>entry.episodes);playCatalogEpisode(m,episode,all,all.indexOf(episode))});item.append(number,copy,action);return item}))};
    select.addEventListener("change",renderEpisodes);renderEpisodes();detailMain?.append(guide);
  }
  if(!valid.length&&m.apiId){const selected=m;api("/titles/"+encodeURIComponent(String(m.apiId))+"/episodes").then(rows=>{if(state.selected!==selected||!Array.isArray(rows)||!rows.length)return;m.episodes=rows.map(row=>({id:row.id,seasonNumber:row.seasonNumber,episodeNumber:row.episodeNumber,title:row.name,description:row.synopsis,duration:row.runtimeSeconds,releaseDate:row.releaseDate,thumbnail:row.thumbnailUrl,subtitlesJson:row.subtitlesJson,audioTracksJson:row.audioTracksJson}));openDetails(m)}).catch(()=>{});}
}
const creditsExisting=$("modalCreditsPanel");creditsExisting?.remove();
const castSource=Array.isArray(m.cast)?m.cast:Array.isArray(m.credits?.cast)?m.credits.cast:[];
const crewSource=Array.isArray(m.crew)?m.crew:Array.isArray(m.credits?.crew)?m.credits.crew:[];
const creditNames=(items,limit=12)=>items.map(item=>typeof item==="string"?item:String(item?.name||item?.person?.name||"").trim()).filter(Boolean).filter((name,index,all)=>all.findIndex(x=>x.toLowerCase()===name.toLowerCase())===index).slice(0,limit);
const castNames=creditNames(castSource),directorNames=creditNames(crewSource.filter(item=>/director/i.test(String(item?.job||item?.role||""))).map(item=>item.name||item.person?.name).concat([m.director,m.creator].filter(Boolean).flatMap(value=>Array.isArray(value)?value:[value])));
const writerNames=creditNames(crewSource.filter(item=>/writer|screenplay|author/i.test(String(item?.job||item?.role||""))).map(item=>item.name||item.person?.name).concat(Array.isArray(m.writers)?m.writers:[m.writer].filter(Boolean)));
if(castNames.length||directorNames.length||writerNames.length){
 const panel=document.createElement("section");panel.id="modalCreditsPanel";panel.className="modal-credits-panel";panel.setAttribute("aria-label","Cast and crew");
 const heading=document.createElement("h3");heading.textContent="Cast & crew";panel.append(heading);
 const addCredit=(label,names)=>{if(!names.length)return;const line=document.createElement("p");line.className="modal-credit-line";const strong=document.createElement("b");strong.textContent=label;const span=document.createElement("span");span.textContent=names.join(" · ");line.append(strong,span);panel.append(line)};
 addCredit("Starring",castNames);addCredit("Director / creator",directorNames);addCredit("Written by",writerNames);
 const genreLine=$("modalGenres")?.closest(".cast-line");genreLine?.insertAdjacentElement("afterend",panel);
}
const progress=Math.max(0,Math.min(100,Number(m.progress)||0)),resume=$("modalResumeProgress"),resumeLabel=$("modalResumeLabel"),resumeFill=$("modalResumeFill");resume.hidden=progress<=0;resumeLabel.hidden=progress<=0;resumeFill.style.width=progress+"%";resumeLabel.textContent=progress>0?progress+"% watched · Continue where you left off":"";$("modalPlay").textContent=progress>0?"▶ Continue preview":"▶ Enter story";$("modalPlay").onclick=()=>playMovie(m);const signals=$("modalSignals"),saveButton=$("modalSave");const syncSignals=()=>{const labels=[];if(m.original)labels.push("Storyspace premiere");if(state.list.has(m.id))labels.push("In My Universe");if(progress>0)labels.push(progress+"% watched");signals.replaceChildren();labels.forEach(label=>{const chip=document.createElement("span");chip.className="modal-signal";chip.textContent=label;signals.append(chip)})};const syncSave=()=>{const saved=state.list.has(m.id);saveButton.textContent=saved?"✓ In My Universe":"＋ My Universe";saveButton.setAttribute("aria-pressed",String(saved))};syncSignals();syncSave();saveButton.onclick=()=>{toggleList(m);syncSave();syncSignals()};const targetGenres=titleTokens(m.genre||m.genres);const similar=movies.filter(x=>x.id!==m.id).map(movie=>({movie,overlap:titleTokens(movie.genre||movie.genres).filter(g=>targetGenres.includes(g)).length})).sort((a,b)=>b.overlap-a.overlap||Number(b.movie.score||0)-Number(a.movie.score||0)).slice(0,6).map(x=>x.movie);renderRow("similarStoriesRow",similar);$("modalBackdrop").hidden=false;window.StoryspaceDetailsTabs?.reset();document.body.style.overflow="hidden";$("modalClose").focus()}
window.StoryspaceQueueBridge={catalog:()=>movies,saved:()=>movies.filter(m=>state.list.has(m.id)&&!m.demo),selected:()=>state.selected,openDetails,play:openPlayer,canOpen:kidsSafe,render:renderRow,renderHome};
window.StoryspaceRecommendationBridge=Object.freeze({selected:()=>state.selected,explain:explainRecommendation,rank:scoreRecommendation});
function explainRecommendation(m=state.selected){
  if(!m)return [];
  const p=personalized.preferences||{},reasons=[];
  const genres=titleTokens(m.genre||m.genres),moods=titleTokens(m.moods);
  const add=reason=>{if(reason&&!reasons.includes(reason))reasons.push(reason)};
  const preferredGenres=(Array.isArray(p.genres)?p.genres:[]).filter(g=>genres.includes(String(g).toLowerCase()));
  preferredGenres.slice(0,2).forEach(g=>add("Matches your preferred genre: "+String(g).charAt(0).toUpperCase()+String(g).slice(1)));
  const preferredMoods=(Array.isArray(p.moods)?p.moods:[]).filter(mood=>moods.includes(String(mood).toLowerCase()));
  preferredMoods.slice(0,2).forEach(mood=>add("Fits a mood you enjoy: "+String(mood).charAt(0).toUpperCase()+String(mood).slice(1)));
  const languages=Array.isArray(p.languages)?p.languages:[];
  if(m.language&&languages.some(language=>String(m.language).toLowerCase().includes(String(language).toLowerCase())))add("Available in a language you prefer: "+m.language);
  const savedGenres=new Set(movies.filter(item=>state.list.has(item.id)).flatMap(item=>titleTokens(item.genre||item.genres)));
  if(genres.some(genre=>savedGenres.has(genre)))add("Shares a genre with stories in My Universe");
  const history=Array.isArray(personalized.history)?personalized.history:[];
  const exploredGenres=new Set(history.flatMap(entry=>{
    const watched=movies.find(item=>String(item.id)===String(entry.id)||String(item.apiId||"")===String(entry.id));
    return watched?titleTokens(watched.genre||watched.genres):[];
  }));
  if(genres.some(genre=>exploredGenres.has(genre)))add("Related to genres you have explored");
  const daypart=currentDaypart();
  if(daypart.moods.some(mood=>moods.includes(String(mood).toLowerCase())))add("Fits the "+daypart.label+" discovery mood");
  const progress=Math.max(0,Math.min(100,Number(m.progress)||0));
  if(progress>0&&progress<95)add("Continue from where you left off");
  if(p.balance==="explore"&&!history.some(entry=>String(entry.id)===String(m.id)))add("A fresh pick beyond your recent viewing");
  if(Number(m.score||m.communityScore)>=8.5)add("Highly rated by the Storyspace community");
  if(!reasons.length)add("A balanced pick from the Storyspace catalog");
  return reasons.slice(0,4);
}

function scoreRecommendation(m){
  if(!m||m.demo||m.isDemo||!kidsSafe(m))return -1000;
  const p=personalized.preferences||{},genres=titleTokens(m.genre||m.genres),moods=titleTokens(m.moods);
  const values=list=>Array.isArray(list)?list.map(value=>String(value).toLowerCase()):[];
  const genreHits=values(p.genres).filter(value=>genres.includes(value)).length;
  const moodHits=values(p.moods).filter(value=>moods.includes(value)).length;
  const languageHit=!!m.language&&values(p.languages).some(value=>String(m.language).toLowerCase().includes(value));
  const savedGenres=new Set(movies.filter(item=>state.list.has(item.id)).flatMap(item=>titleTokens(item.genre||item.genres)));
  const savedHit=genres.some(value=>savedGenres.has(value));
  const history=Array.isArray(personalized.history)?personalized.history:[];
  const historyIds=new Set(history.map(entry=>String(entry.id)));
  const exploredGenres=new Set(history.flatMap(entry=>{
    const watched=movies.find(item=>String(item.id)===String(entry.id)||String(item.apiId||"")===String(entry.id));
    return watched?titleTokens(watched.genre||watched.genres):[];
  }));
  const exploredHit=genres.some(value=>exploredGenres.has(value));
  const alreadySeen=historyIds.has(String(m.id))||historyIds.has(String(m.apiId||""));
  const progress=Math.max(0,Math.min(100,Number(m.progress)||0));
  const rating=Math.max(0,Math.min(10,Number(m.score||m.communityScore)||0));
  let score=genreHits*12+moodHits*10+(languageHit?8:0)+(savedHit?6:0)+(exploredHit?4:0);
  if(p.balance==="comfort")score+=(savedHit?8:0)+(exploredHit?5:0);
  else if(p.balance==="explore")score+=alreadySeen?-12:14;
  else score+=alreadySeen?-4:2;
  if(progress>0&&progress<95)score+=18;
  score+=rating*.45;
  return score;
}
function closeDetails(){const modal=$("modalBackdrop");if(!modal||modal.hidden)return;modal.hidden=true;document.body.style.overflow="";state.selected=null;document.dispatchEvent(new CustomEvent("storyspace:details-closed"))}
function playMovie(m){if(!kidsSafe(m)){showToast("This title is hidden in Kids Mode");return}closeDetails();showToast(`Preview mode · ${m.title}`)}
function toggleList(m){if(state.list.has(m.id)){state.list.delete(m.id);delete savedAt[String(m.id)];showToast(`Removed ${m.title} from My Universe`)}else{state.list.add(m.id);savedAt[String(m.id)]=Date.now();showToast(`Saved ${m.title} to My Universe`)}storage.set("storyspace.savedAt",JSON.stringify(savedAt));persistList();refreshProfileWelcome();document.dispatchEvent(new CustomEvent("storyspace:interest-updated",{detail:{watchlist:[...state.list]}}));renderHome();if(state.view==="mylist")showView("mylist")}
function legacyShowView(view){state.view=view;document.dispatchEvent(new CustomEvent("storyspace:view-changed",{detail:{view}}));document.querySelectorAll(".nav-link").forEach(b=>{const active=b.dataset.view===view;b.classList.toggle("active",active);if(active)b.setAttribute("aria-current","page");else b.removeAttribute("aria-current")});document.querySelectorAll(".mood-pill").forEach(b=>b.classList.remove("active"));$("welcomeLine").hidden=view!=="home";$("kidsWelcome").hidden=view!=="home"||!kidsModeEnabled();$("kidsSection").hidden=view!=="home"||!kidsModeEnabled();$("moodSection").hidden=view!=="home";const homeSections=["continueSection","watchlistSection","topSection","upcomingSection","trendingSection","freshSection","originalsSection","quality4kSection","topRatedSection","platformCollectionsSection","ssPopularGenres","popularFilmsSection","popularSeriesSection","demoCinemaSection","mylistSection"];homeSections.forEach(id=>$(id).hidden=view!=="home");$("searchResultsSection").hidden=true;const label={home:"",series:"Series",movies:"Films",new:"Fresh Stories",mylist:"My Universe",continue:"Pick up your journey",trending:"Your weekly trends",demoCinema:"Demo Cinema · Sample streams",originals:"Storyspace Premieres",top:"Curated for you"};if(view==="home"){homeSections.forEach(id=>{const section=$(id);if(!section)return;if(id==="mylistSection")section.hidden=state.list.size===0;else if(id==="continueSection")section.hidden=!movies.some(m=>Number(m.progress)>0);else if(id==="watchlistSection")section.hidden=!movies.some(m=>state.list.has(m.id)&&!m.demo);else if(["topRatedSection","upcomingSection","quality4kSection","platformCollectionsSection"].includes(id)){const row=section.querySelector(".movie-row")||section.querySelector("#platformCollectionsRows");section.hidden=!(row?.children.length)}else section.hidden=false});$("hero").hidden=false;return}$("hero").hidden=view==="mylist"||view==="continue";$("searchResultsSection").hidden=false;$("searchHeading").textContent=label[view]||"Explore";let filtered=movies;if(view==="series")filtered=movies.filter(m=>m.type==="series");if(view==="movies")filtered=movies.filter(m=>m.type==="movie"&&!m.demo);if(view==="new")filtered=movies.filter(m=>m.year>=2025);if(view==="mylist")filtered=movies.filter(m=>state.list.has(m.id));if(view==="continue")filtered=movies.filter(m=>m.progress>0).sort((a,b)=>(Number(resumePoints[String(b.apiId||b.id)]?.updatedAt)||0)-(Number(resumePoints[String(a.apiId||a.id)]?.updatedAt)||0));if(view==="trending")filtered=weeklyTrending(movies.filter(m=>!m.demo)).slice(0,12);if(view==="demoCinema")filtered=movies.filter(m=>m.demo);if(view==="originals")filtered=ranked(movies.filter(m=>m.original&&!m.demo));if(view==="top")filtered=ranked(movies.filter(m=>!m.demo));renderGrid(filtered);window.scrollTo({top:350,behavior:"smooth"})}
function discoveryQueryFor(key,value){const safe=String(value||"").trim().replace(/\\/g,"\\\\").replace(/"/g,'\\"');return key+":"+( /\s/.test(safe) ? '"'+safe+'"' : safe)}
let browseSourceItems=[];
function renderGrid(items){
  browseSourceItems=visibleCatalog(items);
  const genreControl=$("browseGenre"),sortControl=$("browseSort"),typeControl=$("browseType"),ratingControl=$("browseRating"),yearControl=$("browseYear"),languageControl=$("browseLanguage"),collectionControl=$("browseCollection");
  const previousGenre=genreControl?.value||"all",previousYear=yearControl?.value||"all",previousLanguage=languageControl?.value||"all";
  if(genreControl){
    const available=[...new Set(browseSourceItems.flatMap(m=>titleTokens(m.genre||m.genres)))].filter(Boolean).sort();
    const options=[["all","All genres"],...available.map(g=>[g,g.replace(/\b\w/g,c=>c.toUpperCase())])];
    genreControl.replaceChildren(...options.map(([value,label])=>{const o=document.createElement("option");o.value=value;o.textContent=label;return o}));
    genreControl.value=options.some(([v])=>v===previousGenre)?previousGenre:"all";
  }
  if(yearControl){const years=[...new Set(browseSourceItems.map(m=>Number(m.year||m.releaseYear)).filter(y=>y>0))].sort((a,b)=>b-a);const options=[["all","Any year"],...years.map(y=>[String(y),String(y)])];yearControl.replaceChildren(...options.map(([value,label])=>{const o=document.createElement("option");o.value=value;o.textContent=label;return o}));yearControl.value=options.some(([v])=>v===previousYear)?previousYear:"all"}
  if(languageControl){const languages=[...new Set(browseSourceItems.map(m=>String(m.language||"").trim()).filter(Boolean))].sort((a,b)=>a.localeCompare(b));const options=[["all","All languages"],...languages.map(language=>[language,language])];languageControl.replaceChildren(...options.map(([value,label])=>{const o=document.createElement("option");o.value=value;o.textContent=label;return o}));languageControl.value=options.some(([v])=>v===previousLanguage)?previousLanguage:"all"}
  let visible=browseSourceItems.filter(m=>(!genreControl||genreControl.value==="all"||titleTokens(m.genre||m.genres).includes(genreControl.value))&&(!typeControl||typeControl.value==="all"||String(m.type||m.format||"").toLowerCase().includes(typeControl.value))&&(!ratingControl||ratingControl.value==="all"||String(m.rating||m.ageRating||"").toLowerCase()===ratingControl.value.toLowerCase())&&(!yearControl||yearControl.value==="all"||String(m.year||m.releaseYear||"")===yearControl.value)&&(!languageControl||languageControl.value==="all"||String(m.language||"").toLowerCase()===languageControl.value.toLowerCase())&&(!collectionControl||collectionControl.value==="all"||(collectionControl.value==="original"?!!m.original:!m.original)));
  const sort=sortControl?.value||"recommended";
  const titleOrder=(a,b)=>String(a.title||a.name||"").localeCompare(String(b.title||b.name||""),undefined,{sensitivity:"base"});
  if(sort==="rating")visible.sort((a,b)=>{const left=Number(a.score??a.communityScore),right=Number(b.score??b.communityScore),leftValid=Number.isFinite(left),rightValid=Number.isFinite(right);if(leftValid!==rightValid)return leftValid?-1:1;if(leftValid&&rightValid&&right!==left)return right-left;return titleOrder(a,b)});
  else if(sort==="newest")visible.sort((a,b)=>{const left=Number(a.year??a.releaseYear),right=Number(b.year??b.releaseYear),leftValid=Number.isFinite(left)&&left>0,rightValid=Number.isFinite(right)&&right>0;if(leftValid!==rightValid)return leftValid?-1:1;if(leftValid&&rightValid&&right!==left)return right-left;return titleOrder(a,b)});
  else if(sort==="title")visible.sort(titleOrder);
  else if(sort==="runtimeAsc"||sort==="runtimeDesc"){const minutes=m=>{const value=String(m.duration||m.runtime||"").trim();const hours=Number(value.match(/(\d+(?:\.\d+)?)\s*h(?:ours?)?/i)?.[1]||0),mins=Number(value.match(/(\d+(?:\.\d+)?)\s*m(?:in(?:ute)?s?)?/i)?.[1]||0),secs=Number(value.match(/(\d+(?:\.\d+)?)\s*s(?:ec(?:ond)?s?)?/i)?.[1]||0);const total=hours*60+mins+secs/60;return total>0&&Number.isFinite(total)?total:null};visible.sort((a,b)=>{const left=minutes(a),right=minutes(b);if(left===null&&right===null)return titleOrder(a,b);if(left===null)return 1;if(right===null)return -1;return sort==="runtimeAsc"?left-right:right-left})}
  else visible=ranked(visible);
  const genreRail=$("browseGenreRail"),genreTotal=$("browseGenreTotal");
  if(genreRail){
    const counts=new Map();
    browseSourceItems.forEach(movie=>titleTokens(movie.genre||movie.genres).forEach(genre=>counts.set(genre,(counts.get(genre)||0)+1)));
    const featured=[...counts.entries()].sort((a,b)=>b[1]-a[1]||a[0].localeCompare(b[0])).slice(0,9);
    genreRail.replaceChildren(...featured.map(([genre,total])=>{const button=document.createElement("button");button.type="button";button.className="browse-genre-chip";button.dataset.discovery=discoveryQueryFor("genre",genre);const name=document.createElement("span");name.textContent=genre.replace(/\\b\\w/g,c=>c.toUpperCase());const amount=document.createElement("small");amount.textContent=total+" "+(total===1?"title":"titles");button.append(name,amount);return button}));
    if(genreTotal)genreTotal.textContent=counts.size+" genres";
    const emptyActions=document.querySelector(".empty-search-actions");
    if(emptyActions){
      const reset=$("emptySearchReset");
      const suggestions=featured.slice(0,2).map(([genre])=>{const button=document.createElement("button");button.type="button";button.dataset.discovery=discoveryQueryFor("genre",genre);button.textContent="Explore "+genre;return button});
      emptyActions.replaceChildren(...suggestions,...(reset?[reset]:[]));
    }
  }
  const grid=$("searchGrid");grid.replaceChildren(...visible.map(card));
  $("emptySearch").hidden=visible.length!==0;
  const count=$("browseCount");if(count){const total=browseSourceItems.length;count.textContent=visible.length+" of "+total+" "+(total===1?"story":"stories");count.setAttribute("aria-live","polite");count.setAttribute("aria-atomic","true");}
  renderActiveBrowseFilters();
}
function renderActiveBrowseFilters(){
  const host=$("activeBrowseFilters");if(!host)return;
  const controls=[["browseGenre","Genre"],["browseType","Format"],["browseRating","Age"],["browseLanguage","Language"],["browseYear","Year"],["browseCollection","Collection"]];
  const active=controls.map(([id,label])=>{const control=$(id);if(!control||control.value==="all"||!control.value)return null;const option=control.selectedOptions?.[0];return{id,label,value:option?.textContent||control.value}}).filter(Boolean);
  const sortControl=$("browseSort"),sortValue=sortControl?.value||"recommended";const sortLabels={rating:"Highest rated",newest:"Newest first",title:"Title A–Z",runtimeAsc:"Shortest runtime",runtimeDesc:"Longest runtime"};if(sortValue!=="recommended")active.push({id:"browseSort",label:"Sort",value:sortLabels[sortValue]||sortValue});
  host.replaceChildren();host.hidden=active.length===0;if(!active.length)return;
  const intro=document.createElement("span");intro.className="active-filter-label";intro.textContent="Filtering by";host.append(intro);
  active.forEach(item=>{const chip=document.createElement("button");chip.type="button";chip.className="active-filter-chip";chip.dataset.browseClear=item.id;chip.setAttribute("aria-label","Remove "+item.label+" filter: "+item.value);const text=document.createElement("span");text.textContent=item.label+": "+item.value;const close=document.createElement("span");close.setAttribute("aria-hidden","true");close.textContent=" ×";chip.append(text,close);host.append(chip)});
  const clear=document.createElement("button");clear.type="button";clear.className="active-filter-clear";clear.dataset.browseClear="all";clear.textContent="Clear all";host.append(clear);
}

function normalizeSearchText(value){return String(value||"").toLowerCase().normalize("NFKD").replace(/(\p{Script=Latin})\p{M}+/gu,"$1").replace(/[^\p{L}\p{M}\p{N}+]+/gu," ").trim()}
function searchDistance(a,b,limit=2){
  if(Math.abs(a.length-b.length)>limit)return limit+1;
  let previous=Array.from({length:b.length+1},(_,i)=>i);
  for(let i=1;i<=a.length;i++){
    let rowMin=i,current=[i];
    for(let j=1;j<=b.length;j++){
      current[j]=Math.min(current[j-1]+1,previous[j]+1,previous[j-1]+(a[i-1]===b[j-1]?0:1));
      rowMin=Math.min(rowMin,current[j]);
    }
    if(rowMin>limit)return limit+1;
    previous=current;
  }
  return previous[b.length];
}
function searchRelevance(m,query,terms){
  const title=normalizeSearchText(m.title||m.name),fields=normalizeSearchText([m.title,m.name,m.genre,m.genres,m.moods,m.type,m.format,m.description,m.synopsis,m.language,m.year,m.releaseYear,m.cast].flat().join(" "));
  const titleWords=title.split(" ").filter(Boolean);
  let score=scoreTitle(m)*.18;
  if(title===query)score+=120;
  else if(title.startsWith(query))score+=75;
  else if(title.includes(query))score+=48;
  terms.forEach(term=>{
    if(title.includes(term))score+=24;
    else if(titleWords.some(word=>word.startsWith(term)))score+=16;
    else if(titleWords.some(word=>term.startsWith(word)))score+=10;
    else if(titleWords.some(word=>searchDistance(term,word,term.length>6?2:1)<=(term.length>6?2:1)))score+=7;
    if(normalizeSearchText(m.genre||m.genres).includes(term))score+=8;
    if(normalizeSearchText(m.moods).includes(term))score+=5;
    if(fields.includes(term))score+=2;
  });
  if(m.demo)score-=35;
  return score;
}
function legacySearch(q){
  state.search=String(q||"").trim();
  if(!state.search){showView(state.view==="search"?"home":state.view);return}
  state.view="search";$("hero").hidden=true;$("moodSection").hidden=true;
  ["continueSection","trendingSection","originalsSection","topSection","mylistSection"].forEach(id=>$(id).hidden=true);
  $("welcomeLine").hidden=true;$("searchResultsSection").hidden=false;
  const rawTokens=state.search.match(/(?:[a-z]+:(?:"[^"]+"|'[^']+'|\S+)|"[^"]+"|'[^']+'|\S+)/gi)||[];
  const filters={genre:[],mood:[],language:[],type:[],year:[]},terms=[];
  rawTokens.forEach(token=>{
    const match=token.match(/^(genre|mood|language|type|year):(.+)$/i);
    if(match&&filters[match[1].toLowerCase()])filters[match[1].toLowerCase()].push(normalizeSearchText(match[2].replace(/^"|"$|^'|'$/g,"")));
    else terms.push(normalizeSearchText(token.replace(/^"|"$|^'|'$/g,"")));
  });
  const normalizedQuery=normalizeSearchText(terms.join(" "));
  const results=visibleCatalog(movies).filter(m=>{
    const fields=normalizeSearchText([m.title,m.name,m.genre,m.genres,m.moods,m.type,m.format,m.description,m.synopsis,m.language,m.year,m.releaseYear,m.cast].flat().join(" "));
    const titleWords=normalizeSearchText(m.title||m.name).split(" ").filter(Boolean);
    const matchesTerms=terms.every(term=>fields.includes(term)||titleWords.some(word=>searchDistance(term,word,term.length>6?2:1)<=(term.length>6?2:1)));
    const matchesGenre=filters.genre.every(term=>titleTokens(m.genre||m.genres).some(v=>normalizeSearchText(v).includes(term)));
    const matchesMood=filters.mood.every(term=>titleTokens(m.moods).some(v=>normalizeSearchText(v).includes(term)));
    const matchesLanguage=filters.language.every(term=>normalizeSearchText(m.language||"").includes(term));
    const matchesType=filters.type.every(term=>normalizeSearchText(m.type||m.format||"").includes(term));
    const matchesYear=filters.year.every(term=>String(m.year||m.releaseYear||"").includes(term));
    return matchesTerms&&matchesGenre&&matchesMood&&matchesLanguage&&matchesType&&matchesYear;
  }).sort((a,b)=>{const base=searchRelevance(b,normalizedQuery,terms)-searchRelevance(a,normalizedQuery,terms);if(base)return base;const rank=window.StoryspaceRecommendationBridge?.rank;return (Number(rank?.(b))||0)-(Number(rank?.(a))||0)});
  $("searchHeading").textContent=results.length+" stories matching “"+state.search+"”";
  renderGrid(results);
  document.dispatchEvent(new CustomEvent("storyspace:view-changed",{detail:{view:"search"}}));
}
function setSearchOpen(open,{focusInput=true,returnFocus=false}={}){const box=$("searchBox"),input=$("searchInput"),trigger=document.querySelector(".search-toggle");if(!box||!input||!trigger)return false;const isOpen=!!open;box.classList.toggle("open",isOpen);trigger.setAttribute("aria-expanded",String(isOpen));if(isOpen){if(focusInput)input.focus()}else{if(document.activeElement===input)input.blur();if(returnFocus)trigger.focus()}return isOpen}
document.querySelectorAll(".nav-link[data-view]").forEach(b=>b.addEventListener("click",()=>{if($("searchInput").value){$("searchInput").value="";$("searchBox").classList.remove("has-value")}setSearchOpen(false,{focusInput:false});showView(b.dataset.view)}));
document.querySelectorAll(".see-all").forEach(b=>b.addEventListener("click",()=>{setSearchOpen(false,{focusInput:false});showView(b.dataset.view)}));
document.querySelector(".search-toggle").addEventListener("click",()=>setSearchOpen(!$("searchBox").classList.contains("open")));
let searchDebounceTimer=0;$("searchInput").addEventListener("input",e=>{$("searchBox").classList.toggle("has-value",!!e.target.value);window.clearTimeout(searchDebounceTimer);if(e.target.value){const query=e.target.value;searchDebounceTimer=window.setTimeout(()=>{if($("searchInput").value===query)search(query)},100)}else{search("");showView("home")}});
$("searchInput").addEventListener("keydown",e=>{if(e.key==="Escape"){e.preventDefault();e.target.value="";$("searchBox").classList.remove("has-value");setSearchOpen(false,{focusInput:false,returnFocus:true});showView("home")}});
$("clearSearch").addEventListener("click",()=>{$("searchInput").value="";$("searchBox").classList.remove("has-value");showView("home");$("searchInput").focus()});
document.querySelectorAll(".mood-pill").forEach(b=>b.addEventListener("click",()=>{document.querySelectorAll(".mood-pill").forEach(x=>x.classList.toggle("active",x===b));state.view="mood";$("collectionsSection").hidden=true;$("hero").hidden=true;$("welcomeLine").hidden=true;$("moodSection").hidden=false;["continueSection","trendingSection","originalsSection","topSection","mylistSection"].forEach(id=>$(id).hidden=true);$("searchResultsSection").hidden=false;$("searchHeading").textContent=`Stories for: ${b.textContent}`;renderGrid(movies.filter(m=>m.genre===b.dataset.mood));document.dispatchEvent(new CustomEvent("storyspace:view-changed",{detail:{view:"mood"}}))}));
function setProfileMenuOpen(open){const menu=$("profileMenu"),trigger=$("profileButton");if(!menu)return false;const isOpen=!!open;menu.hidden=!isOpen;menu.classList.toggle("open",isOpen);trigger?.setAttribute("aria-expanded",String(isOpen));document.querySelectorAll('[data-mobile-action="profile"]').forEach(button=>{button.setAttribute("aria-expanded",String(isOpen));button.setAttribute("aria-pressed",String(isOpen));});return isOpen}
$("profileButton").addEventListener("click",()=>setProfileMenuOpen(!$("profileMenu").classList.contains("open")));
document.addEventListener("click",event=>{if(!event.target.closest(".profile-wrap")&&!event.target.closest('[data-mobile-action="profile"]'))setProfileMenuOpen(false)});
$("openProfileManager").onclick=()=>{setProfileMenuOpen(false);openProfileManager()};
$("profilesClose").onclick=closeProfileManager;
$("profilesBackdrop").onclick=e=>{if(e.target===$("profilesBackdrop"))closeProfileManager()};
$("profileSelect").onchange=e=>switchLocalProfile(e.target.value);
$("renameProfile").onclick=()=>{const raw=prompt("Rename this profile",activeLocalProfile?.name||"");if(raw===null)return;const name=profileCleanName(raw);if(localProfiles.some(p=>p.id!==activeLocalProfile.id&&p.name.toLowerCase()===name.toLowerCase())){showToast("A profile with that name already exists");return}activeLocalProfile.name=name;persistLocalProfiles();refreshProfileOptions();updateAccountUI();showToast("Profile renamed")};
$("profileAvatarChoice").onchange=e=>{if(!PROFILE_AVATARS.includes(e.target.value))return;activeLocalProfile.avatar=e.target.value;persistLocalProfiles();updateAccountUI();showToast("Profile avatar updated")};
$("profileThemeChoice").onchange=e=>{if(!PROFILE_THEMES.includes(e.target.value))return;activeLocalProfile.theme=e.target.value;document.documentElement.dataset.profileTheme=e.target.value;persistLocalProfiles();showToast("Profile theme changed")};$("kidsModeToggle").onchange=e=>handleKidsModeToggle(e.target.checked);$("kidsAgeBand").onchange=e=>handleKidsAgeBandChange(e.target.value);$("dailyScreenLimit").onchange=e=>handleDailyScreenLimitChange(e.target.value);$("breakReminderMinutes").onchange=e=>handleBreakReminderChange(e.target.value);$("quietHoursStart").onchange=handleQuietHoursChange;$("quietHoursEnd").onchange=handleQuietHoursChange;$("setParentPin").onclick=changeParentPin;$("removeParentPin").onclick=removeParentPin;$("setProfileLock").onclick=changeProfileAccessPin;$("removeProfileLock").onclick=removeProfileAccessPin;$("profileAccessGateUnlock").onclick=unlockProfileAccessGate;$("profileAccessGateSwitch").onclick=useUnlockedProfileInstead;$("profileAccessGatePin").addEventListener("keydown",e=>{if(e.key==="Enter"){e.preventDefault();unlockProfileAccessGate()}});document.querySelectorAll("[data-kids-category]").forEach(button=>button.addEventListener("click",()=>handleKidsCategoryChange(button.dataset.kidsCategory)));
$("clearWatchHistory").onclick=clearProfileWatchHistory;$("clearMyUniverse").onclick=clearProfileMyUniverse;$("exportProfiles").onclick=exportProfileBackup;$("importProfiles").onclick=()=>$("profileBackupFile").click();$("profileBackupFile").onchange=e=>{importProfileBackup(e.target.files?.[0]);e.target.value=""};$("addProfile").onclick=()=>{const raw=$("newProfileName").value.trim();if(!raw){showToast("Enter a profile name");return}const name=profileCleanName(raw);if(localProfiles.some(p=>p.name.toLowerCase()===name.toLowerCase())){showToast("A profile with that name already exists");return}if(localProfiles.length>=8){showToast("You can keep up to 8 profiles on this device");return}const next=createLocalProfile(name,undefined,$("profileAvatarChoice")?.value,$("profileThemeChoice")?.value);localProfiles.push(next);persistLocalProfiles();$("newProfileName").value="";switchLocalProfile(next.id)};
$("deleteProfile").onclick=async()=>{if(localProfiles.length<=1){showToast("Keep at least one local profile");return}if(activeLocalProfile.parentPin&&!(await verifyParentPin()))return;if(activeLocalProfile.profileLock&&!(await verifyProfileAccess(activeLocalProfile)))return;const removed=activeLocalProfile;if(!window.confirm("Delete local profile \""+removed.name+"\" and its saved stories, history, preferences and playback progress? This cannot be undone."))return;const removedIndex=localProfiles.findIndex(p=>p.id===removed.id);localProfiles=localProfiles.filter(p=>p.id!==removed.id);activeLocalProfile=localProfiles[Math.min(Math.max(removedIndex,0),localProfiles.length-1)];activeProfileId=activeLocalProfile.id;applyLocalProfile(activeLocalProfile);showView(state.view);persistLocalProfiles();refreshProfileOptions();showToast("Deleted local profile "+removed.name)};
document.addEventListener("keydown",e=>{if(e.key==="Escape"&&!$("profilesBackdrop").hidden)closeProfileManager()});

$("universeSelectToggle")?.addEventListener("click",()=>{universeSelectMode=!universeSelectMode;if(!universeSelectMode)universeSelection.clear();renderHome()});$("universeSelectAll")?.addEventListener("click",()=>{const visible=movies.filter(m=>state.list.has(m.id)&&(!($("universeGenre")?.value)||$("universeGenre").value==="all"||titleTokens(m.genre||m.genres).includes($("universeGenre").value))&&(!($("universeSearch")?.value||"").trim()||[m.title,m.name,m.description,m.cast,m.genre,m.genres,m.year,m.releaseYear].flatMap(v=>Array.isArray(v)?v:[v]).filter(Boolean).join(" ").toLocaleLowerCase().includes(($("universeSearch").value||"").trim().toLocaleLowerCase())));if(visible.length&&visible.every(m=>universeSelection.has(m.id)))visible.forEach(m=>universeSelection.delete(m.id));else visible.forEach(m=>universeSelection.add(m.id));renderHome()});$("universeClearSelection")?.addEventListener("click",()=>{universeSelection.clear();renderHome()});function syncUniverseCollectionAssignment(){const box=$("universeCollectionAssign"),select=$("universeAssignCollection"),button=$("universeAssignSelected");if(box)box.hidden=!universeSelectMode;if(!select)return;const list=window.storyspaceCollections?.list?.()||[],prev=select.value;select.replaceChildren(new Option("Choose collection…",""),...list.map(c=>new Option(c.name,c.id)));select.value=list.some(c=>c.id===prev)?prev:"";if(button)button.disabled=!select.value||![...universeSelection].some(id=>state.list.has(id));}$("universeAssignCollection")?.addEventListener("change",syncUniverseCollectionAssignment);$("universeAssignSelected")?.addEventListener("click",()=>{const target=$("universeAssignCollection").value,ids=[...universeSelection].filter(id=>state.list.has(id));const result=window.storyspaceCollections?.bulkAdd?.(target,ids);if(result?.ok){universeSelection.clear();renderHome();showToast("Added "+result.added+" title"+(result.added===1?"":"s")+" to collection")}else showToast("Choose a collection first")});
$("universeRemoveSelected")?.addEventListener("click",()=>{const ids=[...universeSelection].filter(id=>state.list.has(id));if(!ids.length)return;ids.forEach(id=>{state.list.delete(id);delete savedAt[String(id)]});universeSelection.clear();storage.set("storyspace.savedAt",JSON.stringify(savedAt));persistList();refreshProfileWelcome();document.dispatchEvent(new CustomEvent("storyspace:interest-updated",{detail:{watchlist:[...state.list]}}));showToast("Removed "+ids.length+" title"+(ids.length===1?"":"s")+" from My Universe");renderHome();if(state.view==="mylist")showView("mylist")});
$("universeSort")?.addEventListener("change",renderHome);$("universeGenre")?.addEventListener("change",renderHome);$("universeSearch")?.addEventListener("input",renderHome);$("universeSearchClear")?.addEventListener("click",()=>{const input=$("universeSearch");if(input){input.value="";input.focus()}renderHome()});
document.addEventListener("click",e=>{if(!e.target.closest(".profile-wrap")&&!e.target.closest('[data-mobile-action="profile"]'))setProfileMenuOpen(false)});document.addEventListener("keydown",e=>{if(e.key==="Escape"&&$("profileMenu")?.classList.contains("open")){setProfileMenuOpen(false);$("profileButton")?.focus()}});
$("profileMenu").querySelectorAll("[data-profile]").forEach(b=>b.addEventListener("click",()=>{
  const action=b.dataset.profile;
  if(action==="Preferences")openPreferences();
  else if(action==="Help"){setProfileMenuOpen(false);window.StoryspaceFooterPages?.open?.("help",$("profileButton"));}
  else if(action==="Sign out")signOut();
  else if(action!=="Account")showToast(action+" · Prototype");
  setProfileMenuOpen(false);
}));
$("modalClose").addEventListener("click",closeDetails);$("modalBackdrop").addEventListener("click",e=>{if(e.target===$("modalBackdrop"))closeDetails()});document.addEventListener("keydown",e=>{if(e.key==="Escape"&&!$("modalBackdrop").hidden)closeDetails()});
$("heroMute").addEventListener("click",()=>{state.mute=!state.mute;$("heroMute").textContent=state.mute?"◖":"♪";showToast(state.mute?"Preview muted":"Sound toggle · preview demo")});
let scrollFramePending=false;window.addEventListener("scroll",()=>{if(scrollFramePending)return;scrollFramePending=true;window.requestAnimationFrame(()=>{ $("topbar").classList.toggle("scrolled",window.scrollY>30);scrollFramePending=false})},{passive:true});
// Initial render is performed after personalization state initializes.
// ─────────── Personal discovery engine + optional API integration ───────────
const configuredApiRoot=String(window.STORYSPACE_API_ROOT||document.querySelector('meta[name="storyspace-api-root"]')?.content||"").trim();
const apiConfiguration=window.StoryspaceApiRuntime?.resolve({configured:configuredApiRoot,hostname:location.hostname,protocol:location.protocol,origin:location.origin,native:window.StoryspaceNative?.native===true})||{root:configuredApiRoot||(location.hostname==="localhost"||location.hostname==="127.0.0.1"?"http://localhost:8080/api":location.hostname.endsWith(".github.io")?null:"/api"),configured:!!(configuredApiRoot||location.hostname==="localhost"||location.hostname==="127.0.0.1"||!location.hostname.endsWith(".github.io")),reason:""};
const API_ROOT=apiConfiguration.root;
const nativeApiMisconfigured=window.StoryspaceNative?.native===true&&!apiConfiguration.configured;
const prefDefaults={genres:[],moods:[],languages:["English"],balance:"balanced"};
const readJson=(key,fallback)=>{try{return JSON.parse(storage.get(key))??fallback}catch{return fallback}};
function normalizePreferences(raw){
  const p=raw&&typeof raw==="object"?raw:{};
  const strings=value=>Array.isArray(value)?[...new Set(value.filter(x=>typeof x==="string").map(x=>x.trim()).filter(Boolean))].slice(0,20):[];
  const languages=strings(p.languages);
  return {genres:strings(p.genres),moods:strings(p.moods),languages:languages.length?languages:["English"],balance:["comfort","balanced","explore"].includes(p.balance)?p.balance:"balanced"};
}
function normalizeHistory(raw){
  if(!Array.isArray(raw))return [];
  const merged=new Map();
  raw.filter(x=>x&&typeof x==="object"&&(typeof x.id==="string"||typeof x.id==="number")).slice(0,500).forEach(x=>{
    const key=String(x.id),entry={id:x.id,count:Math.max(1,Math.min(1000,Number(x.count)||1)),kind:String(x.kind||"view").slice(0,24),at:Math.max(0,Number(x.at)||0)};
    const previous=merged.get(key);
    if(!previous)merged.set(key,entry);
    else{previous.count=Math.max(previous.count,entry.count);if(entry.at>=previous.at){previous.at=entry.at;previous.kind=entry.kind}}
  });
  return [...merged.values()].sort((a,b)=>b.at-a.at).slice(0,100);
}
function normalizeActivityLog(raw,legacyHistory=[]){
  const source=Array.isArray(raw)?raw:(Array.isArray(legacyHistory)?legacyHistory.map(item=>({...item,legacy:true})):[]);
  const now=Date.now(),seen=new Set();
  return source.filter(item=>item&&typeof item==="object"&&(typeof item.id==="string"||typeof item.id==="number"))
    .map(item=>{
      const id=String(item.id).trim(),kind=String(item.kind||"details").toLowerCase().replace(/[^a-z0-9-]/g,"").slice(0,24);
      let at=Number(item.at??item.time);
      if(!Number.isFinite(at)||at<=0)return null;
      if(at<1e12)at*=1000;
      if(at>now+5*60*1000)return null;
      return id&&kind?{id:id.slice(0,120),kind,at:Math.floor(at),legacy:!!item.legacy}:null;
    }).filter(item=>{
      if(!item)return false;
      const key=[item.id,item.kind,item.at].join("|");
      if(seen.has(key))return false;
      seen.add(key);return true;
    }).sort((a,b)=>b.at-a.at).slice(0,1000);
}
const personalized={preferences:normalizePreferences(readJson("storyspace.preferences",prefDefaults)),token:storage.get("storyspace.token")||"",account:readJson("storyspace.account",null),history:normalizeHistory(readJson("storyspace.history",[])),activityLog:normalizeActivityLog(readJson("storyspace.activityLog",null),readJson("storyspace.history",[])),serverLibrary:[],serverAvailable:false,apiTitles:[],heroCycle:0};
let backendAvailability=null,backendStatusMessage="";
function publishBackendStatus(available,message){backendAvailability=available===true;backendStatusMessage=String(message||"");personalized.serverAvailable=backendAvailability;document.dispatchEvent(new CustomEvent("storyspace:backend-status",{detail:{configured:!!apiConfiguration.configured,available:backendAvailability,message:backendStatusMessage}}));}
if(!apiConfiguration.configured)publishBackendStatus(false,apiConfiguration.reason||"StorySpace API is not configured.");
/* Local profiles isolate device-side state (not server identities). */
const PROFILE_STORE="storyspace.localProfiles",PROFILE_ACTIVE="storyspace.activeProfile";
const SCREEN_TIME_LIMITS=[0,30,45,60,90,120,180];
function localDayStamp(date=new Date()){
 return [date.getFullYear(),String(date.getMonth()+1).padStart(2,"0"),String(date.getDate()).padStart(2,"0")].join("-");
}
const BREAK_REMINDER_INTERVALS=[0,15,20,30,45,60];
function recentScreenTimeDays(reference=new Date()){return Array.from({length:7},(_,index)=>{const date=new Date(reference.getFullYear(),reference.getMonth(),reference.getDate()-index);return localDayStamp(date)}).reverse()}
function normalizeScreenTime(raw,kidsMode=false){
 const value=raw&&typeof raw==="object"?raw:{},today=localDayStamp(),configured=Number(value.limitMinutes);
 const hasConfigured=value.configured===true&&SCREEN_TIME_LIMITS.includes(configured),limit=hasConfigured?configured:(kidsMode?60:0);
 const seconds=value.day===today?Math.max(0,Math.min(86400,Math.floor(Number(value.seconds)||0))):0;
 const allowedDays=new Set(recentScreenTimeDays());
 const history=Array.isArray(value.history)?value.history.filter(x=>x&&allowedDays.has(x.day)&&x.day!==today&&Number.isFinite(Number(x.seconds))).map(x=>({day:x.day,seconds:Math.max(0,Math.min(86400,Math.floor(Number(x.seconds)||0)))})):[];
 if(value.day&&value.day!==today&&allowedDays.has(value.day)&&Number(value.seconds)>0)history.push({day:value.day,seconds:Math.max(0,Math.min(86400,Math.floor(Number(value.seconds)||0)))});
 const byDay=new Map();history.forEach(x=>byDay.set(x.day,x.seconds));
 return {day:today,seconds,limitMinutes:limit,configured:hasConfigured,history:[...byDay].map(([day,seconds])=>({day,seconds})).sort((x,y)=>x.day.localeCompare(y.day))};
}
function normalizeQuietTime(value){return typeof value==="string"&&/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(value)?value:""}
function quietHoursConfigured(profile=activeLocalProfile){return !!profile?.kidsMode&&!!normalizeQuietTime(profile.quietHoursStart)&&!!normalizeQuietTime(profile.quietHoursEnd)&&profile.quietHoursStart!==profile.quietHoursEnd}
function isWithinQuietHours(profile=activeLocalProfile,now=new Date()){
 if(!quietHoursConfigured(profile))return false;
 const minutes=now.getHours()*60+now.getMinutes(),[sh,sm]=profile.quietHoursStart.split(":").map(Number),[eh,em]=profile.quietHoursEnd.split(":").map(Number),start=sh*60+sm,end=eh*60+em;
 return start<end?minutes>=start&&minutes<end:minutes>=start||minutes<end;
}
function quietHoursResumeLabel(profile=activeLocalProfile){return normalizeQuietTime(profile?.quietHoursEnd)||"the end of quiet hours"}
function profileScreenTime(profile=activeLocalProfile){
 if(!profile)return normalizeScreenTime(null,false);
 const usage=normalizeScreenTime(profile.screenTime,!!profile.kidsMode);
 profile.screenTime=usage;
 return usage;
}
function formatScreenMinutes(seconds){
 const minutes=Math.max(0,Math.floor((Number(seconds)||0)/60));
 const hours=Math.floor(minutes/60),rest=minutes%60;
 return hours?hours+"h "+rest+"m":rest+"m";
}
function screenTimeLimitReached(profile=activeLocalProfile){
 const usage=profileScreenTime(profile);
 return !!profile?.kidsMode&&usage.limitMinutes>0&&usage.seconds>=usage.limitMinutes*60;
}
function weeklyScreenTimeRows(usage=profileScreenTime()){
 const history=new Map((usage.history||[]).map(entry=>[entry.day,entry.seconds]));
 return recentScreenTimeDays().map(day=>({day,seconds:day===usage.day?usage.seconds:(history.get(day)||0)}));
}
function renderScreenTimeDashboard(){
 const usage=profileScreenTime(),summary=$("screenTimeSummary"),bar=$("screenTimeProgress"),fill=$("screenTimeProgressFill"),limit=$("dailyScreenLimit"),hint=$("screenTimeHint");
 const remaining=usage.limitMinutes>0?Math.max(0,usage.limitMinutes*60-usage.seconds):0;
 if(summary)summary.textContent=usage.limitMinutes>0?formatScreenMinutes(usage.seconds)+" used · "+formatScreenMinutes(remaining)+" left":"Today: "+formatScreenMinutes(usage.seconds)+" used · no daily limit";
 if(bar)bar.setAttribute("aria-valuenow",String(usage.limitMinutes>0?Math.min(100,Math.round(usage.seconds/(usage.limitMinutes*60)*100)):0));
 if(fill)fill.style.width=(usage.limitMinutes>0?Math.min(100,usage.seconds/(usage.limitMinutes*60)*100):0)+"%";
 if(limit){limit.value=String(usage.limitMinutes);limit.disabled=!activeLocalProfile?.kidsMode}
 if(hint)hint.textContent=usage.limitMinutes>0?(remaining>0?"Playback pauses automatically when this daily limit is reached.":"Daily limit reached. Playback is locked until the next local day or a parent changes the limit."):"Usage is tracked, but playback is not limited.";
 const days=weeklyScreenTimeRows(usage),weeklyTotal=days.reduce((sum,item)=>sum+item.seconds,0),weeklySummary=$("screenTimeWeekSummary"),weekly=$("screenTimeWeek");
 if(weeklySummary)weeklySummary.textContent=formatScreenMinutes(weeklyTotal)+" watched this week";
 if(weekly){weekly.replaceChildren();days.forEach(entry=>{
  const date=new Date(entry.day+"T12:00:00"),day=document.createElement("div"),track=document.createElement("div"),fillBar=document.createElement("span"),label=document.createElement("small");
  day.className="screen-time-day";track.className="screen-time-day-track";fillBar.className="screen-time-day-fill";
  fillBar.style.height=Math.max(entry.seconds?5:0,Math.min(100,entry.seconds/(usage.limitMinutes>0?usage.limitMinutes*60:3600)*100))+"%";
  track.setAttribute("aria-label",date.toLocaleDateString(undefined,{weekday:"long"})+": "+formatScreenMinutes(entry.seconds));
  track.append(fillBar);label.textContent=date.toLocaleDateString(undefined,{weekday:"short"}).slice(0,2);day.append(track,label);weekly.append(day);
 })}
 const list=$("familyUsageList");
 if(list){list.replaceChildren();localProfiles.forEach(profile=>{
  const record=profileScreenTime(profile),item=document.createElement("div"),name=document.createElement("b"),detail=document.createElement("small");
  const week=weeklyScreenTimeRows(record).reduce((sum,row)=>sum+row.seconds,0);
  item.className="family-usage-item";name.textContent=profile.name+(profile.kidsMode?" · Kids":"");
  detail.textContent=formatScreenMinutes(record.seconds)+" today · "+formatScreenMinutes(week)+" this week"+(record.limitMinutes>0?" / "+record.limitMinutes+" min daily":"");
  item.append(name,detail);list.append(item);
 })}
 const start=$("quietHoursStart"),end=$("quietHoursEnd"),breaks=$("breakReminderMinutes");
 if(start){start.value=normalizeQuietTime(activeLocalProfile?.quietHoursStart);start.disabled=!activeLocalProfile?.kidsMode}
 if(end){end.value=normalizeQuietTime(activeLocalProfile?.quietHoursEnd);end.disabled=!activeLocalProfile?.kidsMode}
 if(breaks){breaks.value=String(activeLocalProfile?.breakReminderMinutes||0);breaks.disabled=!activeLocalProfile?.kidsMode}
}
const profileCleanName=value=>String(value||"").trim().slice(0,32)||"Explorer";
const profileCleanId=value=>String(value||"").slice(0,48);
function exportProfileBackup(){
 persistLocalProfiles();
 const payload={format:"storyspace-profile-backup",version:1,exportedAt:new Date().toISOString(),activeProfileId:activeLocalProfile?.id||null,profiles:localProfiles.map(profile=>({...profile,screenTime:profile.screenTime&&{...profile.screenTime,history:[...(profile.screenTime.history||[])]}}))};
 const blob=new Blob([JSON.stringify(payload,null,2)],{type:"application/json"}),url=URL.createObjectURL(blob),link=document.createElement("a");
 link.href=url;link.download="storyspace-profiles-backup.json";document.body.append(link);link.click();link.remove();window.setTimeout(()=>URL.revokeObjectURL(url),1000);
 showToast("Profile backup downloaded · keep the file private");
}
function importProfileBackup(file){
 if(!file)return;
 if(file.size>1024*1024){showToast("Backup file must be 1 MB or smaller");return}
 const reader=new FileReader();
 reader.onload=()=>{
  try{
   const data=JSON.parse(String(reader.result||""));
   if(data?.format!=="storyspace-profile-backup"||data.version!==1||!Array.isArray(data.profiles)||!data.profiles.length||data.profiles.length>8)throw new Error("Invalid profile backup format");
   if(localProfiles.length+data.profiles.length>8){showToast("Not enough profile slots. Remove a profile before restoring.");return}
   if(!window.confirm("Restore "+data.profiles.length+" profile(s) by adding them to this device? Existing profiles will not be replaced."))return;
   const imported=data.profiles.map(profileSanitize),existingNames=new Set(localProfiles.map(p=>p.name.toLowerCase())),ids=new Set(localProfiles.map(p=>p.id));
   imported.forEach((profile,index)=>{
    const baseName=profile.name;let name=baseName,suffix=2;
    while(existingNames.has(name.toLowerCase())){const tag=" ("+suffix+++")";name=profileCleanName(baseName.slice(0,Math.max(1,32-tag.length))+tag)}
    profile.name=name;existingNames.add(name.toLowerCase());
    const originalId=profile.id;
    if(!profile.id||ids.has(profile.id))profile.id=profileCleanId("restore-"+Date.now()+"-"+index+"-"+Math.floor(Math.random()*100000));
    while(!profile.id||ids.has(profile.id))profile.id=profileCleanId("restore-"+Date.now()+"-"+Math.floor(Math.random()*100000));
    ids.add(profile.id);
    if(profile.id!==originalId){profile.updatedAt=Date.now();profile.screenTime=normalizeScreenTime(profile.screenTime,!!profile.kidsMode)}
   });
   localProfiles.push(...imported);persistLocalProfiles();refreshProfileOptions();
   showToast(imported.length+" profile(s) restored · current profile unchanged");
  }catch(error){showToast(error.message||"Could not restore profile backup")}
 };
 reader.onerror=()=>showToast("Could not read backup file");
 reader.readAsText(file);
}
const PROFILE_AVATARS=["✨","🎬","🌌","🎧","🦊","🐼","🌿","🌙","⭐","🚀","🎨","🧋","🐺","🐱","🐸","🦋","🍄","🪄","💎","🪷","🧿","🌈","🌻","🛰️"];
const PROFILE_THEMES=["nebula","ocean","ember","forest","rose","arctic","midnight","citrus"];
function normalizePersonalFeedback(raw){
 if(!raw||typeof raw!=="object"||Array.isArray(raw))return {};
 return Object.fromEntries(Object.entries(raw).slice(0,1000).flatMap(([key,value])=>{
  if(!key||key.length>180||!value||typeof value!=="object"||Array.isArray(value))return [];
  const rawRating=value.rating===null||value.rating===undefined?null:Number(value.rating);
  const rating=Number.isInteger(rawRating)&&rawRating>=1&&rawRating<=5?rawRating:null;
  const note=String(value.note||"").slice(0,800);
  if(rating===null&&!note)return [];
  return [[key,{rating,note,updatedAt:Math.max(0,Number(value.updatedAt)||0),syncedAt:Math.max(0,Number(value.syncedAt)||0),pending:!!value.pending&&rating!==null,accountEmail:String(value.accountEmail||"").slice(0,190).toLowerCase()}]];
 }));
}
function personalFeedbackKey(title){
 return title?.apiId!==undefined&&title?.apiId!==null
  ?"api:"+String(title.apiId)
  :"local:"+String(title?.id??"");
}
function createLocalProfile(name,id,avatar,theme){return{id:profileCleanId(id||("local-"+Date.now()+"-"+Math.floor(Math.random()*10000))),name:profileCleanName(name),avatar:PROFILE_AVATARS.includes(avatar)?avatar:"✨",theme:PROFILE_THEMES.includes(theme)?theme:"nebula",kidsMode:false,kidsAgeBand:"8-12",kidsCategory:"all",parentPin:null,profileLock:null,quietHoursStart:"",quietHoursEnd:"",breakReminderMinutes:0,watchlist:[],preferences:{genres:[],moods:[],languages:["English"],balance:"balanced"},history:[],activityLog:[],resumePoints:{},savedAt:{},feedback:{}}}
function profileSanitize(raw){const p=raw&&typeof raw==="object"?raw:{};return{id:profileCleanId(p.id),updatedAt:Math.max(0,Number(p.updatedAt)||0),name:profileCleanName(p.name),avatar:PROFILE_AVATARS.includes(p.avatar)?p.avatar:"✨",theme:PROFILE_THEMES.includes(p.theme)?p.theme:"nebula",kidsMode:!!p.kidsMode,kidsAgeBand:Object.prototype.hasOwnProperty.call(KIDS_AGE_RATINGS,p.kidsAgeBand)?p.kidsAgeBand:"8-12",kidsCategory:KIDS_CATEGORIES.includes(p.kidsCategory)?p.kidsCategory:"all",parentPin:p.parentPin&&/^[a-f0-9]{32}$/i.test(p.parentPin.salt||"")&&/^[a-f0-9]{64}$/i.test(p.parentPin.hash||"")?{salt:p.parentPin.salt.toLowerCase(),hash:p.parentPin.hash.toLowerCase(),iterations:Math.max(100000,Math.min(250000,Number(p.parentPin.iterations)||PARENT_PIN_ITERATIONS))}:null,profileLock:p.profileLock&&/^[a-f0-9]{32}$/i.test(p.profileLock.salt||"")&&/^[a-f0-9]{64}$/i.test(p.profileLock.hash||"")?{salt:p.profileLock.salt.toLowerCase(),hash:p.profileLock.hash.toLowerCase(),iterations:Math.max(100000,Math.min(250000,Number(p.profileLock.iterations)||120000))}:null,screenTime:normalizeScreenTime(p.screenTime,!!p.kidsMode),quietHoursStart:normalizeQuietTime(p.quietHoursStart),quietHoursEnd:normalizeQuietTime(p.quietHoursEnd),breakReminderMinutes:BREAK_REMINDER_INTERVALS.includes(Number(p.breakReminderMinutes))?Number(p.breakReminderMinutes):(p.kidsMode?30:0),watchlist:Array.isArray(p.watchlist)?p.watchlist.filter(v=>typeof v==="number"||typeof v==="string").slice(0,500):[],preferences:normalizePreferences(p.preferences),history:normalizeHistory(p.history),activityLog:normalizeActivityLog(p.activityLog,p.history),resumePoints:normalizeResumePoints(p.resumePoints),savedAt:p.savedAt&&typeof p.savedAt==="object"?p.savedAt:{},feedback:normalizePersonalFeedback(p.feedback)}}
let localProfiles=(()=>{const stored=readJson(PROFILE_STORE,null);if(Array.isArray(stored)&&stored.length)return stored.slice(0,8).map(profileSanitize).filter(p=>p.id);return[createLocalProfile("Explorer","local-default")]})();
let activeProfileId=storage.get(PROFILE_ACTIVE)||localProfiles[0].id;
let activeLocalProfile=localProfiles.find(p=>p.id===activeProfileId)||localProfiles[0];
let personalFeedback=normalizePersonalFeedback(activeLocalProfile?.feedback);
function profileCapture(p=activeLocalProfile){if(!p)return;p.watchlist=[...state.list].slice(0,500);p.preferences=normalizePreferences(personalized.preferences);p.history=normalizeHistory(personalized.history);p.activityLog=normalizeActivityLog(personalized.activityLog);p.resumePoints=normalizeResumePoints(resumePoints);p.savedAt={...savedAt};p.feedback=normalizePersonalFeedback(personalFeedback)}
function persistLocalProfiles(){if(!activeLocalProfile||!Array.isArray(localProfiles))return;profileCapture();activeLocalProfile.updatedAt=Math.max(Date.now(),(Number(activeLocalProfile.updatedAt)||0)+1);storage.set(PROFILE_STORE,JSON.stringify(localProfiles.slice(0,8)));storage.set(PROFILE_ACTIVE,activeLocalProfile.id);document.dispatchEvent(new CustomEvent("storyspace:profile-data-updated",{detail:{profileId:activeLocalProfile.id}}))}
function applyLocalProfile(p){activeLocalProfile=p;activeProfileId=p.id;personalFeedback=normalizePersonalFeedback(p.feedback);document.documentElement.dataset.profileTheme=PROFILE_THEMES.includes(p.theme)?p.theme:"nebula";profileScreenTime(p);state.list=new Set(p.watchlist);personalized.preferences=normalizePreferences(p.preferences);personalized.history=normalizeHistory(p.history);personalized.activityLog=normalizeActivityLog(p.activityLog,p.history);document.dispatchEvent(new CustomEvent("storyspace:profile-updated",{detail:{profileId:p.id}}));Object.keys(resumePoints).forEach(k=>delete resumePoints[k]);Object.assign(resumePoints,normalizeResumePoints(p.resumePoints));Object.keys(savedAt).forEach(k=>delete savedAt[k]);Object.assign(savedAt,p.savedAt||{});movies.forEach(m=>{m.progress=defaultProgress[String(m.id)]||0;delete m.resumePoint});movies.forEach(applyResumePoint);storage.set("storyspace.myUniverse",JSON.stringify([...state.list]));storage.set("storyspace.preferences",JSON.stringify(personalized.preferences));storage.set("storyspace.history",JSON.stringify(personalized.history));storage.set("storyspace.activityLog",JSON.stringify(personalized.activityLog));storage.set("storyspace.resumePoints",JSON.stringify(resumePoints));storage.set("storyspace.savedAt",JSON.stringify(savedAt));updateAccountUI();renderHome();setHero(chooseHero())}
window.addEventListener("storage",event=>{
 if(event.key!==PROFILE_STORE||!event.newValue)return;
 let incoming;try{incoming=JSON.parse(event.newValue)}catch{return}
 if(!Array.isArray(incoming))return;
 const next=incoming.slice(0,8).map(profileSanitize).filter(profile=>profile.id);
 const previousActive=localProfiles.find(profile=>profile.id===activeProfileId);
 // Merge concurrent edits by per-profile timestamp so an older tab snapshot
 // cannot roll back a profile that this tab has already saved more recently.
 const merged=next.map(remote=>{
  const local=localProfiles.find(profile=>profile.id===remote.id);
  return local&&(Number(local.updatedAt)||0)>(Number(remote.updatedAt)||0)?local:remote;
 });
 const activeRemote=merged.find(profile=>profile.id===activeProfileId);
 const activeChanged=!!activeRemote&&(Number(activeRemote.updatedAt)||0)>(Number(previousActive?.updatedAt)||0);
 const activeRemoved=!activeRemote;
 localProfiles=merged;
 if(activeRemoved){
  const fallback=localProfiles[0];
  if(!fallback)return;
  activeLocalProfile=fallback;activeProfileId=fallback.id;
  applyLocalProfile(fallback);refreshProfileOptions();
  // Persist the fallback selection so reloads and other tabs agree on the active profile.
  persistLocalProfiles();
  showToast("Active profile was removed in another tab · switched to "+fallback.name);
  return;
 }
 if(activeChanged){
  activeLocalProfile=activeRemote;
  applyLocalProfile(activeRemote);
  refreshProfileOptions();
  showToast("Profile and watchlist synced from another tab");
 }else refreshProfileOptions();
 // Share the merged snapshot so a stale writer does not keep reintroducing
 // older profile data in other open tabs. No timestamp is changed here.
 const mergedSnapshot=JSON.stringify(localProfiles.slice(0,8));
 if(mergedSnapshot!==event.newValue)storage.set(PROFILE_STORE,mergedSnapshot);
});
async function switchLocalProfile(id){const target=localProfiles.find(p=>p.id===id);if(!target||target===activeLocalProfile)return;if(activeLocalProfile.parentPin&&!(await verifyParentPin())){refreshProfileOptions();return}if(target.profileLock&&!(await verifyProfileAccess(target))){refreshProfileOptions();return}document.documentElement.classList.add("profile-switching");persistLocalProfiles();applyLocalProfile(target);showView(state.view);refreshProfileOptions();closeProfileManager();showToast("Switched to "+target.name);window.setTimeout(()=>document.documentElement.classList.remove("profile-switching"),520)}
function refreshProfileOptions(){const select=$("profileSelect");if(!select)return;renderScreenTimeDashboard();renderProfilePrivacy();select.replaceChildren(...localProfiles.map(p=>{const o=document.createElement("option");o.value=p.id;o.textContent=p.name+(p.kidsMode?" · Kids":"")+(p.profileLock?" · Locked":"");return o}));select.value=activeLocalProfile?.id||localProfiles[0]?.id||"";const avatarChoice=$("profileAvatarChoice");if(avatarChoice)avatarChoice.value=PROFILE_AVATARS.includes(activeLocalProfile?.avatar)?activeLocalProfile.avatar:"✨";const themeChoice=$("profileThemeChoice");if(themeChoice)themeChoice.value=PROFILE_THEMES.includes(activeLocalProfile?.theme)?activeLocalProfile.theme:"nebula";const rename=$("renameProfile");if(rename)rename.disabled=!activeLocalProfile;const del=$("deleteProfile");if(del)del.disabled=localProfiles.length<=1;const toggle=$("kidsModeToggle");if(toggle){toggle.checked=!!activeLocalProfile?.kidsMode;toggle.setAttribute("aria-checked",String(toggle.checked))}const age=$("kidsAgeBand");if(age){age.value=activeLocalProfile?.kidsAgeBand||"8-12";age.disabled=!activeLocalProfile?.kidsMode}const setPin=$("setParentPin"),removePin=$("removeParentPin");if(setPin)setPin.textContent=activeLocalProfile?.parentPin?"Change parent PIN":"Set parent PIN";if(removePin)removePin.disabled=!activeLocalProfile?.parentPin;const setLock=$("setProfileLock"),removeLock=$("removeProfileLock");if(setLock)setLock.textContent=activeLocalProfile?.profileLock?"Change profile PIN":"Set profile access PIN";if(removeLock)removeLock.disabled=!activeLocalProfile?.profileLock;const start=$("quietHoursStart"),end=$("quietHoursEnd"),breaks=$("breakReminderMinutes");if(start){start.value=normalizeQuietTime(activeLocalProfile?.quietHoursStart);start.disabled=!activeLocalProfile?.kidsMode}if(end){end.value=normalizeQuietTime(activeLocalProfile?.quietHoursEnd);end.disabled=!activeLocalProfile?.kidsMode}if(breaks){breaks.value=String(activeLocalProfile?.breakReminderMinutes||0);breaks.disabled=!activeLocalProfile?.kidsMode}}
function renderProfilePrivacy(){
 const summary=$("profileActivitySummary"),clearHistory=$("clearWatchHistory"),clearList=$("clearMyUniverse");
 if(!summary||!activeLocalProfile)return;
 const history=Array.isArray(activeLocalProfile.history)?activeLocalProfile.history.length:0;
 const activityCount=Array.isArray(activeLocalProfile.activityLog)?activeLocalProfile.activityLog.length:0;
 const watchlist=Array.isArray(activeLocalProfile.watchlist)?activeLocalProfile.watchlist.length:0;
 const resume=Object.keys(activeLocalProfile.resumePoints||{}).length;
 const snapshot=JSON.stringify({watchlist:activeLocalProfile.watchlist||[],history:activeLocalProfile.history||[],activityLog:activeLocalProfile.activityLog||[],resumePoints:activeLocalProfile.resumePoints||{},preferences:activeLocalProfile.preferences||{}});
 const bytes=new TextEncoder().encode(snapshot).length;
 const size=bytes<1024?bytes+" B":(bytes/1024).toFixed(1)+" KB";
 summary.textContent=history+" history · "+activityCount+" events · "+watchlist+" saved · "+resume+" resume · "+size+" local data";
 if(clearHistory)clearHistory.disabled=history===0&&activityCount===0;
 if(clearList)clearList.disabled=watchlist===0;
}
async function clearProfileWatchHistory(){
 if(!activeLocalProfile)return;
 if(!personalized.history.length&&!personalized.activityLog.length){showToast("This profile has no watch history");renderProfilePrivacy();return}
 if(activeLocalProfile.parentPin&&!(await verifyParentPin()))return;
 if(!window.confirm("Clear watch history for "+activeLocalProfile.name+"? This cannot be undone."))return;
 personalized.history=[];personalized.activityLog=[];activeLocalProfile.history=[];activeLocalProfile.activityLog=[];
 storage.set("storyspace.history","[]");storage.set("storyspace.activityLog","[]");
 persistLocalProfiles();renderHome();setHero(chooseHero());showView(state.view);renderProfilePrivacy();
 showToast("Watch history cleared for this profile");
}
async function clearProfileMyUniverse(){
 if(!activeLocalProfile)return;
 if(!state.list.size){showToast("My Universe is already empty");renderProfilePrivacy();return}
 if(activeLocalProfile.parentPin&&!(await verifyParentPin()))return;
 if(!window.confirm("Remove every saved title from "+activeLocalProfile.name+"'s My Universe? This cannot be undone."))return;
 state.list.clear();activeLocalProfile.watchlist=[];
 storage.set("storyspace.myUniverse","[]");persistList();persistLocalProfiles();
 renderHome();showView(state.view);renderProfilePrivacy();showToast("My Universe cleared for this profile");
}
function openProfileManager(){refreshProfileOptions();renderScreenTimeDashboard();$("profilesBackdrop").hidden=false;document.body.style.overflow="hidden";$("newProfileName").focus()}
function closeProfileManager(){if($("profilesBackdrop").hidden)return;$("profilesBackdrop").hidden=true;document.body.style.overflow=""}
function initializeLocalProfiles(){if(!storage.get(PROFILE_STORE)){const starter=localProfiles[0];starter.watchlist=[...state.list];starter.preferences=normalizePreferences(personalized.preferences);starter.history=normalizeHistory(personalized.history);starter.activityLog=normalizeActivityLog(personalized.activityLog,personalized.history);starter.resumePoints=normalizeResumePoints(resumePoints);starter.savedAt={...savedAt};localProfiles=[starter];activeLocalProfile=starter;activeProfileId=starter.id}activeLocalProfile=localProfiles.find(p=>p.id===activeProfileId)||localProfiles[0];applyLocalProfile(activeLocalProfile);persistLocalProfiles()}
initializeLocalProfiles();

function savePrefs(){storage.set("storyspace.preferences",JSON.stringify(personalized.preferences));persistLocalProfiles()}
function titleTokens(s){return String(s||"").split(/[,|]/).map(x=>x.trim().toLowerCase()).filter(Boolean)}
function currentDaypart(){const hour=new Date().getHours();if(hour>=5&&hour<11)return{label:"morning",moods:["Hopeful","Curious","Feel-good"]};if(hour>=11&&hour<17)return{label:"daytime",moods:["Adventure","Bold","Curious"]};if(hour>=17&&hour<22)return{label:"evening",moods:["Comforting","Emotional","Soft"]};return{label:"late-night",moods:["Tense","Mystery","Sci-Fi"]}}
function scoreTitle(m){
  const p=personalized.preferences||{},history=Array.isArray(personalized.history)?personalized.history:[];
  let score=(Number(m.score||m.communityScore)||7)*.45;
  const personalRating=personalFeedback?.[personalFeedbackKey(m)]?.rating;
  if(Number.isInteger(personalRating)&&personalRating>=1&&personalRating<=5)score+=(personalRating-3)*.8;
  const gs=titleTokens(m.genre||m.genres),ms=titleTokens(m.moods);
  p.genres.forEach(g=>{if(gs.includes(String(g).toLowerCase()))score+=4});
  p.moods.forEach(x=>{if(ms.includes(String(x).toLowerCase()))score+=3.2});
  p.languages.forEach(l=>{if(String(m.language||"English").toLowerCase().includes(String(l).toLowerCase()))score+=1.5});
  currentDaypart().moods.forEach(x=>{if(ms.includes(x.toLowerCase()))score+=.65});
  const h=history.find(x=>String(x.id)===String(m.id)||String(x.id)===String(m.apiId||""));
  if(h)score+=Math.min(2.8,Math.max(1,Number(h.count)||1)*.35);
  let genreAffinity=0;
  history.slice(0,500).forEach(entry=>{
    const watched=movies.find(item=>String(item.id)===String(entry.id)||String(item.apiId||"")===String(entry.id));
    if(!watched)return;
    const overlap=gs.filter(g=>titleTokens(watched.genre||watched.genres).includes(g)).length;
    if(!overlap)return;
    const ageDays=Math.max(0,(Date.now()-(Number(entry.at||entry.updatedAt)||Date.now()))/86400000);
    const recency=Math.max(.25,1-ageDays/120);
    const completion=Math.max(0,Math.min(100,Number(watched.progress)||0))>=95 ? 0.35 : 1;
    genreAffinity+=Math.min(1.8,overlap*.55)*recency*completion*Math.min(2,Math.max(1,Number(entry.count)||1)*.5);
  });
  score+=Math.min(3.6,genreAffinity);
  const progress=Math.max(0,Math.min(100,Number(m.progress)||0));
  if(progress>=95)score-=2.2;else if(progress>0)score+=Math.min(1.4,progress/60);
  if(m.original)score+=.35;
  if(p.balance==="comfort"&&h)score+=2;
  if(p.balance==="explore"&&!h)score+=2.3;
  const day=Math.floor(Date.now()/86400000);
  score+=((Number(m.id)||String(m.id).split("").reduce((a,c)=>a+c.charCodeAt(0),0)+day)%11)/50;
  return score;
}
function ranked(items=movies.filter(m=>!m.demo)){return [...items].sort((a,b)=>scoreTitle(b)-scoreTitle(a))}
function weeklyTrending(items=movies.filter(m=>!m.demo)){
 const cutoff=Date.now()-7*86400000,counts=new Map();
 (personalized.activityLog||[]).forEach(event=>{
  if(!event||Number(event.at)<cutoff||!["play","details"].includes(String(event.kind)))return;
  const key=String(event.id),weight=event.kind==="play"?3:1;
  counts.set(key,(counts.get(key)||0)+weight);
 });
 return [...items].sort((a,b)=>{
  const aId=String(a.apiId??a.id),bId=String(b.apiId??b.id);
  return (counts.get(bId)||0)-(counts.get(aId)||0)||scoreTitle(b)-scoreTitle(a);
 });
}
function recordActivityEvent(m,kind){const id=m?.apiId??m?.id;if(id===undefined||id===null)return;personalized.activityLog=normalizeActivityLog([{id,kind,at:Date.now()},...(personalized.activityLog||[])]);storage.set("storyspace.activityLog",JSON.stringify(personalized.activityLog))}
function recordInterest(m,kind){let entry=personalized.history.find(x=>String(x.id)===String(m.id));if(entry){entry.count++;entry.kind=kind;entry.at=Date.now()}else personalized.history.unshift({id:m.id,count:1,kind,at:Date.now()});personalized.history=personalized.history.slice(0,100);recordActivityEvent(m,kind);storage.set("storyspace.history",JSON.stringify(personalized.history));persistLocalProfiles();refreshProfileWelcome()}
const baseRenderHome=renderHome;
function renderHome(){const ordered=ranked(movies.filter(m=>!m.demo));const cont=movies.filter(m=>m.progress>0);$("continueSection").hidden=cont.length===0;renderRow("continueRow",cont);const watchlist=movies.filter(m=>state.list.has(m.id)&&!m.demo);$("watchlistSection").hidden=watchlist.length===0;renderRow("watchlistRow",watchlist);const eligible=movies.filter(m=>!m.demo&&kidsSafe(m));
const setShelf=(sectionId,rowId,items)=>{renderRow(rowId,items);const section=$(sectionId);if(section)section.hidden=items.length===0};
const rankRow=(rowId,items)=>{const row=$(rowId);if(!row)return;const fragment=document.createDocumentFragment();items.forEach((movie,index)=>{const node=card(movie);node.classList.add("ss-ranked-card");const rank=document.createElement("span");rank.className="ss-top-rank";rank.setAttribute("aria-label","Rank "+(index+1));rank.textContent=String(index+1);node.append(rank);fragment.append(node)});row.replaceChildren(fragment)};
setShelf("trendingSection","trendingRow",weeklyTrending(eligible).slice(0,12));
const fresh=[...eligible].sort((a,b)=>{const dateA=Date.parse(a.catalogueAddedAt||a.addedAt||a.createdAt||a.createdOn||"")||0,dateB=Date.parse(b.catalogueAddedAt||b.addedAt||b.createdAt||b.createdOn||"")||0;return dateB-dateA||Number(b.year||b.releaseYear||0)-Number(a.year||a.releaseYear||0)}).slice(0,12);
setShelf("freshSection","freshRow",fresh);
setShelf("popularFilmsSection","popularFilmsRow",ranked(eligible.filter(m=>m.type==="movie")).slice(0,10));
setShelf("popularSeriesSection","popularSeriesRow",ranked(eligible.filter(m=>m.type==="series")).slice(0,10));
setShelf("originalsSection","originalsRow",ranked(eligible.filter(m=>m.original)).slice(0,10));
rankRow("topRow",ordered.filter(kidsSafe).slice(0,10));

const rated=movies.filter(m=>!m.demo&&Number(m.score||m.communityScore)>0).sort((a,b)=>Number(b.score||b.communityScore)-Number(a.score||a.communityScore)).slice(0,10);
renderRow("topRatedRow",rated);$("topRatedSection").hidden=rated.length===0;
const upcoming=movies.filter(m=>{if(m.demo)return false;const raw=m.releaseDate||m.premiereDate||m.airDate||m.nextAirDate;if(!raw)return false;const date=new Date(raw);return Number.isFinite(date.getTime())&&date.getTime()>Date.now()}).sort((a,b)=>new Date(a.releaseDate||a.premiereDate||a.airDate||a.nextAirDate)-new Date(b.releaseDate||b.premiereDate||b.airDate||b.nextAirDate)).slice(0,12);
renderRow("upcomingRow",upcoming);$("upcomingSection").hidden=upcoming.length===0;
const fourK=movies.filter(m=>!m.demo&&/\\b(4k|uhd|2160p?)\\b/i.test([m.quality,m.resolution,m.videoQuality,m.maxResolution].filter(Boolean).join(" "))).slice(0,12);
renderRow("quality4kRow",fourK);$("quality4kSection").hidden=fourK.length===0;
const platformHost=$("platformCollectionsRows");if(platformHost){platformHost.replaceChildren();const groups=new Map();movies.filter(m=>!m.demo).forEach(m=>{const label=String(m.network||m.studio||m.platform||"").trim();if(!label||label.length>42)return;if(!groups.has(label))groups.set(label,[]);groups.get(label).push(m)});const collections=[...groups].filter(([,items])=>items.length>=3).sort((a,b)=>b[1].length-a[1].length||a[0].localeCompare(b[0])).slice(0,6);collections.forEach(([label,items],index)=>{const shelf=document.createElement("section");shelf.className="ss-platform-shelf";const heading=document.createElement("div");heading.className="ss-platform-shelf-heading section-heading";const title=document.createElement("h2");title.textContent=label;const count=document.createElement("span");count.textContent=items.length+" titles";heading.append(title,count);const row=document.createElement("div");row.className="movie-row";row.id="ssPlatformRow"+index;shelf.append(heading,row);platformHost.append(shelf);renderRow(row.id,ranked(items).slice(0,10))});$("platformCollectionsSection").hidden=collections.length===0}
const ug=$("universeGenre"),us=$("universeSort"),statusControl=$("universeStatusFilter"),status=statusControl?.value||"all";const savedMovies=movies.filter(m=>state.list.has(m.id));if(ug){const genres=[...new Set(savedMovies.flatMap(m=>titleTokens(m.genre||m.genres)))].filter(Boolean).sort(),prev=ug.value;ug.replaceChildren(...[["all","All genres"],...genres.map(g=>[g,g])].map(([v,l])=>{const o=document.createElement("option");o.value=v;o.textContent=l;return o}));ug.value=genres.includes(prev)?prev:"all"}const search=($("universeSearch")?.value||"").trim().toLocaleLowerCase();let universeItems=savedMovies.filter(m=>{
const progress=Math.max(0,Math.min(100,Number(m.progress)||0));
const fallback=status==="continue"?progress>0&&progress<95:status==="unstarted"?progress===0:status==="finished"?progress>=95:true;
const statusMatches=status==="all"||(window.StoryspaceUniverseStatusFilter?.matches(m,status)??fallback);
return statusMatches&&(window.StoryspaceUniverseTimeline?.matches(m)??true)&&(window.StoryspaceStoryCompanion?.matchesActiveTag(m)??true)&&(!ug||ug.value==="all"||titleTokens(m.genre||m.genres).includes(ug.value))&&(!search||[m.title,m.name,m.description,m.cast,m.genre,m.genres,m.year,m.releaseYear].flatMap(v=>Array.isArray(v)?v:[v]).filter(Boolean).join(" ").toLocaleLowerCase().includes(search))
});const order=us?.value||"saved";if(order==="title")universeItems.sort((a,b)=>String(a.title||a.name).localeCompare(String(b.title||b.name)));else if(order==="rating")universeItems.sort((a,b)=>Number(b.score||b.communityScore)-Number(a.score||a.communityScore));else if(order==="year")universeItems.sort((a,b)=>Number(b.year||b.releaseYear)-Number(a.year||a.releaseYear));else if(order==="oldest")universeItems.sort((a,b)=>Number(savedAt[String(a.id)]||0)-Number(savedAt[String(b.id)]||0));else universeItems.sort((a,b)=>Number(savedAt[String(b.id)]||0)-Number(savedAt[String(a.id)]||0));universeVisibleItems=universeItems.slice();renderRow("mylistRow",universeItems);syncUniverseLayout();syncUniverseBulkControls(universeItems);syncUniverseCollectionAssignment();
document.dispatchEvent(new CustomEvent("storyspace:universe-rendered",{detail:{saved:savedMovies,visible:universeItems,status}}));const uc=$("universeCount");if(uc)uc.textContent=search||ug?.value!=="all"||status!=="all"||window.StoryspaceStoryCompanion?.activeTag?.()!=="all"?universeItems.length+" of "+savedMovies.length+" saved":universeItems.length+" saved";const clear=$("universeSearchClear");if(clear)clear.hidden=!search;const empty=$("universeEmptyState");if(empty){empty.hidden=universeItems.length>0;empty.textContent=savedMovies.length===0?"Save stories from their details to start building your universe.":search?"No saved titles match “"+$("universeSearch").value.trim()+"”. Try another search or clear it.":status==="continue"?"No stories are in progress right now.":status==="unstarted"?"Every saved story has some watch progress.":status==="finished"?"No completed stories yet.":ug?.value!=="all"?"No saved titles in this genre yet. Choose another genre.":"No titles to show right now.";} $("mylistSection").hidden=state.view==="home"&&state.list.size===0;const s=document.getElementById("personalSection");if(s){renderRow("personalRow",ordered.filter(m=>!cont.includes(m)).slice(0,8));s.hidden=false;const h=document.getElementById("personalHeading");h.textContent=personalized.preferences.genres.length? "Picked around "+personalized.preferences.genres.slice(0,2).join(" & "):"Your evolving picks";const note=document.getElementById("personalNote");note.textContent=(personalized.preferences.moods.length?"Mood signals: "+personalized.preferences.moods.slice(0,3).join(", "):"Based on what you explore, save, and choose.")+" · "+currentDaypart().label+" mix";const welcome=$("welcomeLine").querySelector("span");if(welcome)welcome.textContent="Good "+currentDaypart().label+" — stories for your state of mind."}renderKidsHub()}
window.StoryspaceUniverseBridge=Object.freeze({
 profileId:()=>String(activeLocalProfile?.id||"guest"),
 refresh:()=>renderHome(),
 getVisible:()=>universeVisibleItems.slice(),
 getSaved:()=>movies.filter(movie=>state.list.has(movie.id)).slice(),
 getSelected:()=>[...universeSelection],
 setMode(enabled){universeSelectMode=!!enabled;if(!universeSelectMode)universeSelection.clear();renderHome()},
 setSelection(ids,append=false){
  if(!append)universeSelection.clear();
  (Array.isArray(ids)?ids:[]).forEach(id=>{if(state.list.has(id))universeSelection.add(id)});
  universeSelectMode=true;renderHome();
 },
 selectVisible(predicate){
  universeSelectMode=true;
  universeVisibleItems.filter(movie=>typeof predicate!=="function"||predicate(movie)).forEach(movie=>universeSelection.add(movie.id));
  renderHome();
 }
});
function setHero(m){if(!m)return;const title=String(m.title||m.name||"Explore a new story").toUpperCase();const titleEl=$("heroTitle");titleEl.replaceChildren();title.split(/\s+/).forEach((word,index)=>{if(index)titleEl.append(document.createElement("br"));titleEl.append(document.createTextNode(word))});$("heroDescription").textContent=m.description||m.synopsis||"";const image=m.demo?(safeMediaUrl(m.backdrop)||safeMediaUrl(m.poster)):catalogueArtwork(m,true);$("heroArt").style.backgroundImage=image?`url("${image}")`:"";const meta=$("hero").querySelector(".hero-meta");meta.replaceChildren();const addMeta=(text,className="")=>{const span=document.createElement("span");span.className=className;span.textContent=String(text??"");meta.append(span)};addMeta("FOR YOU","top10");addMeta(m.year||m.releaseYear||"");addMeta(m.rating||m.ageRating,"maturity");addMeta(m.duration||m.format||"");const quality=String(m.quality||m.resolution||m.videoQuality||m.maxResolution||"");if(quality)addMeta(quality,"quality");$("heroPlay").onclick=()=>playMovie(m);$("heroInfo").onclick=()=>openDetails(m);const score=document.querySelector(".hero-rating b");if(score)score.textContent=Number(m.score||m.communityScore||8.5).toFixed(1);const genre=document.querySelector(".hero-rating small");if(genre)genre.textContent=" / "+String(m.genre||m.genres?.[0]||"Story");}
function chooseHero(){const available=visibleCatalog(movies.filter(m=>!m.demo));const pool=ranked(available).filter(m=>!personalized.history.slice(0,8).some(h=>String(h.id)===String(m.id)));return pool[personalized.heroCycle%Math.max(1,pool.length)]||available[0]||null}
function nextHero(){personalized.heroCycle++;setHero(chooseHero());const p=document.querySelector(".hero-progress span");if(p){p.style.width=(25+(personalized.heroCycle%4)*18)+"%"}}
function previousHero(){personalized.heroCycle=Math.max(0,personalized.heroCycle-1);setHero(chooseHero());const p=document.querySelector(".hero-progress span");if(p)p.style.width=(25+(personalized.heroCycle%4)*18)+"%"}
document.getElementById("heroPrevious")?.addEventListener("click",previousHero);
document.getElementById("heroNext")?.addEventListener("click",nextHero);
function openPreferences(){const back=$("preferencesBackdrop");if(!back)return;const guide=$("firstRunGuide");if(guide)guide.hidden=true;drawPreferences();back.hidden=false;document.body.style.overflow="hidden"}
function closePreferences(){const back=$("preferencesBackdrop");if(!back||back.hidden)return;back.hidden=true;document.body.style.overflow="";storage.set("storyspace.onboarded","1");const guide=$("firstRunGuide");if(guide)guide.hidden=true}
const genreOptions=["Sci-Fi","Adventure","Drama","Thriller","Romance","Family","Mystery","Action","Comedy","Documentary","Fantasy","Crime","Music","Horror"];
const moodOptions=["Curious","Comforting","Hopeful","Tense","Reflective","Feel-good","Wonder","Emotional","Nature","Soft","Bold","Funny"];
const languageOptions=["English","Bangla","Hindi","Korean","Japanese","Arabic","Spanish"];
function chips(containerId,options,selected){const c=$(containerId);c.innerHTML="";options.forEach(v=>{const b=document.createElement("button");b.className="choice-chip"+(selected.includes(v)?" selected":"");b.type="button";b.textContent=v;b.setAttribute("aria-pressed",selected.includes(v));b.onclick=()=>{const arr=selected.includes(v)?selected.filter(x=>x!==v):selected.concat(v);selected.splice(0,selected.length,...arr);drawPreferences()};c.append(b)})}
function drawPreferences(){const p=personalized.preferences;chips("genreChoices",genreOptions,p.genres);chips("moodChoices",moodOptions,p.moods);chips("languageChoices",languageOptions,p.languages);document.querySelectorAll(".balance-choice").forEach(b=>b.classList.toggle("active",b.dataset.balance===p.balance))}
function resetPreferences(){personalized.preferences={...prefDefaults,genres:[],moods:[],languages:["English"]};drawPreferences()}
function savePreferences(){savePrefs();refreshProfileWelcome();document.dispatchEvent(new CustomEvent("storyspace:interest-updated",{detail:{preferences:personalized.preferences}}));closePreferences();renderHome();setHero(chooseHero());if(personalized.account&&personalized.token){api("/profile/preferences",{method:"PUT",body:{displayName:personalized.account.displayName,genres:personalized.preferences.genres,moods:personalized.preferences.moods,languages:personalized.preferences.languages}}).catch(e=>showToast("Saved locally · sync unavailable"));}showToast("Your discovery feed has been tuned");}
async function api(path,options={}){
  if(nativeApiMisconfigured)throw new Error("Sign-in is not enabled in this app build yet. Configure the Storyspace HTTPS API endpoint and rebuild the app.");
  if(!API_ROOT){const error=new Error(apiConfiguration.reason||"The StorySpace API is not configured for this website.");publishBackendStatus(false,error.message);throw error;}
  const controller=typeof AbortController==="function"?new AbortController():null;
  let timeout=0;
  const headers={"Content-Type":"application/json",...(personalized.token?{Authorization:"Bearer "+personalized.token}:{})};
  try{
    const request=fetch(API_ROOT+path,{...options,headers,...(options.body?{body:JSON.stringify(options.body)}:{}),...(controller?{signal:controller.signal}:{})});
    const res=controller?await new Promise((resolve,reject)=>{timeout=setTimeout(()=>{controller.abort();reject(new Error("Request timed out. Check your connection and try again."))},15000);request.then(resolve,reject)}):await Promise.race([request,new Promise((_,reject)=>{timeout=setTimeout(()=>reject(new Error("Request timed out. Check your connection and try again.")),15000)})]);
    publishBackendStatus(true,"StorySpace cloud service connected.");
    if(res.status===204)return null;
    const raw=await res.text();let data=null;
    if(raw){try{data=JSON.parse(raw)}catch{data=raw}}
    if(!res.ok){
      const message=typeof data==="object"&&data?(data.error||data.message):null;
      const error=new Error(message||"API request failed ("+res.status+")");error.status=res.status;throw error;
    }
    return data;
  }catch(error){
    if(error.name==="AbortError"){publishBackendStatus(false,"StorySpace API request timed out.");throw new Error("Request timed out. Check your connection and try again.");}
    if(error instanceof TypeError){publishBackendStatus(false,"Unable to reach the StorySpace API. Check the service URL or server.");throw new Error("Unable to reach the Storyspace API. Check your connection or API server.");}
    if(Number(error.status)>=500)publishBackendStatus(false,error.message);
    throw error;
  }finally{if(timeout)clearTimeout(timeout)}
}
window.StoryspaceBackendBridge=Object.freeze({configured:()=>!!apiConfiguration.configured,available:()=>backendAvailability,message:()=>backendStatusMessage,root:()=>API_ROOT,check:async()=>{await api("/health");return true;}});
function apiTitle(t){return applyResumePoint({id:t.id,title:t.name,description:t.synopsis,genre:(Array.isArray(t.genres)?t.genres:[t.genres]).filter(Boolean).join(", "),genres:Array.isArray(t.genres)?t.genres:[t.genres].filter(Boolean),moods:(Array.isArray(t.moods)?t.moods:[t.moods]).filter(Boolean).join(", "),language:t.language,year:t.releaseYear,rating:t.ageRating,format:t.format,score:t.score,poster:t.posterUrl,backdrop:t.backdropUrl,original:t.original,featured:t.featured,type:String(t.format||"").toLowerCase()==="series"?"series":"movie",progress:0,apiId:t.id,serverSlug:t.slug})}
async function loadServerCatalog(){try{const data=await api("/catalog");if(Array.isArray(data)){personalized.serverAvailable=true;const mapped=data.map(apiTitle);personalized.apiTitles=mapped;const existing=new Map(movies.map(m=>[String(m.title||m.name||"").trim().toLocaleLowerCase(),m]));mapped.forEach(serverTitle=>{const key=String(serverTitle.title||"").trim().toLocaleLowerCase(),local=existing.get(key);if(local){const localId=local.id,localProgress=local.progress;Object.assign(local,serverTitle,{id:localId,apiId:serverTitle.apiId,poster:serverTitle.poster||local.poster,backdrop:serverTitle.backdrop||local.backdrop,progress:Math.max(Number(localProgress)||0,Number(serverTitle.progress)||0),demo:false});}else{movies.push(serverTitle);existing.set(key,serverTitle)}});document.dispatchEvent(new CustomEvent("storyspace:catalog-updated"));}}catch{personalized.serverAvailable=false}}
const LIBRARY_OPS_PREFIX="storyspace.libraryOps.v1:";
function libraryOpsKey(){return LIBRARY_OPS_PREFIX+String(personalized.account?.email||"guest").trim().toLowerCase()}
function readLibraryOps(){try{const raw=JSON.parse(storage.get(libraryOpsKey())||"{}");return raw&&typeof raw==="object"&&!Array.isArray(raw)?raw:{}}catch{return {}}}
function writeLibraryOps(ops){if(Object.keys(ops).length)storage.set(libraryOpsKey(),JSON.stringify(ops));else storage.remove(libraryOpsKey())}
let libraryOpSequence=0;
function emitLibrarySyncState(){document.dispatchEvent(new CustomEvent("storyspace:library-sync-state",{detail:{pending:Object.keys(readLibraryOps()).length}}))}
function queueLibraryOp(titleId,present){const ops=readLibraryOps(),op={present:!!present,updatedAt:Date.now(),sequence:++libraryOpSequence};ops[String(titleId)]=op;writeLibraryOps(ops);emitLibrarySyncState();return op}
function clearLibraryOp(titleId,expected){const ops=readLibraryOps(),current=ops[String(titleId)];if(!current||current.present!==expected?.present||current.updatedAt!==expected?.updatedAt||current.sequence!==expected?.sequence)return false;delete ops[String(titleId)];writeLibraryOps(ops);emitLibrarySyncState();return true}
const libraryWriteQueues=new Map();
function sendLibraryOp(titleId,op){const key=String(titleId),previous=libraryWriteQueues.get(key)||Promise.resolve();const task=previous.catch(()=>{}).then(()=>api("/library/"+encodeURIComponent(key),{method:op.present?"PUT":"DELETE"}));libraryWriteQueues.set(key,task);task.finally(()=>{if(libraryWriteQueues.get(key)===task)libraryWriteQueues.delete(key)}).catch(()=>{});return task}
async function reconcileLibraryOps(serverItems){
 const ops=readLibraryOps();if(!Object.keys(ops).length)return false;
 const byId=new Map((Array.isArray(serverItems)?serverItems:[]).map(item=>[String(item?.title?.id||""),item]));
 let changed=false;
 for(const [id,op] of Object.entries(ops)){
  const remote=byId.get(id),remoteAt=Date.parse(remote?.updatedAt||remote?.lastPlayedAt||"")||0;
  if(remoteAt>=(Number(op?.updatedAt)||0)){delete ops[id];changed=true;continue}
  try{await sendLibraryOp(id,op);if(ops[id]?.updatedAt===op.updatedAt&&ops[id]?.present===op.present&&ops[id]?.sequence===op.sequence){delete ops[id];changed=true}}
  catch{/* Keep the newest local intent queued for the next successful sync. */}
 }
 writeLibraryOps(ops);emitLibrarySyncState();return changed;
}
function getPersonalFeedback(title){
 const record=personalFeedback[personalFeedbackKey(title)];
 return record?{...record}:{rating:null,note:"",updatedAt:0,syncedAt:0,pending:false,accountEmail:""};
}
async function savePersonalFeedback(title,changes={}){
 if(!title)throw new Error("Open a story before saving feedback.");
 const key=personalFeedbackKey(title),current=personalFeedback[key]||{rating:null,note:"",updatedAt:0,syncedAt:0,pending:false,accountEmail:""};
 let rating=current.rating;
 if(Object.prototype.hasOwnProperty.call(changes,"rating")){
  const next=changes.rating===null?null:Number(changes.rating);
  if(next!==null&&(!Number.isInteger(next)||next<1||next>5))throw new Error("Choose a rating from 1 to 5 stars.");
  rating=next;
 }
 const note=Object.prototype.hasOwnProperty.call(changes,"note")
  ?String(changes.note??"").replace(/\r\n?/g,"\n").slice(0,800)
  :current.note;
 if(rating===null&&!note){delete personalFeedback[key];persistLocalProfiles();document.dispatchEvent(new CustomEvent("storyspace:personal-feedback-updated"));return{rating:null,note:"",synced:false,needsLibrary:false,pending:false,cleared:true};}
 const ratingChanged=rating!==current.rating;
 const email=String(personalized.account?.email||"").trim().toLowerCase();
 const record={...current,rating,note,updatedAt:Date.now()};
 let synced=false,needsLibrary=false;
 if(ratingChanged&&rating!==null&&personalized.token&&title.apiId){
  record.accountEmail=email;
  record.pending=true;
  personalFeedback[key]=record;
  persistLocalProfiles();
  const inLibrary=state.list.has(title.id)||state.list.has(title.apiId);
  if(inLibrary){
   try{
    const response=await api("/library/"+encodeURIComponent(String(title.apiId))+"/rating",{method:"PATCH",body:{rating}});
    record.pending=false;
    record.syncedAt=Date.parse(response?.updatedAt)||Date.now();
    record.updatedAt=Date.now();
    synced=true;
    const item=personalized.serverLibrary?.find(entry=>String(entry?.title?.id)===String(title.apiId));
    if(item){item.userRating=rating;item.updatedAt=response?.updatedAt||item.updatedAt;}
   }catch(error){
    record.pending=true;
    personalFeedback[key]=record;
    persistLocalProfiles();
    document.dispatchEvent(new CustomEvent("storyspace:personal-feedback-updated"));
    return{rating,note,synced:false,needsLibrary:false,pending:true,error:error?.message||"Sync unavailable"};
   }
  }else{
   needsLibrary=true;
  }
 }else if(ratingChanged){
  record.pending=false;
  record.accountEmail="";
  record.syncedAt=0;
 }
 personalFeedback[key]=record;
 persistLocalProfiles();
 document.dispatchEvent(new CustomEvent("storyspace:personal-feedback-updated"));
 return{rating,note,synced,needsLibrary,pending:!!record.pending};
}
async function syncPersonalFeedback(){
 if(!personalized.token)return;
 const email=String(personalized.account?.email||"").trim().toLowerCase();
 let changed=false;
 for(const item of personalized.serverLibrary||[]){
  const titleId=item?.title?.id;
  if(titleId===undefined||titleId===null)continue;
  const key="api:"+String(titleId),local=personalFeedback[key];
  const remoteRating=Number(item?.userRating),remoteUpdatedAt=Date.parse(item?.updatedAt)||0;
  if(local?.pending&&local.accountEmail===email&&Number.isInteger(local.rating)&&local.rating>=1&&local.rating<=5){
   try{
    const response=await api("/library/"+encodeURIComponent(String(titleId))+"/rating",{method:"PATCH",body:{rating:local.rating}});
    local.pending=false;local.syncedAt=Date.parse(response?.updatedAt)||Date.now();local.updatedAt=Date.now();
    item.userRating=local.rating;item.updatedAt=response?.updatedAt||item.updatedAt;changed=true;
   }catch{/* Keep the pending rating for the next successful account sync. */}
   continue;
  }
  if(Number.isInteger(remoteRating)&&remoteRating>=1&&remoteRating<=5&&(!local||(!local.pending&&remoteUpdatedAt>(Number(local.syncedAt)||0)))){
   personalFeedback[key]={...(local||{}),rating:remoteRating,note:local?.note||"",updatedAt:remoteUpdatedAt||Date.now(),syncedAt:remoteUpdatedAt||Date.now(),pending:false,accountEmail:email};
   changed=true;
  }
 }
 if(changed){persistLocalProfiles();document.dispatchEvent(new CustomEvent("storyspace:personal-feedback-updated"));}
}
function successfulSyncKey(){const email=String(personalized.account?.email||"guest").trim().toLowerCase();return"storyspace.lastSuccessfulSyncAt."+email.replace(/[^a-z0-9_-]/g,"_").slice(0,120);}
async function syncAccount(){
  if(!personalized.token)return false;
  try{
    const profile=await api("/profile");personalized.account=profile;
    storage.set("storyspace.account",JSON.stringify(profile));
    personalized.preferences=normalizePreferences({...profile,balance:personalized.preferences.balance});
    savePrefs();
    let saved=await api("/library");if(await reconcileLibraryOps(saved))saved=await api("/library");personalized.serverLibrary=Array.isArray(saved)?saved:[];
    personalized.serverLibrary.forEach(item=>{
      const titleId=item?.title?.id;
      if(titleId===undefined||titleId===null)return;
      const percent=Math.max(0,Math.min(100,Number(item?.progressPercent)||0));
      const title=movies.find(m=>String(m.apiId||m.id)===String(titleId));
      if(title&&percent>0&&percent<100){title.remoteProgressPercent=percent;title.progress=Math.max(Number(title.progress)||0,percent);}
      const key=String(titleId),position=Number(item?.resumePositionSeconds),duration=Number(item?.durationSeconds);
      const remoteUpdatedAt=Date.parse(item?.lastPlayedAt||"")||0,local=resumePoints[key];
      if(Number.isFinite(position)&&Number.isFinite(duration)&&duration>0&&position>=0&&position<duration-3&&remoteUpdatedAt>(Number(local?.updatedAt)||0)){
        resumePoints[key]={currentTime:position,duration,updatedAt:remoteUpdatedAt};
        if(title){title.resumePoint=position;title.progress=Math.max(1,Math.min(99,percent||Math.round(position/duration*100)));}
      }else if(percent>=100&&remoteUpdatedAt>(Number(local?.updatedAt)||0)){
        delete resumePoints[key];
        if(title){title.progress=0;delete title.resumePoint;}
      }
    });
    storage.set("storyspace.resumePoints",JSON.stringify(resumePoints));persistLocalProfiles();
    state.list=new Set(personalized.serverLibrary.map(x=>x?.title?.id).filter(x=>x!==undefined&&x!==null));
    storage.set("storyspace.myUniverse",JSON.stringify([...state.list]));
    await syncPersonalFeedback();
    const feed=await api("/catalog/for-you");
    if(Array.isArray(feed)&&feed.length){
      const mapped=feed.map(apiTitle);const map=new Map(mapped.map(m=>[String(m.title||"").toLowerCase(),m]));
      const existing=movies.map(m=>map.get(String(m.title||"").toLowerCase())||m);
      const known=new Set(existing.map(m=>String(m.title||"").toLowerCase()));
      movies.splice(0,movies.length,...existing,...mapped.filter(m=>!known.has(String(m.title||"").toLowerCase())));
    }
    updateAccountUI();renderHome();
    const syncedAt=Date.now();storage.set(successfulSyncKey(),String(syncedAt));document.dispatchEvent(new CustomEvent("storyspace:library-sync-state",{detail:{pending:Object.keys(readLibraryOps()).length,success:true,lastSuccessAt:syncedAt}}));return true;
  }catch(e){
    if(e.status===401||e.status===403){
      personalized.token="";personalized.account=null;storage.remove("storyspace.token");storage.remove("storyspace.account");
      updateAccountUI();showToast("Your session expired. Please sign in again.");
    }else{
      updateAccountUI();showToast("Couldn't sync right now. Your saved account stays on this device.");
    }
    document.dispatchEvent(new CustomEvent("storyspace:library-sync-state",{detail:{pending:Object.keys(readLibraryOps()).length,success:false}}));return false;
  }
}
window.StoryspaceSyncBridge=Object.freeze({sync:()=>syncAccount(),pending:()=>Object.keys(readLibraryOps()).length,isSignedIn:()=>!!personalized.token,lastSuccess:()=>Number(storage.get(successfulSyncKey()))||0});

function refreshProfileWelcome(){const welcome=$("welcomeLine");if(!welcome)return;const name=activeLocalProfile?.name||"Explorer",hour=new Date().getHours(),greeting=hour<5?"Still exploring, ":hour<12?"Good morning, ":hour<18?"Good afternoon, ":"Good evening, ";const history=personalized.history||[],saved=state.list?.size||0,resume=Object.keys(resumePoints||{}).length,genres=(personalized.preferences?.genres||[]).slice(0,2);let subtitle=resume?resume+(resume===1?" story":" stories")+" ready to resume":saved?saved+" saved in My Universe":genres.length?"Your mix is tuned for "+genres.join(" and "):history.length?"Your discovery is learning your taste":"Choose a feeling. Find a world.";if(activeLocalProfile?.kidsMode)subtitle="A kid-safe universe is ready to explore";const span=welcome.querySelector("span"),small=welcome.querySelector("small");if(span)span.textContent=greeting+name+".";if(small)small.textContent=subtitle}
$("adminMediaSourceFile").addEventListener("change",()=>{
  const file=$("adminMediaSourceFile").files?.[0];
  $("adminMediaUpload").disabled=!file||!$("adminMediaTitle").value;
});
$("adminMediaUpload").addEventListener("click",async()=>{
  const titleId=$("adminMediaTitle").value,file=$("adminMediaSourceFile").files?.[0];
  if(!titleId||!file){$("adminMediaStatus").textContent="Select a title and a source video first.";return;}
  const button=$("adminMediaUpload");button.disabled=true;
  $("adminMediaStatus").textContent="Requesting a short-lived private upload session…";
  try{
    const session=await api("/admin/media/titles/"+encodeURIComponent(titleId)+"/upload-session",{
      method:"POST",body:{fileName:file.name,contentType:file.type,sizeBytes:file.size}
    });
    const target=new URL(session.uploadUrl);
    if(target.protocol!=="https:")throw new Error("The provider returned a non-HTTPS upload target.");
    $("adminMediaStatus").textContent="Uploading source to private provider storage…";
    const response=await fetch(target.href,{
      method:session.method||"PUT",
      headers:session.headers||{},
      body:file,
      credentials:"omit",
      mode:"cors",
      cache:"no-store"
    });
    if(!response.ok)throw new Error("Private upload failed ("+response.status+"). Check provider CORS and upload grant.");
    $("adminMediaVerifyIngest").disabled=false;
    $("adminMediaStatus").textContent="Source upload completed. Ask the provider to verify ingest and the generated HLS/DASH manifest.";
  }catch(error){
    $("adminMediaStatus").textContent=error.message||"Upload could not be completed.";
    button.disabled=false;
  }
});
$("adminMediaVerifyIngest").addEventListener("click",async()=>{
  const titleId=$("adminMediaTitle").value;if(!titleId)return;
  const button=$("adminMediaVerifyIngest");button.disabled=true;
  $("adminMediaStatus").textContent="Checking provider ingest, manifest, checksum and duration…";
  try{
    const result=await api("/admin/media/titles/"+encodeURIComponent(titleId)+"/verify-ingest",{method:"POST"});
    if(result.status==="INGEST_PENDING"){
      $("adminMediaStatus").textContent=result.message||"Provider is still processing the source.";
      button.disabled=false;return;
    }
    $("adminMediaStatus").textContent="Provider verified ingest · "+result.status+". Playback still requires an active rights window and delivery provider.";
    await refreshAdminCms();
  }catch(error){
    $("adminMediaStatus").textContent=error.message;
    button.disabled=false;
  }
});
function updateAccountUI(){
  const acc=personalized.account,profile=activeLocalProfile;
  const avatarValue=PROFILE_AVATARS.includes(profile?.avatar)?profile.avatar:"✨";
  const label=acc?String(acc.displayName||"U").slice(0,1).toUpperCase():avatarValue;
  const avatar=document.querySelector(".profile-button .avatar");if(avatar)avatar.textContent=label;
  const button=$("profileButton");if(button)button.setAttribute("aria-label","Open profile · "+(profile?.name||"Explorer"));
  const row=document.querySelector(".profile-row");
  if(row){
    row.replaceChildren();
    const icon=document.createElement("span");icon.className="avatar";icon.textContent=avatarValue;
    const details=document.createElement("div"),name=document.createElement("b"),sub=document.createElement("small");
    name.textContent=profile?.name||"Explorer";
    sub.textContent=acc?String(acc.email||"Signed-in account"):"Local profile · saved on this device";
    details.append(name,sub);row.append(icon,details);
  }
  if(profile)document.documentElement.dataset.profileTheme=PROFILE_THEMES.includes(profile.theme)?profile.theme:"nebula";
  const action=$("accountAction");if(action)action.textContent=acc?"Sign out":"Sign in / create account";
  const deleteAction=$("deleteAccountAction");if(deleteAction)deleteAction.hidden=!acc;
  refreshProfileWelcome();
  document.dispatchEvent(new CustomEvent("storyspace:account-updated",{detail:{signedIn:!!acc}}));
}
function openAuth(mode="register"){if(personalized.account){signOut();return}state.authMode=mode;$("authBackdrop").hidden=false;document.body.style.overflow="hidden";drawAuthMode();$("authEmail").focus()}
function closeAuth(){ $("authBackdrop").hidden=true;document.body.style.overflow=""}
function drawAuthMode(){const mode=state.authMode||"register";document.querySelectorAll(".auth-tab").forEach(b=>b.classList.toggle("active",b.dataset.mode===mode));$("authTitle").textContent=mode==="register"?"Create your space":"Welcome back";$("authHint").textContent=(mode==="register"?"Sign up to sync your preferences and saved stories.":"Sign in to continue your personalized universe.")+(nativeApiMisconfigured?" Account sync is not configured in this app build yet; browsing and on-device preferences remain available.":""); $("authName").hidden=mode==="login";$("authName").required=mode==="register";$("authPassword").autocomplete=mode==="register"?"new-password":"current-password";$("authForm").querySelector(".auth-submit").textContent=mode==="register"?"Create account":"Sign in";$("authStatus").textContent=""}
function signOut(){personalized.token="";personalized.account=null;personalized.serverLibrary=[];storage.remove("storyspace.token");storage.remove("storyspace.account");state.list=readList();updateAccountUI();renderHome();showToast("Signed out. Guest preferences stay on this device.");}
$("preferencesClose").onclick=closePreferences;$("preferencesBackdrop").onclick=e=>{if(e.target===$("preferencesBackdrop"))closePreferences()};$("openPreferences").onclick=()=>{openPreferences();setProfileMenuOpen(false)};$("savePreferences").onclick=savePreferences;$("resetPreferences").onclick=resetPreferences;const firstRunGuide=$("firstRunGuide");if(firstRunGuide)firstRunGuide.hidden=!!storage.get("storyspace.onboarded");$("firstRunTune")?.addEventListener("click",openPreferences);$("firstRunDismiss")?.addEventListener("click",()=>{storage.set("storyspace.onboarded","1");if(firstRunGuide)firstRunGuide.hidden=true;showToast("You’re ready to explore Storyspace")});document.addEventListener("storyspace:view-changed",event=>{if(firstRunGuide)firstRunGuide.hidden=!!storage.get("storyspace.onboarded")||event.detail?.view!=="home"});document.querySelectorAll(".balance-choice").forEach(b=>b.onclick=()=>{personalized.preferences.balance=b.dataset.balance;drawPreferences()});
$("authClose").onclick=closeAuth;$("authBackdrop").onclick=e=>{if(e.target===$("authBackdrop"))closeAuth()};document.querySelectorAll(".auth-tab").forEach(b=>b.onclick=()=>{state.authMode=b.dataset.mode;drawAuthMode()});$("accountAction").onclick=()=>{ setProfileMenuOpen(false);openAuth(personalized.account?"login":"register")};
$("authForm").onsubmit=async e=>{
  e.preventDefault();
  const submit=$("authForm").querySelector(".auth-submit");
  if(submit.disabled)return;
  submit.disabled=true;
  const previousSession={token:personalized.token,account:personalized.account,serverLibrary:personalized.serverLibrary,preferences:personalized.preferences,history:personalized.history,activityLog:personalized.activityLog,list:new Set(state.list)};
  const mode=state.authMode||"register";
  const payload={email:$("authEmail").value.trim(),password:$("authPassword").value};
  if(mode==="register")payload.displayName=$("authName").value.trim();
  $("authStatus").textContent="Connecting…";
  try{
    const response=await api("/auth/"+mode,{method:"POST",body:payload});
    if(!response?.token||!response?.profile)throw new Error("The server returned an incomplete sign-in response.");
    personalized.token=response.token;personalized.account=response.profile;
    storage.set("storyspace.token",response.token);storage.set("storyspace.account",JSON.stringify(response.profile));
    $("authStatus").textContent="Account ready. Syncing your profile…";
    const synced=await syncAccount();
    if(!synced||!personalized.token||!personalized.account)throw new Error("Sign-in could not finish syncing your profile. The temporary session was rolled back; please try again when the service is available.");
    closeAuth();showToast("Welcome, "+(personalized.account.displayName||"Explorer"));openPreferences();
  }catch(err){
    personalized.token=previousSession.token;personalized.account=previousSession.account;personalized.serverLibrary=previousSession.serverLibrary;personalized.preferences=previousSession.preferences;personalized.history=previousSession.history;personalized.activityLog=previousSession.activityLog;state.list=new Set(previousSession.list);
    if(previousSession.token)storage.set("storyspace.token",previousSession.token);else storage.remove("storyspace.token");
    if(previousSession.account)storage.set("storyspace.account",JSON.stringify(previousSession.account));else storage.remove("storyspace.account");
    storage.set("storyspace.myUniverse",JSON.stringify([...state.list]));savePrefs();updateAccountUI();renderHome();
    const hint=window.StoryspaceNative?.native?"Configure the HTTPS API endpoint for this app build.":"Check that the Java API is running and the API URL is correct.";
    $("authStatus").textContent=(err.message||"Sign-in failed")+" · "+hint;
  }finally{
    submit.disabled=false;
  }
};
document.querySelectorAll(".mood-pill").forEach(old=>{const fresh=old.cloneNode(true);old.replaceWith(fresh);fresh.addEventListener("click",()=>{const mood=fresh.dataset.mood;state.view="mood";$("hero").hidden=true;$("welcomeLine").hidden=true;$("moodSection").hidden=false;["continueSection","trendingSection","originalsSection","topSection","mylistSection","personalSection"].forEach(id=>{const el=$(id);if(el)el.hidden=true});$("searchResultsSection").hidden=false;$("searchHeading").textContent="Stories for: "+fresh.textContent;const matches=movies.filter(m=>titleTokens(m.genre||m.genres).includes(mood.toLowerCase())||titleTokens(m.moods).includes(mood.toLowerCase()));renderGrid(ranked(matches));})});
function toggleList(m){const id=m.apiId||m.id;if(personalized.token&&m.apiId){const present=!state.list.has(m.id);const queuedOp=queueLibraryOp(m.apiId,present);if(present)state.list.add(m.id);else state.list.delete(m.id);persistList();recordActivityEvent(m,present?"save":"unsave");persistLocalProfiles();renderHome();sendLibraryOp(m.apiId,queuedOp).then(async()=>{clearLibraryOp(m.apiId,queuedOp);await syncAccount();showToast(present?"Added to My Universe":"Removed from My Universe")}).catch(e=>{showToast("Saved locally · will sync when you reconnect: "+e.message)});return;}if(state.list.has(m.id)){state.list.delete(m.id);showToast("Removed from My Universe")}else{state.list.add(m.id);showToast("Saved to My Universe")}persistList();recordInterest(m,"save");renderHome();if(state.view==="mylist")showView("mylist")}
function playMovie(m){recordInterest(m,"play");closeDetails();closePreferences();showToast("Preview concept · "+m.title+" · media player not connected");renderHome()}
function openDetails(m){
 window.StoryspaceDetailsTabs?.reset?.();
 if(!kidsSafe(m)){showToast("This title is hidden by the Kids Mode age guide");return}
 recordInterest(m,"details");$("modalCollectionsPanel").hidden=true;$("modalCollectionsToggle").setAttribute("aria-expanded","false");state.selected=m;
 const poster=m.demo?safeMediaUrl(m.poster):catalogueArtwork(m,false),backdrop=m.demo?(safeMediaUrl(m.backdrop)||safeMediaUrl(m.poster)):catalogueArtwork(m,true);
 $("modalArt").style.backgroundImage=backdrop?'linear-gradient(90deg,rgba(7,9,14,.06),rgba(7,9,14,.32)),url("'+backdrop+'")':poster?'url("'+poster+'")':"";
 $("modalArtTitle").textContent=String(m.title||m.name||"Untitled story").toUpperCase();
 $("modalYear").textContent=String(m.year||m.releaseYear||"");$("modalMaturity").textContent=String(m.rating||m.ageRating||"");$("modalDuration").textContent=String(m.duration||m.runtime||"");
 $("modalDescription").textContent=String(m.description||m.synopsis||"No synopsis has been added yet.");
 $("modalCast").textContent=String(m.cast||m.network||m.studio||(m.type==="series"?"Series":"StorySpace catalogue"));
 const genres=Array.isArray(m.genres)?m.genres:(Array.isArray(m.genre)?m.genre:String(m.genre||m.genres||"").split(/[,/|]/));$("modalGenres").textContent=genres.map(value=>String(value).trim()).filter(Boolean).join(" · ");
 const quality=String(m.quality||m.resolution||m.videoQuality||m.maxResolution||"").trim(),qualityNode=$("modalBackdrop").querySelector(".modal-meta .quality");if(qualityNode){qualityNode.hidden=!quality;qualityNode.textContent=quality}
 const match=$("modalBackdrop").querySelector(".modal-meta .match");if(match)match.textContent=m.original?"STORYSPACE ORIGINAL":"STORYSPACE TITLE";
 let facts=$("modalCatalogFacts");if(!facts){facts=document.createElement("div");facts.id="modalCatalogFacts";facts.className="modal-catalog-facts";facts.setAttribute("aria-label","Catalogue information");$("modalDescription").insertAdjacentElement("afterend",facts)}
 facts.replaceChildren();const fact=(label,value)=>{if(value===undefined||value===null||String(value).trim()==="")return;const item=document.createElement("span");item.className="modal-catalog-fact";const strong=document.createElement("b");strong.textContent=String(value);const small=document.createElement("small");small.textContent=label;item.append(strong,small);facts.append(item)};
 const score=Number(m.score||m.communityScore);if(Number.isFinite(score)&&score>0)fact("STORYSPACE SCORE",score.toFixed(1));
 fact("FORMAT",m.type==="series"?"SERIES":m.type==="movie"?"FILM":m.format);fact("RELEASE",m.year||m.releaseYear);fact("LANGUAGE",m.language);fact("RUNTIME",m.duration||m.runtime);
 if(m.original)fact("COLLECTION","STORYSPACE ORIGINAL");fact("NETWORK",m.network||m.provider||m.studio);fact("COUNTRY",m.country||m.originCountry);fact("STATUS",m.status||m.releaseStatus);
 const seasons=Array.isArray(m.seasons)?m.seasons.length:Number(m.seasonCount||0),episodes=Array.isArray(m.episodes)?m.episodes.length:Number(m.episodeCount||0);if(m.type==="series"&&seasons)fact("SEASONS",seasons);if(m.type==="series"&&episodes)fact("EPISODES",episodes);
 $("modalPlay").onclick=()=>playMovie(m);
 if($("modalBackdrop").hidden)document.dispatchEvent(new CustomEvent("storyspace:details-before-open"));
 $("modalBackdrop").hidden=false;document.body.style.overflow="hidden";$("modalClose").focus();
 document.dispatchEvent(new CustomEvent("storyspace:details-opened",{detail:{id:m.id,apiId:m.apiId??null}}));
}
window.StoryspaceRatingBridge={selected:()=>state.selected,get:getPersonalFeedback,save:savePersonalFeedback,profile:()=>activeLocalProfile?.id};
window.StoryspaceCommunityBridge={api,account:()=>personalized.account,selected:()=>state.selected,catalog:()=>movies};
const profileFresh=$("profileButton").cloneNode(true);$("profileButton").replaceWith(profileFresh);profileFresh.setAttribute("aria-haspopup","menu");profileFresh.setAttribute("aria-expanded","false");profileFresh.onclick=()=>setProfileMenuOpen(!$("profileMenu").classList.contains("open"));
function showView(view){legacyShowView(view);const personal=$("personalSection"),collections=$("collectionsSection");if(personal)personal.hidden=view!=="home";if(collections)collections.hidden=view!=="home";if(view==="home")renderHome()}
window.showView=showView;
function search(q){if($("personalSection"))$("personalSection").hidden=true;if($("collectionsSection"))$("collectionsSection").hidden=true;legacySearch(q)}
document.addEventListener("click",event=>{const button=event.target.closest("[data-discovery]");if(!button)return;const query=button.dataset.discovery,input=$("searchInput");input.value=query;$("searchBox").classList.add("has-value");search(query);setSearchOpen(true)});
$("universeLayoutToggle").onclick=()=>{storage.set("storyspace.universeLayout",storage.get("storyspace.universeLayout")==="grid"?"rail":"grid");syncUniverseLayout();showToast(storage.get("storyspace.universeLayout")==="grid"?"My Universe grid view":"My Universe rail view")};
updateAccountUI();drawPreferences();renderHome();setHero(chooseHero());
loadServerCatalog().then(()=>{renderHome();setHero(chooseHero());document.dispatchEvent(new CustomEvent("storyspace:catalog-updated"));if(personalized.token)syncAccount()});
/* First-run personalization is offered inline; it must never block navigation or the rest of the app. */
if(firstRunGuide)firstRunGuide.hidden=!!storage.get("storyspace.onboarded");
$("savePreferences").addEventListener("click",()=>{storage.set("storyspace.onboarded","1")});
setInterval(()=>{
  const overlayOpen=["modalBackdrop","preferencesBackdrop","authBackdrop","subscriptionBackdrop","adminBackdrop","playerBackdrop"].some(id=>!$(id).hidden);
  if(overlayOpen||document.hidden||window.matchMedia("(prefers-reduced-motion: reduce)").matches)return;
  nextHero();
},60000);

async function openMembership(){
 if(!personalized.account){openAuth("register");showToast("Sign in first to manage a membership");return}
 $("subscriptionBackdrop").hidden=false;document.body.style.overflow="hidden";await renderMembership();
}
function closeMembership(){$("subscriptionBackdrop").hidden=true;document.body.style.overflow=""}
async function renderMembership(){
 const grid=$("planGrid");grid.replaceChildren();
 try{
  const [plans,current]=await Promise.all([api("/subscriptions/plans"),api("/subscriptions/me")]);
  $("subscriptionCurrent").textContent="Current membership: "+current.plan+" · "+current.status+(current.cancelAtPeriodEnd?" · Ends "+new Date(current.endsAt).toLocaleDateString():"");
  $("cancelSubscription").disabled=current.plan!=="PLUS"||Boolean(current.cancelAtPeriodEnd);
  $("cancelSubscription").textContent=current.cancelAtPeriodEnd?"Cancellation scheduled":"Cancel renewal";
  plans.forEach(plan=>{
   const card=document.createElement("article");card.className="plan-card"+(plan.id===current.plan?" current":"");
   const heading=document.createElement("h3");heading.textContent=plan.name;
   const price=document.createElement("div");price.className="plan-price";price.textContent=plan.price===0?"Free":"৳"+plan.price;
   const period=document.createElement("small");period.textContent=" / "+plan.period;price.append(period);
   const features=document.createElement("ul");plan.features.forEach(feature=>{const li=document.createElement("li");li.textContent=feature;features.append(li)});
   const button=document.createElement("button");button.type="button";button.className="primary-button";
   button.textContent=plan.id===current.plan&&!current.cancelAtPeriodEnd?"Current plan":plan.id==="PLUS"?"Continue to secure checkout":"Choose "+plan.name;
   button.disabled=plan.id===current.plan&&!current.cancelAtPeriodEnd;
   button.addEventListener("click",async()=>{
    button.disabled=true;
    try{
     if(plan.id==="PLUS"){
      const checkout=await api("/payments/checkout",{method:"POST",body:{planKey:"PLUS"}});
      const target=new URL(checkout.checkoutUrl);
      if(target.protocol!=="https:")throw new Error("Payment provider returned an unsafe checkout URL.");
      window.location.assign(target.href);
     }else{
      await api("/subscriptions/activate",{method:"POST",body:{plan:"FREE"}});
      await renderMembership();showToast("Free plan selected");
     }
    }catch(error){showToast(error.message);button.disabled=false}
   });
   card.append(heading,price,features,button);grid.append(card);
  });
  const history=$("paymentHistory");history.replaceChildren();
  try{
   const entries=await api("/payments/history");
   if(!entries.length){const empty=document.createElement("p");empty.className="payment-history-empty";empty.textContent="No payment transactions yet.";history.append(empty)}
   entries.forEach(entry=>{
    const row=document.createElement("article");row.className="payment-history-row";
    const info=document.createElement("div");const ref=document.createElement("strong");ref.textContent=entry.merchantReference;
    const meta=document.createElement("small");meta.textContent=[entry.plan,new Date(entry.createdAt).toLocaleString(),entry.paidAt?"Paid "+new Date(entry.paidAt).toLocaleString():""].filter(Boolean).join(" · ");
    info.append(ref,meta);
    const amount=document.createElement("b");amount.textContent=(entry.currency==="BDT"?"৳":entry.currency+" ")+(Number(entry.amountMinor)/100).toFixed(2);
    const status=document.createElement("span");status.className="payment-status payment-status-"+String(entry.status).toLowerCase();status.textContent=entry.status;
    row.append(info,amount,status);history.append(row);
   });
  }catch(error){const note=document.createElement("p");note.className="payment-history-empty";note.textContent=error.message;history.append(note)}
 }catch(error){$("subscriptionCurrent").textContent=error.message;grid.innerHTML="<p>Membership is unavailable. Sign in and connect to the Storyspace API.</p>"}
}
async function cancelMembership(){
 const button=$("cancelSubscription");button.disabled=true;
 try{const result=await api("/subscriptions/cancel",{method:"POST"});$("subscriptionCurrent").textContent=result.cancelAtPeriodEnd?"Cancellation scheduled · Access remains until "+new Date(result.endsAt).toLocaleDateString():"Membership cancelled";await renderMembership();showToast(result.cancelAtPeriodEnd?"Renewal cancelled; access remains through the paid period":"Membership cancelled")}
 catch(error){showToast(error.message)}finally{button.disabled=false}
}

let adminCmsCatalog=[];
let adminCmsMediaAssets=[];
function resetAdminTitleEditor(){
  const form=$("adminTitleForm");
  form.reset();
  $("adminEditingId").value="";
  $("adminTitleSave").textContent="Create catalogue title";
  $("adminTitleCancelEdit").hidden=true;
}
function editAdminTitle(item){
  const form=$("adminTitleForm");
  $("adminEditingId").value=item.id;
  for(const key of ["slug","name","synopsis","genres","moods","language","releaseYear","ageRating","format","score","posterUrl","backdropUrl"]){
    const field=form.elements.namedItem(key);
    if(field)field.value=item[key]??"";
  }
  form.elements.namedItem("featured").checked=Boolean(item.featured);
  form.elements.namedItem("original").checked=Boolean(item.original);
  $("adminTitleSave").textContent="Save catalogue changes";
  $("adminTitleCancelEdit").hidden=false;
  $("adminStatus").textContent="Editing "+(item.name||item.slug);
  form.scrollIntoView({behavior:window.matchMedia("(prefers-reduced-motion: reduce)").matches?"auto":"smooth",block:"start"});
  form.elements.namedItem("name").focus();
}
function renderAdminCatalogList(){
  const host=$("adminCatalogList");
  if(!host)return;
  host.replaceChildren();
  if(!adminCmsCatalog.length){
    const empty=document.createElement("p");empty.className="admin-cms-empty";empty.textContent="No catalogue titles were returned.";host.append(empty);return;
  }
  adminCmsCatalog.forEach(item=>{
    const row=document.createElement("article");row.className="admin-catalog-row";
    const copy=document.createElement("div");copy.className="admin-catalog-copy";
    const title=document.createElement("strong");title.textContent=item.name||item.slug||"Untitled";
    const meta=document.createElement("small");meta.textContent=[item.slug,item.releaseYear,item.format,item.published?"Published":"Unpublished"].filter(Boolean).join(" · ");
    copy.append(title,meta);
    const actions=document.createElement("div");actions.className="admin-catalog-actions";
    const make=(label,action)=>{const button=document.createElement("button");button.type="button";button.className="secondary-button";button.textContent=label;button.dataset.cmsAction=action;button.dataset.titleId=item.id;return button};
    actions.append(make("Edit","edit"),make(item.published?"Unpublish":"Publish",item.published?"unpublish":"publish"));
    if(item.published)actions.append(make("Archive","archive"));
    row.append(copy,actions);host.append(row);
  });
}
function syncAdminCatalogInBrowse(item){
  const index=movies.findIndex(row=>String(row.apiId||"")===String(item.id));
  if(item.published){
    const mapped=apiTitle(item);
    if(index>=0)movies[index]=mapped;else movies.unshift(mapped);
  }else if(index>=0){
    movies.splice(index,1);
  }
  renderHome();
}
function localDateTime(value){
  if(!value)return "";
  const date=new Date(value);
  if(!Number.isFinite(date.getTime()))return "";
  return new Date(date.getTime()-date.getTimezoneOffset()*60000).toISOString().slice(0,16);
}
function resetAdminMediaEditor(){
  const form=$("adminMediaAssetForm");form.reset();
  $("adminMediaRevoke").disabled=true;
  $("adminMediaUpload").disabled=true;
  $("adminMediaVerifyIngest").disabled=true;
  $("adminMediaSourceFile").value="";
  $("adminMediaStatus").textContent="No media-rights record is loaded for this title.";
}
async function loadAdminMediaAsset(){
  const titleId=$("adminMediaTitle").value;
  resetAdminMediaEditor();
  if(!titleId)return;
  try{
    const asset=await api("/admin/media/titles/"+encodeURIComponent(titleId));
    const form=$("adminMediaAssetForm");
    for(const key of ["providerKey","storageObjectKey","manifestObjectKey","contentType","rightsHolder","agreementReference","territories"]){
      const field=form.elements.namedItem(key);if(field)field.value=asset[key]??"";
    }
    form.elements.namedItem("rightsStart").value=localDateTime(asset.rightsStart);
    form.elements.namedItem("rightsEnd").value=localDateTime(asset.rightsEnd);
    form.elements.namedItem("rightsVerified").checked=Boolean(asset.rightsVerified);
    const revoked=asset.status==="REVOKED";
    $("adminMediaRevoke").disabled=revoked;
    $("adminMediaVerifyIngest").disabled=revoked||asset.ingestVerified;
    $("adminMediaUpload").disabled=revoked;
    const audit=asset.ingestVerified?[
      "Provider "+(asset.ingestProviderKey||"unknown"),
      "Duration "+(Number(asset.durationSeconds)||0)+" sec",
      "Source SHA-256 "+String(asset.sourceChecksum||"").slice(0,16)+"…",
      "Manifest SHA-256 "+String(asset.manifestChecksum||"").slice(0,16)+"…",
      asset.ingestVerifiedAt?"Verified "+new Date(asset.ingestVerifiedAt).toLocaleString():""
    ].filter(Boolean).join(" · "):"No provider verification evidence stored yet.";
    $("adminMediaStatus").textContent="Loaded "+asset.status+" · rights "+(asset.rightsVerified?"verified":"not verified")+" · ingest "+(asset.ingestVerified?"provider verified":"pending")+" · "+audit;
  }catch(error){
    $("adminMediaStatus").textContent=error.status===404?"No media asset exists for this title yet. Save its rights metadata first.":error.message;
  }
}
async function refreshAdminCms(){
  const status=$("adminCatalogStatus");
  try{
    const [catalog,media]=await Promise.all([api("/admin/catalog"),api("/admin/media/assets")]);
    adminCmsCatalog=Array.isArray(catalog)?catalog:[];
    adminCmsMediaAssets=Array.isArray(media)?media:[];
    renderAdminCatalogList();
    const select=$("adminMediaTitle"),previous=select.value;
    select.replaceChildren();
    const placeholder=document.createElement("option");placeholder.value="";placeholder.textContent="Select catalogue title…";select.append(placeholder);
    adminCmsCatalog.forEach(item=>{
      const option=document.createElement("option");option.value=item.id;
      const asset=adminCmsMediaAssets.find(a=>a.titleId===item.id);
      option.textContent=(item.name||item.slug)+(item.published?"":" · unpublished")+(asset?" · media "+asset.status:" · no media asset");
      select.append(option);
    });
    if(adminCmsCatalog.some(item=>item.id===previous))select.value=previous;
    status.textContent=adminCmsCatalog.length+" catalogue title(s) · "+adminCmsMediaAssets.length+" media asset record(s).";
    await loadAdminMediaAsset();
  }catch(error){
    status.textContent=error.message;
    $("adminCatalogList").replaceChildren();
  }
}
async function handleAdminCatalogAction(event){
  const button=event.target.closest("button[data-cms-action]");
  if(!button)return;
  const item=adminCmsCatalog.find(row=>row.id===button.dataset.titleId);
  if(!item)return;
  const action=button.dataset.cmsAction;
  try{
    if(action==="edit"){editAdminTitle(item);return;}
    if(action==="archive"&&!window.confirm("Archive "+(item.name||item.slug)+"? It will be unpublished, not deleted."))return;
    let changed=null;
    if(action==="publish"||action==="unpublish"){
      changed=await api("/admin/catalog/"+encodeURIComponent(item.id)+"/publication",{method:"PATCH",body:{published:action==="publish"}});
      $("adminCatalogStatus").textContent=(action==="publish"?"Published ":"Unpublished ")+(item.name||item.slug)+".";
    }else if(action==="archive"){
      await api("/admin/catalog/"+encodeURIComponent(item.id),{method:"DELETE"});
      changed={...item,published:false};
      $("adminCatalogStatus").textContent="Archived "+(item.name||item.slug)+".";
    }
    if(changed)syncAdminCatalogInBrowse(changed);
    await refreshAdminCms();
  }catch(error){$("adminCatalogStatus").textContent=error.message;}
}
async function refreshAdminPaymentReconciliation(){
 const status=$("adminPaymentStatus"),list=$("adminPaymentList"),summary=$("adminPaymentSummary");
 if(!status||!list||!summary)return;
 const button=$("adminPaymentRefresh");if(button)button.disabled=true;
 status.textContent="Loading pending and expired payment references…";
 try{
  const queue=await api("/admin/payments/reconciliation");
  const items=Array.isArray(queue?.items)?queue.items:[];
  const pending=items.filter(item=>item.status==="PENDING").length;
  const expired=items.filter(item=>item.status==="EXPIRED").length;
  summary.innerHTML='<span><b>'+pending+'</b><small>Pending</small></span><span><b>'+expired+'</b><small>Expired</small></span><span><b>'+items.length+'</b><small>In queue · '+Number(queue?.limit||200)+'</small></span>';
  if(!items.length){
   list.innerHTML='<p class="admin-cms-empty">The reconciliation queue is clear. No pending or expired payments were returned.</p>';
  }else{
   list.innerHTML=items.map(item=>{
    const amount=Number(item.amountMinor);
    const formatted=Number.isFinite(amount)?new Intl.NumberFormat(undefined,{style:"currency",currency:String(item.currency||"BDT"),maximumFractionDigits:2}).format(amount/100):escapeHTML(item.amountMinor)+" "+escapeHTML(item.currency||"");
    const created=item.createdAt?new Date(item.createdAt).toLocaleString():"Unknown";
    const expires=item.expiresAt?new Date(item.expiresAt).toLocaleString():"Not recorded";
    const statusLabel=String(item.status||"UNKNOWN");
    return '<article class="admin-payment-row"><div class="admin-payment-main"><strong>'+escapeHTML(item.merchantReference||"No reference")+'</strong><span class="admin-payment-state '+(statusLabel==="EXPIRED"?"is-expired":"is-pending")+'">'+escapeHTML(statusLabel)+'</span></div><div class="admin-payment-meta"><span>'+escapeHTML(item.provider||"Unknown provider")+' · '+escapeHTML(item.plan||"Unknown plan")+'</span><b>'+formatted+'</b></div><small>Provider transaction: '+escapeHTML(item.providerTransactionId||"Not supplied")+'</small><small>Created: '+escapeHTML(created)+' · Expires: '+escapeHTML(expires)+'</small></article>';
   }).join("");
  }
  const checked=queue?.checkedAt?new Date(queue.checkedAt).toLocaleString():"just now";
  status.textContent="Checked "+checked+" · "+items.length+" record(s). Compare references and amounts with the provider dashboard.";
 }catch(error){
  summary.replaceChildren();list.innerHTML='<p class="admin-cms-empty">'+escapeHTML(error.message||"Unable to load reconciliation queue.")+'</p>';
  status.textContent="Payment reconciliation could not be loaded.";
 }finally{if(button)button.disabled=false;}
}
async function openAdmin(){if(!personalized.account||personalized.account.role!=="ADMIN"){showToast("Creator console is restricted to administrator accounts");return}$("adminBackdrop").hidden=false;document.body.style.overflow="hidden";try{const m=await api("/admin/metrics");$("adminStats").innerHTML=Object.entries(m).map(([k,v])=>`<div class="admin-stat"><small>${escapeHTML(k.toUpperCase())}</small><b>${escapeHTML(v)}</b></div>`).join("")}catch(e){$("adminStats").textContent=e.message}await refreshAdminCms();await refreshAdminPaymentReconciliation();window.StoryspaceCreatorDashboard?.refresh();window.StoryspaceAdminObservability?.refresh()}
function closeAdmin(){$("adminBackdrop").hidden=true;document.body.style.overflow=""}
let playerLoadId=0,activePlayerTitle=null,lastProgressPersistAt=0,lastProgressSyncAt=0,lastRemoteProgress=0;
function refreshContinueRow(){
  const items=movies.filter(m=>Number(m.progress)>0).sort((a,b)=>(Number(resumePoints[String(b.apiId||b.id)]?.updatedAt)||0)-(Number(resumePoints[String(a.apiId||a.id)]?.updatedAt)||0));
  if(typeof renderRow==="function")renderRow("continueRow",items);
  const section=$("continueSection");if(section)section.hidden=items.length===0;
  if(window.storyspaceResumeHub)window.storyspaceResumeHub.refresh();
}
function persistPlayerProgress(force=false){
  const video=$("previewVideo"),title=activePlayerTitle;
  if(!title||!Number.isFinite(video.duration)||video.duration<=0||!Number.isFinite(video.currentTime))return;
  const currentTime=Math.max(0,Math.min(video.currentTime,video.duration));
  const key=String(title.apiId||title.id);
  if(currentTime>=video.duration-3){
    delete resumePoints[key];title.progress=0;delete title.resumePoint;
    storage.set("storyspace.resumePoints",JSON.stringify(resumePoints));persistLocalProfiles();refreshContinueRow();
    if(personalized.token&&title.apiId&&state.list.has(title.id)){
      lastProgressSyncAt=Date.now();lastRemoteProgress=100;
      api("/library/"+encodeURIComponent(title.apiId)+"/progress",{method:"PATCH",body:{progressPercent:100,currentTime:video.duration,duration:video.duration}}).catch(()=>{});
    }
    return;
  }
  if(currentTime<2)return;
  const percent=Math.max(1,Math.min(99,Math.round(currentTime/video.duration*100)));
  title.progress=percent;title.resumePoint=currentTime;
  resumePoints[key]={currentTime,duration:video.duration,updatedAt:Date.now()};
  const now=Date.now();
  if(force||now-lastProgressPersistAt>=8000){
    lastProgressPersistAt=now;
    storage.set("storyspace.resumePoints",JSON.stringify(resumePoints));
    persistLocalProfiles();
    refreshContinueRow();
  }
  if(personalized.token&&title.apiId&&state.list.has(title.id)&&
     (force||now-lastProgressSyncAt>=60000||Math.abs(percent-lastRemoteProgress)>=10)){
    lastProgressSyncAt=now;lastRemoteProgress=percent;
    api("/library/"+encodeURIComponent(title.apiId)+"/progress",{method:"PATCH",body:{progressPercent:percent,currentTime,duration:video.duration}}).catch(()=>{});
  }
}
function getPlayerSeekWindow(){
  const duration=Number(playerVideo.duration);
  if(Number.isFinite(duration)&&duration>0)return {start:0,end:duration,live:false};
  const ranges=playerVideo.seekable;
  if(ranges&&ranges.length){try{const i=ranges.length-1,start=ranges.start(i),end=ranges.end(i);if(Number.isFinite(start)&&Number.isFinite(end)&&end>start)return {start,end,live:true}}catch{}}
  return null;
}
function updatePlayerTimeline(){
  const windowRange=getPlayerSeekWindow(),current=Number.isFinite(playerVideo.currentTime)?playerVideo.currentTime:0;
  const seek=$("playerSeek"),currentLabel=$("playerCurrentTime"),durationLabel=$("playerDuration");
  const span=windowRange?windowRange.end-windowRange.start:0;
  const position=windowRange?Math.max(0,Math.min(span,current-windowRange.start)):0;
  if(currentLabel)currentLabel.textContent=formatPlayerTime(current);
  if(durationLabel)durationLabel.textContent=windowRange?.live?"LIVE":formatPlayerTime(windowRange?.end||0);
  if(seek){
    seek.disabled=!windowRange||span<=0;
    if(document.activeElement!==seek)seek.value=String(span>0?Math.round(position/span*1000):0);
    seek.setAttribute("aria-valuetext",windowRange?(formatPlayerTime(current)+" of "+(windowRange.live?"live window":" "+formatPlayerTime(windowRange.end))):"Seeking unavailable");
  }
}
function formatPlayerTime(seconds){
  const value=Math.max(0,Math.floor(Number(seconds)||0));
  const hours=Math.floor(value/3600),minutes=Math.floor(value%3600/60),secs=value%60;
  return hours?hours+":"+String(minutes).padStart(2,"0")+":"+String(secs).padStart(2,"0"):minutes+":"+String(secs).padStart(2,"0");
}
const playerVideo=$("previewVideo");
let screenTimeTicker=null,screenTimeLastTickAt=0,screenTimeLastPersistAt=0,activeBreakSeconds=0;
function notifyScreenTimeLock(){
 $("playerNotice").textContent="Daily screen-time limit reached. Ask a parent to review the limit in profile settings.";
 showToast("Daily screen-time limit reached");
}
function notifyQuietHoursLock(){const message="Quiet hours are active until "+quietHoursResumeLabel()+". Playback has been paused.";$("playerNotice").textContent=message;showToast("Quiet hours are active")}
function stopScreenTimeTicker(accrue=true){
 if(accrue)accrueScreenTime(true);
 if(screenTimeTicker!==null){window.clearInterval(screenTimeTicker);screenTimeTicker=null}
 screenTimeLastTickAt=0;screenTimeLastPersistAt=0;
}
async function handleQuietHoursChange(){
 const start=normalizeQuietTime($("quietHoursStart").value),end=normalizeQuietTime($("quietHoursEnd").value);
 if((start&&!end)||(!start&&end)){showToast("Set both quiet-hours times, or clear both");return}
 if(start&&end&&start===end){showToast("Start and end times must be different");renderScreenTimeDashboard();return}
 if(!activeLocalProfile?.kidsMode){renderScreenTimeDashboard();return}
 if(activeLocalProfile.parentPin&&!(await verifyParentPin())){renderScreenTimeDashboard();return}
 activeLocalProfile.quietHoursStart=start;activeLocalProfile.quietHoursEnd=end;persistLocalProfiles();renderScreenTimeDashboard();
 if(isWithinQuietHours()&&!playerVideo.paused){playerVideo.pause();stopScreenTimeTicker(false);notifyQuietHoursLock()}
 showToast(start?"Quiet hours set: "+start+"–"+end:"Quiet hours turned off");
}
async function handleBreakReminderChange(rawValue){
 const value=Number(rawValue);
 if(!BREAK_REMINDER_INTERVALS.includes(value)){renderScreenTimeDashboard();return}
 if(!activeLocalProfile?.kidsMode){renderScreenTimeDashboard();return}
 if(activeLocalProfile.parentPin&&!(await verifyParentPin())){renderScreenTimeDashboard();return}
 activeLocalProfile.breakReminderMinutes=value;persistLocalProfiles();renderScreenTimeDashboard();
 showToast(value?"Break reminder every "+value+" minutes":"Break reminders turned off");
}
function accrueScreenTime(force=false){
 if(!screenTimeLastTickAt)return;
 const now=Date.now(),elapsed=Math.max(0,Math.min(30000,now-screenTimeLastTickAt));
 screenTimeLastTickAt=now;
 if((!force&&(playerVideo.paused||playerVideo.ended))||!activePlayerTitle||elapsed<1000)return;
 if(isWithinQuietHours()){if(!playerVideo.paused)playerVideo.pause();stopScreenTimeTicker(false);notifyQuietHoursLock();return}
 const usage=profileScreenTime();
 usage.seconds=Math.min(86400,usage.seconds+Math.max(1,Math.floor(elapsed/1000)));
 activeLocalProfile.screenTime=usage;
 activeBreakSeconds+=Math.max(1,Math.floor(elapsed/1000));
 const shouldPersist=force||now-screenTimeLastPersistAt>=30000;
 if(shouldPersist){persistLocalProfiles();screenTimeLastPersistAt=now}
 if(!$("preferencesBackdrop").hidden)renderScreenTimeDashboard();
 const breakInterval=activeLocalProfile?.kidsMode?(Number(activeLocalProfile?.breakReminderMinutes)||0):0;
 if(breakInterval>0&&activeBreakSeconds>=breakInterval*60){activeBreakSeconds=0;showToast("Time for a quick break — rest your eyes and stretch a little.")}
 if(screenTimeLimitReached()){
  if(!playerVideo.paused)playerVideo.pause();
  stopScreenTimeTicker(false);
  notifyScreenTimeLock();
 }
}
function startScreenTimeTicker(){
 if(isWithinQuietHours()){notifyQuietHoursLock();playerVideo.pause();return}
 if(screenTimeLimitReached()){notifyScreenTimeLock();playerVideo.pause();return}
 if(screenTimeTicker!==null)return;
 screenTimeLastTickAt=Date.now();
 screenTimeTicker=window.setInterval(()=>accrueScreenTime(),5000);
}
async function handleDailyScreenLimitChange(rawValue){
 const value=Number(rawValue);
 if(!SCREEN_TIME_LIMITS.includes(value)){renderScreenTimeDashboard();return}
 if(!activeLocalProfile?.kidsMode){renderScreenTimeDashboard();showToast("Turn on Kids Mode to set a daily screen-time limit");return}
 if(activeLocalProfile.parentPin&&!(await verifyParentPin())){renderScreenTimeDashboard();return}
 const usage=profileScreenTime();
 usage.limitMinutes=value;usage.configured=true;
 activeLocalProfile.screenTime=usage;
 persistLocalProfiles();
 renderScreenTimeDashboard();
 if(screenTimeLimitReached()&&!playerVideo.paused){playerVideo.pause();notifyScreenTimeLock()}
 showToast(value?"Daily screen-time limit set to "+value+" minutes":"Daily screen-time limit removed");
}
const playerRecovery=$("playerRecovery"),playerRetry=$("playerRetry");
function setPlayerRecovery(message,showRetry=false){if(!playerRecovery||!playerRetry)return;playerRecovery.textContent=message;playerRecovery.hidden=!message;playerRetry.hidden=!showRetry}
playerVideo.addEventListener("waiting",()=>setPlayerRecovery("Buffering…"));
playerVideo.addEventListener("stalled",()=>setPlayerRecovery("Playback is stalled while waiting for media."));
playerVideo.addEventListener("playing",()=>{setPlayerRecovery("");startScreenTimeTicker()});
playerVideo.addEventListener("play",()=>{if(isWithinQuietHours()){playerVideo.pause();notifyQuietHoursLock();return}if(screenTimeLimitReached()){playerVideo.pause();notifyScreenTimeLock()}});
playerVideo.addEventListener("waiting",()=>stopScreenTimeTicker(false));
playerVideo.addEventListener("canplay",()=>setPlayerRecovery(""));
playerVideo.addEventListener("error",()=>{const code=playerVideo.error?.code;const message=code===2?"A network error interrupted playback.":code===3?"The video could not be decoded.":code===4?"This media format or source is unsupported.":"Playback failed.";setPlayerRecovery(message,true)});
playerRetry?.addEventListener("click",()=>{if(!playerVideo.src)return;const resumeAt=Number(playerVideo.currentTime)||0;setPlayerRecovery("Retrying playback…");playerRetry.hidden=true;playerVideo.load();playerVideo.addEventListener("loadedmetadata",()=>{if(resumeAt>0&&Number.isFinite(playerVideo.duration))playerVideo.currentTime=Math.min(resumeAt,Math.max(0,playerVideo.duration-1));playerVideo.play().catch(()=>setPlayerRecovery("Retry failed. Check the connection and try again.",true))},{once:true});});
window.addEventListener("online",()=>{if(playerVideo.error)setPlayerRecovery("Connection restored. You can retry playback.",true)});

playerVideo.addEventListener("timeupdate",()=>{persistPlayerProgress(false);updatePlayerTimeline()});
playerVideo.addEventListener("durationchange",updatePlayerTimeline);
playerVideo.addEventListener("seeking",updatePlayerTimeline);
playerVideo.addEventListener("seeked",()=>{persistPlayerProgress(true);updatePlayerTimeline()});
playerVideo.addEventListener("pause",()=>{stopScreenTimeTicker();persistPlayerProgress(true)});
playerVideo.addEventListener("ended",()=>{stopScreenTimeTicker();persistPlayerProgress(true)});
$("playerSeek").addEventListener("input",()=>{
  const range=getPlayerSeekWindow(),raw=Number($("playerSeek").value);
  if(!range||!Number.isFinite(raw))return;
  const fraction=Math.max(0,Math.min(1,raw/1000)),target=range.start+fraction*(range.end-range.start);
  $("playerCurrentTime").textContent=formatPlayerTime(target);
  $("playerSeek").setAttribute("aria-valuetext",formatPlayerTime(target)+" of "+(range.live?"live window":formatPlayerTime(range.end)));
});
$("playerSeek").addEventListener("change",()=>{
  const range=getPlayerSeekWindow(),raw=Number($("playerSeek").value);
  if(!range||!Number.isFinite(raw))return;
  const fraction=Math.max(0,Math.min(1,raw/1000)),target=range.start+fraction*(range.end-range.start);
  try{playerVideo.currentTime=Math.max(range.start,Math.min(range.end,target));persistPlayerProgress(true)}catch{}
  updatePlayerTimeline();
});
document.addEventListener("visibilitychange",()=>{if(document.hidden){accrueScreenTime();persistPlayerProgress(true)}});
window.addEventListener("pagehide",()=>{stopScreenTimeTicker();persistPlayerProgress(true)});
playerVideo.addEventListener("loadedmetadata",()=>{
  updatePlayerTimeline();
  $("playerRestart").disabled=false;
  ["skipBack","skipForward"].forEach(id=>{const control=$(id);if(control)control.disabled=false});
  $("playerPip").disabled=!playerVideo.requestPictureInPicture;
  if(!activePlayerTitle)return;
  const point=resumePoints[String(activePlayerTitle.apiId||activePlayerTitle.id)];
  const localTime=point&&point.currentTime>5?point.currentTime:0;
  const remotePercent=Number(activePlayerTitle.remoteProgressPercent)||0;
  const resumeTime=localTime||((remotePercent>5&&remotePercent<100)?playerVideo.duration*remotePercent/100:0);
  if(resumeTime>5&&playerVideo.duration>resumeTime+3){
    playerVideo.currentTime=Math.min(resumeTime,playerVideo.duration-2);
    $("playerNotice").textContent="CC0 sample preview · resuming at "+formatPlayerTime(resumeTime)+". Not the title's licensed footage.";
  }
});
$("playerRestart").addEventListener("click",()=>{
  if(!activePlayerTitle||playerVideo.readyState<1)return;
  const title=activePlayerTitle,key=String(title.apiId||title.id);
  playerVideo.currentTime=0;
  delete resumePoints[key];title.progress=0;delete title.resumePoint;
  storage.set("storyspace.resumePoints",JSON.stringify(resumePoints));persistLocalProfiles();refreshContinueRow();
  $("playerNotice").textContent="Preview restarted from the beginning. CC0 sample footage only.";
  playerVideo.play().catch(()=>{});
});
playerVideo.addEventListener("ended",()=>{
  if(!activePlayerTitle)return;
  const title=activePlayerTitle,key=String(title.apiId||title.id);
  delete resumePoints[key];title.progress=0;delete title.resumePoint;
  recordActivityEvent(title,"complete");storage.set("storyspace.resumePoints",JSON.stringify(resumePoints));persistLocalProfiles();refreshContinueRow();
  $("playerNotice").textContent="Preview finished. Your continue-watching progress has been cleared.";
});
let activeEpisodeContext=null;
async function playCatalogEpisode(title,episode,episodes,index){
 if(!personalized.token){openAuth("login");showToast("Sign in to verify episode playback access");return}
 if(!kidsSafe(title)){showToast("This title is hidden by the Kids Mode age guide");return}
 if(isWithinQuietHours()){notifyQuietHoursLock();return}
 if(screenTimeLimitReached()){notifyScreenTimeLock();return}
 const episodeId=String(episode?.id||episode?.episodeId||"").trim();
 if(!episodeId){showToast("This episode has no published playback record yet");return}
 const request=++playerLoadId;
 try{
  const grant=await api("/episodes/"+encodeURIComponent(episodeId)+"/playback");
  if(request!==playerLoadId)return;
  const source=safeMediaUrl(grant?.playbackUrl),type=String(grant?.contentType||"").toLowerCase();
  if(grant?.status!=="READY"||!source||!["application/vnd.apple.mpegurl","application/x-mpegurl","application/dash+xml"].includes(type))throw new Error(grant?.message||"Episode playback is not ready.");
  const video=$("previewVideo");
  if(!video.canPlayType(type))throw new Error(type==="application/dash+xml"?"This browser needs a DASH playback engine; native DASH playback is unavailable.":"This browser cannot play HLS streams natively.");
  activeBreakSeconds=0;activePlayerTitle=title;activeEpisodeContext={title,episodes,index};
  window.StoryspacePlayerNext?.reset();stopScreenTimeTicker();lastProgressPersistAt=0;lastProgressSyncAt=0;lastRemoteProgress=Number(title.progress)||0;
  closeDetails();closePreferences();document.dispatchEvent(new CustomEvent("storyspace:player-before-open"));$("playerBackdrop").hidden=false;document.body.style.overflow="hidden";document.dispatchEvent(new CustomEvent("storyspace:player-opened"));
  const number=Number(episode.episodeNumber||episode.number||index+1),season=Number(episode.seasonNumber||episode.season||1);
  $("playerTitle").textContent=(title.title||title.name||"Series")+" · S"+String(season).padStart(2,"0")+" E"+String(number).padStart(2,"0")+" · "+String(episode.name||episode.title||"Episode");
  $("playerNotice").textContent="Authorized episode stream. Access and playback rights were verified by StorySpace.";
  $("playerSourceLabel").textContent="LICENSED EPISODE";$("playerSourceDetail").textContent="Secure episode playback · time-limited stream";$("playerSourceBadge").dataset.source="licensed-episode";
  video.dataset.demoStream="0";video.pause();video.onerror=null;setPlayerRecovery("");video.src=source;video.load();
  $("playerEpisodeNavigation").hidden=false;$("playerEpisodePrevious").disabled=index<=0;$("playerEpisodeNext").disabled=index>=episodes.length-1;
  $("playerEpisodePosition").textContent="Season "+season+" · Episode "+number+" of "+episodes.length;
  try{await video.play()}catch{$("playerNotice").textContent+=" Tap play to start."}
 }catch(error){if(request===playerLoadId)showToast(error.message||"Episode playback could not be started")}
}
function stepPlayerEpisode(offset){const context=activeEpisodeContext;if(!context)return;const next=context.index+offset;if(next<0||next>=context.episodes.length)return;playCatalogEpisode(context.title,context.episodes[next],context.episodes,next)}
async function openPlayer(m){
  if(isWithinQuietHours()){notifyQuietHoursLock();return}
  if(screenTimeLimitReached()){notifyScreenTimeLock();return}
  activeBreakSeconds=0;
  const request=++playerLoadId;
  activeEpisodeContext=null;$("playerEpisodeNavigation").hidden=true;activePlayerTitle=m;window.StoryspacePlayerNext?.setContext(m,movies,next=>playMovie(next));lastProgressPersistAt=0;lastProgressSyncAt=0;lastRemoteProgress=Number(m.progress)||0;
  closeDetails();document.dispatchEvent(new CustomEvent("storyspace:player-before-open"));$("playerBackdrop").hidden=false;document.body.style.overflow="hidden";document.dispatchEvent(new CustomEvent("storyspace:player-opened"));
  $("playerTitle").textContent=m.title||m.name||"Preview";
  const sourceBadge=$("playerSourceBadge"),sourceLabel=$("playerSourceLabel"),sourceDetail=$("playerSourceDetail");
  const setPlayerSource=(label,detail)=>{if(sourceBadge){sourceBadge.dataset.source=label.toLowerCase().replace(/[^a-z0-9]+/g,"-");sourceLabel.textContent=label;sourceDetail.textContent=detail}};
  setPlayerSource("SAMPLE CLIP",m.demo?"Open-license sample footage · Not the featured title":"CC0 sample footage · Not the featured movie or episode");
  $("playerNotice").textContent=m.demo?"Open-license/sample streaming demo · External sample video.":"CC0 demo clip only; this is not the movie/series footage.";
  const video=$("previewVideo");video.dataset.demoStream=m.demo?"1":"0";$("playerRestart").disabled=true;setPlayerRecovery("");video.pause();
  video.onerror=null;setPlayerRecovery("");
  video.src=m.demo?"https://storage.googleapis.com/gtv-videos-bucket/sample/BigBuckBunny.mp4":"https://interactive-examples.mdn.mozilla.net/media/cc0-videos/flower.mp4";

  // A catalogue-supplied URL is never trusted as licensed playback. Direct URLs are allowed only for explicitly marked demo clips.
  if(m.demo&&m.streamUrl){
    const sampleStream=safeMediaUrl(m.streamUrl);
    if(sampleStream){if(/\.m3u8(\?|$)/i.test(sampleStream)&&!video.canPlayType("application/vnd.apple.mpegurl")&&!video.canPlayType("application/x-mpegURL")){$("playerNotice").textContent="This device/browser cannot play HLS natively — try an MP4 demo instead.";return;}video.src=sampleStream;setPlayerSource("SAMPLE CLIP","Demo footage supplied for this sample title · Not licensed movie playback");$("playerNotice").textContent="Sample video stream · Demo footage, not a licensed film.";if(request!==playerLoadId||$("playerBackdrop").hidden)return;video.load();try{await video.play()}catch{$("playerNotice").textContent+=" Tap play to start."}return;}
  }

  let playbackFallbackNotice="";
  if(personalized.token&&m.apiId){
    try{
      const playback=await api("/media/"+encodeURIComponent(m.apiId)+"/playback");
      if(request!==playerLoadId||$("playerBackdrop").hidden)return;
      const licensedUrl=playback?.status==="READY"?safeMediaUrl(playback.playbackUrl):"";
      if(licensedUrl){
        video.src=licensedUrl;
        setPlayerSource("LICENSED PLAYBACK",playback.contentType||"Owner-configured media stream");
        $("playerNotice").textContent="Authorized playback stream supplied by StorySpace.";
        video.load();
        try{await video.play()}catch{$("playerNotice").textContent+=" Tap play to start."}
        return;
      }
      playbackFallbackNotice=playback?.message||"Licensed playback is not configured for this title.";
    }catch(error){
      if(request!==playerLoadId||$("playerBackdrop").hidden)return;
      playbackFallbackNotice=error.status===403?"Playback access is not included in the current account entitlement.":error.status===503?"Licensed movie playback is not connected yet.":"Could not verify playback access. Showing a sample preview instead.";
    }
  }

  try{
    if(personalized.token&&m.apiId){
      const data=await api("/media/"+encodeURIComponent(m.apiId)+"/preview");
      if(request!==playerLoadId||$("playerBackdrop").hidden)return;
      const preview=safeMediaUrl(data?.previewUrl);
      if(preview){video.src=preview;const sampleOnly=data?.previewOnly===true||data?.sourceType==="CC0_SAMPLE";setPlayerSource(sampleOnly?"SAMPLE CLIP":"SERVER PREVIEW",sampleOnly?"Server-provided CC0 sample footage · Not the featured title":"Preview stream supplied by the connected StorySpace service");$("playerNotice").textContent=[playbackFallbackNotice,data.notice||"Preview-only sample video."].filter(Boolean).join(" ")}
      else{setPlayerSource("SAMPLE FALLBACK","Server preview unavailable · Showing CC0 sample footage");$("playerNotice").textContent=[playbackFallbackNotice,"The server returned an unsupported preview URL. Showing the sample clip instead."].filter(Boolean).join(" ")}
    }
  }catch(error){
    if(request!==playerLoadId||$("playerBackdrop").hidden)return;
    setPlayerSource("SAMPLE FALLBACK","Preview service unavailable · Showing CC0 sample footage");
    $("playerNotice").textContent=[playbackFallbackNotice,"Preview service unavailable. Showing the sample clip instead."].filter(Boolean).join(" ");
  }
  if(request!==playerLoadId||$("playerBackdrop").hidden)return;
  video.load();
  try{await video.play()}catch{$("playerNotice").textContent+=" Tap play to start the sample."}
}
function closePlayer(){activeEpisodeContext=null;$('playerEpisodeNavigation').hidden=true;window.StoryspacePlayerNext?.reset();stopScreenTimeTicker();persistPlayerProgress(true);$("playerSeek").disabled=true;$("playerSeek").value="0";$("playerCurrentTime").textContent="0:00";$("playerDuration").textContent="0:00";playerLoadId++;$("playerRestart").disabled=true;["skipBack","skipForward","playerPip"].forEach(id=>{const control=$(id);if(control)control.disabled=true});const v=$("previewVideo");v.pause();v.onerror=null;setPlayerRecovery("");v.removeAttribute("src");v.load();$("playerBackdrop").hidden=true;document.body.style.overflow="";activePlayerTitle=null;document.dispatchEvent(new CustomEvent("storyspace:player-closed"))}
function playMovie(m){if(!kidsSafe(m)){showToast("This title is hidden by the Kids Mode age guide");return}recordInterest(m,"play");closeDetails();closePreferences();openPlayer(m)}
$("subscriptionAction").onclick=()=>{setProfileMenuOpen(false);openMembership()};$("subscriptionClose").onclick=closeMembership;$("subscriptionBackdrop").onclick=e=>{if(e.target===$("subscriptionBackdrop"))closeMembership()};$("cancelSubscription").onclick=cancelMembership;
$("adminAction").onclick=()=>{setProfileMenuOpen(false);openAdmin()};$("adminClose").onclick=closeAdmin;$("adminBackdrop").onclick=e=>{if(e.target===$("adminBackdrop"))closeAdmin()};
$("playerClose").onclick=closePlayer;$("playerEpisodePrevious").onclick=()=>stepPlayerEpisode(-1);$("playerEpisodeNext").onclick=()=>stepPlayerEpisode(1);$("playerBackdrop").onclick=e=>{if(e.target===$("playerBackdrop"))closePlayer()};
$("skipBack").onclick=()=>{if(playerVideo.readyState>=1)playerVideo.currentTime=Math.max(0,playerVideo.currentTime-10)};
$("skipForward").onclick=()=>{if(playerVideo.readyState>=1)playerVideo.currentTime=Math.min(playerVideo.duration||Infinity,playerVideo.currentTime+10)};
$("playerSpeed").onchange=()=>{playerVideo.playbackRate=Number($("playerSpeed").value)||1};
$("playerPip").onclick=async()=>{try{if(document.pictureInPictureElement)await document.exitPictureInPicture();else if(playerVideo.requestPictureInPicture)await playerVideo.requestPictureInPicture();else showToast("Picture-in-picture isn't supported on this device")}catch{showToast("Picture-in-picture couldn't start")}};
$("playerFullscreen").onclick=async()=>{try{const panel=$("playerBackdrop");if(document.fullscreenElement)await document.exitFullscreen();else if(panel.requestFullscreen)await panel.requestFullscreen();else if(playerVideo.webkitEnterFullscreen)playerVideo.webkitEnterFullscreen();else showToast("Fullscreen isn't supported")}catch{showToast("Fullscreen couldn't start")}};
$("playerSpeed").value="1";

$("adminTitleForm").onsubmit=async e=>{
 e.preventDefault();const f=e.currentTarget,d=new FormData(f),editingId=String(d.get("editingId")||"");
 const body={slug:d.get("slug"),name:d.get("name"),synopsis:d.get("synopsis"),genres:d.get("genres"),moods:d.get("moods"),language:d.get("language"),releaseYear:Number(d.get("releaseYear")),ageRating:d.get("ageRating"),format:d.get("format"),score:Number(d.get("score")),posterUrl:d.get("posterUrl"),backdropUrl:d.get("backdropUrl"),featured:d.get("featured")==="on",original:d.get("original")==="on"};
 $("adminStatus").textContent=editingId?"Saving catalogue changes…":"Creating catalogue title…";
 try{
  const saved=await api(editingId?"/admin/catalog/"+encodeURIComponent(editingId):"/admin/catalog",{method:editingId?"PUT":"POST",body});
  const mapped=apiTitle(saved);
  syncAdminCatalogInBrowse(saved);
  $("adminStatus").textContent=(editingId?"Updated ":"Created ")+mapped.title;
  resetAdminTitleEditor();await refreshAdminCms();showToast(editingId?"Catalogue title updated":"Catalogue title created");
 }catch(error){$("adminStatus").textContent=error.message;}
};
$("adminTitleCancelEdit").addEventListener("click",resetAdminTitleEditor);
$("adminCatalogRefresh").addEventListener("click",refreshAdminCms);
$("adminPaymentRefresh").addEventListener("click",refreshAdminPaymentReconciliation);
$("adminCatalogList").addEventListener("click",handleAdminCatalogAction);
$("adminMediaTitle").addEventListener("change",loadAdminMediaAsset);
$("adminMediaAssetForm").addEventListener("submit",async event=>{
 event.preventDefault();const form=event.currentTarget,d=new FormData(form),titleId=$("adminMediaTitle").value;
 if(!titleId){$("adminMediaStatus").textContent="Select a catalogue title first.";return;}
 let start,end;
 try{start=new Date(d.get("rightsStart")).toISOString();end=d.get("rightsEnd")?new Date(d.get("rightsEnd")).toISOString():null;}
 catch{$("adminMediaStatus").textContent="Enter a valid license date window.";return;}
 const body={providerKey:d.get("providerKey"),storageObjectKey:d.get("storageObjectKey"),manifestObjectKey:d.get("manifestObjectKey"),contentType:d.get("contentType"),rightsHolder:d.get("rightsHolder"),agreementReference:d.get("agreementReference"),territories:d.get("territories"),rightsStart:start,rightsEnd:end,rightsVerified:d.get("rightsVerified")==="on"};
 $("adminMediaStatus").textContent="Saving private media and rights metadata…";
 try{const asset=await api("/admin/media/titles/"+encodeURIComponent(titleId),{method:"PUT",body});$("adminMediaStatus").textContent="Saved rights metadata. Upload and transcoding verification must be completed by the connected provider."; $("adminMediaRevoke").disabled=asset.status==="REVOKED";await refreshAdminCms();}
 catch(error){$("adminMediaStatus").textContent=error.message;}
});
$("adminMediaRevoke").addEventListener("click",async()=>{
 const titleId=$("adminMediaTitle").value;if(!titleId)return;
 try{const asset=await api("/admin/media/titles/"+encodeURIComponent(titleId)+"/revoke",{method:"POST"});$("adminMediaStatus").textContent="Media asset revoked. Playback will remain disabled."; $("adminMediaRevoke").disabled=true;await refreshAdminCms();}
 catch(error){$("adminMediaStatus").textContent=error.message;}
});
function updateAccountUI(){const acc=personalized.account;const localName=activeLocalProfile?.name||"Explorer";const label=String(localName).slice(0,1).toUpperCase();const avatar=document.querySelector(".profile-button .avatar");if(avatar)avatar.textContent=label;const row=document.querySelector(".profile-row");if(row){row.replaceChildren();const icon=document.createElement("span");icon.className="avatar";icon.textContent=label;const details=document.createElement("div");const name=document.createElement("b");name.textContent=localName;const sub=document.createElement("small");sub.textContent=acc?acc.email+" · local profile":"Local profile · saved on this device";details.append(name,sub);row.append(icon,details)}const action=$("accountAction");if(action)action.textContent=acc?"Sign out":"Sign in / create account";const admin=$("adminAction");if(admin)admin.hidden=acc?.role!=="ADMIN";const membership=$("subscriptionAction");if(membership)membership.textContent=acc?"Membership & plans":"Sign in for membership";}
document.addEventListener("keydown",e=>{if(e.key==="Escape"){if(!$("playerBackdrop").hidden)closePlayer();if(!$("subscriptionBackdrop").hidden)closeMembership();if(!$("adminBackdrop").hidden)closeAdmin();if(!$("authBackdrop").hidden)closeAuth();if(!$("preferencesBackdrop").hidden)closePreferences()}});


// Modal keyboard accessibility: keep keyboard focus inside the topmost open dialog.
(() => {
  const overlayIds=["playerBackdrop","adminBackdrop","subscriptionBackdrop","authBackdrop","profilesBackdrop","preferencesBackdrop","modalBackdrop"];
  const selector='button:not([disabled]),a[href],input:not([disabled]),select:not([disabled]),textarea:not([disabled]),[tabindex]:not([tabindex="-1"])';
  document.addEventListener("keydown",event=>{
    if(event.key!=="Tab")return;
    const overlay=overlayIds.map(id=>document.getElementById(id)).find(el=>el&&!el.hidden);
    if(!overlay)return;
    const focusable=[...overlay.querySelectorAll(selector)].filter(el=>el.getClientRects().length&&!el.closest("[hidden], [inert], [aria-hidden='true']")&&el.getAttribute("aria-disabled")!=="true");
    if(!focusable.length){event.preventDefault();return}
    const first=focusable[0],last=focusable[focusable.length-1];
    if(!overlay.contains(document.activeElement)){event.preventDefault();(event.shiftKey?last:first).focus({preventScroll:true});return}
    if(event.shiftKey&&document.activeElement===first){event.preventDefault();last.focus({preventScroll:true})}
    else if(!event.shiftKey&&document.activeElement===last){event.preventDefault();first.focus({preventScroll:true})}
  });
})();


 
// ─────────── Product quality upgrades: activity, portability, and shortcuts ───────────
(() => {
  const $el = id => document.getElementById(id);
  const installButton=$el("installAppAction");
  let installPromptEvent=null;
  const alreadyInstalled=()=>window.matchMedia?.("(display-mode: standalone)").matches||navigator.standalone===true;
  if(installButton){
    installButton.hidden=!!window.StoryspaceNative?.native||alreadyInstalled();
    window.addEventListener("beforeinstallprompt",event=>{
      event.preventDefault();installPromptEvent=event;
      if(!window.StoryspaceNative?.native&&!alreadyInstalled())installButton.hidden=false;
    });
    window.addEventListener("appinstalled",()=>{
      installPromptEvent=null;installButton.hidden=true;showToast("Storyspace installed on this device");
    });
    installButton.addEventListener("click",async()=>{
      setProfileMenuOpen(false);
      if(!installPromptEvent){
        showToast("Use your browser menu: Install app or Add to Home Screen.");
        return;
      }
      const prompt=installPromptEvent;installPromptEvent=null;installButton.disabled=true;
      try{
        await prompt.prompt();
        const choice=await prompt.userChoice;
        if(choice?.outcome==="accepted"){installButton.hidden=true;showToast("Storyspace installation started");}
        else showToast("Installation was cancelled");
      }catch{showToast("Install prompt unavailable. Use the browser menu instead.");}
      finally{installButton.disabled=false;}
    });
  }
  const activityButton=$el("activityButton"),activityPanel=$el("activityPanel"),activityList=$el("activityList");
  function renderActivity(){
    if(!activityList)return;
    activityList.replaceChildren();
    const recent=[...personalized.history].sort((a,b)=>(b.at||0)-(a.at||0)).slice(0,8);
    if(!recent.length){
      const empty=document.createElement("p");empty.className="activity-empty";empty.textContent="Your activity will appear here as you explore stories.";activityList.append(empty);return;
    }
    recent.forEach(entry=>{
      const item=movies.find(m=>String(m.id)===String(entry.id)||String(m.apiId||"")===String(entry.id));
      if(!item)return;
      const button=document.createElement("button");button.type="button";button.className="activity-item";
      const title=document.createElement("b"),meta=document.createElement("small");
      title.textContent=String(item.title||item.name||"Story");
      const when=entry.at?new Date(entry.at).toLocaleString():"Recently";
      meta.textContent=(entry.kind==="save"?"Saved":entry.kind==="play"?"Previewed":"Explored")+" · "+when;
      button.append(title,meta);button.addEventListener("click",()=>{activityPanel.hidden=true;activityButton?.setAttribute("aria-expanded","false");openDetails(item)});
      activityList.append(button);
    });
  }
  function closeActivity(){if(activityPanel)activityPanel.hidden=true;activityButton?.setAttribute("aria-expanded","false")}
  activityButton?.addEventListener("click",event=>{
    event.stopPropagation();
    if(!activityPanel)return;
    const opening=activityPanel.hidden;
    if(opening)renderActivity();
    activityPanel.hidden=!opening;activityButton.setAttribute("aria-expanded",String(opening));
  });
  $el("activityClose")?.addEventListener("click",closeActivity);
  document.addEventListener("click",event=>{if(!event.target.closest(".notification-wrap"))closeActivity()});

  // Export only user-owned preferences, saved titles, and activity. Never export auth tokens.
  async function exportData(){
    const payload={format:"storyspace-user-data",version:2,exportedAt:new Date().toISOString(),
      deviceData:{preferences:normalizePreferences(personalized.preferences),
      savedTitles:[...state.list].filter(v=>typeof v==="string"||typeof v==="number"),
      history:normalizeHistory(personalized.history),resumePoints:normalizeResumePoints(resumePoints),personalFeedback:normalizePersonalFeedback(personalFeedback),activityLog:normalizeActivityLog(personalized.activityLog)},
      accountData:null};
    if(personalized.token){
      try{payload.accountData=await api("/profile/export");}
      catch(error){showToast("Account export could not be completed: "+(error.message||"try again"));return;}
    }else payload.exportScope="device-only";
    const blob=new Blob([JSON.stringify(payload,null,2)],{type:"application/json"});
    const url=URL.createObjectURL(blob),link=document.createElement("a");
    link.href=url;link.download="storyspace-my-data.json";document.body.append(link);link.click();link.remove();
    setTimeout(()=>URL.revokeObjectURL(url),1000);
    showToast(personalized.token?"Your account and device data export is ready":"Device-only export is ready · sign in to include cloud account data");
  }
  function importData(file){
    if(!file)return;
    if(file.size>1024*1024){showToast("Import file must be 1 MB or smaller");return}
    const reader=new FileReader();
    reader.onload=()=>{
      try{
        const data=JSON.parse(String(reader.result||""));
        if(data?.format!=="storyspace-user-data"||![1,2].includes(data.version))throw new Error("Unsupported Storyspace export format");
        const deviceData=data.version===2?data.deviceData:data;
        if(!deviceData||typeof deviceData!=="object"||Array.isArray(deviceData))throw new Error("The export file has no valid device data");
        personalized.preferences=normalizePreferences(deviceData.preferences);
        state.list=new Set(Array.isArray(deviceData.savedTitles)?deviceData.savedTitles.filter(v=>typeof v==="string"||typeof v==="number").slice(0,500):[]);
        personalized.history=normalizeHistory(deviceData.history);personalized.activityLog=normalizeActivityLog(deviceData.activityLog,deviceData.history);
        Object.keys(resumePoints).forEach(key=>delete resumePoints[key]);Object.assign(resumePoints,normalizeResumePoints(deviceData.resumePoints));personalFeedback=normalizePersonalFeedback(deviceData.personalFeedback);
        movies.forEach(applyResumePoint);
        savePrefs();persistList();storage.set("storyspace.history",JSON.stringify(personalized.history));storage.set("storyspace.activityLog",JSON.stringify(personalized.activityLog));storage.set("storyspace.resumePoints",JSON.stringify(resumePoints));
        drawPreferences();renderHome();setHero(chooseHero());showToast(personalized.account?"Imported on this device; account sync may replace remote items.":"Preferences, saved stories, and activity imported");
      }catch(error){showToast(error.message||"That file could not be imported")}
    };
    reader.onerror=()=>showToast("Could not read the selected file");
    reader.readAsText(file);
  }
  $el("exportDataAction")?.addEventListener("click",()=>{setProfileMenuOpen(false);exportData()});
  $el("importDataAction")?.addEventListener("click",()=>{setProfileMenuOpen(false);$el("importDataFile")?.click()});
  $el("importDataFile")?.addEventListener("change",event=>{importData(event.target.files?.[0]);event.target.value=""});

  const accountDeleteDialog=$el("accountDeleteDialog");
  $el("deleteAccountAction")?.addEventListener("click",()=>{
    setProfileMenuOpen(false);
    $el("accountDeleteStatus").textContent="";
    $el("accountDeleteForm")?.reset();
    if(!personalized.account){showToast("Sign in before deleting a cloud account");return}
    accountDeleteDialog?.showModal();
    $el("accountDeletePassword")?.focus();
  });
  $el("accountDeleteCancel")?.addEventListener("click",()=>accountDeleteDialog?.close());
  $el("accountDeleteForm")?.addEventListener("submit",async event=>{
    event.preventDefault();
    const form=event.currentTarget,submit=form.querySelector('[type="submit"]');
    const password=$el("accountDeletePassword").value;
    if($el("accountDeleteConfirmation").value!=="DELETE"){
      $el("accountDeleteStatus").textContent='Type DELETE exactly to confirm account removal.';
      $el("accountDeleteConfirmation").focus();return;
    }
    if(!password){$el("accountDeleteStatus").textContent="Enter your current password.";return}
    submit.disabled=true;$el("accountDeleteStatus").textContent="Verifying password and removing cloud account…";
    const accountOpsKey=libraryOpsKey();
    try{
      await api("/profile",{method:"DELETE",body:{password}});
      storage.remove(accountOpsKey);
      storage.remove("storyspace.token");storage.remove("storyspace.account");storage.remove("storyspace.myUniverse");
      personalized.token="";personalized.account=null;personalized.serverLibrary=[];state.list=new Set();
      accountDeleteDialog?.close();form.reset();
      updateAccountUI();renderHome();
      showToast("Cloud account deleted. Device-only profiles and notes remain on this device.");
    }catch(error){
      $el("accountDeleteStatus").textContent=error.message||"Account deletion failed. Your account was not changed.";
    }finally{submit.disabled=false}
  });

  const genre=$el("browseGenre"),sort=$el("browseSort"),type=$el("browseType"),rating=$el("browseRating"),year=$el("browseYear"),language=$el("browseLanguage"),collection=$el("browseCollection");
  [genre,sort,type,rating,year,language,collection].forEach(control=>control?.addEventListener("change",()=>renderGrid(browseSourceItems)));
  $el("resetBrowseFilters")?.addEventListener("click",()=>{[genre,type,rating,year,language,collection].forEach(control=>{if(control)control.value="all"});if(sort)sort.value="recommended";renderGrid(browseSourceItems)});
  $el("activeBrowseFilters")?.addEventListener("click",event=>{const button=event.target.closest("[data-browse-clear]");if(!button)return;const target=button.dataset.browseClear;const map={browseGenre:genre,browseType:type,browseRating:rating,browseYear:year,browseLanguage:language,browseCollection:collection};if(target==="all"){Object.values(map).forEach(control=>{if(control)control.value="all"});if(sort)sort.value="recommended"}else if(target==="browseSort"){if(sort)sort.value="recommended"}else if(map[target])map[target].value="all";renderGrid(browseSourceItems)});
  $el("emptySearchReset")?.addEventListener("click",()=>{[genre,type,rating,year,language,collection].forEach(control=>{if(control)control.value="all"});if(sort)sort.value="recommended";renderGrid(browseSourceItems);});

  // Keyboard-first desktop navigation; never steal keystrokes from forms or dialogs.
  const isEditing=target=>target instanceof HTMLElement&&(
    target.isContentEditable||["INPUT","TEXTAREA","SELECT"].includes(target.tagName));
  document.addEventListener("keydown",event=>{
    if(event.defaultPrevented)return;
    if(isEditing(event.target))return;
    const overlayOpen=["modalBackdrop","preferencesBackdrop","authBackdrop","subscriptionBackdrop","adminBackdrop","playerBackdrop"].some(id=>!$el(id)?.hidden);
    if(overlayOpen)return;
    if((event.ctrlKey||event.metaKey)&&event.key.toLowerCase()==="k"){
      event.preventDefault();setSearchOpen(true);return;
    }
    if(event.altKey||event.ctrlKey||event.metaKey)return;
    if(event.key==="/"&&!event.shiftKey){
      event.preventDefault();setSearchOpen(true);
    }else if(event.key==="?" ){
      showToast("Shortcuts: / Search · Esc Close · H Discover · M My Universe");
    }else if(event.key.toLowerCase()==="h"){
      showView("home");window.scrollTo({top:0,behavior:"smooth"});
    }else if(event.key.toLowerCase()==="m"){
      showView("mylist");
    }
  });
  document.addEventListener("keydown",event=>{
    if(event.key==="Escape"&&activityPanel&&!activityPanel.hidden)closeActivity();
  });
  // Make the service-worker update check explicit while preserving a usable offline shell.
  if("serviceWorker" in navigator&&location.protocol!=="file:"){
    navigator.serviceWorker.ready.then(registration=>registration.update()).catch(()=>{});
  }
})();

// Multi-device install and living-room navigation foundation.
(() => {
  const isNativeAndroid = window.StoryspaceNative?.native === true && window.StoryspaceNative?.platform === "android";
  let tvMode = new URLSearchParams(location.search).get("tv") === "1";
  window.StoryspaceTV = { enable: () => { tvMode = true; document.documentElement.classList.add("tv-mode"); }, isEnabled: () => tvMode };
  if (tvMode) document.documentElement.classList.add("tv-mode");
  const focusSelector="button,a,input,select,textarea,[tabindex]";
  const isFocusable=el=>el&&el.isConnected&&el.matches(focusSelector)&&!el.disabled&&!el.matches(":disabled")&&el.getAttribute("aria-disabled")!=="true"&&el.tabIndex>=0&&!el.closest("[hidden],[inert],[aria-hidden='true']")&&el.getClientRects().length&&getComputedStyle(el).visibility!=="hidden";
  const activeOverlay=()=>document.querySelector("#playerBackdrop:not([hidden]),#mediaHubBackdrop:not([hidden]),#profilesBackdrop:not([hidden]),#modalBackdrop:not([hidden]),#activityPanel:not([hidden]),#subscriptionBackdrop:not([hidden]),#adminBackdrop:not([hidden]),#authBackdrop:not([hidden]),#preferencesBackdrop:not([hidden])");
  const candidates=()=>{const overlay=activeOverlay();return [...(overlay||document).querySelectorAll(focusSelector)].filter(isFocusable)};
  const focusAndReveal=el=>{if(!el)return false;el.focus();el.scrollIntoView({block:"nearest",inline:"nearest",behavior:matchMedia("(prefers-reduced-motion: reduce)").matches?"auto":"smooth"});return true};
  function moveFocus(key){
    const list=candidates();if(!list.length)return false;
    const current=document.activeElement;
    if(!list.includes(current)){const first=list.find(el=>el.closest(".main-nav"))||list.find(el=>el.matches("button,a"))||list[0];return focusAndReveal(first)}
    const a=current.getBoundingClientRect(),ax=a.left+a.width/2,ay=a.top+a.height/2;
    const vectors={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]},[dx,dy]=vectors[key];
    let best=null,bestScore=Infinity;
    for(const el of list){
      if(el===current)continue;
      const r=el.getBoundingClientRect(),x=r.left+r.width/2,y=r.top+r.height/2,vx=x-ax,vy=y-ay,primary=vx*dx+vy*dy,cross=Math.abs(vx*dy-vy*dx);
      if(primary<=8)continue;
      const score=primary+cross*2.2+(cross>primary?cross*2:0);
      if(score<bestScore){bestScore=score;best=el}
    }
    if(best)return focusAndReveal(best);
    const wrap=list.filter(el=>el!==current).map(el=>{
      const r=el.getBoundingClientRect(),x=r.left+r.width/2,y=r.top+r.height/2;
      const edge=key==="ArrowRight"?x:key==="ArrowLeft"?-x:key==="ArrowDown"?y:-y;
      const cross=(key==="ArrowLeft"||key==="ArrowRight")?Math.abs(y-ay):Math.abs(x-ax);
      return{el,edge,cross};
    }).sort((a,b)=>a.edge-b.edge||a.cross-b.cross)[0];
    return wrap?focusAndReveal(wrap.el):false;
  }
  document.addEventListener("keydown",event=>{
    if(!["ArrowLeft","ArrowRight","ArrowUp","ArrowDown"].includes(event.key))return;
    if(!tvMode&&isNativeAndroid){window.StoryspaceTV.enable();tvMode=true;}
    if(!tvMode)return;
    const target=event.target,tag=target?.tagName;
    if(["INPUT","TEXTAREA","SELECT"].includes(tag)||target?.isContentEditable||target?.closest?.("[contenteditable='true']")||(tag==="BUTTON"&&target.type==="range"))return;
    if(document.querySelector("#playerBackdrop:not([hidden])"))return;
    event.preventDefault();moveFocus(event.key);
  });
  if(tvMode) setTimeout(()=>{(document.querySelector(".nav-link.active")||document.querySelector("button,a")).focus()},350);
  document.addEventListener("click", event => {
    const btn=event.target.closest("button");
    if(tvMode && btn) btn.classList.add("tv-activated");
  });
})();

if(activeLocalProfile?.profileLock)showProfileAccessGate(activeLocalProfile);
