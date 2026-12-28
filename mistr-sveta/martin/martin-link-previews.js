/* Authentic screenshots of actual destination screens. No generated illustrations. */
(function(global){
  'use strict';
  const rules=[
    ['.season-plan > summary','calendar','ms-preview-summary'],
    ['.shift-spot [data-ms-action="plan-edit"]','add','ms-preview-action'],
    ['.shift-spot [data-ms-action="go"][data-value="dictionary"]','dictionary','ms-preview-action'],
    ['.skill-shelf > details:first-child > summary','progress','ms-preview-summary'],
    ['.skill-shelf > details:nth-child(2) > summary','favourites','ms-preview-summary'],
    ['.ms-pocket-tool[data-value="dictionary"]','dictionary','ms-preview-pocket'],
    ['.ms-pocket-tool[data-value="planner"]','planner','ms-preview-pocket'],
    ['.ms-pocket-tool[data-value="career"]','career','ms-preview-pocket'],
    ['.ms-pocket-tool[data-value="profile"]','profile','ms-preview-pocket'],
    ['.ms-skill-library > summary','skills','ms-preview-summary'],
    ['.menu-program > summary','modules','ms-preview-summary']
  ];
  function enhance(root, programId){
    if(!root?.querySelectorAll)return;
    const id=['6323-k','6445-h','6444-h'].includes(programId)?programId:'6323-k';
    for(const [selector,key,variant] of rules){
      root.querySelectorAll(selector).forEach(el=>{
        if(el.querySelector(':scope > .ms-mini-preview'))return;
        const img=document.createElement('img');
        img.className='ms-mini-preview';
        img.src='previews-real/'+key+'-'+id+'.jpg';
        img.alt='';img.setAttribute('aria-hidden','true');
        img.decoding='async';img.loading='lazy';
        img.addEventListener('load',()=>{
          if(el.isConnected)el.classList.add('ms-preview-ready');
        },{once:true});
        img.addEventListener('error',()=>{
          img.remove();el.classList.remove('ms-preview-link',variant,'ms-preview-ready');
        },{once:true});
        el.append(img);el.classList.add('ms-preview-link',variant);
      });
    }
  }
  global.MartinLinkPreviews={enhance};
})(window);