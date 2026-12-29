#pragma once
const char page[] PROGMEM=R"pb(<!doctype html><html lang=zh><meta charset=utf-8><meta name=viewport content="width=device-width,initial-scale=1"><title>Pelican Lab 遥控器</title><style>body{font:16px system-ui;text-align:center;background:#f4f7f8;color:#182e37;user-select:none}#pad{width:264px;height:264px;margin:30px auto;border-radius:50%;background:linear-gradient(#bbd0d1,#bbd0d1) center/1px 100% no-repeat,linear-gradient(#bbd0d1,#bbd0d1) center/100% 1px no-repeat,#dfebeb;touch-action:none;display:grid;place-items:center}i{width:58px;height:58px;border-radius:50%;background:#007f77;box-shadow:0 5px 12px #0793}button{padding:15px 80px;color:white;border:0;background:#bd4020;border-radius:12px;font-size:18px}p{font-size:14px}</style><h2>Pelican Lab · PB-01</h2><b id=statusText>连接中</b><p id=data>等待遥测</p><div id=pad><i></i></div><p>向上前进，左右转向，松手停车</p><button id=kill>禁能停机</button><p>仅限台架测试，不能替代物理急停。</p><script>
let v=0,d=0,id=null,busy=false,stopped=false;
function release(){v=d=0;id=null;pad.firstChild.style.transform='none'}
pad.onpointerdown=e=>{pad.setPointerCapture(e.pointerId);id=e.pointerId;pad.onpointermove(e)}
pad.onpointermove=e=>{if(e.pointerId!==id||stopped)return;let a=pad.getBoundingClientRect(),x=e.clientX-a.left-132,y=e.clientY-a.top-132,r=Math.max(100,Math.hypot(x,y));v=Math.round(-y/r*200);d=Math.round(x/r*10);pad.firstChild.style.transform='translate('+x/r*100+'px,'+y/r*100+'px)'}
pad.onlostpointercapture=pad.onpointercancel=window.onblur=release;
async function post(force=false){if(busy&&!force)return;busy=true;
try{let r=await fetch('/drive?v='+v+'&d='+d+(stopped?'&stop=1':''),{method:'POST',headers:{'X-PB':'1'},signal:AbortSignal.timeout(280)});if(!r.ok)throw Error();let [a,f,t,rpm,s]=(await r.text()).split(',').map(Number);statusText.textContent=a?'已使能':f?'禁能 · 代码 '+f:'等待串口使能';data.textContent=(t/1000).toFixed(2)+'°　'+rpm+' rpm　'+(s/1000).toFixed(2)+' m/s'}catch{statusText.textContent='未连接控制板';release()}finally{busy=false}}
kill.onclick=()=>{stopped=true;release();post(true)};setInterval(post,80)
</script></html>)pb";
