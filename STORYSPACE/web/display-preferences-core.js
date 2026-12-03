/* Versioned, atomic display-preference storage with legacy migration. */
(function(root,factory){
  "use strict";
  const api=factory();
  if(typeof module==="object"&&module.exports)module.exports=api;
  if(root)root.StoryspaceDisplayPreferencesCore=api;
})(typeof globalThis!=="undefined"?globalThis:null,function(){
  "use strict";
  const BUNDLE_KEY="storyspace.ui.preferences.v2";
  const KEYS=Object.freeze({
    bundle:BUNDLE_KEY,compact:"storyspace.ui.compact",contrast:"storyspace.ui.highContrast",
    motion:"storyspace.ui.reduceMotion",textScale:"storyspace.ui.textScale",
    accentTheme:"storyspace.ui.accentTheme",fontFamily:"storyspace.ui.fontFamily",
    contentWidth:"storyspace.ui.contentWidth",surfaceTone:"storyspace.ui.surfaceTone"
  });
  const LEGACY_KEY="storyspace.displayPreferences.v1";
  const THEMES=Object.freeze(["aurora","ocean","ember","mono"]);
  const FONTS=Object.freeze(["studio","system","serif"]);
  const WIDTHS=Object.freeze(["standard","wide"]);
  const SURFACES=Object.freeze(["black","charcoal"]);
  const SCALES=Object.freeze([90,100,110,120,130]);
  const DEFAULTS=Object.freeze({
    compact:false,contrast:false,motion:"system",textScale:100,
    accentTheme:"aurora",fontFamily:"studio",contentWidth:"standard",surfaceTone:"black"
  });
  const PRESETS=Object.freeze({
    cinema:Object.freeze({...DEFAULTS}),
    reading:Object.freeze({...DEFAULTS,contrast:true,motion:"reduce",textScale:120,fontFamily:"serif",contentWidth:"wide",surfaceTone:"charcoal"}),
    accessible:Object.freeze({...DEFAULTS,contrast:true,motion:"reduce",textScale:130,fontFamily:"system",contentWidth:"wide",surfaceTone:"charcoal"}),
    compact:Object.freeze({...DEFAULTS,compact:true,textScale:100,contentWidth:"standard"})
  });
  function normalize(input){
    const value=input&&typeof input==="object"?input:{};
    const rawMotion=value.motion;
    const motion=rawMotion==="reduce"||rawMotion===true||rawMotion==="1"?"reduce":
      rawMotion==="full"||rawMotion===false||rawMotion==="0"?"full":"system";
    const scale=Number(value.textScale);
    return {
      compact:value.compact===true,contrast:value.contrast===true,motion,
      textScale:SCALES.includes(scale)?scale:100,
      accentTheme:THEMES.includes(value.accentTheme)?value.accentTheme:"aurora",
      fontFamily:FONTS.includes(value.fontFamily)?value.fontFamily:"studio",
      contentWidth:WIDTHS.includes(value.contentWidth)?value.contentWidth:"standard",
      surfaceTone:SURFACES.includes(value.surfaceTone)?value.surfaceTone:"black"
    };
  }
  function equal(left,right){return JSON.stringify(normalize(left))===JSON.stringify(normalize(right));}
  function read(storage){
    try{
      const bundle=storage.getItem(BUNDLE_KEY);
      if(bundle){
        const parsed=JSON.parse(bundle);
        if(parsed&&parsed.version===2&&parsed.preferences&&typeof parsed.preferences==="object")
          return normalize(parsed.preferences);
      }
    }catch{/* Try the older per-setting keys before falling back. */}
    const raw={};
    try{
      raw.compact=storage.getItem(KEYS.compact)==="1";
      raw.contrast=storage.getItem(KEYS.contrast)==="1";
      const motion=storage.getItem(KEYS.motion);
      raw.motion=motion===null?"system":motion;
      raw.textScale=storage.getItem(KEYS.textScale);
      raw.accentTheme=storage.getItem(KEYS.accentTheme);
      raw.fontFamily=storage.getItem(KEYS.fontFamily);
      raw.contentWidth=storage.getItem(KEYS.contentWidth);
      raw.surfaceTone=storage.getItem(KEYS.surfaceTone);
      return normalize(raw);
    }catch{return normalize(DEFAULTS);}
  }
  function write(storage,preferences){
    const value=normalize(preferences);
    try{
      storage.setItem(BUNDLE_KEY,JSON.stringify({version:2,preferences:value}));
    }catch{return false;}
    try{
      Object.values(KEYS).filter(key=>key!==BUNDLE_KEY).forEach(key=>storage.removeItem(key));
      storage.removeItem(LEGACY_KEY);
    }catch{/* The versioned value is already safely committed. */}
    return true;
  }
  function reset(storage){
    try{
      Object.values(KEYS).forEach(key=>storage.removeItem(key));
      storage.removeItem(LEGACY_KEY);
      return true;
    }catch{return false;}
  }
  function isReducedMotion(preference,systemPrefersReduced){
    return preference==="reduce"||(preference==="system"&&systemPrefersReduced===true);
  }
  function affectsPreferenceKey(key){
    return key===null||key===BUNDLE_KEY||key===LEGACY_KEY||Object.values(KEYS).includes(key);
  }
  function getPreset(name){return PRESETS[name]?normalize(PRESETS[name]):null;}
  function getPresetName(preferences){
    return Object.keys(PRESETS).find(name=>equal(PRESETS[name],preferences))||"custom";
  }
  return Object.freeze({BUNDLE_KEY,KEYS,LEGACY_KEY,THEMES,FONTS,WIDTHS,SURFACES,SCALES,DEFAULTS,PRESETS,normalize,equal,read,write,reset,isReducedMotion,affectsPreferenceKey,getPreset,getPresetName});
});