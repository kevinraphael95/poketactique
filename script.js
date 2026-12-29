// =========================================================================
// PokéTactique — puzzle : trouver l'attaque qui met K.O. en un coup
// =========================================================================

const TYPE_COLORS = {
  Normal:"#a8a878", Feu:"#f08030", Eau:"#6890f0", Électrik:"#f8d030",
  Plante:"#78c850", Glace:"#98d8d8", Combat:"#c03028", Poison:"#a040a0",
  Sol:"#e0c068", Vol:"#a890f0", Psy:"#f85888", Insecte:"#a8b820",
  Roche:"#b8a038", Spectre:"#705898", Dragon:"#7038f8",
  Ténèbres:"#705848", Acier:"#b8b8d0", Fée:"#ee99ac"
};

const MOVES = {
  lanceFlammes:{name:"Lance-Flammes",type:"Feu",power:90,category:"special"},
  aeropique:{name:"Aéropique",type:"Vol",power:60,category:"physical"},
  dracogriffe:{name:"Draco-Griffe",type:"Dragon",power:80,category:"physical"},
  tranche:{name:"Tranche",type:"Normal",power:70,category:"physical"},
  lanceSoleil:{name:"Lance-Soleil",type:"Plante",power:120,category:"special"},
  gigaSangsue:{name:"Giga-Sangsue",type:"Plante",power:75,category:"special"},
  seisme:{name:"Séisme",type:"Sol",power:100,category:"physical"},
  hydrocanon:{name:"Hydrocanon",type:"Eau",power:110,category:"special"},
  surf:{name:"Surf",type:"Eau",power:90,category:"special"},
  laserGlace:{name:"Laser Glace",type:"Glace",power:90,category:"special"},
  tonnerre:{name:"Tonnerre",type:"Électrik",power:90,category:"special"},
  queueDeFer:{name:"Queue de Fer",type:"Acier",power:100,category:"physical"},
  ballOmbre:{name:"Ball'Ombre",type:"Spectre",power:80,category:"special"},
  exploforce:{name:"Exploforce",type:"Combat",power:120,category:"special"},
  psyko:{name:"Psyko",type:"Psy",power:90,category:"special"},
  vibrobscur:{name:"Vibrobscur",type:"Ténèbres",power:80,category:"special"},
  aquaJet:{name:"Aqua-Jet",type:"Eau",power:40,category:"physical"},
  viveAttaque:{name:"Vive-Attaque",type:"Normal",power:40,category:"physical"},
  poingEclair:{name:"Poing-Éclair",type:"Électrik",power:75,category:"physical"},
  megaphone:{name:"Mégaphone",type:"Normal",power:90,category:"special"}
};

const POKEMON = [
  {id:6,name:"Dracaufeu",types:["Feu","Vol"],hp:78,atk:84,def:78,spa:109,spd:85,spe:100,moves:["lanceFlammes","aeropique","dracogriffe","tranche"]},
  {id:3,name:"Florizarre",types:["Plante","Poison"],hp:80,atk:82,def:83,spa:100,spd:100,spe:80,moves:["lanceSoleil","gigaSangsue","tranche","seisme"]},
  {id:9,name:"Tortank",types:["Eau"],hp:79,atk:83,def:100,spa:85,spd:105,spe:78,moves:["hydrocanon","surf","laserGlace","queueDeFer"]},
  {id:25,name:"Pikachu",types:["Électrik"],hp:35,atk:55,def:40,spa:50,spd:50,spe:90,moves:["tonnerre","poingEclair","viveAttaque","queueDeFer"]},
  {id:94,name:"Ectoplasma",types:["Spectre","Poison"],hp:60,atk:65,def:60,spa:130,spd:75,spe:110,moves:["ballOmbre","exploforce","psyko","vibrobscur"]},
  {id:149,name:"Dracolosse",types:["Dragon","Vol"],hp:91,atk:134,def:95,spa:100,spd:100,spe:80,moves:["dracogriffe","megaphone","seisme","aquaJet"]},
  {id:130,name:"Léviator",types:["Eau","Vol"],hp:95,atk:125,def:79,spa:60,spd:100,spe:81,moves:["hydrocanon","aquaJet","queueDeFer","seisme"]},
  {id:65,name:"Alakazam",types:["Psy"],hp:55,atk:50,def:45,spa:135,spd:95,spe:120,moves:["psyko","exploforce","megaphone","vibrobscur"]},
  {id:59,name:"Arcanin",types:["Feu"],hp:90,atk:110,def:80,spa:100,spd:80,spe:95,moves:["lanceFlammes","viveAttaque","queueDeFer","exploforce"]},
  {id:131,name:"Lokhlass",types:["Eau","Glace"],hp:130,atk:85,def:80,spa:85,spd:95,spe:60,moves:["surf","laserGlace","psyko","megaphone"]}
];

const EFFECT = {
  Normal:{Roche:.5,Acier:.5,Spectre:0},
  Feu:{Feu:.5,Eau:.5,Plante:2,Glace:2,Insecte:2,Roche:.5,Dragon:.5,Acier:2},
  Eau:{Feu:2,Eau:.5,Plante:.5,Sol:2,Roche:2,Dragon:.5},
  Électrik:{Eau:2,Électrik:.5,Plante:.5,Sol:0,Vol:2,Dragon:.5},
  Plante:{Feu:.5,Eau:2,Plante:.5,Poison:.5,Sol:2,Vol:.5,Insecte:.5,Roche:2,Dragon:.5,Acier:.5},
  Glace:{Feu:.5,Eau:.5,Plante:2,Glace:.5,Sol:2,Vol:2,Dragon:2,Acier:.5},
  Combat:{Normal:2,Glace:2,Poison:.5,Vol:.5,Psy:.5,Insecte:.5,Roche:2,Spectre:0,Ténèbres:2,Acier:2,Fée:.5},
  Poison:{Plante:2,Poison:.5,Sol:.5,Roche:.5,Spectre:.5,Acier:0,Fée:2},
  Sol:{Feu:2,Électrik:2,Plante:.5,Poison:2,Vol:0,Insecte:.5,Roche:2,Acier:2},
  Vol:{Électrik:.5,Plante:2,Combat:2,Insecte:2,Roche:.5,Acier:.5},
  Psy:{Combat:2,Poison:2,Psy:.5,Ténèbres:0,Acier:.5},
  Insecte:{Feu:.5,Plante:2,Combat:.5,Poison:.5,Vol:.5,Psy:2,Spectre:.5,Ténèbres:2,Acier:.5,Fée:.5},
  Roche:{Feu:2,Glace:2,Combat:.5,Sol:.5,Vol:2,Insecte:2,Acier:.5},
  Spectre:{Normal:0,Psy:2,Spectre:2,Ténèbres:.5},
  Dragon:{Dragon:2,Acier:.5,Fée:0},
  Ténèbres:{Combat:.5,Psy:2,Spectre:2,Ténèbres:.5,Fée:.5},
  Acier:{Feu:.5,Eau:.5,Électrik:.5,Glace:2,Roche:2,Fée:2,Acier:.5},
  Fée:{Feu:.5,Combat:2,Poison:.5,Dragon:2,Ténèbres:2,Acier:.5}
};

const $ = id => document.getElementById(id);
const state = {
  player:null, enemy:null, puzzle:null, answered:false, score:0, streak:0,
  best:(()=>{try{return Number(localStorage.getItem("poketactique_best"))||0}catch(e){return 0}})(), mute:false
};
const rand = arr => arr[Math.floor(Math.random()*arr.length)];
const clamp = (n,min,max)=>Math.max(min,Math.min(max,n));

function getStats(f){
  const calc = n => Math.floor((2*n+31)*50/100)+5;
  return {atk:calc(f.atk),def:calc(f.def),spa:calc(f.spa),spd:calc(f.spd),spe:calc(f.spe)};
}
function effectiveness(move, defender){
  return defender.types.reduce((m,t)=>m*(EFFECT[move.type]?.[t]??1),1);
}
function damage(attacker, defender, move){
  const a=getStats(attacker), d=getStats(defender);
  const attack=move.category==="physical"?a.atk:a.spa;
  const defense=move.category==="physical"?d.def:d.spd;
  const base=Math.floor(Math.floor((22*move.power*attack/defense)/50))+2;
  const stab=attacker.types.includes(move.type)?1.5:1;
  const effect=effectiveness(move,defender);
  const value=effect===0?0:Math.max(1,Math.floor(base*stab*effect));
  return {value,effect,stab,base};
}
function cloneFighter(template){
  const maxHp = Math.floor((2*template.hp+31)*50/100)+60;
  return {...template,maxHp,hp:maxHp,moves:template.moves.map(id=>({...MOVES[id],id}))};
}
function findPuzzle(){
  // On ne conserve que les situations où une seule des quatre attaques peut mettre K.O.
  const candidates=[];
  for(const p of POKEMON){
    const attacker=cloneFighter(p);
    for(const e of POKEMON){
      if(e.id===p.id) continue;
      const defender=cloneFighter(e);
      const results=attacker.moves.map(move=>({move,...damage(attacker,defender,move)}));
      const sorted=[...results].sort((a,b)=>b.value-a.value);
      if(sorted[0].value>0 && sorted[0].value>sorted[1].value){
        candidates.push({attacker,defender,results,answer:results.findIndex(x=>x.move.id===sorted[0].move.id),ko:sorted[0].value});
      }
    }
  }
  const chosen=rand(candidates);
  if(!chosen) throw new Error("Impossible de générer un puzzle.");
  // Les PV sont réglés juste au-dessus des dégâts des trois mauvaises attaques,
  // et égaux aux dégâts de la bonne attaque : une seule réponse possible.
  const otherMax=Math.max(...chosen.results.filter((_,i)=>i!==chosen.answer).map(x=>x.value));
  const hp=Math.max(1,Math.min(chosen.ko,Math.max(otherMax+1,Math.floor(chosen.ko*.82))));
  chosen.defender.maxHp=hp;
  chosen.defender.hp=hp;
  return chosen;
}
function spriteUrl(id,back=false){
  return `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/showdown/${back?"back/":""}${id}.gif`;
}
function setSprite(side,f){
  const img=$("img-"+side);
  img.onerror=()=>{img.onerror=null;img.src=`https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/${side==="a"?"back/":""}${f.id}.png`};
  img.src=spriteUrl(f.id,side==="a"); img.alt=f.name;
}
function hpColor(ratio){return ratio<=.2?"#e34b4b":ratio<=.5?"#e9b83e":"#38c96b"}
function typeBadge(type){return `<span class="type-badge" style="--type:${TYPE_COLORS[type]||"#777"}">${type}</span>`}
function escapeHtml(s){return String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]))}
function renderHud(side,f){
  const ratio=f.hp/f.maxHp;
  $("hud-"+side).innerHTML=`<div class="hud-top"><strong>${escapeHtml(f.name)}</strong><span>N.50</span></div>
    <div class="hud-types">${f.types.map(typeBadge).join("")}</div>
    <div class="hp-line"><span>PV</span><div class="hp-track"><i style="width:${ratio*100}%;background:${hpColor(ratio)}"></i></div><b>${f.hp} / ${f.maxHp}</b></div>
    <small class="hud-caption">${side==="a"?"TON POKÉMON":"CIBLE DU PUZZLE"}</small>`;
}
function updateStats(){ $("score").textContent=state.score;$("streak").textContent=state.streak;$("best").textContent=state.best; }
function say(main,sub=""){ $("msg").textContent=main;$("sky").textContent=sub; }
function beep(notes){
  if(state.mute)return;
  try{const ctx=new AudioContext();notes.forEach((n,i)=>{const o=ctx.createOscillator(),g=ctx.createGain(),t=ctx.currentTime+i*.09;o.type="square";o.frequency.value=n;g.gain.setValueAtTime(.04,t);g.gain.exponentialRampToValueAtTime(.001,t+.13);o.connect(g).connect(ctx.destination);o.start(t);o.stop(t+.13)});setTimeout(()=>ctx.close(),800)}catch(e){}
}
function formatEffect(v){
  if(v===0)return "Aucun effet (×0).";
  if(v>=4)return "C'est extrêmement efficace (×4) !";
  if(v>=2)return "C'est super efficace (×2) !";
  if(v<=.25)return "C'est très peu efficace (×0,25).";
  if(v<1)return "Ce n'est pas très efficace (×0,5).";
  return "Efficacité normale (×1).";
}
function moveExplanation(move,result,targetHp){
  const kind=move.category==="physical"?"physique":"spéciale";
  const stabText=result.stab>1?"Le type de l'attaque correspond à un type de ton Pokémon : bonus STAB ×1,5.":"Pas de bonus STAB : le type de l'attaque ne correspond pas à ceux de ton Pokémon.";
  return `<strong>${escapeHtml(move.name)}</strong> — ${escapeHtml(move.type)}, ${kind}, puissance ${move.power}.<br>${formatEffect(result.effect)}<br>${stabText}<br>Dégâts calculés : <strong>${result.value} PV</strong> pour une cible à ${targetHp} PV.`;
}
function renderMoves(){
  const root=$("moves");
  root.innerHTML=state.player.moves.map((m,i)=>{
    const r=state.puzzle.results[i];
    let cls="";
    if(state.answered) cls=i===state.puzzle.answer?" correct":" incorrect";
    return `<button class="move opt${cls}" data-move="${i}" style="--t:${TYPE_COLORS[m.type]||"#777"}" ${state.answered?"disabled":""}>
      <span class="move-number">${i+1}</span><span class="move-main"><strong>${escapeHtml(m.name)}</strong><small>${m.category==="physical"?"Physique":"Spéciale"} · Puiss. ${m.power}</small></span>
      <span class="move-side">${typeBadge(m.type)}<small class="move-effect">${r.value} dégâts</small></span></button>`;
  }).join("");
  root.querySelectorAll("[data-move]").forEach(btn=>btn.addEventListener("click",()=>answer(Number(btn.dataset.move))));
}
function render(){renderHud("a",state.player);renderHud("b",state.enemy);setSprite("a",state.player);setSprite("b",state.enemy);renderMoves();updateStats()}
function createPuzzle(){
  state.puzzle=findPuzzle();state.player=state.puzzle.attacker;state.enemy=state.puzzle.defender;state.answered=false;
  $("act").disabled=true;$("act").textContent="Choisis une attaque";$("turn-label").textContent="PUZZLE N° "+(state.score+state.streak+1);
  render();say("Trouve l'attaque qui met K.O. !",`${state.enemy.name} a ${state.enemy.hp} PV. Une seule attaque suffit.`);
}
function answer(index){
  if(state.answered)return;
  state.answered=true;
  const good=index===state.puzzle.answer;
  const chosen=state.player.moves[index];
  const chosenResult=state.puzzle.results[index];
  const correctMove=state.player.moves[state.puzzle.answer];
  const correctResult=state.puzzle.results[state.puzzle.answer];
  if(good){
    state.score++;state.streak++;
    if(state.streak>state.best){state.best=state.streak;try{localStorage.setItem("poketactique_best",String(state.best))}catch(e){}}
    state.enemy.hp=0;$("turn-label").textContent="BONNE RÉPONSE";say("K.O. ! Bonne réponse !",`${chosen.name} inflige ${chosenResult.value} dégâts : exactement assez pour mettre ${state.enemy.name} K.O.`);beep([523,659,784,1047]);
  }else{
    state.streak=0;$("turn-label").textContent="MAUVAISE RÉPONSE";
    say("Pas cette fois !",`${chosen.name} ne suffit pas : ${chosenResult.value} dégâts pour ${state.enemy.maxHp} PV. La bonne réponse était ${correctMove.name}.`);beep([220,165]);
  }
  renderHud("b",state.enemy);renderMoves();updateStats();
  const rows=state.player.moves.map((m,i)=>{
    const r=state.puzzle.results[i];
    const status=i===state.puzzle.answer?"<b class=\"up\">✓ K.O. possible</b>":"<b class=\"down\">✗ Pas assez de dégâts</b>";
    return `<div class="explain-row"><div>${typeBadge(m.type)} <strong>${escapeHtml(m.name)}</strong> <span>${r.value} dégâts</span></div><p>${formatEffect(r.effect)} ${r.stab>1?"Bonus STAB ×1,5 appliqué.":"Pas de bonus STAB."} ${status}</p></div>`;
  }).join("");
  $("explanation").innerHTML=`<div class="explain-title ${good?"good":"bad"}">${good?"Bien joué !":"La bonne attaque était "+escapeHtml(correctMove.name)+"."}</div>
    <p>La cible avait <strong>${state.enemy.maxHp} PV</strong>. Voici pourquoi chaque attaque fonctionne ou non :</p>${rows}
    <p class="explain-note">Calcul simplifié au niveau 50, sans coups critiques ni variation aléatoire. Les dégâts tiennent compte de la puissance, des statistiques, du type et du STAB.</p>`;
  $("explanation").hidden=false;$("act").disabled=false;$("act").textContent="Puzzle suivant";
}
$("act").addEventListener("click",createPuzzle);
$("sound").addEventListener("click",()=>{state.mute=!state.mute;$("sound").textContent="Son : "+(state.mute?"non":"oui")});
$("guide-btn").addEventListener("click",()=>$("guide").showModal());
$("help").addEventListener("click",()=>$("rules").showModal());
document.addEventListener("keydown",e=>{
  if($("rules").open||$("guide").open)return;
  if(["1","2","3","4"].includes(e.key)&&!state.answered)answer(Number(e.key)-1);
  if(e.key===" "&&state.answered){e.preventDefault();createPuzzle()}
});
createPuzzle();
