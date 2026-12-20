const icons={
 logo:'<path d="M4 8l8-4 8 4-8 4-8-4z M4 12l8 4 8-4 M4 16l8 4 8-4"/>',
 grid:'<rect x="3" y="3" width="8" height="8" rx="2"/><rect x="14" y="3" width="7" height="8" rx="2"/><rect x="3" y="14" width="8" height="7" rx="2"/><rect x="14" y="14" width="7" height="7" rx="2"/>',
 list:'<path d="M9 6h12M9 12h12M9 18h12M3 6h2M3 12h2M3 18h2"/>',
 folder:'<path d="M3 7V5a2 2 0 012-2h5l2 3h7a2 2 0 012 2v10a2 2 0 01-2 2H5a2 2 0 01-2-2V7z"/>',
 pulse:'<path d="M2 12h5l3-8 4 16 3-8h5"/>',
 settings:'<path d="M12 3l2 3 3-.5 1.5 3 3 1v5l-3 1-1.5 3-3-.5-2 3-2-3-3 .5-1.5-3-3-1v-5l3-1 1.5-3 3 .5z"/><circle cx="12" cy="12" r="3"/>',
 play:'<path d="M8 5l12 7-12 7z"/>',pause:'<path d="M8 5v14M16 5v14"/>',
 plus:'<path d="M12 5v14M5 12h14"/>',clock:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
 cpu:'<rect x="5" y="5" width="14" height="14" rx="3"/><rect x="9" y="9" width="6" height="6" rx="1"/><path d="M9 2v3m6-3v3M9 19v3m6-3v3M2 9h3m-3 6h3m14-6h3m-3 6h3"/>',
 check:'<path d="M5 12l4 4L19 6"/>', merge:'<circle cx="6" cy="5" r="2"/><circle cx="6" cy="19" r="2"/><circle cx="18" cy="5" r="2"/><path d="M6 7v10m12-10c0 7-12 3-12 10"/>',
 search:'<circle cx="10" cy="10" r="6"/><path d="M15 15l5 5"/>',chev:'<path d="M9 5l7 7-7 7"/>',x:'<path d="M6 6l12 12M18 6L6 18"/>',
 code:'<path d="M8 6l-6 6 6 6m8-12l6 6-6 6m-3-15l-2 18"/>',
 file:'<path d="M6 3h8l5 5v13H6z M14 3v6h5M9 13h7m-7 4h7"/>',
 terminal:'<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M7 9l3 3-3 3m6 0h4"/>',
 bolt:'<path d="M13 2L4 14h7l-1 8 10-13h-7z"/>',
 shield:'<path d="M12 2l8 4v6c0 5-4 8-8 10-4-2-8-5-8-10V6z"/><path d="M8 12l3 3 5-6"/>',
 refresh:'<path d="M20 8a8 8 0 10.5 7M20 3v5h-5"/>'
};
const icon=n=>'<svg viewBox="0 0 24 24" aria-hidden="true">'+(icons[n]||'')+'</svg>';
const esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let S=null, page='board', selected=null, tab='overview', modal=null, query='', filter='all', listStage='all', last='', timer;
const laneInfo=[['queued','#8898a6'],['analyzing','#578bd0'],['developing','#8a73d2'],['testing','#d6a14a'],['review','#168c7f']];
const navs=[['board','grid','工作台'],['tasks','list','任务管理'],['logs','pulse','日志中心'],['projects','folder','项目管理'],['settings','settings','模型与设置']];
const name=s=>S.labels[s]||s;
const tag=t=>'<span class="tag '+(t.type==='Bug'?'bug':'future')+'">'+esc(t.type)+'</span><span class="tag '+t.priority.toLowerCase()+'">'+t.priority+'</span>';
const short=d=>new Date(d).toLocaleString('zh-CN',{month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hour12:false});
function btn(label,action,ico='',cls='',extra=''){return '<button class="btn '+cls+'" data-action="'+action+'" '+extra+'>'+(ico?icon(ico):'')+label+'</button>'}
function shell(){
 const nav=navs.map(([id,ic,label])=>'<button class="nav '+(page===id?'active':'')+'" data-page="'+id+'" title="'+label+'">'+icon(ic)+'<span class="navText">'+label+'</span></button>').join('');
 return '<div class="shell"><aside class="sidebar"><div class="brand"><div class="mark">'+icon('logo')+'</div><div class="brandText"><b>FlowForge</b><small>研发工作台</small></div></div><div class="navlabel">WORKSPACE</div>'+nav+'<div class="sidefoot"><div><span class="dot"></span>本地演示环境</div><div class="muted">FlowForge · v1.0</div></div></aside><main class="main"><header class="topbar"><div class="crumb">工作空间 '+icon('chev')+' <b>'+navs.find(n=>n[0]===page)[2]+'</b></div><div class="topright"><span class="demo">● 演示模式</span><span class="avatar">FF</span></div></header><div class="content">'+content()+'</div></main></div>';
}
function content(){if(page==='board')return board();if(page==='tasks')return taskList();if(page==='logs')return logsPage();if(page==='projects')return projectsPage();return settingsPage();}
function card(t){return '<button class="card" data-task="'+t.id+'"><div class="cardMeta"><div class="tags">'+tag(t)+'</div><span>#'+t.id+'</span></div><h3>'+esc(t.title)+'</h3><div class="cardFoot"><span>'+icon('folder')+' '+esc(t.project)+'</span><span>'+ (t.source==='日志'?icon('pulse')+' 日志':'禅道')+'</span></div></button>'}
function filtered(){return S.tasks.filter(t=>(filter==='all'||t.project===filter)&&(!query||[t.title,t.id,t.project,t.type].join(' ').toLowerCase().includes(query.toLowerCase())))}
function stats(){
 const active=S.tasks.filter(t=>['analyzing','developing','testing'].includes(t.stage)).length;
 const rows=[['任务总数',S.tasks.length,'list','全部研发任务'],['执行中',active,'cpu',S.running?'调度器运行中':'调度器已暂停'],['待合并',S.tasks.filter(t=>t.stage==='review').length,'merge','等待确认合并'],['已合并',S.tasks.filter(t=>t.stage==='merged').length,'shield','已回写禅道']];
 return '<div class="stats">'+rows.map(([l,n,i,f])=>'<div class="stat"><div class="statTop">'+l+'<span class="statIcon">'+icon(i)+'</span></div><div class="statNum">'+n.toString().padStart(2,'0')+'</div><div class="statFoot">'+f+'</div></div>').join('')+'</div>';
}
function board(){
 const tasks=filtered();
 const opts=['all',...S.projects.map(p=>p.name)].map(p=>'<option value="'+esc(p)+'" '+(filter===p?'selected':'')+'>'+(p==='all'?'全部项目':esc(p))+'</option>').join('');
 return '<section class="hero"><div class="heroText"><div class="eyebrow">AI DEVELOPMENT WORKSPACE</div><h1>禅道 AI 研发工作台</h1><p>从需求与日志出发，追踪代码开发、测试验证和合并交付。</p></div><div class="heroActions">'+btn(S.running?'暂停调度':'启动调度','run',S.running?'pause':'play','lime')+btn('新建任务','create','plus','ghostHero')+'</div></section>'+stats()+
 '<div class="sectionHead"><div><h2>任务流水线</h2><div class="sub">按执行阶段查看当前任务</div></div><div class="toolbar"><label class="search">'+icon('search')+'<input id="search" placeholder="搜索任务" value="'+esc(query)+'"></label><select id="filter">'+opts+'</select></div></div>'+
 '<div class="board">'+laneInfo.map(([stage,color])=>{const items=tasks.filter(t=>t.stage===stage);return '<section class="lane" style="--lc:'+color+'"><div class="laneHead"><span class="laneDot"></span>'+name(stage)+'<span class="laneCount">'+items.length+'</span></div>'+(items.map(card).join('')||'<div class="empty">暂无任务</div>')+'</section>'}).join('')+'</div>'+
 '<div class="bottomGrid"><section class="panel"><div class="row"><h3>最近执行动态</h3><button class="linkBtn" data-page="tasks">全部任务 →</button></div>'+S.tasks.flatMap(t=>t.events.map(e=>({...e,id:t.id}))).sort((a,b)=>b.at.localeCompare(a.at)).slice(0,3).map(e=>'<button class="activity" data-task="'+e.id+'">'+icon('pulse')+'<span>'+esc(e.message)+' · #'+e.id+'<small>'+short(e.at)+'</small></span></button>').join('')+'</section><section class="panel"><div class="row"><h3>运行日志</h3><button class="linkBtn" data-page="logs">查看日志 →</button></div>'+S.logs.slice(0,3).map(logRow).join('')+'</section></div>';
}
function logRow(l){return '<div class="activity">'+icon('terminal')+'<span><span class="tag '+(l.level==='ERROR'?'bug':'p1')+'">'+esc(l.level)+'</span> '+esc(l.message)+'<small>'+esc(l.project)+' · '+short(l.at)+(l.taskId?' · <button class="linkBtn" data-task="'+l.taskId+'">#'+l.taskId+'</button>':'')+'</small></span></div>'}
function taskList(){
 return '<div class="row"><h1 class="pageTitle">任务管理</h1>'+btn('新建任务','create','plus','primary')+'</div><p class="pageIntro">查看全部任务及其执行结果。</p><section class="panel"><div class="toolbar"><label class="search">'+icon('search')+'<input id="search" placeholder="搜索任务" value="'+esc(query)+'"></label><select id="stageFilter">'+[['all','全部阶段'],...Object.entries(S.labels)].map(([k,v])=>'<option value="'+k+'" '+(listStage===k?'selected':'')+'>'+v+'</option>').join('')+'</select></div><div class="stack spaced">'+(filtered().filter(t=>listStage==='all'||t.stage===listStage).map(t=>'<button class="projectRow" data-task="'+t.id+'"><span><span class="tags">'+tag(t)+' <code>#'+t.id+'</code></span><h3>'+esc(t.title)+'</h3><span class="muted">'+esc(t.project)+'</span></span><span class="tag">'+name(t.stage)+'</span></button>').join('')||'暂无匹配任务')+'</div></section>';
}
function logsPage(){return '<div class="row"><h1 class="pageTitle">日志中心</h1>'+btn('模拟异常日志','log','plus','primary')+'</div><p class="pageIntro">查看异常记录，模拟日志自动创建 Bug 的链路。</p><section class="panel">'+S.logs.map(logRow).join('')+'</section>'}
function projectsPage(){return '<div class="row"><h1 class="pageTitle">项目管理</h1>'+btn('新增项目','project','plus','primary')+'</div><p class="pageIntro">配置项目代码路径和目标分支。演示模式不会访问本机代码目录。</p><section class="panel">'+S.projects.map(p=>'<div class="projectRow"><div><b>'+esc(p.name)+'</b><div><code>'+esc(p.repo)+'</code></div><small class="muted">目标分支 · '+esc(p.branch)+'</small></div>'+btn('编辑','editProject','settings','','data-id="'+esc(p.id)+'"')+'</div>').join('')+'</section>'}
function settingsPage(){const c=S.config;return '<h1 class="pageTitle">模型与设置</h1><p class="pageIntro">配置演示执行器参数，保存后应用到工作台。</p><form id="settingsForm" class="panel stack"><h3>AI 模型配置</h3><div class="formGrid"><label class="field">模型选择<select name="model" required>'+S.models.map(m=>'<option value="'+esc(m.id)+'" '+(c.model===m.id?'selected':'')+'>'+esc(m.label+' · '+m.description)+'</option>').join('')+'</select></label><label class="field">思考强度<select name="effort">'+['low','medium','high','xhigh','max'].map(v=>'<option '+(c.effort===v?'selected':'')+' value="'+v+'">'+({low:'低',medium:'中',high:'高',xhigh:'极高',max:'最大'}[v])+'</option>').join('')+'</select></label><label class="field">上下文长度（tokens）<input name="context" type="number" min="1024" max="1050000" value="'+c.context+'" required></label><label class="field">最大并发数<input name="concurrency" type="number" min="1" max="8" value="'+c.concurrency+'" required></label></div><label class="check"><input type="checkbox" name="autoLogs" '+(c.autoLogs?'checked':'')+'>异常日志自动创建 Bug</label><div><button class="btn primary" type="submit">'+icon('check')+'保存配置</button></div></form><section class="panel spaced"><h3>演示数据</h3><p class="muted">重置将恢复初始模拟任务、项目和日志。</p>'+btn('重置演示数据','reset','refresh')+'</section>'}
function drawer(){
 const t=S.tasks.find(t=>t.id===selected);if(!t)return '';
 const tabs=[['overview','原始需求'],['steps','任务拆解'],['changes','代码改动'],['tests','测试结果'],['events','执行记录'],['mr','合并请求']];
 let body='';
 if(tab==='overview')body='<section class="panel"><h3>原始需求</h3><p>'+esc(t.description)+'</p><div class="statusline"><span>'+icon('folder')+'</span>'+esc(t.project)+'</div><div class="statusline"><span>'+icon('code')+'</span><code>'+esc(t.branch)+'</code></div><div class="statusline"><span>'+icon('clock')+'</span>创建于 '+short(t.createdAt)+'</div><p class="muted">来源 · '+esc(t.source)+'</p></section>';
 if(tab==='steps')body='<section class="panel"><h3>执行计划</h3>'+(t.steps.length?t.steps.map((s,i)=>'<div class="statusline"><span>'+String(i+1).padStart(2,'0')+'</span>'+esc(s)+'</div>').join(''):'<p class="muted">等待分析后生成任务拆解。</p>')+'</section>';
 if(tab==='changes')body=t.changes.length?t.changes.map(c=>'<section class="panel"><h3>'+esc(c.file)+'</h3><span class="tag future">+'+c.added+'</span> <span class="tag bug">-'+c.removed+'</span><pre>'+esc(c.patch)+'</pre></section>').join(''):'<section class="panel">暂无代码改动</section>';
 if(tab==='tests')body=t.tests?'<section class="panel"><h3>测试报告</h3><div class="statNum">'+t.tests.passed+' / '+(t.tests.passed+t.tests.failed)+'</div><div class="bar"><i style="width:'+Math.round(t.tests.passed/(t.tests.passed+t.tests.failed)*100)+'%"></i></div><p>通过 '+t.tests.passed+' · 失败 '+t.tests.failed+' · 耗时 '+t.tests.duration+' 秒</p><pre>'+esc(t.tests.failed?'FAIL  integration.spec.ts\n检查失败，等待重试':'PASS  lint\nPASS  typecheck\nPASS  unit tests\nPASS  build')+'</pre></section>':'<section class="panel">暂无测试结果</section>';
 if(tab==='events')body='<section class="panel"><h3>执行时间线</h3>'+t.events.slice().reverse().map(e=>'<div class="activity">'+icon('pulse')+'<span>'+esc(e.message)+'<small>'+short(e.at)+'</small></span></div>').join('')+'</section>';
 if(tab==='mr')body=t.mr?'<section class="panel"><h3>MR !'+t.mr.number+'</h3><div class="statusline">'+icon('check')+' '+(t.mr.merged?'已合并':'待合并')+'</div><div class="statusline">'+icon('shield')+' '+(t.mr.mergeable?'无合并冲突':'存在冲突')+'</div><p class="muted">模拟合并请求，合并后同步任务状态。</p><code>'+esc(t.branch)+' → main</code><p><a class="linkBtn" href="/?task='+t.id+'&amp;tab=mr">打开 MR 演示链接</a></p></section>':'<section class="panel">尚未生成 MR</section>';
 return '<div class="backdrop" data-action="close"></div><aside class="drawer" role="dialog" aria-modal="true"><div class="drawerHead"><button class="close" data-action="close" aria-label="关闭">'+icon('x')+'</button><div class="tags">'+tag(t)+' <code>#'+t.id+'</code></div><h2>'+esc(t.title)+'</h2><span class="tag">'+name(t.stage)+'</span></div><div class="tabs">'+tabs.map(([k,l])=>'<button class="tab '+(tab===k?'active':'')+'" data-tab="'+k+'">'+l+'</button>').join('')+'</div><div class="drawerBody">'+body+'</div><div class="drawerFoot">'+(['queued','analyzing','developing','testing'].includes(t.stage)?btn('推进一步','advance','play','primary','data-id="'+t.id+'"'):'')+(t.stage==='failed'?btn('重新排队','retry','refresh','primary','data-id="'+t.id+'"'):'')+(t.stage==='review'?btn('一键合并 MR','merge','merge','primary','data-id="'+t.id+'"'):'')+'</div></aside>';
}
function field(label,name,value='',type='text',extra=''){return '<label class="field">'+label+'<input name="'+name+'" type="'+type+'" value="'+esc(value)+'" required '+extra+'></label>'}
function projectSelect(){return '<label class="field">所属项目<select name="projectId">'+S.projects.map(p=>'<option value="'+esc(p.id)+'">'+esc(p.name)+'</option>').join('')+'</select></label>'}
function modalHtml(){
 if(!modal)return '';
 let title='',fields='',submit='';
 if(modal.kind==='create'){title='新建研发任务';submit='创建任务';fields=field('任务标题','title')+projectSelect()+'<label class="field">类型<select name="type"><option>Future</option><option>Bug</option></select></label><label class="field">优先级<select name="priority"><option>P2</option><option>P1</option><option>P0</option></select></label><label class="field">原始需求<textarea name="description" rows="4" required></textarea></label>'}
 if(modal.kind==='log'){title='模拟异常日志';submit='提交日志';fields=projectSelect()+'<label class="field">异常信息<textarea name="message" rows="4" required placeholder="例如：客户列表接口返回超时"></textarea></label><p class="muted">开启自动建单后，将生成 Bug 并加入待执行队列。</p>'}
 if(modal.kind==='project'){const p=S.projects.find(p=>p.id===modal.id)||{};title=p.id?'编辑项目':'新增项目';submit='保存项目';fields=field('项目名称','name',p.name)+field('代码目录','repo',p.repo)+field('目标分支','branch',p.branch||'main')}
 return '<div class="backdrop" data-action="close"></div><div class="modal" role="dialog" aria-modal="true"><h2>'+title+'</h2><form id="modalForm">'+fields+'<div class="modalActions">'+btn('取消','close')+'<button type="submit" class="btn primary">'+submit+'</button></div></form></div>';
}
function overlay(){document.querySelector('#overlay').innerHTML=selected!==null?drawer():modalHtml()}
function render(){if(!S)return;document.querySelector('#app').innerHTML=shell();overlay()}
function toast(s){const el=document.querySelector('#toast');el.textContent=s;el.style.display='block';clearTimeout(timer);timer=setTimeout(()=>el.style.display='none',2600)}
async function refresh(force=false){
 const r=await fetch('/api/state');if(!r.ok)throw Error('读取状态失败');
 const data=await r.json();const signature=JSON.stringify(data);
 if(signature!==last){S=data;last=signature;
 if(force||(!modal&&!['INPUT','TEXTAREA','SELECT'].includes(document.activeElement?.tagName))){render();}}
}
async function act(action,extra={}){
 const r=await fetch('/api/action',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action,...extra})});
 const data=await r.json();if(!r.ok)throw Error(data.error||'操作失败');
 await refresh(true);
}
document.addEventListener('click',async e=>{
 const p=e.target.closest('[data-page]');if(p){page=p.dataset.page;query='';filter='all';listStage='all';selected=null;modal=null;render();return}
 const task=e.target.closest('[data-task]');if(task){selected=Number(task.dataset.task);tab='overview';modal=null;overlay();return}
 const tb=e.target.closest('[data-tab]');if(tb){tab=tb.dataset.tab;overlay();return}
 const b=e.target.closest('[data-action]');if(!b)return;
 const a=b.dataset.action,id=b.dataset.id;
 try{
 if(a==='close'){selected=null;modal=null;overlay();await refresh(true)}
 else if(['create','log','project','editProject'].includes(a)){modal={kind:a==='editProject'?'project':a,id};overlay()}
 else if(a==='reset'){if(confirm('恢复初始演示数据？当前演示修改将被清除。')){await act('reset');selected=null;overlay();toast('演示数据已重置')}}
 else if(['run','advance','retry','merge'].includes(a)){await act(a,{id});toast({run:S.running?'调度已启动':'调度已暂停',advance:'任务已推进',retry:'已加入重试队列',merge:'MR 已模拟合并并回写'}[a]);}
 }catch(err){toast(err.message)}
});
document.addEventListener('input',e=>{
 if(e.target.id==='search'){query=e.target.value;const pos=e.target.selectionStart;render();const el=document.querySelector('#search');el.focus();el.setSelectionRange(pos,pos)}
});
document.addEventListener('change',e=>{
 if(e.target.id==='filter'){filter=e.target.value;render()}
 if(e.target.id==='stageFilter'){listStage=e.target.value;render()}
});
document.addEventListener('submit',async e=>{
 e.preventDefault();const f=Object.fromEntries(new FormData(e.target));
 try{
 if(e.target.id==='settingsForm'){
 await act('config',{config:{...f,context:Number(f.context),concurrency:Number(f.concurrency),autoLogs:!!f.autoLogs}});toast('模型配置已保存');
 }else if(e.target.id==='modalForm'){
 const m=modal;
 if(m.kind==='project')await act('project',{project:{...f,id:m.id}});
 else await act(m.kind,f);
 modal=null;render();toast(m.kind==='log'?'日志已提交':m.kind==='create'?'任务已创建':'项目已保存');
 }
 }catch(err){toast(err.message)}
});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&(modal||selected!==null)){modal=null;selected=null;render()}});
refresh(true).then(()=>{
 const params=new URLSearchParams(location.search);
 const id=Number(params.get('task'));
 if(id&&S.tasks.some(t=>t.id===id)){selected=id;tab=params.get('tab')==='mr'?'mr':'overview';overlay();}
}).catch(e=>toast(e.message));
setInterval(()=>{if(!modal&&!['INPUT','TEXTAREA','SELECT'].includes(document.activeElement?.tagName))refresh().catch(()=>{});},2500);
