/* Pointer spotlight follows the visitor, without changing stored progress. */
(function(){'use strict';
document.addEventListener('pointermove',ev=>{
 if(ev.pointerType==='touch')return;
 const target=ev.target.closest?.('.ms-badge-map .ms-skill-badge');
 const frame=target?.querySelector('.ms-skill-photo');
 if(!frame)return;
 const rect=frame.getBoundingClientRect();
 if(!rect.width||!rect.height)return;
 frame.style.setProperty('--spot-x',Math.max(0,Math.min(100,(ev.clientX-rect.left)/rect.width*100)).toFixed(1)+'%');
 frame.style.setProperty('--spot-y',Math.max(0,Math.min(100,(ev.clientY-rect.top)/rect.height*100)).toFixed(1)+'%');
},{passive:true});
})();