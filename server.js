const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const dir = process.env.DATA_DIR || path.join(__dirname, 'data');
fs.mkdirSync(dir, {recursive:true});
const file = path.join(dir, 'state.json');
const stages = ['queued','analyzing','developing','testing','review','merged','failed'];
const labels = {queued:'待执行',analyzing:'分析中',developing:'开发中',testing:'测试中',review:'待合并',merged:'已合并',failed:'执行失败'};
const now = () => new Date().toISOString();
const examples = [
 ['客户列表支持组合筛选','Future','queued','P1','CRM 服务','支持按地区、客户等级和负责人组合筛选，保留分页条件。'],
 ['修复订单导出空值异常','Bug','queued','P1','订单服务','导出订单时，客户名称为空会导致接口报错。'],
 ['知识库文档分页加载','Future','analyzing','P2','知识库','文档列表按需加载，避免首次加载全部文档。'],
 ['修复登录超时重试','Bug','developing','P0','CRM 服务','登录接口超时后重复发送请求，需要限制重试次数。'],
 ['新增库存变动记录','Future','testing','P2','订单服务','展示库存变更前后的数量及操作时间。'],
 ['修复查询参数重复提交','Bug','review','P1','CRM 服务','筛选条件变化时触发重复请求，需合并调用。'],
 ['优化文档解析状态展示','Future','review','P2','知识库','展示文档解析进度及失败原因。'],
 ['修复订单金额精度','Bug','merged','P1','订单服务','订单汇总金额存在浮点误差。'],
 ['处理接口限流异常','Bug','failed','P2','知识库','外部接口返回 429 时记录重试信息。']
];
function seed(){
 const t=Date.now();
 return {config:{model:'GPT-5',effort:'medium',context:128000,concurrency:2,autoLogs:true},projects:[
 {id:'crm',name:'CRM 服务',repo:'/workspace/crm-service',branch:'main'},
 {id:'orders',name:'订单服务',repo:'/workspace/order-service',branch:'main'},
 {id:'knowledge',name:'知识库',repo:'/workspace/knowledge-base',branch:'main'}],
 tasks:examples.map(([title,type,stage,priority,project,description],i)=>{
 const id=1201+i;
 return {id,title,type,stage,priority,project,description,source:i===3||i===8?'日志':'禅道',createdAt:new Date(t-(i+1)*2400000).toISOString(),updatedAt:now(),branch:'ai/'+type.toLowerCase()+'-'+id,
 steps:stage==='queued'?[]:['分析任务与相关代码','修改业务逻辑与补充回归用例','运行检查并生成合并请求'],
 changes:['testing','review','merged','failed'].includes(stage)?[{file:'src/services/'+(project==='CRM 服务'?'customer':'order')+'.ts',added:18,removed:4,patch:'@@ -21,4 +21,6 @@\n- return query(params);\n+ const normalized = normalizeParams(params);\n+ return query(normalized);'}]:[],
 tests:['review','merged'].includes(stage)?{passed:24,failed:0,duration:12}:stage==='failed'?{passed:21,failed:1,duration:14}:null,
 mr:['review','merged'].includes(stage)?{number:id,mergeable:true,merged:stage==='merged'}:null,
 events:[{at:now(),message:'演示数据已载入 · '+labels[stage]}]};
 }),logs:[{id:crypto.randomUUID(),at:now(),level:'ERROR',project:'CRM 服务',message:'登录接口请求超时，重试次数超限',taskId:1204},{id:crypto.randomUUID(),at:now(),level:'WARN',project:'知识库',message:'外部服务限流，返回 HTTP 429',taskId:1209}]};
}
let state;
try {state=JSON.parse(fs.readFileSync(file,'utf8'));} catch {state=seed();}
function save(){const tmp=file+'.tmp';fs.writeFileSync(tmp,JSON.stringify(state,null,2));fs.renameSync(tmp,file);}
function event(t,message){t.updatedAt=now();t.events.push({at:now(),message});}
function advance(t){
 const next={queued:'analyzing',analyzing:'developing',developing:'testing',testing:'review'}[t.stage];
 if(!next)return;
 t.stage=next;
 if(next==='analyzing')t.steps=['分析任务与相关代码','修改业务逻辑与补充回归用例','运行检查并生成合并请求'];
 if(next==='testing')t.changes=[{file:'src/services/workflow.ts',added:12,removed:3,patch:'@@ -10,2 +10,3 @@\n- return result;\n+ return validateResult(result);'}];
 if(next==='review'){t.tests={passed:24,failed:0,duration:12};t.mr={number:t.id,mergeable:true,merged:false};}
 event(t,labels[next]+' · 模拟执行');
}
let running=false;
setInterval(()=>{
 if(!running)return;
 const active=state.tasks.filter(t=>['analyzing','developing','testing'].includes(t.stage));
 const capacity=Math.max(0,state.config.concurrency-active.length);
 state.tasks.filter(t=>t.stage==='queued').slice(0,capacity).forEach(advance);
 active.forEach(advance);
 save();
},3000).unref();
function json(res,code,data){res.writeHead(code,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store'});res.end(JSON.stringify(data));}
async function body(req){let s='';for await(const chunk of req){s+=chunk;if(s.length>100000)throw Error('请求过大');}return s?JSON.parse(s):{};}
const mime={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.svg':'image/svg+xml'};
http.createServer(async(req,res)=>{
 try{
 const url=new URL(req.url,'http://localhost');
 if(url.pathname==='/api/state'&&req.method==='GET')return json(res,200,{...state,running,labels});
 if(url.pathname==='/api/action'&&req.method==='POST'){
 const b=await body(req);
 if(b.action==='run'){running=!running;}
 else if(b.action==='reset'){state=seed();running=false;}
 else if(b.action==='config'){
 const c=b.config||{};
 if(!['low','medium','high'].includes(c.effort)||!Number.isInteger(c.context)||c.context<1024||c.context>2000000||!Number.isInteger(c.concurrency)||c.concurrency<1||c.concurrency>8||!String(c.model||'').trim())return json(res,400,{error:'配置参数无效'});
 state.config={model:String(c.model).slice(0,80),effort:c.effort,context:c.context,concurrency:c.concurrency,autoLogs:!!c.autoLogs};
 } else if(b.action==='project'){
 const p=b.project||{};if(!p.name||!p.repo||!p.branch)return json(res,400,{error:'请填写完整项目配置'});
 const existing=state.projects.find(x=>x.id===p.id);
 if(existing){
 const oldName=existing.name;
 Object.assign(existing,{name:String(p.name).slice(0,60),repo:String(p.repo).slice(0,200),branch:String(p.branch).slice(0,80)});
 state.tasks.filter(t=>t.project===oldName).forEach(t=>t.project=existing.name);
 state.logs.filter(l=>l.project===oldName).forEach(l=>l.project=existing.name);
 }
 else state.projects.push({id:crypto.randomUUID(),name:String(p.name).slice(0,60),repo:String(p.repo).slice(0,200),branch:String(p.branch).slice(0,80)});
 } else if(b.action==='create'){
 const p=state.projects.find(x=>x.id===b.projectId);
 if(!p||!String(b.title||'').trim()||!String(b.description||'').trim())return json(res,400,{error:'请填写项目、标题和描述'});
 const id=Math.max(...state.tasks.map(t=>t.id))+1;
 state.tasks.unshift({id,title:String(b.title).slice(0,100),description:String(b.description).slice(0,3000),project:p.name,type:b.type==='Bug'?'Bug':'Future',priority:['P0','P1','P2'].includes(b.priority)?b.priority:'P2',source:'手动',stage:'queued',createdAt:now(),updatedAt:now(),branch:'ai/task-'+id,steps:[],changes:[],tests:null,mr:null,events:[{at:now(),message:'任务已创建'}]});
 } else if(b.action==='log'){
 const p=state.projects.find(x=>x.id===b.projectId);
 if(!p||!String(b.message||'').trim())return json(res,400,{error:'请选择项目并填写日志'});
 const message=String(b.message).slice(0,500);
 let task=state.tasks.find(t=>t.source==='日志'&&t.project===p.name&&t.description===message&&!['merged','failed'].includes(t.stage));
 if(state.config.autoLogs&&!task){
 const id=Math.max(...state.tasks.map(t=>t.id))+1;
 task={id,title:message.slice(0,50),description:message,project:p.name,type:'Bug',priority:'P1',source:'日志',stage:'queued',createdAt:now(),updatedAt:now(),branch:'ai/bug-'+id,steps:[],changes:[],tests:null,mr:null,events:[{at:now(),message:'由异常日志自动创建'}]};state.tasks.unshift(task);
 }
 state.logs.unshift({id:crypto.randomUUID(),at:now(),level:'ERROR',project:p.name,message,taskId:task?.id||null});
 } else if(['advance','retry','merge'].includes(b.action)){
 const t=state.tasks.find(t=>t.id===Number(b.id));if(!t)return json(res,404,{error:'任务不存在'});
 if(b.action==='advance'){if(!['queued','analyzing','developing','testing'].includes(t.stage))return json(res,400,{error:'当前阶段不可推进'});advance(t);}
 if(b.action==='retry'){if(t.stage!=='failed')return json(res,400,{error:'仅失败任务可重试'});t.stage='queued';t.tests=null;event(t,'已加入重试队列');}
 if(b.action==='merge'){if(t.stage!=='review'||!t.mr?.mergeable)return json(res,400,{error:'MR 当前不可合并'});t.stage='merged';t.mr.merged=true;event(t,'MR 已合并 · 模拟回写禅道');}
 } else return json(res,400,{error:'未知操作'});
 save();return json(res,200,{ok:true});
 }
 if(req.method!=='GET')return json(res,405,{error:'Method not allowed'});
 const requested=url.pathname==='/'?'index.html':url.pathname.slice(1);
 const target=path.resolve(__dirname,'public',requested);
 if(!target.startsWith(path.join(__dirname,'public')+path.sep)||!fs.existsSync(target)||!fs.statSync(target).isFile())return json(res,404,{error:'Not found'});
 res.writeHead(200,{'Content-Type':mime[path.extname(target)]||'application/octet-stream'});fs.createReadStream(target).pipe(res);
 }catch(e){json(res,400,{error:e.message});}
}).listen(Number(process.env.PORT)||3000,process.env.HOST||'127.0.0.1',()=>console.log('Workbench listening on http://127.0.0.1:'+(process.env.PORT||3000)));
