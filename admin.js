const lineCanvas=document.getElementById("lineChart"), donutCanvas=document.getElementById("donutChart");
function setupCanvas(canvas){const dpr=window.devicePixelRatio||1;const rect=canvas.getBoundingClientRect();canvas.width=rect.width*dpr;canvas.height=rect.height*dpr;const ctx=canvas.getContext("2d");ctx.scale(dpr,dpr);return{ctx,w:rect.width,h:rect.height}}
function drawLine(){
 if(!lineCanvas)return;const{ctx,w,h}=setupCanvas(lineCanvas);ctx.clearRect(0,0,w,h);
 const pad={l:38,r:12,t:12,b:28},data=[32,42,38,51,47,64,58,76,70,84,79,92],labels=["Oca","Şub","Mar","Nis","May","Haz","Tem","Ağu","Eyl","Eki","Kas","Ara"];
 ctx.strokeStyle="#edf1f6";ctx.lineWidth=1;for(let i=0;i<5;i++){let y=pad.t+(h-pad.t-pad.b)*i/4;ctx.beginPath();ctx.moveTo(pad.l,y);ctx.lineTo(w-pad.r,y);ctx.stroke()}
 ctx.fillStyle="#8a9bb0";ctx.font="11px Segoe UI";labels.forEach((v,i)=>{let x=pad.l+(w-pad.l-pad.r)*i/(labels.length-1);ctx.textAlign="center";ctx.fillText(v,x,h-7)})
 const pts=data.map((v,i)=>({x:pad.l+(w-pad.l-pad.r)*i/(data.length-1),y:pad.t+(h-pad.t-pad.b)*(1-v/100)}));
 const grad=ctx.createLinearGradient(0,pad.t,0,h-pad.b);grad.addColorStop(0,"rgba(23,105,224,.22)");grad.addColorStop(1,"rgba(23,105,224,0)");
 ctx.beginPath();ctx.moveTo(pts[0].x,h-pad.b);pts.forEach(p=>ctx.lineTo(p.x,p.y));ctx.lineTo(pts.at(-1).x,h-pad.b);ctx.closePath();ctx.fillStyle=grad;ctx.fill();
 ctx.beginPath();pts.forEach((p,i)=>i?ctx.lineTo(p.x,p.y):ctx.moveTo(p.x,p.y));ctx.strokeStyle="#1769e0";ctx.lineWidth=3;ctx.lineCap="round";ctx.lineJoin="round";ctx.stroke();
 pts.forEach(p=>{ctx.beginPath();ctx.arc(p.x,p.y,3.5,0,Math.PI*2);ctx.fillStyle="#fff";ctx.fill();ctx.strokeStyle="#1769e0";ctx.stroke()})
}
function drawDonut(){
 if(!donutCanvas)return;const{ctx,w,h}=setupCanvas(donutCanvas);ctx.clearRect(0,0,w,h);const cx=w/2,cy=h/2,r=Math.min(w,h)*.34;const vals=[46,28,16,10],colors=["#1769e0","#34c8d8","#79a7e8","#cbd5e1"];let start=-Math.PI/2;
 vals.forEach((v,i)=>{ctx.beginPath();ctx.arc(cx,cy,r,start,start+Math.PI*2*v/100);ctx.lineWidth=22;ctx.strokeStyle=colors[i];ctx.stroke();start+=Math.PI*2*v/100});
 ctx.fillStyle="#10233f";ctx.textAlign="center";ctx.font="800 22px Segoe UI";ctx.fillText("%46",cx,cy-2);ctx.fillStyle="#718096";ctx.font="12px Segoe UI";ctx.fillText("Organik",cx,cy+18)
}
window.addEventListener("load",()=>{drawLine();drawDonut()});window.addEventListener("resize",()=>{drawLine();drawDonut()});
const sidebar=document.querySelector(".admin-sidebar"),toggle=document.querySelector(".admin-menu-toggle");
if(toggle&&sidebar)toggle.addEventListener("click",()=>sidebar.classList.toggle("open"));
