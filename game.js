'use strict'
const $=id=>document.getElementById(id),app=$('app'),world=$('world'),panel=$('panel'),pad=n=>('0'+n).slice(-2)
const chapters=script.split(/^#/m).slice(1).map(chunk=>{
 let [meta,...raw]=chunk.trim().split('\n'),[name,time,pov,img,place]=meta.split('|'),pic=+img
 let lines=[]
 for(let text of raw){
  if(text.startsWith('@')){pic=+text.slice(1);continue}
  let cond=''
  if(/^[+-]/.test(text)){cond=text.split(' ')[0];text=text.slice(cond.length+1)}
  lines.push({pic,cond,type:text[0],text:text.slice(1)})
 }
 return {name,time,pov,img:+img,place,lines}
})
let db={slots:[],ends:[],seen:[],starts:{},speed:40,music:false,volume:55}
try{Object.assign(db,JSON.parse(localStorage.getItem('offair1')||'{}'))}catch{}
let run=null,mode='home',auto=false,typing=false,timer,autoTimer,blink,tipping,complete,tab=0,ctx,mix,beat=0
const save=()=>{try{localStorage.setItem('offair1',JSON.stringify(db))}catch{tip('浏览器未允许存档，本次仅临时保存')}}
const copy=o=>JSON.parse(JSON.stringify(o)),curr=()=>chapters[run.ch],line=()=>curr().lines[run.i]
function tip(msg){$('tip').innerText=msg;$('tip').style.opacity=1;clearTimeout(tipping);tipping=setTimeout(()=>$('tip').style.opacity=0,1600)}
const glyph={start:'M6 4L19 12 6 20Z',load:'M4 11a8 8 0 1 1 2 7M4 5v6h6M12 7v6l4 2',album:'M3 4h18v16H3ZM3 17l6-6 5 5 3-3 4 4M16 8h.3',sound:'M3 12v6h4v-7H3a9 9 0 0 1 18 0h-4v7h4v-7',mute:'M3 9h4l5-4v14l-5-4H3ZM16 9l6 6m0-6-6 6',gear:'M12 2v3m0 14v3M2 12h3m14 0h3M5 5l2 2m10 10 2 2M5 19l2-2M17 7l2-2M19 12a7 7 0 1 1-14 0 7 7 0 1 1 14 0M14 12a2 2 0 1 1-4 0 2 2 0 1 1 4 0',menu:'M3 6h18M3 12h18M3 18h13'}
function icon(n){return '<svg width="21" height="21" viewBox="0 0 24 24" fill="'+(n==='start'?'currentColor':'none')+'" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="'+glyph[n]+'"/></svg>'}
function wave(){return '<span class="wave">'+[20,45,80,56,98,40,72,34,16].map((v,i)=>'<i style="--h:'+v+'%;--d:-'+i*.19+'s"></i>').join('')+'</span>'}
function sound(){
 if(!window.AudioContext&&!window.webkitAudioContext)return
 if(!ctx){ctx=new (window.AudioContext||window.webkitAudioContext)();mix=ctx.createGain();mix.connect(ctx.destination)}
 ctx.resume();mix.gain.value=db.music?db.volume/100:0
}
function note(freq,len=.16,vol=.09,delay=0,kind='sine'){
 if(!ctx||!db.music||document.hidden)return
 let o=ctx.createOscillator(),v=ctx.createGain(),t=ctx.currentTime+delay
 o.type=kind;o.frequency.value=freq;v.gain.setValueAtTime(.0001,t);v.gain.exponentialRampToValueAtTime(vol,t+.018);v.gain.exponentialRampToValueAtTime(.0001,t+len)
 o.connect(v).connect(mix);o.start(t);o.stop(t+len+.01)
}
setInterval(()=>{
 if(!ctx||!db.music||document.hidden)return
 let score=[0,7,14,16,19,16,14,7,-5,2,11,14,16,11,7,2,-3,4,12,14,16,19,12,4,-8,-1,7,9,14,9,7,-1]
 let root=run&&run.ch>=8&&run.ch<13?146.83:164.81
 let f=root*2**(score[beat%32]/12)
 note(f,2.7,.092);note(f*2.003,1.1,.021)
 if(beat%8===0)note(f/2,4,.13)
 if(beat%8===4)note(f*1.5,2,.045,.22)
 beat++
},480)
function tools(){return '<div class="tools"><button id="sound" class="icon" aria-label="背景音乐" aria-pressed="'+db.music+'">'+icon(db.music?'sound':'mute')+'</button><button id="options" class="icon" aria-label="游戏菜单">'+icon(run?'menu':'gear')+'</button></div>'}
function bindTools(){
 $('sound').onclick=()=>{db.music=!db.music;sound();save();note(660);$('sound').innerHTML=icon(db.music?'sound':'mute');$('sound').setAttribute('aria-pressed',db.music);tip(db.music?'配乐已开启':'声音已关闭')}
 $('options').onclick=settings
}
function reset(){clearInterval(timer);clearInterval(blink);clearTimeout(autoTimer);typing=false;complete=null}
function bg(n,force=false){
 if(world.dataset.n===String(n)&&!force)return
 world.dataset.n=n
 let focus=[70,31,48,50,43,51,52,45,69,47,49,59,54,63,51,50][n]
 world.innerHTML=n===-1?'<div class="homeBg"></div>':'<div class="shot" style="--bg:url('+n+'.webp);--focus:'+focus+'%"></div><div class="veil"></div>'
 if(n>=0&&!db.seen.includes(n))db.seen.push(n)
}
function home(){
 panel.close();reset();auto=false;run=null;mode='home';bg(-1)
 app.innerHTML='<header><div class="brand">'+wave()+'YUYE<span>RADIO<br>CLUB</span></div>'+tools()+'</header><div class="mast"><div class="title"><img alt="失频" src="title.svg"><strong>OFF AIR</strong></div><div class="tag">在电波消失以前，听我说。</div><div class="menu"><button id="start" class="slant primary">'+icon('start')+'开始游戏<small>NEW GAME</small></button><button class="slant" id="resume">'+icon('load')+'继续游戏<small>CONTINUE</small></button><button class="slant" id="album">'+icon('album')+'回忆放映室<small>GALLERY</small></button></div></div><div class="foot"><div><i class="dot"></i>海城大学广播站　/　FM 103.1</div><div class="mono">VOL. 01　✦　夏至</div></div>'
 bindTools()
 $('start').onclick=()=>{
  if(db.last)modal('重新开播','<p class="article">新游戏会替换自动进度。手动存档和已解锁的回忆会保留。</p><button id="again" class="solid red">开始新故事</button><button class="solid" id="keep">返回</button>',()=>{$('again').onclick=start;$('keep').onclick=()=>panel.close()})
  else start()
 }
 $('resume').onclick=()=>{if(db.last)restore(db.last);else if(db.slots.some(Boolean))slots();else tip('还没有存档，先开始游戏吧')}
 $('album').onclick=()=>gallery(0)
}
function start(){panel.close();run={ch:0,i:0,flags:{},book:[]};show()}
function restore(v){panel.close();run=copy(v);auto=false;show()}
function mark(){db.last=copy(run);save()}
function jump(c){run.ch=c;run.i=0;show()}
function show(){
 reset()
 let c=curr()
 if(run.i===0){db.starts[run.ch]=copy(run);note(392,.75);note(587,.92,.07,.17)}
 let l=line()
 while(l&&l.cond&&Boolean(run.flags[l.cond.slice(1)])!==(l.cond[0]==='+')){run.i++;l=line()}
 if(!l){if(run.ch>=16)return ending();return jump(run.ch+1)}
 bg(l.pic);mark()
 let next=c.lines[run.i+1]?.pic??chapters[run.ch+1]?.img
 if(next!=null&&next!==l.pic)(new Image).src=next+'.webp'
 app.innerHTML='<header><button class="now" id="chapter"><span>'+(run.ch>15?'END':pad(run.ch+1))+'</span>'+c.name+'　⌄<small>'+c.time+'　/　'+c.place+'</small></button>'+tools()+'</header><div id="scene"></div><div class="progress" style="width:'+100*(run.i+1)/c.lines.length+'%"></div>'
 bindTools();$('chapter').onclick=()=>gallery(0)
 if(l.type==='?'||l.type==='!'){mode='task';auto=false;$('scene').className='shroud';if(l.type==='?')choices(l);else task(l.text);return}
 mode='read'
 let isFace='屿星'.includes(l.type),star=l.type==='星',name=isFace?(star?'沈星野':'林屿'):l.type==='录'?'录音':c.pov+' · 心声',smile=l.text.startsWith('~'),text=l.text.replace(/^~/,'')
 $('scene').innerHTML='<div id="box">'+(isFace?'<div id="face"></div>':'')+'<div id="who" class="'+(star?'star':'')+'">'+name+'</div><div id="words"></div><div id="arrow">▼</div></div>'
 app.insertAdjacentHTML('beforeend','<div class="ctrl"><button id="prev">◁ 上句</button><button id="log">回看</button><button id="auto">自动</button><button id="slots">存读档</button><button id="hide">纯画面</button></div>')
 $('prev').onclick=previous;$('prev').disabled=!run.book.length
 $('log').onclick=historyPage;$('slots').onclick=slots;$('hide').onclick=()=>picture(l.pic)
 $('auto').onclick=()=>{auto=!auto;autoState(text)}
 $('scene').onclick=advance
 let j=0,face=$('face')
 function pose(n){if(face)face.style.backgroundPosition=(n*100/3)+'% '+(star?100:0)+'%'}
 pose(smile?3:0)
 if(face)blink=setInterval(()=>{if(!typing){pose(2);setTimeout(()=>pose(smile?3:0),150)}},3100)
 typing=true;$('arrow').hidden=true
 complete=()=>{clearInterval(timer);typing=false;$('words').textContent=text;$('arrow').hidden=false;pose(smile?3:0);autoState(text)}
 if(!db.speed)complete()
 else timer=setInterval(()=>{j++;$('words').textContent=text.slice(0,j);if(j%4===1&&face){pose(smile?3:Math.floor(j/4)%2);note(star?520:385,.05,.021)}if(j>=text.length)complete()},db.speed)
 if(auto)$('auto').className='active'
}
function autoState(text){
 clearTimeout(autoTimer);$('auto').className=auto?'active':'';$('auto').textContent=auto?'自动中':'自动'
 if(!typing&&auto)autoTimer=setTimeout(()=>{if(!panel.open)advance()},Math.max(1850,text.length*76))
}
function push(what){run.book.push({ch:run.ch,i:run.i,what,flags:{...run.flags}})}
function advance(){if(mode!=='read'||panel.open)return;if(typing)return complete();push(line().text.replace(/^~/,''));run.i++;show()}
function previous(){if(!run?.book.length)return;auto=false;let q=run.book.pop();Object.assign(run,{ch:q.ch,i:q.i,flags:q.flags});show()}
function choices(l){
 let [key,...opts]=l.text.split('|')
 $('scene').innerHTML='<div class="center"><strong>'+curr().pov+'　/　你的选择</strong>'+opts.map((s,i)=>'<button class="slant pick"><b>0'+(i+1)+'</b>'+s+'</button>').join('')+'</div>'
 document.querySelectorAll('.pick').forEach((el,i)=>el.onclick=()=>{
 push('选择 · '+opts[i]);note(493,.4)
 if(key==='end'){
 run.flags.love=i===0
 let score=['note','cut','truth','wish','photo','bring','sign'].filter(k=>run.flags[k]).length
 jump(i===2?16:(i===0&&score>=3?18:17))
 }else{run.flags[key]=i===0;run.i++;show()}
 })
}
function ending(){
 reset();mode='end';auto=false;let c=curr()
 if(!db.ends.includes(run.ch))db.ends.push(run.ch)
 save();app.innerHTML='<section class="end"><small>END　/　0'+(run.ch-15)+'　　已收集 '+db.ends.length+' / 3</small><h1>'+c.name+'</h1><button class="solid red" id="title">回到标题</button><button id="replay" class="solid">重选结局</button><button class="solid" id="mem">回忆放映室</button></section>'
 $('title').onclick=home;$('replay').onclick=()=>{let i=run.book.findLastIndex(x=>x.ch===15);run.book.length=i+1;previous()};$('mem').onclick=()=>gallery(2);note(392,3);note(493,3,.08,.25);note(587,3,.09,.5)
}
function task(id){
 const data={
 door:['演播室的门','把门把手压到底','压下把手'],knock:['隔着玻璃','敲两下桌面，让他看向你','敲桌面'],fade:['结束直播','把直播推子拉到最左，切断外放','切断外放'],tape:['红标签磁带','左右拖动磁带，找出背面的频率','记下频率'],radio:['校内监听','把红针调到磁带背面的频率','接通监听'],track:['终版七','点亮那条被静音的轨道','听完了'],stairs:['最后三层','连续踏上三层楼梯','上楼'],wind:['断掉的磁带','将散开的磁带卷回轴心','收好磁带'],right:['零号录音','把平衡推向最右边，听沈星野那一轨','戴好耳机'],send:['提交片尾','核对两个署名，交给值班老师','发送双人版']}
 let [title,desc,button]=data[id]
 $('scene').innerHTML='<section class="center"><div class="paper"><small>REC　/　'+pad(run.ch+1)+'</small><h2>'+title+'</h2><p id="hint">'+desc+'</p><div id="task"></div><button id="done" class="solid red">'+button+'　›</button></div></section>'
 let area=$('task'),done=$('done'),hint=$('hint')
 done.onclick=()=>{push('互动 · '+title);note(658,.45);run.i++;show()}
 done.disabled=id!=='send'
 if(id==='tape'){
 area.innerHTML='<div id="tape"></div><button class="solid" id="flip">↻　翻面</button>'
 let back=false
 function change(b){back=b;done.disabled=!b;hint.textContent=b?'B 面　·　FM 103.1 MHz':desc;note(246)}
 let turn=window.mountTape?.($('tape'),change)
 if(!turn){turn=()=>{change(!back);$('tape').innerHTML='<div class="fake">'+(back?'B　FM 103.1':'A　LAST TAKE')+'<br>◉ ━━━ ◉</div>'};turn();turn();$('tape').onclick=turn}
 $('flip').onclick=turn
 }else if(id==='radio'){
 area.innerHTML='<div id="freq"></div><div id="meter"></div><input id="dial" type="range" min="880" max="1080" value="970" aria-label="频率"><button id="minus" class="solid">−</button><button id="seek" class="solid">自动搜台</button><button id="plus" class="solid">＋</button>'
 let d=$('dial')
 function tune(){let v=+d.value;if(Math.abs(v-1031)<=2&&document.activeElement===d){v=1031;d.value=v}
 $('freq').textContent=(v/10).toFixed(1)+' MHz';$('meter').style.setProperty('--p',(v-880)/2+'%');done.disabled=v!==1031;hint.textContent=done.disabled?desc:'信号锁定　·　六月二十八日，星期五';note(done.disabled?v/5:660,.13,.055)}
 d.oninput=tune;$('minus').onclick=()=>{d.stepDown();tune()};$('plus').onclick=()=>{d.stepUp();tune()};$('seek').onclick=()=>{d.value=1031;tune()};tune()
 }else if(id==='knock'||id==='stairs'){
 let left=id==='knock'?2:3;area.innerHTML='<button id="knock">'+button+' ×'+left+'</button>';done.hidden=true
 $('knock').onclick=()=>{note(145,.21,.28,0,'triangle');left--;$('knock').textContent=button+' ×'+left;if(!left){done.disabled=false;done.click()}}
 }else if(id==='track'){
 area.innerHTML=['01　林屿','02　海浪','03　别放'].map((x,i)=>'<button class="row track">'+x+'　　 '+wave()+'　'+(i===2?'静音':'播放')+'</button>').join('')
 document.querySelectorAll('.track').forEach((el,i)=>el.onclick=()=>{note([330,196,440][i],.6);hint.textContent=['“这里是海城大学。”','浪花拍岸，有人小声数到了七。','“声音采集、后期，沈星野。”'][i];if(i===2){el.innerHTML='03　沈星野　　'+wave()+'　已恢复';done.disabled=false}})
 }else if(id==='send'){area.innerHTML='<p>主播　林屿<br>录音制作　沈星野</p><br>'}
 else{
 let rev=id==='fade'
 area.innerHTML='<div id="gauge" class="mono"></div><input id="dial" aria-label="'+title+'" type="range" value="'+(rev?100:0)+'"><button id="assist" class="solid">'+({fade:'一键静音',right:'切到右声道',door:'推门',wind:'转动卷轴'}[id])+'</button>'
 let d=$('dial')
 function update(){let val=+d.value;done.disabled=rev?val>3:val<97;$('gauge').innerText=(id==='right'?'L　':'')+val+' %'+(id==='right'?'　R':'');if(!done.disabled){note(493);hint.textContent={fade:'直播已结束',right:'右声道已接通',door:'门开了',wind:'最后一圈，正好合上'}[id]}}
 d.oninput=update;$('assist').onclick=()=>{d.value=rev?0:100;update()};update()
 }
}
function modal(title,html,bind,back){
 auto=false;clearTimeout(autoTimer);if($('auto'))autoState('')
 panel.innerHTML='<div class="panelTop"><h2>'+title+'</h2><button id="cross" aria-label="关闭">'+(back?'↩':'×')+'</button></div><div class="page">'+html+'</div>'
 $('cross').onclick=back||(()=>panel.close())
 if(!panel.open)panel.showModal();panel.scrollTop=0;bind?.()
}
function settings(){
 modal('系统设置','<div class="article">音乐与音效　<button id="music" class="solid">'+(db.music?'已开启':'已关闭')+'</button><input id="volume" type="range" value="'+db.volume+'" aria-label="音量">文字速度<div class="tabs">'+['慢读','标准','快速','瞬时'].map((x,i)=>'<button class="speed '+(db.speed===[75,40,20,0][i]?'chosen':'')+'">'+x+'</button>').join('')+'</div><p>轻点画面显示整句，再点继续。选择时自动播放暂停。键盘支持空格、左右键和 Esc。进度只保存在当前浏览器。</p></div><br><button class="solid" id="records">存读档</button><button class="solid" id="archive">回忆放映室</button>'+(run?'<button class="solid red" id="quit">标题画面</button>':''),()=>{
 $('music').onclick=()=>{$('sound').click();settings()}
 $('volume').oninput=e=>{db.volume=+e.target.value;if(db.music)sound();save()}
 document.querySelectorAll('.speed').forEach((el,i)=>el.onclick=()=>{db.speed=[75,40,20,0][i];save();settings()})
 $('archive').onclick=()=>gallery(0);$('records').onclick=slots;if(run)$('quit').onclick=home
 })
}
function historyPage(){
 modal('对白回看',run.book.slice(-60).map(({ch,what,i})=>{
 let q=chapters[ch].lines[i];return '<div class="row"><small>'+pad(ch+1)+' / '+({屿:'林屿',星:'沈星野',录:'录音','.':chapters[ch].pov}[q.type]||'操作')+'</small><br>'+what+'</div>'
 }).join('')||'故事刚刚开始。');panel.scrollTop=panel.scrollHeight
}
function slots(){
 modal('存读档',[db.last,...[0,1,2].map(i=>db.slots[i])].map((s,i)=>'<div class="row"><small>'+(i?'SAVE 0'+i:'AUTO')+'</small>　'+(s?chapters[s.ch].name+' · 第 '+(s.i+1)+' 段':'空白存档')+'<br>'+(s?'<button class="solid read" data-n="'+i+'">读取</button>':'')+(run&&i?'<button class="solid write" data-n="'+(i-1)+'">'+(s?'覆盖':'保存')+'</button>':'')+'</div>').join(''),()=>{
 document.querySelectorAll('.read').forEach(el=>el.onclick=()=>restore(+el.dataset.n?db.slots[+el.dataset.n-1]:db.last))
 document.querySelectorAll('.write').forEach(el=>el.onclick=()=>{let i=+el.dataset.n;if(db.slots[i]&&el.innerText!=='确认覆盖'){el.innerText='确认覆盖';return}db.slots[i]=copy(run);save();slots()})
 })
}
const captions=['白塔下的晚霞','等人的走廊','亮着的红灯','空掉的副麦','晚安，海城','明天的声音','红针','风吹散底稿','隔着玻璃','零号磁带','雨棚下','雨过天台','追上去','四分钟','试音合照','西堤的太阳']
function gallery(index){
 tab=index
 let groups=['章节','画集','结局','手记'],html='<div class="tabs">'+groups.map((x,i)=>'<button class="group '+(i===tab?'chosen':'')+'">'+x+'</button>').join('')+'</div>'
 if(tab===3)html+='<button class="row" id="note0">林屿　/　没寄出的车票</button><button class="row" id="note1">沈星野　/　原始录音清单</button>'
 else{
 let ids=Array.from({length:tab===2?3:16},(_,i)=>tab===2?i+16:i)
 html+='<div class="tiles">'+ids.map(i=>{
 let open=tab===0?db.starts[i]:tab===1?db.seen.includes(i):db.ends.includes(i)
 return '<button class="tile" data-n="'+i+'" '+(open?'':'disabled')+'><img alt="" src="'+(open?(tab===1?i:chapters[i].img):3)+'.webp"><span><b>'+pad(tab===2?i-15:i+1)+'</b> '+(open?(tab===1?captions[i]:chapters[i].name):'未解锁')+'</span></button>'
 }).join('')+'</div>'
 }
 modal('回忆放映室',html,()=>{
 document.querySelectorAll('.group').forEach((el,i)=>el.onclick=()=>gallery(i))
 document.querySelectorAll('.tile').forEach(el=>el.onclick=()=>{
 let i=+el.dataset.n;if(tab===1)return picture(i,true)
 let c=chapters[i]
 modal(c.name,'<img class="full" src="'+c.img+'.webp" alt=""><p class="article">'+c.pov+'　·　'+c.place+'　/　'+c.time+'</p><p class="article">从这里重读会更新自动进度，手动存档不变。</p><button id="reread" class="solid red">从这里重读</button>',()=>{$('reread').onclick=()=>restore(db.starts[i])},()=>gallery(tab))
 })
 if(tab===3)for(let i of [0,1])$('note'+i).onclick=()=>modal(i?'沈星野的工作本':'林屿的草稿箱','<div class="article"><img class="full" src="'+(i?8:0)+'.webp">'+(i?'周一，渔港。修船师傅哼歌，左声道有风。<br>周二，菜市。塑料棚顶落雨，记得补录空场。<br>周三，宿舍楼下。他在五楼叫我上去拿伞。<br><br>最后这条不交，自己留。':'北岸到海城。上铺，靠窗那头。<br>去的那天不要送了。我怕你在站台上冲我挥手，我会开始后悔。<br><br>算了。你要是来，站在五号车厢那边。')+'</div>',null,()=>gallery(3))
 })
}
function picture(i,fromGallery=false){
 modal(captions[i],'<img alt="'+captions[i]+'" class="full" src="'+i+'.webp"><div class="tabs"><button id="left">← 上一张</button><button id="right">下一张 →</button></div>',()=>{
 for(let d of [-1,1])$(d<0?'left':'right').onclick=()=>picture(db.seen[(db.seen.indexOf(i)+d+db.seen.length)%db.seen.length],fromGallery)
 },fromGallery?()=>gallery(1):null)
}
document.addEventListener('keydown',e=>{
 if(panel.open||e.repeat||e.target.tagName==='INPUT')return
 if(e.key==='Escape'&&mode!=='end')settings()
 if(mode!=='read')return
 if(e.key==='ArrowLeft')previous()
 if(e.key==='ArrowRight'||(e.code==='Space'&&e.target.tagName!=='BUTTON')){e.preventDefault();advance()}
})
document.addEventListener('pointerdown',()=>{if(db.music)sound()},{passive:true})
const fx=$('fx'),g=fx.getContext('2d'),reduced=matchMedia('(prefers-reduced-motion:reduce)').matches
function resize(){fx.width=innerWidth;fx.height=innerHeight}resize();addEventListener('resize',resize)
if(!reduced){
 document.addEventListener('pointermove',e=>{if(e.pointerType!=='mouse')return;world.style.setProperty('--px',(e.clientX/innerWidth-.5)*-1.7+'vw');world.style.setProperty('--py',(e.clientY/innerHeight-.5)*-1.7+'vh')})
 let motes=Array.from({length:125},()=>[Math.random(),Math.random(),Math.random()]),last=0
 function render(ms){
 requestAnimationFrame(render)
 if(ms-last<32)return;last=ms
 let w=fx.width,h=fx.height,t=ms/1000,n=+world.dataset.n,rain=n===10||n===11
 g.clearRect(0,0,w,h)
 for(let [x,y,z] of motes.slice(0,rain?125:48)){
  g.globalAlpha=.13+.45*z
  g.fillStyle=rain?'#fff7d9':z>.72?'#d3241b':n<0?'#251813':'#fff4db'
  g.save();g.translate(((x-t*(rain?.13:.022)*(1+z))%1+1)%1*w,(y+t*(rain?.93:.037)*(.45+z))%1*h)
  g.rotate(rain?.22:t*(1+z)+x*7);g.fillRect(0,0,rain?1:1+z*2,rain?z*26:1+z**4*12);g.restore()
 }
 }
 requestAnimationFrame(render)
}
home()
