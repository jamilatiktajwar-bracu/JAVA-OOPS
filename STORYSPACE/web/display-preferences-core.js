/* Shared, validated preference schema for browser storage and smoke tests. */
(function(root,factory){
  "use strict";
  const api=factory();
  if(typeof module==="object"&&module.exports)module.exports=api;
  if(root)root.StoryspaceDisplayPreferencesCore=api;
})(typeof globalThis!=="undefined"?globalThis:null,function(){
  "use strict";
  const KEYS=Object.freeze({
    compact:"storyspace.ui.compact",
    contrast:"storyspace.ui.highContrast",
    motion:"storyspace.ui.reduceMotion",
    textScale:"storyspace.ui.textScale",
    accentTheme:"storyspace.ui.accentTheme",
    fontFamily:"storyspace.ui.fontFamily",
    contentWidth:"storyspace.ui.contentWidth",
    surfaceTone:"storyspace.ui.surfaceTone"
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
  function normalize(input){
    const value=input&&typeof input==="object"?input:{};
    const rawMotion=value.motion;
    const motion=rawMotion==="reduce"||rawMotion===true||rawMotion==="1"?"reduce":
      rawMotion==="full"||rawMotion===false||rawMotion==="0"?"full":"system";
    const scale=Number(value.textScale);
    return {
      compact:value.compact===true,
      contrast:value.contrast===true,
      motion,
      textScale:SCALES.includes(scale)?scale:100,
      accentTheme:THEMES.includes(value.accentTheme)?value.accentTheme:"aurora",
      fontFamily:FONTS.includes(value.fontFamily)?value.fontFamily:"studio",
      contentWidth:WIDTHS.includes(value.contentWidth)?value.contentWidth:"standard",
      surfaceTone:SURFACES.includes(value.surfaceTone)?value.surfaceTone:"black"
    };
  }
  function read(storage){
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
      storage.setItem(KEYS.compact,value.compact?"1":"0");
      storage.setItem(KEYS.contrast,value.contrast?"1":"0");
      if(value.motion==="system")storage.removeItem(KEYS.motion);
      else storage.setItem(KEYS.motion,value.motion);
      storage.setItem(KEYS.textScale,String(value.textScale));
      storage.setItem(KEYS.accentTheme,value.accentTheme);
      storage.setItem(KEYS.fontFamily,value.fontFamily);
      storage.setItem(KEYS.contentWidth,value.contentWidth);
      storage.setItem(KEYS.surfaceTone,value.surfaceTone);
      storage.removeItem(LEGACY_KEY);
      return true;
    }catch{return false;}
  }
  function reset(storage){
    let success=true;
    try{
      Object.values(KEYS).forEach(key=>storage.removeItem(key));
      storage.removeItem(LEGACY_KEY);
    }catch{success=false;}
    return success;
  }
  function isReducedMotion(preference,systemPrefersReduced){
    return preference==="reduce"||(preference==="system"&&systemPrefersReduced===true);
  }
  function affectsPreferenceKey(key){
    return key===null||key===LEGACY_KEY||Object.values(KEYS).includes(key);
  }
  return Object.freeze({KEYS,LEGACY_KEY,THEMES,FONTS,WIDTHS,SURFACES,SCALES,DEFAULTS,normalize,read,write,reset,isReducedMotion,affectsPreferenceKey});
});