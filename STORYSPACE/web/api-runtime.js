(function attach(root,factory){
  "use strict";
  const api=factory();
  if(typeof module==="object"&&module.exports)module.exports=api;
  if(root)root.StoryspaceApiRuntime=api;
})(typeof window!=="undefined"?window:globalThis,function createApiRuntime(){
  "use strict";
  function resolve(options={}){
    const configured=String(options.configured||"").trim();
    const hostname=String(options.hostname||"").toLowerCase();
    const protocol=String(options.protocol||"https:");
    const native=options.native===true;
    const local=["localhost","127.0.0.1","::1"].includes(hostname);
    if(configured){
      try{
        const url=new URL(configured,options.origin||protocol+"//"+hostname);
        const secure=url.protocol==="https:"||(!native&&local&&url.protocol==="http:");
        const sameOriginPath=!/^https?:\/\//i.test(configured)&&!native&&url.origin===(options.origin||url.origin);
        if(!secure&&!sameOriginPath)return{root:null,configured:false,reason:"The configured StorySpace API must use HTTPS."};
        if(url.username||url.password||url.search||url.hash)return{root:null,configured:false,reason:"The configured StorySpace API URL cannot contain credentials, query parameters or a fragment."};
        if(!/\/api\/?$/i.test(url.pathname))return{root:null,configured:false,reason:"The StorySpace API URL must end in /api."};
        return{root:url.href.replace(/\/+$/,""),configured:true,source:"configured",reason:""};
      }catch{return{root:null,configured:false,reason:"The configured StorySpace API URL is invalid."};}
    }
    if(native)return{root:null,configured:false,source:"native",reason:"Configure the HTTPS StorySpace API endpoint before building this app."};
    if(local)return{root:"http://localhost:8080/api",configured:true,source:"development",reason:""};
    if(hostname.endsWith(".github.io")||hostname==="github.io"){
      return{root:null,configured:false,source:"github-pages",reason:"Connect a deployed StorySpace API by setting the STORYSPACE_API_ROOT repository variable."};
    }
    return{root:"/api",configured:true,source:"same-origin",reason:""};
  }
  return Object.freeze({resolve});
});
