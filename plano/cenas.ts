/** Calcula as cenas que `folha.py` desenha: `node cenas.ts saida.json angulo`. */
import { MATERIALS, spearPixels } from '../src/materials.ts'; import { writeFileSync } from 'node:fs';
const by=(k:string)=>MATERIALS.find(m=>m.key===k)!; const ANG=Number(process.argv[3]);
const N=48, out:any={hand:[],cards:[],mix:[]};
for(const m of MATERIALS){ out.hand.push({n:m.name,d:m.density,f:Array.from({length:N},(_,i)=>spearPixels(m,m,ANG,i*4/N))});
 out.cards.push({n:m.name,d:m.density,s:m.story,p:spearPixels(m,m,0,.25,true),q:spearPixels(m,m,-Math.PI/4,.25,true)}); }
for(const [a,b] of [['ferro','fenix'],['bambu','osso'],['madeira','diamante'],['obsidiana','ouro'],['ouro','obsidiana'],['meteorito','ametista'],['osso','pyro'],['chifre','gelo'],['pedra','chifre'],['coral','concha'],['gelo','meteorito'],['pyro','ferro']]) out.mix.push({a:by(a).name,b:by(b).name,p:spearPixels(by(a),by(b),ANG,.25)});
writeFileSync(process.argv[2]!,JSON.stringify(out));
