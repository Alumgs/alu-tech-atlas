import {articles,type News} from './content.ts';

// Use a numbered handbook section only on an explicit technical match. These
// are reference notes, kept separate from facts about a new product or event.
const matches:[RegExp,string][]=[
 [/\bPUE\b|\bWUE\b/i,'a11'],
 [/\bCDU\b|冷板|冷却液|液冷|liquid.cooling|cold.plate/i,'a04'],
 [/\b(?:RDMA|NVLink|NCCL)\b|集合通信|光互联/i,'a07'],
 [/变压器|供配电|\bUPS\b|power distribution/i,'a02'],
 [/\b(?:HBM|GPU cluster)\b|显存带宽|GPU 集群/i,'a06'],
 [/机房巡检|巡检机器人|inspection robot/i,'r14'],
 [/世界模型|world model/i,'w03'],
 [/域随机化|sim.to.real|仿真迁移/i,'r09'],
 [/视觉语言动作|\bVLA\b/i,'r07'],
 [/力觉|触觉|tactile/i,'r03'],
 [/人工接管|任务成功率|仓储机器人|机器人.{0,15}(?:卸货|作业|分拣)|robot.{0,25}unload/i,'r12'],
 [/\bKV cache\b|推理延迟|首字延迟|预填充|推理吞吐|prefill|tokens? per second/i,'m03'],
 [/蒸馏|模型量化|distillation|quantization/i,'m08'],
 [/智能体|工具调用|\bAI agents?\b/i,'m04'],
 [/长上下文|长文本|上下文窗口|context window/i,'m05'],
 [/\bRAG\b|检索增强/i,'m02'],
];
export function readingNote(n:News,text:string,used:Set<string>){
 if(n.scope==='world'||text.length<90||text.length>580)return;
 const item=matches.find(([re,id])=>!used.has(id)&&re.test(n.title+' '+text));
 if(!item)return;
 const a=articles.find(x=>x.id===item[1]);
 if(!a||a.sections.length<3)return;
 used.add(a.id);
 return {heading:'手册延伸 · '+a.title,analysis:a.sections.at(-2)!.text,watch:a.sections.at(-1)!.text};
}
