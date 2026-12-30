// =========================================================================
// PokéTactique — puzzle : trouver l'attaque qui met K.O. en un coup
// Données en ligne : sets Smogon (via pkmn) + PokéAPI
// =========================================================================

// ===== 1. COULEURS ET NOMS DES TYPES (mêmes que SpeedTier) =====
const TYPE_COLORS = {
  Acier:"#64748b", Combat:"#dc2626", Dragon:"#4f46e5", Eau:"#0284c7", Électrik:"#eab308", Fée:"#ec4899",
  Feu:"#ea580c", Glace:"#06b6d4", Insecte:"#65a30d", Normal:"#71717a", Plante:"#16a34a", Poison:"#9333ea",
  Psy:"#db2777", Roche:"#a16207", Sol:"#b45309", Spectre:"#6d28d9", Ténèbres:"#3f3f46", Vol:"#0ea5e9"
};
const TYPE_FR={normal:"Normal",fire:"Feu",water:"Eau",electric:"Électrik",grass:"Plante",ice:"Glace",fighting:"Combat",poison:"Poison",ground:"Sol",flying:"Vol",psychic:"Psy",bug:"Insecte",rock:"Roche",ghost:"Spectre",dragon:"Dragon",dark:"Ténèbres",steel:"Acier",fairy:"Fée"};

// ===== 2. DONNÉES EN LIGNE =====
const SETS_URL="https://pkmn.github.io/smogon/data/sets/", FORMATS=["gen9ou","gen9uu","gen9ubers"];
const API="https://pokeapi.co/api/v2/";
const FORM_FR={therian:"Totémique",alola:"d’Alola",galar:"de Galar",hisui:"de Hisui",paldea:"de Paldea",wash:"Lavage",heat:"Chaleur",mow:"Tonte",frost:"Froid",fan:"Hélice",crowned:"Couronné"};
const ALIAS={"ogerpon-wellspring":"ogerpon-wellspring-mask","ogerpon-hearthflame":"ogerpon-hearthflame-mask","ogerpon-cornerstone":"ogerpon-cornerstone-mask","indeedee-f":"indeedee-female"};

// Règles : talents et attaques que le calcul simplifié ne sait pas gérer (on les écarte)
const SKIP_ABILITIES=new Set("levitate flash-fire water-absorb volt-absorb storm-drain lightning-rod motor-drive sap-sipper dry-skin earth-eater well-baked-body wonder-guard thick-fat heatproof water-bubble purifying-salt filter solid-rock prism-armor multiscale shadow-shield fur-coat ice-scales fluffy punk-rock soundproof bulletproof disguise ice-face sturdy huge-power pure-power adaptability technician sheer-force tough-claws iron-fist strong-jaw mega-launcher sharpness reckless tinted-lens aerilate pixilate refrigerate galvanize normalize protean libero transistor dragons-maw steelworker rocky-payload scrappy minds-eye unaware supreme-overlord sword-of-ruin beads-of-ruin tablets-of-ruin vessel-of-ruin orichalcum-pulse hadron-engine protosynthesis quark-drive tera-shell".split(" "));
const SKIP_MOVES=new Set([
  // calcul spécial, non géré
  "body-press psyshock psystrike secret-sword foul-play freeze-dry flying-press knock-off acrobatics facade hex weather-ball tera-blast tera-starstorm photon-geyser shell-side-arm stored-power power-trip last-respects rage-fist eruption water-spout dragon-energy venoshock ivy-cudgel revelation-dance raging-bull aura-wheel expanding-force rising-voltage collision-course electro-drift brine fickle-beam hard-press",
  // attaques retardées ou en deux tours
  "future-sight doom-desire solar-beam solar-blade meteor-beam electro-shot sky-attack skull-bash razor-wind fly dig dive bounce phantom-force shadow-force freeze-shock ice-burn",
  // attaques qui peuvent échouer selon la situation
  "sucker-punch thunderclap upper-hand focus-punch dream-eater last-resort belch synchronoise steel-roller poltergeist first-impression fake-out"
].join(" ").split(" "));

const slug=t=>t.toLowerCase().replace(/[’'.:%(),]/g,"").trim().replace(/\s+/g,"-");
const fr=d=>d.names.find(n=>n.language.name==="fr")?.name;
const rand=arr=>arr[Math.floor(Math.random()*arr.length)];
const one=v=>Array.isArray(v)?rand(v):v;
const shuffle=arr=>arr.map(v=>[Math.random(),v]).sort((a,b)=>a[0]-b[0]).map(x=>x[1]);

// Cache : en mémoire, et dans le navigateur pour les visites suivantes
const memo={};
function get(path,trim){
  return memo[path]||(memo[path]=(async()=>{
    const full=path.startsWith("http"), key="pt1:"+path;
    try{const v=!full&&localStorage.getItem(key);if(v) return JSON.parse(v)}catch(e){}
    const r=await fetch(full?path:API+path);
    if(!r.ok) throw new Error(r.status+" "+path);
    const data=trim(await r.json());
    try{if(!full) localStorage.setItem(key,JSON.stringify(data))}catch(e){}
    return data;
  })().catch(e=>{delete memo[path];throw e}));
}
const getPokemon=id=>get("pokemon/"+id,d=>({id:d.id,species:d.species.name,abilities:d.abilities.map(a=>a.ability.name),types:d.types.map(t=>t.type.name),stats:Object.fromEntries(d.stats.map(x=>[x.stat.name,x.base_stat]))}));
const getSpecies=n=>get("pokemon-species/"+n,d=>{
  const def=d.varieties.find(v=>v.is_default)||d.varieties[0];
  return {name:fr(d)||d.name,main:def?def.pokemon.name:n};
});
const getMove=n=>get("move/"+n,d=>({name:fr(d)||d.name,power:d.power,cls:d.damage_class.name,type:d.type.name,multi:!!d.meta?.min_hits}));
const getNature=n=>get("nature/"+n,d=>({up:d.increased_stat?.name,down:d.decreased_stat?.name}));
const getType=n=>get("type/"+n,d=>({
  double:d.damage_relations.double_damage_to.map(t=>t.name),
  half:d.damage_relations.half_damage_to.map(t=>t.name),
  none:d.damage_relations.no_damage_to.map(t=>t.name)
}));

let SETS=null, CHART=null;
async function loadData(){
  if(!SETS){
    const files=await Promise.all(FORMATS.map(f=>get(SETS_URL+f+".json",d=>d).catch(()=>({}))));
    const all={};
    for(const file of files) for(const [name,sets] of Object.entries(file)) (all[name]=all[name]||[]).push(...Object.values(sets));
    if(!Object.keys(all).length) throw new Error("Sets Smogon introuvables");
    SETS=all;
  }
  if(!CHART){
    const names=Object.keys(TYPE_FR), rel=await Promise.all(names.map(getType));
    CHART=Object.fromEntries(names.map((n,i)=>[n,rel[i]]));
  }
}
async function findPokemon(name){
  const id=ALIAS[slug(name)]||slug(name);
  try{return await getPokemon(id)}
  catch(e){return getPokemon((await getSpecies(id)).main)}
}

// Un Pokémon : un set Smogon au hasard + toutes les attaques offensives de ses sets
async function makeFighter(name){
  const set=rand(SETS[name]);
  const poke=await findPokemon(name);
  const abilityId=slug(one(set.ability)||poke.abilities[0]);
  if(SKIP_ABILITIES.has(abilityId)) throw new Error("Talent non géré");
  const ids=[...new Set(SETS[name].flatMap(s=>(s.moves||[]).flat()).map(slug))];
  const [species,nature,moves]=await Promise.all([
    getSpecies(poke.species),
    getNature(slug(one(set.nature)||"serious")),
    Promise.all(ids.map(id=>getMove(id).then(m=>({...m,id})).catch(()=>null)))
  ]);
  const suffix=slug(name).replace(slug(poke.species),"").replace(/^-/,"");
  const fighter={
    id:poke.id, name:species.name+(suffix?" "+(FORM_FR[suffix]||"("+suffix+")"):""),
    typeIds:poke.types, types:poke.types.map(t=>TYPE_FR[t]),
    base:poke.stats, nature, evs:one(set.evs)||{}, ivs:one(set.ivs)||{},
    moves:moves.filter(m=>m&&m.power&&m.cls!=="status"&&!m.multi&&!SKIP_MOVES.has(m.id))
  };
  fighter.maxHp=fighter.hp=stat(fighter,"hp");
  return fighter;
}

// ===== 3. CALCULS (niveau 100) =====
const SHORT={hp:"hp",attack:"atk",defense:"def","special-attack":"spa","special-defense":"spd",speed:"spe"};
function stat(f,k){
  const s=SHORT[k], core=2*f.base[k]+(f.ivs[s]??31)+Math.floor((f.evs[s]||0)/4);
  if(k==="hp") return f.base.hp===1?1:core+110;
  const mult=f.nature.up===f.nature.down?1:f.nature.up===k?1.1:f.nature.down===k?0.9:1;
  return Math.floor((core+5)*mult);
}
function effectiveness(type,defender){
  return defender.typeIds.reduce((m,t)=>m*(CHART[type].none.includes(t)?0:CHART[type].double.includes(t)?2:CHART[type].half.includes(t)?0.5:1),1);
}
// value = jet maximal, min = jet minimal (85 %)
function damage(attacker,defender,move){
  const physical=move.cls==="physical";
  const a=stat(attacker,physical?"attack":"special-attack"), d=stat(defender,physical?"defense":"special-defense");
  const base=Math.floor(Math.floor(42*move.power*a/d)/50)+2;
  const stab=attacker.typeIds.includes(move.type)?1.5:1;
  const effect=effectiveness(move.type,defender);
  const roll=r=>Math.floor(Math.ceil(Math.floor(base*r/100)*stab-0.5)*effect);
  return {value:roll(100),min:roll(85),effect,stab};
}

// ===== 4. CRÉATION DU PUZZLE =====
async function randomFighter(){
  const names=Object.keys(SETS).filter(n=>!n.startsWith("Arceus-"));
  for(let i=0;i<15;i++){
    try{return await makeFighter(rand(names))}catch(e){}
  }
  throw new Error("PokéAPI injoignable");
}
// Une seule bonne réponse, quel que soit le jet : la bonne attaque met K.O. même au minimum,
// les trois autres ne le font pas même au maximum. La cible est déjà entamée.
async function buildPuzzle(){
  await loadData();
  for(let tries=0;tries<20;tries++){
    const [attacker,defender]=await Promise.all([randomFighter(),randomFighter()]);
    if(attacker.id===defender.id||attacker.moves.length<4) continue;
    for(let i=0;i<20;i++){
      const moves=shuffle(attacker.moves).slice(0,4);
      const results=moves.map(m=>damage(attacker,defender,m));
      const answer=results.reduce((best,r,n)=>r.value>results[best].value?n:best,0);
      const low=Math.max(...results.filter((_,n)=>n!==answer).map(r=>r.value))+1;
      const high=Math.min(results[answer].min,defender.maxHp);
      if(low>high) continue;
      defender.hp=high-Math.floor(Math.random()*(high-low+1)/3);
      attacker.moves=moves.map(m=>({...m,type:TYPE_FR[m.type]}));
      return {attacker,defender,results,answer};
    }
  }
  throw new Error("Aucun puzzle trouvé, réessaie.");
}

// ===== 5. AFFICHAGE =====
const $=id=>document.getElementById(id);
const state={
  player:null, enemy:null, puzzle:null, answered:true, loading:false, score:0, streak:0, round:0,
  best:(()=>{try{return Number(localStorage.getItem("poketactique_best"))||0}catch(e){return 0}})(), mute:false
};
function setSprite(side,f){
  const img=$("img-"+side), P="https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/", back=side==="a"?"back/":"";
  const urls=[P+"other/showdown/"+back+f.id+".gif",P+back+f.id+".png",P+f.id+".png"];
  img.onerror=()=>{if(urls.length) img.src=urls.shift()};
  img.src=urls.shift(); img.alt=f.name;
}
function hpColor(ratio){return ratio<=.2?"#e34b4b":ratio<=.5?"#e9b83e":"#38c96b"}
function typeBadge(type){return `<span class="type-badge" style="--type:${TYPE_COLORS[type]||"#777"}">${type}</span>`}
function escapeHtml(s){return String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]))}
function renderHud(side,f){
  const ratio=f.hp/f.maxHp;
  $("hud-"+side).innerHTML=`<div class="hud-top"><strong>${escapeHtml(f.name)}</strong><span>N.100</span></div>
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
function renderMoves(){
  const root=$("moves");
  root.innerHTML=state.player.moves.map((m,i)=>{
    const r=state.puzzle.results[i];
    let cls="";
    if(state.answered) cls=i===state.puzzle.answer?" correct":" incorrect";
    return `<button class="move opt${cls}" data-move="${i}" style="--t:${TYPE_COLORS[m.type]||"#777"}" ${state.answered?"disabled":""}>
      <span class="move-number">${i+1}</span><span class="move-main"><strong>${escapeHtml(m.name)}</strong><small>${m.cls==="physical"?"Physique":"Spéciale"} · Puiss. ${m.power}</small></span>
      <span class="move-side">${typeBadge(m.type)}<small class="move-effect">${state.answered?r.min+"–"+r.value+" dégâts":"? dégâts"}</small></span></button>`;
  }).join("");
  root.querySelectorAll("[data-move]").forEach(btn=>btn.addEventListener("click",()=>answer(Number(btn.dataset.move))));
}

// ===== 6. MANCHES =====
let next=null; // puzzle suivant, préparé en arrière-plan
function prepare(){ const p=buildPuzzle(); p.catch(()=>{}); return p; }
async function createPuzzle(){
  if(state.loading) return;
  state.loading=true;state.answered=true;
  $("act").disabled=true;$("explanation").hidden=true;
  say("Chargement des Pokémon…");
  try{
    state.puzzle=await (next||prepare());
    next=null;
    state.player=state.puzzle.attacker;state.enemy=state.puzzle.defender;state.answered=false;
    $("act").textContent="Choisis une attaque";$("turn-label").textContent="PUZZLE N° "+(++state.round);
    renderHud("a",state.player);renderHud("b",state.enemy);setSprite("a",state.player);setSprite("b",state.enemy);renderMoves();updateStats();
    say("Trouve l'attaque qui met K.O. !",`${state.enemy.name} a ${state.enemy.hp} PV. Une seule attaque suffit.`);
    next=prepare();
  }catch(e){
    console.error(e);next=null;
    say("Impossible de charger les données.",e.message||"Vérifie ta connexion puis réessaie.");
    $("act").textContent="Réessayer";$("act").disabled=false;
  }
  state.loading=false;
}
function answer(index){
  if(state.answered)return;
  state.answered=true;
  const good=index===state.puzzle.answer, results=state.puzzle.results, hp=state.enemy.hp;
  const chosen=state.player.moves[index], correctMove=state.player.moves[state.puzzle.answer];
  if(good){
    state.score++;state.streak++;
    if(state.streak>state.best){state.best=state.streak;try{localStorage.setItem("poketactique_best",String(state.best))}catch(e){}}
    state.enemy.hp=0;$("turn-label").textContent="BONNE RÉPONSE";say("K.O. ! Bonne réponse !",`${chosen.name} met ${state.enemy.name} K.O.`);beep([523,659,784,1047]);
  }else{
    state.streak=0;$("turn-label").textContent="MAUVAISE RÉPONSE";
    say("Pas cette fois !",`La bonne réponse était ${correctMove.name}.`);beep([220,165]);
  }
  renderHud("b",state.enemy);renderMoves();updateStats();
  const rows=state.player.moves.map((m,i)=>{
    const r=results[i];
    const status=i===state.puzzle.answer?"<b class=\"up\">✓ K.O. assuré</b>":"<b class=\"down\">✗ Pas assez de dégâts</b>";
    return `<div class="explain-row"><div>${typeBadge(m.type)} <strong>${escapeHtml(m.name)}</strong> <span>${r.min}–${r.value} dégâts</span></div><p>${formatEffect(r.effect)} ${r.stab>1?"Bonus STAB ×1,5 appliqué.":"Pas de bonus STAB."} ${status}</p></div>`;
  }).join("");
  $("explanation").innerHTML=`<div class="explain-title ${good?"good":"bad"}">${good?"Bien joué !":"La bonne attaque était "+escapeHtml(correctMove.name)+"."}</div>
    <p>La cible avait <strong>${hp} PV</strong> sur ${state.enemy.maxHp}.</p>${rows}
    <p class="explain-note">Niveau 100, EV, IV et nature des sets Smogon. Talents, objets, météo et coups critiques non simulés.</p>`;
  $("explanation").hidden=false;$("act").disabled=false;$("act").textContent="Puzzle suivant";
}
$("act").addEventListener("click",createPuzzle);
$("sound").addEventListener("click",()=>{state.mute=!state.mute;$("sound").textContent="Son : "+(state.mute?"non":"oui")});
$("guide-btn").addEventListener("click",()=>$("guide").showModal());
$("help").addEventListener("click",()=>$("rules").showModal());
document.addEventListener("keydown",e=>{
  if($("rules").open||$("guide").open||e.repeat)return;
  if(["1","2","3","4"].includes(e.key)&&!state.answered)answer(Number(e.key)-1);
  if(e.key===" "&&state.answered&&state.puzzle){e.preventDefault();createPuzzle()}
});
createPuzzle();
