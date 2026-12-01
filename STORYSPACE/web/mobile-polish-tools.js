(function attach(root,factory){"use strict";const api=factory();if(typeof module==="object"&&module.exports)module.exports=api;if(root)root.StoryspaceMobilePolishTools=api;})(typeof window!=="undefined"?window:null,function createMobilePolishTools(){"use strict";
function shouldShowBackToTop(scrollY,isMobile=true,threshold=560,footerVisible=false,inputFocused=false){return!!isMobile&&!footerVisible&&!inputFocused&&Number(scrollY)>=Math.max(0,Number(threshold)||560);}
function motionBehavior(reducedMotion){return reducedMotion?"auto":"smooth";}
return Object.freeze({shouldShowBackToTop,motionBehavior});});
