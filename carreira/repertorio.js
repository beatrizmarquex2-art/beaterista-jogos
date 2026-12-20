(()=>{
 const root=document.getElementById("repertorio");if(!root)return;
 const $=sel=>root.querySelector(sel);
 const nav=$("#rp-shelf"),grid=$("#rp-grid"),find=$("#rp-search");
 if(!nav||!grid||!find)return;
 const panels=[...grid.querySelectorAll(".rp-category-panel")];
 const radios=[...root.querySelectorAll(".rp-cat-radio")];
 const normalize=s=>s.normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase();
 const render=()=>{
  const q=normalize(find.value.trim()), active=radios.find(r=>r.checked)?.value||"0";
  let visible=0;
  panels.forEach(panel=>{
   const selected=active==="all"||active===panel.dataset.group;
   let matched=0;
   panel.querySelectorAll("article.rp-book").forEach(b=>{
    const show=!q||normalize(b.dataset.search||"").includes(q);
    b.hidden=!show;
    if(show)matched++;
   });
   panel.hidden=selected&&matched===0;
   if(selected)visible+=matched;
  });
  $("#rp-status").textContent=visible?visible+(visible===1?" livro":" livros"):"Nenhum livro encontrado nesta categoria.";
 };
 radios.forEach(r=>r.addEventListener("change",()=>{find.value="";render()}));
 find.addEventListener("input",render);
 function updateArrows(){$("#rp-prev").disabled=nav.scrollLeft<=2;$("#rp-next").disabled=nav.scrollLeft+nav.clientWidth>=nav.scrollWidth-2;}
 nav.addEventListener("scroll",updateArrows,{passive:true});window.addEventListener("resize",updateArrows);
 $("#rp-prev").onclick=()=>nav.scrollBy({left:-nav.clientWidth*.75,behavior:"smooth"});
 $("#rp-next").onclick=()=>nav.scrollBy({left:nav.clientWidth*.75,behavior:"smooth"});
 root.querySelectorAll(".rp-enhancement").forEach(e=>e.hidden=false);
 requestAnimationFrame(updateArrows);
 render();
})();
