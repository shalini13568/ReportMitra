"use strict";
(()=>{
 for(const [id,klass] of [["largeText","large-text"],["contrast","high-contrast"]]){
  const btn=document.getElementById(id);
  let enabled=false;
  try{enabled=localStorage.getItem("mitra-"+id)==="true";}catch{}
  function apply(){document.documentElement.classList.toggle(klass,enabled);btn.setAttribute("aria-pressed",String(enabled));}
  btn.onclick=()=>{enabled=!enabled;try{localStorage.setItem("mitra-"+id,String(enabled));}catch{}apply();};
  apply();
 }
})();
