(function(root,factory){
  "use strict";
  const api=factory();
  if(typeof module!=="undefined"&&module.exports)module.exports=api;
  if(root)root.StoryspaceCollectionCovers=api;
})(typeof window!=="undefined"?window:null,function(){
  "use strict";
  const styles=Object.freeze(["mosaic","spotlight","triptych","minimal"]);
  const limits=Object.freeze({mosaic:4,spotlight:1,triptych:3,minimal:0});
  function normalize(value){return styles.includes(value)?value:"mosaic"}
  function imageLimit(value){return limits[normalize(value)]}
  return Object.freeze({styles,normalize,imageLimit});
});
