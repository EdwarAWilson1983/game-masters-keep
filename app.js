const STORE_KEY = "gmk-prototype-campaigns-v1";
const $ = (id) => document.getElementById(id);
let campaignAccountKey = null;
let campaigns = [];
let currentUniverse = "fantasy";
let editingCampaignId = null;

const universeNames = {
  fantasy:"THE CHRONICLES OF PUMA",
  starfleet:"STARFLEET COMMAND",
  galaxy:"GALACTIC ADVENTURES"
};
const universeCopy = {
  fantasy:{title:"Your Keep Awaits.",intro:"A quiet place to plan bold adventures, keep your worlds in order, and prepare for the next session.",hero:"Every great adventure<br>starts with a story.",heroText:"Bring your campaigns, characters, session notes and reference tools together in one organized place."},
  starfleet:{title:"Starfleet Command Online.",intro:"Command your vessel, coordinate your crew and explore the final frontier.",hero:"Space. The final frontier.",heroText:"Mission control, crew records, ship operations and stellar navigation — organized in one Starfleet computer interface."},
  galaxy:{title:"The Galaxy Is Yours.",intro:"Keep your operations, allies, rivals and adventures organized across a galaxy of possibilities.",hero:"A galaxy of stories<br>begins here.",heroText:"Bring your characters, starships, factions, mission notes and campaign records together."}
};

function loadCampaigns(){
  try {
    if (!campaignAccountKey) return [];
    const saved=JSON.parse(localStorage.getItem(campaignAccountKey)||"[]");
    if(!Array.isArray(saved)) return [];
    return saved.filter(c=>c&&typeof c==="object"&&c.name).map(c=>({
      ...c,
      id:String(c.id||makeId()),
      name:String(c.name).slice(0,70),
      universe:["fantasy","starfleet","galaxy"].includes(c.universe)?c.universe:"fantasy",
      premise:String(c.premise||"").slice(0,1200),
      status:["active","paused","completed"].includes(c.status)?c.status:"active",
      created:[c.created,c.created_at,c.createdAt].find(d=>d&&!isNaN(Date.parse(d)))||null,
updated:[c.updated,c.updated_at,c.updatedAt,c.created,c.created_at,c.createdAt].find(d=>d&&!isNaN(Date.parse(d)))||null,
      sessions:Array.isArray(c.sessions)?c.sessions:[],
      characters:Array.isArray(c.characters)?c.characters:[],
      combatEncounters:Array.isArray(c.combatEncounters)?c.combatEncounters:[],
      artworks:Array.isArray(c.artworks)?c.artworks:[],
      npcs:Array.isArray(c.npcs)?c.npcs:[],customCreatures:Array.isArray(c.customCreatures)?c.customCreatures:[],savedEncounters:Array.isArray(c.savedEncounters)?c.savedEncounters:[],customItems:Array.isArray(c.customItems)?c.customItems:[],adventures:Array.isArray(c.adventures)?c.adventures:[],places:Array.isArray(c.places)?c.places:[],factions:Array.isArray(c.factions)?c.factions:[]
    }));
  } catch { return []; }
}
function makeId(){return (crypto.randomUUID?crypto.randomUUID():`gmk-${Date.now()}-${Math.random().toString(36).slice(2,8)}`)}
function persistCampaigns(){
  if (!campaignAccountKey) throw new Error("Sign in before saving campaigns.");
  localStorage.setItem(campaignAccountKey,JSON.stringify(campaigns));
  if(!window.GMKCloudSync?.applying) {
    document.dispatchEvent(new CustomEvent("gmk:campaigns-changed"));
  }
}
function save(){persistCampaigns();render()}
function toast(message){const el=$("toast");el.textContent=message;el.classList.add("show");setTimeout(()=>el.classList.remove("show"),2400)}
function setUniverse(universe){
  currentUniverse=universe;
  document.body.dataset.universe=universe;
  const emblemFiles={fantasy:"assets/puma-visual-studio-emblem.png",starfleet:"assets/starfleet-visual-studio-emblem.png",galaxy:"assets/galactic-visual-studio-emblem.png"};
  const emblemAlts={fantasy:"The Chronicles of Puma twenty-sided die emblem",starfleet:"Starfleet Command insignia",galaxy:"Jedi and Sith balance emblem"};
  ["universeBrandEmblem","characterUniverseEmblem","artworkUniverseEmblem","chronicleUniverseEmblem"].forEach(id=>{
    const emblem=$(id);
    if(emblem){emblem.src=emblemFiles[universe]||emblemFiles.fantasy;emblem.alt=emblemAlts[universe]||emblemAlts.fantasy;}
  });
  document.querySelectorAll("[data-universe-choice]").forEach(b=>b.classList.toggle("active",b.dataset.universeChoice===universe));
  $("realmName").textContent=universeNames[universe];
  $("campaignUniverse").value=universe;
  if($("campaignUniverseFilter"))$("campaignUniverseFilter").value=universe;
  const copy=universeCopy[universe];
  $("welcomeTitle").textContent=copy.title;$("welcomeText").textContent=copy.intro;
  $("heroTitle").innerHTML=copy.hero;$("heroText").textContent=copy.heroText;
  const isFleet=universe==="starfleet";
  $("statsEyebrow").textContent=isFleet?"VESSEL STATUS":universe==="galaxy"?"GALACTIC INTELLIGENCE":"YOUR WORKSPACE";
  $("statsTitle").textContent=isFleet?"Command overview":universe==="galaxy"?"Campaign intelligence":"At a glance";
  $("campaignStatLabel").textContent=isFleet?"Active missions":universe==="galaxy"?"Active campaigns":"Campaigns";
  $("characterStatLabel").textContent=isFleet?"Crew complement":universe==="galaxy"?"Jedi, Sith & factions":"Characters & NPCs";
  $("sessionStatLabel").textContent=isFleet?"Mission logs":universe==="galaxy"?"Chronicles":"Session notes";
  $("questStatLabel").textContent=isFleet?"Open assignments":universe==="galaxy"?"Force encounters":"Open quests";
  $("heroTitle").innerHTML=copy.hero;
  render();
  if(typeof renderCombatConsole==="function")renderCombatConsole();
  if($("view-archives").classList.contains("active"))renderArchives();
  if($("view-library").classList.contains("active"))renderRulesLibrary();
  if($("view-bestiary").classList.contains("active"))renderBestiary();
  if($("view-spellgear").classList.contains("active"))renderSpellGear();
}
function showView(view){
  if (view === "admin" && !document.body.classList.contains("gmk-admin")) {
  view = "dashboard";
}
  document.querySelectorAll(".page-view").forEach(v=>v.classList.toggle("active",v.id==="view-"+view));
  document.querySelectorAll(".nav-item[data-view]").forEach(b=>b.classList.toggle("active",b.dataset.view===view));
  $("pageName").textContent=({admin:"Admin Tools",dashboard:"Headquarters",command:"DM Command Center",campaigns:"Campaigns",characters:"Characters & NPCs",bestiary:"Bestiary & NPC Dossiers",spellgear:"Spellbook & Equipment",sessions:"Chronicle Room",adventures:"Adventure Builder",world:"World & Factions",library:"Rules Library",tools:"Game Tools",dmtoolkit:"Dungeon Master’s Toolkit",settings:"Settings & Backup",artwork:"Visual Creation Studio",archives:"Library & Archives"})[view]||view;
  if (view === "invitations") {
    $("pageName").textContent = "Campaign Invitations";
    loadCampaignInvitations();
}
  if(view==="command")renderCommandCenter();
  if(view==="adventures")renderAdventureWorkspace();
  if(view==="world")renderWorldWorkspace();
  if(view==="bestiary")renderBestiary();
  if(view==="spellgear")renderSpellGear();
  if(view==="archives")renderArchives();
  if(view==="library")renderRulesLibrary();
  if(view==="tools")renderCombatConsole();
  $("sidebar").classList.remove("open");window.scrollTo({top:0,behavior:"smooth"});
}
function openCampaignDialog(id=null){
  editingCampaignId=id;
  $("campaignForm").reset();
  $("campaignId").value="";
  if(id){
    const c=campaigns.find(x=>x.id===id);if(!c)return;
    $("campaignId").value=c.id;$("campaignName").value=c.name;
    $("campaignUniverse").value=c.universe;$("campaignStatus").value=c.status;
    $("campaignPremise").value=c.premise;
    $("campaignDialogEyebrow").textContent="UPDATE YOUR CHRONICLE";
    $("campaignDialogTitle").textContent="Edit campaign";
    $("saveCampaign").textContent="Save changes";
  }else{
    $("campaignUniverse").value=currentUniverse;$("campaignStatus").value="active";
    $("campaignDialogEyebrow").textContent="A NEW ADVENTURE";
    $("campaignDialogTitle").textContent="Create a campaign";
    $("saveCampaign").textContent="Create campaign";
  }
  $("campaignDialog").showModal();
  $("campaignName").focus();
}
function closeCampaignDialog(){$("campaignDialog").close();editingCampaignId=null}
function submitCampaign(e){
  e.preventDefault();
  const name=$("campaignName").value.trim();
  if(!name){toast("Please enter a campaign name.");$("campaignName").focus();return}
  const now=new Date().toISOString();
  const data={
    name,universe:$("campaignUniverse").value,status:$("campaignStatus").value,
    premise:$("campaignPremise").value.trim(),updated:now
  };
  if(editingCampaignId){
    const index=campaigns.findIndex(c=>c.id===editingCampaignId);
    if(index<0){toast("That campaign could not be found.");closeCampaignDialog();return}
    campaigns[index]={...campaigns[index],...data};
    closeCampaignDialog();save();toast("Campaign updated.");
  }else{
    campaigns.unshift({id:makeId(),...data,created:now,sessions:[],characters:[],artworks:[],npcs:[],customCreatures:[],savedEncounters:[],customItems:[]});
    closeCampaignDialog();save();showView("campaigns");toast("Your campaign has been created.");
  }
}
function deleteCampaign(id){
  const c=campaigns.find(x=>x.id===id);if(!c)return;
  if(!confirm(`Delete “${c.name}”? This removes the campaign from this browser. Export a backup first if you may need it later.`))return;
  document.dispatchEvent(new CustomEvent("gmk:campaign-deleted", { detail: { id: String(id) } }));
  campaigns=campaigns.filter(x=>x.id!==id);save();toast("Campaign deleted.");
}
function statusLabel(status){return ({active:"ACTIVE",paused:"PAUSED",completed:"COMPLETED"})[status]||"ACTIVE"}
function campaignMarkup(c){
  const label=universeNames[c.universe]||"CAMPAIGN";
  const created=c.created&&!isNaN(Date.parse(c.created))?new Date(c.created).toLocaleDateString():"Unknown";
const updated=c.updated&&!isNaN(Date.parse(c.updated))?new Date(c.updated).toLocaleDateString():created;
  return `<article class="campaign-card">
    <div class="card-top"><span>${escapeHTML(label)}</span><span class="campaign-status status-${c.status}">${statusLabel(c.status)}</span></div>
    <h3>${escapeHTML(c.name)}</h3>
    <p>${escapeHTML(c.premise||"Your adventure is ready to take shape.")}</p>
    <div class="card-date">CREATED ${escapeHTML(created)} · UPDATED ${escapeHTML(updated)}</div>
    <div class="campaign-actions">
      <button class="secondary-btn campaign-edit" data-edit-campaign="${escapeHTML(c.id)}">Edit</button>
      <button class="secondary-btn" data-open-chronicle="${escapeHTML(c.id)}">Chronicle</button>
      <button class="text-btn campaign-delete" data-delete-campaign="${escapeHTML(c.id)}">Delete</button>
    </div>
  </article>`;
}
function campaignsForCurrentUniverse(){return campaigns.filter(c=>c.universe===currentUniverse);}
function render(){
  const visibleCampaigns=campaignsForCurrentUniverse();
  const count=visibleCampaigns.length;
  if($("characterCampaignSelect"))renderCharacterWorkspace();
  if($("artworkCampaignSelect"))renderArtworkWorkspace();
  $("campaignCount").textContent=count;
  const charTotal=visibleCampaigns.reduce((n,c)=>n+(c.characters||[]).length,0);
  const sessionTotal=visibleCampaigns.reduce((n,c)=>n+(c.sessions||[]).length,0);
  $("characterStatCount").textContent=String(charTotal);$("sessionCount").textContent=String(sessionTotal);$("questCount").textContent="0";
  $("campaignTotal").textContent=count+" campaign"+(count===1?"":"s");
  const recent=$("recentCampaigns");
  if(!count){
    recent.className="empty-state";
    recent.innerHTML='<span class="empty-symbol">⚑</span><strong>Your first campaign is waiting.</strong><p>Create a campaign to start organizing its world, characters and adventures.</p><button class="secondary-btn" id="emptyCreateAgain">Create your first campaign</button>';
    $("emptyCreateAgain").onclick=()=>openCampaignDialog();
  }else{
    recent.className="campaign-grid";
    recent.innerHTML=visibleCampaigns.slice(0,2).map(c=>campaignMarkup(c)).join("");
  }
  const q=($("campaignSearch")?.value||"").trim().toLowerCase();
  const universe=$("campaignUniverseFilter")?.value||"all";
  const status=$("campaignStatusFilter")?.value||"all";
  const sort=$("campaignSort")?.value||"newest";
  let filtered=campaigns.filter(c=>(c.name+" "+c.premise+" "+c.universe).toLowerCase().includes(q));
  if(universe!=="all")filtered=filtered.filter(c=>c.universe===universe);
  if(status!=="all")filtered=filtered.filter(c=>c.status===status);
  filtered.sort((a,b)=>sort==="name"?a.name.localeCompare(b.name):sort==="oldest"?new Date(a.created)-new Date(b.created):new Date(b.created)-new Date(a.created));
  $("campaignTotal").textContent=`${filtered.length} of ${campaigns.length} campaign${campaigns.length===1?"":"s"}`;
  $("campaignGrid").innerHTML=filtered.length?filtered.map(c=>campaignMarkup(c)).join(""):'<div class="placeholder-panel"><div class="placeholder-icon">✦</div><h2>No campaigns found</h2><p>Try changing your search or filters, or create a new campaign.</p></div>';
}


// Phase 3.20 — DM Command Center
function commandCampaign(){return campaigns.find(c=>c.id===$("commandCampaignSelect")?.value)||null}
function renderCommandCenter(){
 const sel=$("commandCampaignSelect");if(!sel)return;
 const old=sel.value,rows=campaignsForCurrentUniverse().slice().sort((a,b)=>a.name.localeCompare(b.name));
 sel.innerHTML=rows.map(c=>`<option value="${escapeHTML(c.id)}">${escapeHTML(c.name)}</option>`).join("");
 if(rows.some(c=>c.id===old))sel.value=old;
 const c=commandCampaign(),has=!!c;
 $("commandNoCampaign").hidden=has;$("commandDashboard").hidden=!has;
 if(!has){$("commandCampaignStatus").textContent="NO CAMPAIGN SELECTED";return}
 const arr=k=>Array.isArray(c[k])?c[k]:[];
 const chars=arr("characters"),sessions=arr("sessions"),adventures=arr("adventures"),places=arr("places"),factions=arr("factions"),npcs=arr("npcs"),creatures=arr("customCreatures"),maps=arr("maps");
 $("commandCampaignStatus").textContent=String(c.status||"active").toUpperCase();
 $("cmdCharacters").textContent=chars.length;$("cmdSessions").textContent=sessions.length;$("cmdAdventures").textContent=adventures.length;
 $("cmdWorld").textContent=places.length+factions.length;$("cmdBestiary").textContent=npcs.length+creatures.length;$("cmdMaps").textContent=maps.length;
 $("cmdPremise").textContent=c.premise||"No campaign premise has been written yet. Add one in Campaigns to keep the campaign's central idea close at hand.";
 $("cmdFacts").innerHTML=[`Created ${c.created&&!isNaN(Date.parse(c.created))?new Date(c.created).toLocaleDateString():"Unknown"}`,`${places.length} places`,` ${factions.length} factions`,`${arr("savedEncounters").length} saved encounters`].map(x=>`<span>${escapeHTML(x)}</span>`).join("");
 const recent=sessions.slice().sort((a,b)=>String(b.date||"").localeCompare(String(a.date||""))).slice(0,4);
 $("cmdRecentSessions").innerHTML=recent.length?recent.map(s=>`<div class="command-list-item"><strong>${escapeHTML(s.title||"Untitled session")}</strong><small>${escapeHTML(s.date||"Date not set")}${s.summary?" · "+escapeHTML(s.summary.slice(0,115)):""}</small></div>`).join(""):'<div class="command-empty">No session records yet.</div>';
 $("cmdAdventureThreads").innerHTML=adventures.length?adventures.slice(0,5).map(a=>`<div class="command-list-item"><strong>${escapeHTML(a.title||"Untitled adventure")}</strong><small>${escapeHTML(a.objective||a.hook||"Adventure framework saved")}</small></div>`).join(""):'<div class="command-empty">No adventure frameworks saved yet.</div>';
 const highlights=[...places.slice(0,4).map(p=>({name:p.name,kind:p.type||"Place"})),...factions.slice(0,4).map(f=>({name:f.name,kind:"Faction"}))].slice(0,6);
 $("cmdWorldHighlights").innerHTML=highlights.length?highlights.map(x=>`<div class="command-list-item"><strong>${escapeHTML(x.name||"Unnamed record")}</strong><small>${escapeHTML(x.kind)}</small></div>`).join(""):'<div class="command-empty">Your atlas and faction directory are ready for their first entries.</div>';
}
$("commandCampaignSelect")?.addEventListener("change",renderCommandCenter);
$("commandNewCampaign")?.addEventListener("click",()=>openCampaignDialog());
document.querySelectorAll("[data-command-go]").forEach(b=>b.addEventListener("click",()=>showView(b.dataset.commandGo)));

// Standalone workspace storage follows the authenticated campaign account.
const workspaceStorage = {
  key(base) { return campaignAccountKey ? base + campaignAccountKey.slice(STORE_KEY.length) : null; },
  getItem(base) { const key = this.key(base); return key ? localStorage.getItem(key) : null; },
  setItem(base, value) { const key = this.key(base); if (!key) throw new Error("Sign in before saving workspace data."); localStorage.setItem(key, value); },
  removeItem(base) { const key = this.key(base); if (!key) throw new Error("Sign in before clearing workspace data."); localStorage.removeItem(key); }
};
const ARCHIVE_STORE_KEY="gmk-library-archives-v1";
const PAGES_BASE="https://edwardawilson1983.github.io/game-masters-keep/";
const archiveFolders={fantasy:"Puma",starfleet:"Starfleet",galaxy:"Galactic-Adventures"};
const archiveCategoryFolders={"Characters":"Characters","Images":"Images","Character Sheets":"Character-Sheets","Maps":"Maps","Chronicles":"Chronicles","Session Notes":"Session-Notes","Other":"Other"};
function loadArchiveCatalog(){
  try{return JSON.parse(workspaceStorage.getItem(ARCHIVE_STORE_KEY)||'{"fantasy":[],"starfleet":[],"galaxy":[]}')}
  catch{return {fantasy:[],starfleet:[],galaxy:[]}}
}
let archiveCatalog=loadArchiveCatalog();
function saveArchiveCatalog(){workspaceStorage.setItem(ARCHIVE_STORE_KEY,JSON.stringify(archiveCatalog))}
function currentArchiveItems(){return Array.isArray(archiveCatalog[currentUniverse])?archiveCatalog[currentUniverse]:[]}
function archiveFileUrl(path){
  const clean=String(path||"").trim().replace(/^\/+/,"");
  if(/^https:\/\/(edwardawilson1983\.github\.io|github\.com)\//i.test(clean))return clean;
  return PAGES_BASE+clean.split("/").map(encodeURIComponent).join("/");
}
function archiveEmblem(universe){
  const icons={
    fantasy:'<svg viewBox="0 0 64 64" aria-hidden="true"><path d="M7 17c9-4 17-2 25 4v31C24 46 16 44 7 48V17Z M57 17c-9-4-17-2-25 4v31c8-6 16-8 25-4V17Z" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round"/><path d="M32 21v31M20 28l4 4 8-10 8 10 4-4" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/><path d="M32 4l2.3 6.7L41 13l-6.7 2.3L32 22l-2.3-6.7L23 13l6.7-2.3L32 4Z" fill="currentColor"/></svg>',
    starfleet:'<svg viewBox="0 0 64 64" aria-hidden="true"><circle cx="32" cy="32" r="25" fill="none" stroke="currentColor" stroke-width="1.8"/><circle cx="32" cy="32" r="18" fill="none" stroke="currentColor" stroke-width="1.2" stroke-dasharray="2.5 3"/><path d="M32 12 38 29 55 32 38 35 32 52 26 35 9 32 26 29 32 12Z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><circle cx="32" cy="32" r="4" fill="currentColor"/></svg>',
    galaxy:'<svg viewBox="0 0 64 64" aria-hidden="true"><path d="m32 6 22 13v26L32 58 10 45V19L32 6Z" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round"/><path d="m32 6 0 26 22-13M32 32 10 19m22 13v26m0-26 22 13M10 45l22-13" fill="none" stroke="currentColor" stroke-width="1.5"/><path d="m32 20 3.2 8.8L44 32l-8.8 3.2L32 44l-3.2-8.8L20 32l8.8-3.2L32 20Z" fill="currentColor"/></svg>'
  };
  return icons[universe]||icons.fantasy;
}
function renderArchives(){
  const folder=archiveFolders[currentUniverse]||"Puma";
  $("archiveRealmLabel").textContent=universeNames[currentUniverse];
  const archiveEmblems={fantasy:"assets/puma-visual-studio-emblem.png",starfleet:"assets/starfleet-visual-studio-emblem.png",galaxy:"assets/galactic-visual-studio-emblem.png"};
  const archiveAlts={fantasy:"The Chronicles of Puma emblem",starfleet:"Starfleet Command insignia",galaxy:"Jedi and Sith balance emblem"};
  $("archiveMarkEmblem").src=archiveEmblems[currentUniverse]||archiveEmblems.fantasy;
  $("archiveMarkEmblem").alt=archiveAlts[currentUniverse]||archiveAlts.fantasy;
  ["archiveFolderExample","archiveFolderExample2","archiveFolderExample3","archiveFolderExample4"].forEach((id,i)=>{
    const names=["Characters","Images","Character-Sheets","Maps"];
    $(id).textContent=folder+"/"+names[i]+"/";
  });
  const q=($("archiveSearch").value||"").toLowerCase().trim();
  const category=$("archiveCategoryFilter").value;
  const items=currentArchiveItems().filter(item=>(category==="all"||item.category===category)&&(`${item.title} ${item.path} ${item.description} ${item.category}`).toLowerCase().includes(q));
  $("archiveCount").textContent=items.length+" file"+(items.length===1?"":"s");
  $("archiveItems").innerHTML=items.length?items.map(item=>{
    const url=archiveFileUrl(item.path),isImage=/\.(png|jpe?g|gif|webp|svg)$/i.test(item.path);
    return `<article class="archive-item" data-archive-id="${escapeHTML(item.id)}">
      <div class="archive-item-preview">${isImage?`<img src="${escapeHTML(url)}" alt="${escapeHTML(item.title)}" loading="lazy" onerror="this.parentElement.textContent='▣'">`:"▣"}</div>
      <div class="archive-item-body"><div class="archive-item-meta">${escapeHTML(item.category||"OTHER")}</div><h3>${escapeHTML(item.title)}</h3>${item.description?`<p>${escapeHTML(item.description)}</p>`:""}<p>${escapeHTML(item.path)}</p>
      <div class="archive-item-actions"><a class="primary-btn" href="${escapeHTML(url)}" target="_blank" rel="noopener">Open file ↗</a><button class="text-btn" type="button" data-remove-archive="${escapeHTML(item.id)}">Remove</button></div></div></article>`;
  }).join(""):'<div class="placeholder-panel"><div class="placeholder-icon">▣</div><h2>No files in this view</h2><p>Add a hosted file or adjust your search and category filter.</p></div>';
}
function downloadArchiveCatalog(){
  const payload={app:"Game Master's Keep",type:"archive-catalog",version:1,universe:currentUniverse,files:currentArchiveItems(),exportedAt:new Date().toISOString()};
  const blob=new Blob([JSON.stringify(payload,null,2)],{type:"application/json"});
  const url=URL.createObjectURL(blob),a=document.createElement("a");
  a.href=url;a.download=`${archiveFolders[currentUniverse].toLowerCase()}-archive-catalog.json`;a.click();URL.revokeObjectURL(url);
}
function registerArchiveFile(event){
  event.preventDefault();
  const title=$("archiveTitle").value.trim(),category=$("archiveCategory").value;
  let path=$("archivePath").value.trim().replace(/\\/g,"/");
  const description=$("archiveDescription").value.trim();
  if(!title||!path)return;
  if(path.includes("..")||path.startsWith("http://")||path.startsWith("javascript:")){toast("Enter a safe GitHub Pages file path.");return}
  path=path.replace(/^\/+/,"");
  const folder=archiveFolders[currentUniverse]+"/";
  if(!path.startsWith(folder)){toast(`The path must begin with ${folder}`);return}
  const items=currentArchiveItems();
  if(items.some(x=>x.path.toLowerCase()===path.toLowerCase())){toast("That file path is already in this archive.");return}
  items.unshift({id:makeId(),title,category,path,description,createdAt:new Date().toISOString()});
  archiveCatalog[currentUniverse]=items;saveArchiveCatalog();$("archiveForm").reset();renderArchives();toast("File added to your archive.");
}
function removeArchiveFile(id){
  if(!confirm("Remove this file from the local archive catalog? The file in GitHub will not be deleted."))return;
  archiveCatalog[currentUniverse]=currentArchiveItems().filter(x=>x.id!==id);saveArchiveCatalog();renderArchives();toast("Archive entry removed.");
}
function importArchiveCatalogFile(file){
  if(!file)return;
  const reader=new FileReader();
  reader.onload=()=>{
    try{
      const data=JSON.parse(reader.result);
      if(data.type!=="archive-catalog"||!Array.isArray(data.files))throw new Error("Invalid archive catalog");
      if(data.universe!==currentUniverse){toast("This catalog belongs to a different universe.");return}
      archiveCatalog[currentUniverse]=data.files.filter(x=>x&&typeof x.title==="string"&&typeof x.path==="string"&&x.path.startsWith(archiveFolders[currentUniverse]+"/"));
      saveArchiveCatalog();renderArchives();toast("Archive catalog imported.");
    }catch{toast("Could not read that archive catalog.")}
    $("importArchiveCatalog").value="";
  };
  reader.readAsText(file);
}
function escapeHTML(s){return String(s).replace(/[&<>"']/g,ch=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[ch]))}

document.querySelectorAll("[data-view]").forEach(b=>b.addEventListener("click",()=>showView(b.dataset.view)));
$("archiveForm").addEventListener("submit",registerArchiveFile);
$("archiveSearch").addEventListener("input",renderArchives);
$("archiveCategoryFilter").addEventListener("change",renderArchives);
$("archiveItems").addEventListener("click",e=>{const b=e.target.closest("[data-remove-archive]");if(b)removeArchiveFile(b.dataset.removeArchive)});
$("exportArchiveCatalog").addEventListener("click",downloadArchiveCatalog);
$("importArchiveCatalog").addEventListener("change",e=>importArchiveCatalogFile(e.target.files[0]));

document.querySelectorAll("[data-go]").forEach(b=>b.addEventListener("click",()=>showView(b.dataset.go)));
document.querySelectorAll("[data-universe-choice]").forEach(b=>b.addEventListener("click",()=>setUniverse(b.dataset.universeChoice)));
["newCampaignTop","newCampaign","emptyCreate"].forEach(id=>$(id)?.addEventListener("click",()=>openCampaignDialog()));
$("campaignForm").addEventListener("submit",submitCampaign);
$("closeCampaignDialog").addEventListener("click",closeCampaignDialog);
$("cancelCampaign").addEventListener("click",closeCampaignDialog);
["campaignSearch","campaignUniverseFilter","campaignStatusFilter","campaignSort"].forEach(id=>$(id).addEventListener(id==="campaignSearch"?"input":"change",render));
$("campaignGrid").addEventListener("click",e=>{
  const edit=e.target.closest("[data-edit-campaign]");
  const del=e.target.closest("[data-delete-campaign]");
  if(edit)openCampaignDialog(edit.dataset.editCampaign);
  if(del)deleteCampaign(del.dataset.deleteCampaign);
  const chron=e.target.closest("[data-open-chronicle]");
  if(chron){showView("sessions");$("sessionCampaignSelect").value=chron.dataset.openChronicle;renderSessionWorkspace();openChronicleDialog();}
});
$("recentCampaigns").addEventListener("click",e=>{
  const edit=e.target.closest("[data-edit-campaign]");
  const del=e.target.closest("[data-delete-campaign]");
  if(edit)openCampaignDialog(edit.dataset.editCampaign);
  if(del)deleteCampaign(del.dataset.deleteCampaign);
  const chron=e.target.closest("[data-open-chronicle]");
  if(chron){showView("sessions");$("sessionCampaignSelect").value=chron.dataset.openChronicle;renderSessionWorkspace();openChronicleDialog();}
});
let diceHistory=[];
// PHASE 3.21.3 · locally rendered, animated 3D icosahedral D20. No CDN or subscription.
const diceSkinSelect=$("diceSkin"),diceCanvas=$("dice3DCanvas"),diceCtx=diceCanvas?.getContext("2d");
const dice3D={rx:-.38,ry:.45,rz:0,animating:false,frame:0};
const phi=(1+Math.sqrt(5))/2;
const icoVertices=[[-1,phi,0],[1,phi,0],[-1,-phi,0],[1,-phi,0],[0,-1,phi],[0,1,phi],[0,-1,-phi],[0,1,-phi],[phi,0,-1],[phi,0,1],[-phi,0,-1],[-phi,0,1]].map(v=>{const l=Math.hypot(...v);return v.map(x=>x/l)});
function makeIcoFaces(){const faces=[];for(let a=0;a<12;a++)for(let b=a+1;b<12;b++)for(let c=b+1;c<12;c++){const A=icoVertices[a],B=icoVertices[b],C=icoVertices[c],u=B.map((x,i)=>x-A[i]),v=C.map((x,i)=>x-A[i]),n=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]];let pos=false,neg=false;for(let k=0;k<12;k++){if(k===a||k===b||k===c)continue;const d=n.reduce((sum,x,i)=>sum+x*(icoVertices[k][i]-A[i]),0);if(d>1e-5)pos=true;if(d< -1e-5)neg=true;}if(!(pos&&neg)){let f=[a,b,c];const center=f.reduce((q,i)=>q.map((x,j)=>x+icoVertices[i][j]/3),[0,0,0]);if(n.reduce((q,x,i)=>q+x*center[i],0)<0)f=[a,c,b];faces.push(f);}}return faces;}
const icoFaces=makeIcoFaces();
function dicePalette(){const u=document.body.dataset.universe||"fantasy",skin=$("heroDie")?.dataset.dieSkin||"gemstone";let p={gemstone:["#164b36","#58a77b","#bde7bd","#d9f7d4"],forged:["#604323","#bd9250","#f2d79a","#fff0c6"],obsidian:["#101827","#34435d","#8da1c4","#e3efff"],ivory:["#9f8962","#d8c7a0","#fff0cc","#fff9e8"]}[skin]||["#164b36","#58a77b","#bde7bd","#d9f7d4"];if(u==="starfleet")p=skin==="obsidian"?["#101b36","#315c8c","#79d7ed","#d8faff"]:["#263b68","#4c91b5","#d5b45f","#fff0bd"];if(u==="galaxy")p=skin==="obsidian"?["#17182b","#394a77","#79bde9","#e6f4ff"]:["#263f68","#477fb4","#bb5b50","#f5d6a0"];return p;}
function rotate3(v){let [x,y,z]=v,cy=Math.cos(dice3D.ry),sy=Math.sin(dice3D.ry),cx=Math.cos(dice3D.rx),sx=Math.sin(dice3D.rx),cz=Math.cos(dice3D.rz),sz=Math.sin(dice3D.rz);let x1=x*cy-z*sy,z1=x*sy+z*cy,y1=y*cx-z1*sx,z2=y*sx+z1*cx;return [x1*cz-y1*sz,x1*sz+y1*cz,z2];}
function drawSingleDie(){
 if(!diceCtx)return;const ctx=diceCtx,w=diceCanvas.width,h=diceCanvas.height;ctx.clearRect(0,0,w,h);
 const pal=dicePalette(),light=[-.52,-.66,.86],skin=$('heroDie')?.dataset.dieSkin||'gemstone';
 // Product-photography style contact shadow: broad, soft and slightly offset.
 ctx.save();ctx.filter='blur(18px)';ctx.fillStyle='rgba(0,0,0,.52)';ctx.beginPath();ctx.ellipse(w*.51,h*.78,145,42,-.08,0,Math.PI*2);ctx.fill();ctx.restore();
 const verts=icoVertices.map(v=>rotate3(v).map(x=>x*198));
 const projected=verts.map(([x,y,z])=>{const f=610/(610-z);return [w/2+x*f,h/2+y*f,z]});
 const faces=icoFaces.map((f,i)=>{const pts=f.map(k=>projected[k]),a=verts[f[0]],b=verts[f[1]],c=verts[f[2]],u=b.map((x,j)=>x-a[j]),v=c.map((x,j)=>x-a[j]),n=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]],len=Math.hypot(...n)||1,norm=n.map(x=>x/len),facing=norm[0]*a[0]+norm[1]*a[1]+norm[2]*a[2];return {number:i+1,pts,depth:pts.reduce((q,p)=>q+p[2],0)/3,shade:Math.max(.08,Math.min(1,(norm[0]*light[0]+norm[1]*light[1]+norm[2]*light[2]+1.05)/2.05)),facing};}).filter(o=>o.facing>0).sort((a,b)=>a.depth-b.depth);
 const rgb=hex=>{const n=parseInt(hex.slice(1),16);return [(n>>16)&255,(n>>8)&255,n&255]};
 const tone=(hex,k)=>{const [r,g,b]=rgb(hex);return `rgb(${Math.min(255,Math.round(r*k))},${Math.min(255,Math.round(g*k))},${Math.min(255,Math.round(b*k))})`};
 const base=skin==='obsidian'?'#151923':skin==='ivory'?'#c3b18d':skin==='forged'?'#806044':'#173c31';
 // Rounded triangular face path. The softened corners and layered bevels avoid the sharp low-poly toy look.
 const roundedPath=(pts,cut=0.075)=>{const n=pts.length;const start=pts.map((p,i)=>{const prev=pts[(i+n-1)%n];return [p[0]+(prev[0]-p[0])*cut,p[1]+(prev[1]-p[1])*cut]});const end=pts.map((p,i)=>{const next=pts[(i+1)%n];return [p[0]+(next[0]-p[0])*cut,p[1]+(next[1]-p[1])*cut]});ctx.beginPath();ctx.moveTo(...start[0]);for(let i=0;i<n;i++){ctx.quadraticCurveTo(pts[i][0],pts[i][1],end[i][0],end[i][1]);ctx.lineTo(...start[(i+1)%n]);}ctx.closePath();};
 faces.forEach((o,fi)=>{
  const pts=o.pts,cx=pts.reduce((q,p)=>q+p[0],0)/3,cy=pts.reduce((q,p)=>q+p[1],0)/3;
  // Dark rounded outer wall and a softly chamfered metallic/resin rim.
  roundedPath(pts,.105);ctx.fillStyle=tone(base,.38+o.shade*.2);ctx.fill();ctx.strokeStyle=skin==='forged'?'rgba(235,204,153,.55)':'rgba(8,12,14,.9)';ctx.lineWidth=7;ctx.stroke();
  const inset=pts.map(q=>[cx+(q[0]-cx)*.875,cy+(q[1]-cy)*.875]);
  roundedPath(inset,.105);
  const grad=ctx.createLinearGradient(inset[0][0],inset[0][1],inset[2][0],inset[2][1]);
  const stops=skin==='obsidian'?['#090c12','#252a35','#10141d']:skin==='ivory'?['#fff0ce','#c4b18b','#887653']:skin==='forged'?['#f0d4a0','#8e6941','#38291d']:['#d4f0df','#27634b','#09291f'];
  grad.addColorStop(0,tone(stops[0],.68+o.shade*.35));grad.addColorStop(.42,tone(stops[1],.62+o.shade*.42));grad.addColorStop(1,tone(stops[2],.72+o.shade*.28));ctx.fillStyle=grad;ctx.fill();
  ctx.save();roundedPath(inset,.105);ctx.clip();
  // Smooth, clean material surface: no marbling filaments or decorative strokes.
  // Large softbox reflections and a narrow moving specular streak create polished resin/gloss.
  const spec=ctx.createRadialGradient(cx-28,cy-35,2,cx-10,cy-18,78);spec.addColorStop(0,'rgba(255,255,255,.28)');spec.addColorStop(.3,'rgba(255,255,255,.095)');spec.addColorStop(1,'rgba(255,255,255,0)');ctx.fillStyle=spec;ctx.fillRect(cx-100,cy-100,200,200);
  ctx.restore();
  // Softly rounded, polished face edge.
  roundedPath(pts,.105);ctx.strokeStyle=skin==='forged'?'rgba(255,222,169,.55)':skin==='ivory'?'rgba(255,246,224,.62)':'rgba(194,211,205,.36)';ctx.lineWidth=2.4;ctx.stroke();
  // Numerals are inset-looking with a dark engraved pocket and metallic/paint fill.
  ctx.textAlign='center';ctx.textBaseline='middle';ctx.font='700 24px Georgia,serif';ctx.lineJoin='round';ctx.lineWidth=4;ctx.strokeStyle='rgba(0,0,0,.72)';ctx.strokeText(String(o.number),cx+1,cy+2);ctx.fillStyle=skin==='ivory'?'#725b37':skin==='forged'?'#f4d49a':skin==='obsidian'?'#d6dbe4':'#d8f2df';ctx.fillText(String(o.number),cx,cy);
  ctx.save();ctx.globalAlpha=.32;ctx.font='700 24px Georgia,serif';ctx.fillStyle='#fff';ctx.fillText(String(o.number),cx-.7,cy-1);ctx.restore();
 });
 // Studio softbox reflection across the upper-left quadrant.
 const shine=ctx.createRadialGradient(w*.28,h*.19,4,w*.38,h*.34,255);shine.addColorStop(0,'rgba(255,255,255,.13)');shine.addColorStop(.34,'rgba(255,255,255,.025)');shine.addColorStop(1,'rgba(255,255,255,0)');ctx.fillStyle=shine;ctx.fillRect(0,0,w,h);
}
function draw3DDice(){
 if(!diceCtx||!diceCanvas)return;
 // Render one clean die, then compose the same number of physical-looking dice
 // shown in the roll. The large result medallion remains above the group.
 drawSingleDie();
 const count=Math.max(1,Math.min(20,Number($("diceCount")?.value)||1));
 if(count===1)return;
 const source=document.createElement("canvas");source.width=diceCanvas.width;source.height=diceCanvas.height;
 source.getContext("2d").drawImage(diceCanvas,0,0);
 diceCtx.clearRect(0,0,diceCanvas.width,diceCanvas.height);
 const cols=count<=3?count:count<=6?3:4,rows=Math.ceil(count/cols);
 const cellW=diceCanvas.width/cols,cellH=diceCanvas.height/rows;
 const scale=count<=2?.76:count<=4?.61:count<=6?.49:.37;
 for(let i=0;i<count;i++){
  const col=i%cols,row=Math.floor(i/cols);
  const x=col*cellW+(cellW-source.width*scale)/2;
  const y=row*cellH+(cellH-source.height*scale)/2;
  diceCtx.drawImage(source,x,y,source.width*scale,source.height*scale);
 }
}
function animate3DDice(){if(!diceCanvas)return;dice3D.animating=true;const reduced=window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;const start=performance.now(),duration=reduced?30:1500;const initial={...dice3D};function frame(now){const t=Math.min(1,(now-start)/duration),ease=1-Math.pow(1-t,3);dice3D.rx=initial.rx+ease*7.5;dice3D.ry=initial.ry+ease*10.5;dice3D.rz=initial.rz+ease*4.8;draw3DDice();if(t<1)requestAnimationFrame(frame);else{dice3D.animating=false;dice3D.rx+=.08;draw3DDice();}}requestAnimationFrame(frame);}
if(diceSkinSelect){diceSkinSelect.addEventListener("change",()=>{$("heroDie").dataset.dieSkin=diceSkinSelect.value;const names={gemstone:"CUT GEMSTONE",forged:"FORGED METAL",obsidian:"OBSIDIAN",ivory:"ANCIENT IVORY"};$("diceStageCaption").textContent=names[diceSkinSelect.value]||"DICE READY";draw3DDice();});}
$("diceType").addEventListener("change",()=>{$("diceStageCaption").textContent=`D${$("diceType").value} SELECTED · READY TO ROLL`;});
$("diceCount").addEventListener("input",()=>{draw3DDice();});
draw3DDice();
function renderDiceHistory(){
  const list=$("diceHistory");
  if(!diceHistory.length){list.innerHTML='<li class="dice-history-empty">No rolls yet. Your next throw starts the record.</li>';return;}
  list.innerHTML=diceHistory.map(r=>`<li><span class="history-die">${r.count}×D${r.sides}</span><span class="history-detail">${r.breakdown}</span><strong>${r.total}</strong></li>`).join("");
}
$("rollDice").addEventListener("click",()=>{
  const button=$("rollDice");if(button.disabled)return;
  const sides=Number($("diceType").value),count=Math.max(1,Math.min(20,Number($("diceCount").value)||1));
  const modifier=Math.max(-99,Math.min(99,Number($("diceModifier").value)||0));
  const rolls=Array.from({length:count},()=>Math.floor(Math.random()*sides)+1);
  const subtotal=rolls.reduce((a,b)=>a+b,0),total=subtotal+modifier;
  const breakdown=rolls.join(" + ")+(modifier?` ${modifier>0?"+":"−"} ${Math.abs(modifier)}`:"");
  const isCritical=sides===20&&count===1&&rolls[0]===20;
  const isFumble=sides===20&&count===1&&rolls[0]===1;
  const die=$("heroDie");die.classList.remove("critical","fumble");draw3DDice();animate3DDice();
  button.disabled=true;button.classList.add("is-rolling");$("diceStageCaption").textContent="THE DICE ARE IN MOTION…";
  $("diceResult").innerHTML='<span class="result-label">THE RESULT</span><strong>Rolling…</strong><small>Fate is deciding.</small>';
  const overlay=$("dieResultOverlay");overlay.classList.remove("show");overlay.querySelector("strong").textContent="…";
  window.setTimeout(()=>{
    if(isCritical)die.classList.add("critical");if(isFumble)die.classList.add("fumble");
    
    overlay.querySelector("span").textContent=isCritical?"NATURAL 20":isFumble?"NATURAL 1":"ROLL TOTAL";overlay.querySelector("strong").textContent=String(total);overlay.classList.add("show");
    $("diceStageCaption").textContent=isCritical?"NATURAL 20 · A LEGENDARY MOMENT":isFumble?"NATURAL 1 · THE FATES ARE CRUEL":`${count} D${sides}${count===1?"":"s"} · ROLL COMPLETE`;
    const tone=isCritical?"critical-result":isFumble?"fumble-result":"";
    $("diceResult").innerHTML=`<span class="result-label">${isCritical?"NATURAL 20":isFumble?"NATURAL 1":"TOTAL"}</span><strong class="${tone}">${total}</strong><small>${count>1?`${count} dice · `:""}Subtotal ${subtotal}${modifier?` · Modifier ${modifier>0?"+":""}${modifier}`:""}</small>`;
    $("diceBreakdown").textContent=`${rolls.map((v,i)=>`Die ${i+1}: ${v}`).join("  ·  ")}${modifier?`  ·  Modifier: ${modifier>0?"+":""}${modifier}`:""}  ·  Total: ${total}`;
    diceHistory.unshift({sides,count,breakdown,total});diceHistory=diceHistory.slice(0,8);renderDiceHistory();
    button.disabled=false;button.classList.remove("is-rolling");
  },1550);
});
$("clearDiceHistory").addEventListener("click",()=>{diceHistory=[];renderDiceHistory();});
$("exportData").addEventListener("click",()=>{
  const blob=new Blob([JSON.stringify({app:"Game Master's Keep",version:"1.2-character-dossiers",exported:new Date().toISOString(),campaigns},null,2)],{type:"application/json"});
  const a=document.createElement("a");const url=URL.createObjectURL(blob);a.href=url;a.download="game-masters-keep-backup.json";a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);toast("Backup exported.");
});
$("importData").addEventListener("change",async e=>{
  const file=e.target.files[0];if(!file)return;
  try{
    const data=JSON.parse(await file.text());
    if(!Array.isArray(data.campaigns))throw Error("Invalid backup");
    if(!confirm(`Import ${data.campaigns.length} campaigns? This replaces the campaigns currently stored in this browser.`))return;
    campaigns=data.campaigns.filter(c=>c&&typeof c.name==="string").map(c=>({
      ...c,
      id:String(c.id||makeId()),name:c.name.slice(0,70),
      universe:["fantasy","starfleet","galaxy"].includes(c.universe)?c.universe:"fantasy",
      premise:String(c.premise||"").slice(0,1200),
      status:["active","paused","completed"].includes(c.status)?c.status:"active",
      created:c.created||new Date().toISOString(),updated:c.updated||c.created||new Date().toISOString(),
      sessions:Array.isArray(c.sessions)?c.sessions:[],
      characters:Array.isArray(c.characters)?c.characters:[],
      artworks:Array.isArray(c.artworks)?c.artworks:[],
      npcs:Array.isArray(c.npcs)?c.npcs:[],customCreatures:Array.isArray(c.customCreatures)?c.customCreatures:[],savedEncounters:Array.isArray(c.savedEncounters)?c.savedEncounters:[],customItems:Array.isArray(c.customItems)?c.customItems:[],adventures:Array.isArray(c.adventures)?c.adventures:[],places:Array.isArray(c.places)?c.places:[],factions:Array.isArray(c.factions)?c.factions:[]
    }));
    save();toast("Backup imported.");
  }catch{toast("That backup file could not be read.");}
  finally{e.target.value=""}
});
$("mobileMenu").addEventListener("click",()=>$("sidebar").classList.toggle("open"));
$("newCharacter").addEventListener("click",()=>openCharacterDialog());
// Rules Library — original quick-reference summaries for the 2014 fifth-edition rules.
// This is a starter index, not a reproduction of the copyrighted core rulebooks.
const rulesLibraryEntries = [
  {id:"ability-checks",title:"Ability Checks",category:"Core Rules",keywords:"ability score skill d20 check proficiency task difficulty",source:"2014 Player’s Handbook · Using Ability Scores",summary:"An ability check resolves an attempt whose outcome is uncertain. The DM chooses the relevant ability, sets a difficulty, and determines whether a skill or tool proficiency applies.",tableUse:"Call for a check when both success and failure are meaningful. Avoid rolling for routine tasks or actions that cannot succeed under the circumstances."},
  {id:"advantage-disadvantage",title:"Advantage & Disadvantage",category:"Core Rules",keywords:"roll two d20 highest lowest circumstance",source:"2014 Player’s Handbook · D20 Tests",summary:"With advantage, roll two d20s and use the higher result. With disadvantage, use the lower result. Multiple sources of either do not stack, and having at least one of each cancels them.",tableUse:"Use these when circumstances meaningfully help or hinder a test. Apply the rule once rather than adding several situational bonuses."},
  {id:"saving-throws",title:"Saving Throws",category:"Core Rules",keywords:"save saving throw resist avoid danger spell effect",source:"2014 Player’s Handbook · Using Ability Scores",summary:"A saving throw represents resisting or avoiding a threat. The effect determines the ability used and the target number; relevant proficiency can add the character’s proficiency bonus.",tableUse:"Read the effect carefully: some saves reduce damage on success, while others prevent or end an effect entirely."},
  {id:"proficiency-bonus",title:"Proficiency Bonus",category:"Core Rules",keywords:"proficient bonus skills tools weapons saving throws level",source:"2014 Player’s Handbook · Beyond 1st Level",summary:"A character’s proficiency bonus reflects trained capability. Add it when a rule calls for a proficient skill, tool, weapon attack, or saving throw. The bonus increases with character level.",tableUse:"Do not add proficiency twice to the same roll unless a specific feature explicitly changes how proficiency works."},
  {id:"combat-turn-order",title:"Combat & Initiative",category:"Combat",keywords:"initiative turn round order combat surprise",source:"2014 Player’s Handbook · Combat",summary:"Combat proceeds in rounds. At the start of an encounter, participants roll initiative to establish turn order; each creature then takes its turn in that order until the encounter ends.",tableUse:"Determine surprise before the first turn. Keep the round structure consistent, and resolve ties using the table’s chosen tie procedure."},
  {id:"attack-rolls",title:"Making an Attack",category:"Combat",keywords:"attack roll d20 armor class hit miss weapon",source:"2014 Player’s Handbook · Combat",summary:"An attack roll is compared with the target’s Armor Class. The attacker rolls a d20 and adds the applicable attack modifier; a result equal to or higher than AC hits.",tableUse:"Confirm range, visibility, cover, and any relevant conditions before resolving the roll. A natural 20 is a critical hit for an attack roll."},
  {id:"armor-class",title:"Armor Class (AC)",category:"Combat",keywords:"armor class defense shield armor dexterity",source:"2014 Player’s Handbook · Equipment and Combat",summary:"Armor Class is the target number an attacker must meet or exceed. Armor, shields, Dexterity, and specific features determine the final value according to the character’s equipment and rules.",tableUse:"Use the character’s current AC, including equipped armor and shield. Check feature-specific restrictions rather than assuming every bonus applies together."},
  {id:"movement",title:"Movement & Position",category:"Combat",keywords:"speed movement difficult terrain opportunity attack dash disengage",source:"2014 Player’s Handbook · Combat",summary:"A creature can move up to its available speed on its turn, splitting movement around other actions when permitted. Difficult terrain costs additional movement, and leaving an enemy’s reach can provoke an opportunity attack unless an exception applies.",tableUse:"Track movement in feet and account for terrain. The Dash action grants additional movement for the turn; Disengage prevents opportunity attacks caused by movement for that turn."},
  {id:"spellcasting-basics",title:"Spellcasting Basics",category:"Spellcasting",keywords:"spell slot level casting time range components duration",source:"2014 Player’s Handbook · Spellcasting",summary:"A spell’s description identifies its casting time, range, components, and duration. A spellcaster must meet the spell’s requirements and follow the rules of the class or feature that grants the spell.",tableUse:"Check the full spell entry for targeting, components, concentration, and higher-level effects. Do not assume every spell uses a spell slot."},
  {id:"concentration",title:"Concentration",category:"Spellcasting",keywords:"concentrate concentration spell damage incapacitated duration",source:"2014 Player’s Handbook · Spellcasting",summary:"Some spells require concentration to remain active. A caster can concentrate on only one such spell at a time; taking damage can require a Constitution saving throw to maintain it.",tableUse:"Record who is concentrating. Incapacitation ends concentration, and starting another concentration spell ends the previous one."},
  {id:"spell-slots",title:"Spell Slots",category:"Spellcasting",keywords:"spell slot expend cast prepared known recovery level",source:"2014 Player’s Handbook · Spellcasting",summary:"For classes that use spell slots, slots represent available magical capacity by spell level. Casting a qualifying spell expends a slot; the class rules explain when and how slots return.",tableUse:"Track slots by level rather than as one shared pool. Some spells and class features can be used without expending a slot."},
  {id:"conditions",title:"Conditions Overview",category:"Conditions",keywords:"blinded charmed deafened frightened grappled incapacitated invisible paralyzed petrified poisoned prone restrained stunned unconscious exhaustion",source:"2014 Player’s Handbook · Appendix A: Conditions",summary:"Conditions are named states that apply defined effects to a creature. A creature can be affected by more than one condition at once; each condition lasts until its stated ending circumstance is met.",tableUse:"Apply only the effects listed for the specific condition. When a condition ends, remove its effects without changing unrelated statistics."},
  {id:"short-rest",title:"Short Rest",category:"Adventuring",keywords:"rest hit dice recovery hour healing",source:"2014 Player’s Handbook · Adventuring",summary:"A short rest is a period of downtime of at least one hour during which a character can do light activity. Characters can spend Hit Dice to recover hit points, following their class and rest rules.",tableUse:"Check whether the environment permits a safe pause and track features that recharge on a short rest."},
  {id:"long-rest",title:"Long Rest",category:"Adventuring",keywords:"rest sleep recovery hit points spell slots day",source:"2014 Player’s Handbook · Adventuring",summary:"A long rest is an extended period of downtime, normally at least eight hours, with limits on strenuous activity. Completing one restores resources as described by the character’s class and the core resting rules.",tableUse:"A character generally cannot benefit from more than one long rest in a 24-hour period. Apply interruptions and recovery rules from the chosen rules text."},
  {id:"skill-checks",title:"Skills & Ability Checks",category:"Core Rules",keywords:"skills ability check acrobatics animal handling arcana athletics deception history insight intimidation investigation medicine nature perception performance persuasion religion sleight of hand stealth survival",source:"2014 Player’s Handbook · Using Ability Scores",summary:"Skills describe common applications of abilities. The DM chooses the ability and relevant skill, then compares the check with a DC or an opposing check when appropriate.",tableUse:"Use the skill that best fits the approach; proficiency applies only when the character is proficient."},
  {id:"difficulty-classes",title:"Difficulty Classes",category:"Core Rules",keywords:"dc difficulty class easy medium hard very hard nearly impossible",source:"2014 Player’s Handbook · Using Ability Scores",summary:"A DC expresses how challenging a task is. The DM sets it based on the task and circumstances; a check succeeds when its total meets or exceeds the DC.",tableUse:"Set the DC before the roll and apply situational advantage, disadvantage, or other rules consistently."},
  {id:"passive-checks",title:"Passive Checks",category:"Core Rules",keywords:"passive perception investigation insight 10 ability modifier proficiency advantage disadvantage",source:"2014 Player’s Handbook · Using Ability Scores",summary:"A passive check represents the average result of a repeated task or a check made without an active roll. Its baseline is 10 plus the relevant modifiers.",tableUse:"Use passive Perception for ongoing awareness when appropriate; it is not an automatic replacement for every active check."},
  {id:"cover",title:"Cover",category:"Combat",keywords:"half cover three quarters cover total cover ac ranged attacks dexterity saving throws",source:"2014 Player’s Handbook · Combat",summary:"Obstacles can grant half, three-quarters, or total cover. Cover can improve AC and Dexterity saves; total cover blocks direct targeting when the effect requires a clear path.",tableUse:"Determine the line from attacker to target and apply the appropriate cover category."},
  {id:"actions-in-combat",title:"Actions in Combat",category:"Combat",keywords:"action attack cast a spell dash disengage dodge help hide ready search use object grapple shove",source:"2014 Player’s Handbook · Combat",summary:"On a turn, a creature normally has movement and one action, with bonus actions available only when a feature or rule grants one. Common actions include Attack, Dash, Disengage, Dodge, Help, Hide, Ready, Search, and Use an Object.",tableUse:"Check the exact action text and feature requirements; a bonus action is not automatically available."},
  {id:"bonus-actions",title:"Bonus Actions",category:"Combat",keywords:"bonus action turn spell feature",source:"2014 Player’s Handbook · Combat",summary:"A bonus action is an additional, limited action available only when a rule or feature says the creature can take one. A creature can take at most one bonus action on its turn.",tableUse:"Do not allow a character to invent a bonus action; identify the feature or rule that grants it."},
  {id:"reactions",title:"Reactions",category:"Combat",keywords:"reaction opportunity attack readied action trigger turn",source:"2014 Player’s Handbook · Combat",summary:"A reaction is an instant response to a defined trigger. After taking one, a creature cannot take another until the start of its next turn.",tableUse:"Track whether the creature has spent its reaction, and verify that the trigger actually occurred."},
  {id:"opportunity-attacks",title:"Opportunity Attacks",category:"Combat",keywords:"reaction reach leave hostile creature disengage teleport forced movement",source:"2014 Player’s Handbook · Combat",summary:"A creature can use its reaction to make a melee opportunity attack when a visible hostile creature leaves its reach. Disengaging and certain forms of movement avoid triggering it.",tableUse:"Leaving reach—not merely moving within reach—is the key trigger. Check special features for exceptions."},
  {id:"grappling",title:"Grappling",category:"Combat",keywords:"grapple athletics acrobatics contested check speed zero escape",source:"2014 Player’s Handbook · Combat",summary:"A grapple is initiated through a special melee attack contesting the grappler’s Strength (Athletics) against the target’s Strength (Athletics) or Dexterity (Acrobatics). A grappled creature’s speed becomes 0.",tableUse:"Remember size limits and that the target can use an action to attempt an escape."},
  {id:"shoving",title:"Shoving a Creature",category:"Combat",keywords:"shove prone push athletics acrobatics contested check",source:"2014 Player’s Handbook · Combat",summary:"A shove uses a special melee attack contesting Strength (Athletics) against the target’s Athletics or Acrobatics. On success, the attacker knocks the target prone or pushes it 5 feet.",tableUse:"Check size restrictions and choose the permitted result when the shove succeeds."},
  {id:"critical-hits",title:"Critical Hits",category:"Combat",keywords:"natural 20 critical hit attack damage dice",source:"2014 Player’s Handbook · Combat",summary:"A natural 20 on an attack roll is a critical hit. Roll the attack’s damage dice twice and add applicable modifiers once, following the attack’s rules.",tableUse:"Only the attack roll’s natural 20 automatically crits; a high total alone is not a critical hit."},
  {id:"death-saves",title:"Death Saving Throws",category:"Combat",keywords:"dying unconscious zero hit points death save natural 20 natural 1 stabilize",source:"2014 Player’s Handbook · Damage and Healing",summary:"A creature at 0 hit points that is not killed outright makes a death saving throw at the start of each turn. Three successes stabilize it; three failures cause death.",tableUse:"Track successes and failures separately. Damage while at 0 hit points can cause additional failures."},
  {id:"healing",title:"Healing & Hit Points",category:"Adventuring",keywords:"hit points healing zero hit points temporary hit points",source:"2014 Player’s Handbook · Damage and Healing",summary:"Healing restores hit points up to the creature’s hit point maximum unless a rule says otherwise. Temporary hit points are a separate buffer and do not add to current hit points.",tableUse:"Apply damage and healing in the order required by the effect; temporary hit points are not cumulative."},
  {id:"damage-types",title:"Damage Types",category:"Combat",keywords:"acid bludgeoning cold fire force lightning necrotic piercing poison psychic radiant slashing thunder resistance vulnerability immunity",source:"2014 Player’s Handbook · Damage and Healing",summary:"The game distinguishes damage types such as fire, cold, force, and slashing. Resistance halves damage of a type, vulnerability doubles it, and immunity prevents it, subject to the rules for combining effects.",tableUse:"Identify the damage type before applying resistance, vulnerability, or immunity."},
  {id:"difficult-terrain",title:"Difficult Terrain",category:"Combat",keywords:"movement difficult terrain double cost feet",source:"2014 Player’s Handbook · Combat",summary:"Each foot of movement through difficult terrain costs one additional foot. Multiple sources of difficult terrain do not multiply the cost further.",tableUse:"Mark affected spaces clearly and account for the extra movement when measuring a route."},
  {id:"spell-save-dc",title:"Spell Save DC & Attack",category:"Spellcasting",keywords:"spell save dc spell attack modifier proficiency ability modifier",source:"2014 Player’s Handbook · Spellcasting",summary:"A spell save DC is generally 8 plus proficiency bonus plus the spellcasting ability modifier. A spell attack modifier generally adds proficiency bonus and that ability modifier.",tableUse:"Use the ability specified by the class or feature that grants the spell."},
  {id:"components",title:"Spell Components",category:"Spellcasting",keywords:"verbal somatic material component focus pouch cost consumed",source:"2014 Player’s Handbook · Spellcasting",summary:"Spells may require verbal, somatic, and material components. A material component with a stated cost or one consumed by the spell must be supplied as described.",tableUse:"Check costly or consumed components; a focus does not replace every material component."},
  {id:"ritual-casting",title:"Ritual Casting",category:"Spellcasting",keywords:"ritual cast time ten minutes spellbook prepared class feature",source:"2014 Player’s Handbook · Spellcasting",summary:"A spell with the ritual tag can be cast as a ritual only when the caster has a feature that permits ritual casting. Ritual casting adds 10 minutes to the normal casting time and does not expend a spell slot.",tableUse:"Confirm the character’s class feature and whether the spell qualifies."},
  {id:"spellcasting-focus",title:"Spellcasting Focus",category:"Spellcasting",keywords:"arcane focus druidic focus holy symbol material component",source:"2014 Player’s Handbook · Spellcasting",summary:"A permitted spellcasting focus can replace certain material components that have no listed cost and are not consumed. The focus type must be allowed by the caster’s class or feature.",tableUse:"A focus does not replace verbal or somatic components, nor costly or consumed materials."},
  {id:"spell-areas",title:"Areas of Effect",category:"Spellcasting",keywords:"cone cube cylinder line sphere radius area spell origin",source:"2014 Player’s Handbook · Spellcasting",summary:"A spell’s area shape and dimensions determine which creatures or spaces are affected. The caster chooses the point of origin as the spell description allows.",tableUse:"Use the spell’s geometry and line-of-effect rules; do not assume an area passes through total cover."},
  {id:"blinded",title:"Blinded",category:"Conditions",keywords:"blind sight attack rolls ability checks",source:"2014 Player’s Handbook · Appendix A: Conditions",summary:"A blinded creature cannot see and automatically fails ability checks that require sight. Attack rolls against it have advantage, and its own attack rolls have disadvantage.",tableUse:"Track sight-dependent checks separately from hearing, smell, or other senses."},
  {id:"charmed",title:"Charmed",category:"Conditions",keywords:"charm charmed attacks social interaction",source:"2014 Player’s Handbook · Appendix A: Conditions",summary:"A charmed creature cannot attack its charmer or target the charmer with harmful abilities or magical effects. The charmer has advantage on social ability checks to interact with it.",tableUse:"The condition does not automatically grant control over the creature."},
  {id:"frightened",title:"Frightened",category:"Conditions",keywords:"fear frightened ability checks attack rolls source line of sight",source:"2014 Player’s Handbook · Appendix A: Conditions",summary:"A frightened creature has disadvantage on ability checks and attack rolls while the source of its fear is within line of sight. It cannot willingly move closer to that source.",tableUse:"Check line of sight and the exact effect that imposed the condition."},
  {id:"grappled-condition",title:"Grappled Condition",category:"Conditions",keywords:"grappled speed zero escape restrained",source:"2014 Player’s Handbook · Appendix A: Conditions",summary:"A grappled creature’s speed becomes 0 and it cannot benefit from bonuses to speed. The condition ends if the grappler is incapacitated or an effect moves the creature out of reach.",tableUse:"The grappled condition does not itself impose disadvantage on attacks."},
  {id:"incapacitated",title:"Incapacitated",category:"Conditions",keywords:"incapacitated actions reactions concentration",source:"2014 Player’s Handbook · Appendix A: Conditions",summary:"An incapacitated creature cannot take actions or reactions. Other conditions may add further effects.",tableUse:"Check concentration separately: incapacitation ends concentration."},
  {id:"invisible",title:"Invisible",category:"Conditions",keywords:"invisible unseen attack rolls hidden location",source:"2014 Player’s Handbook · Appendix A: Conditions",summary:"An invisible creature is impossible to see without a special sense or magic. It is heavily obscured for hiding purposes; attacks against it have disadvantage and its attacks have advantage.",tableUse:"Invisible does not automatically mean hidden: noise and tracks can still reveal location."},
  {id:"paralyzed",title:"Paralyzed",category:"Conditions",keywords:"paralyzed incapacitated speed zero strength dexterity saves attacks critical",source:"2014 Player’s Handbook · Appendix A: Conditions",summary:"A paralyzed creature is incapacitated, cannot move or speak, and automatically fails Strength and Dexterity saves. Attacks from within 5 feet have advantage and qualifying hits are critical hits.",tableUse:"Apply the full condition, including its incapacitation and close-range critical-hit rule."},
  {id:"petrified",title:"Petrified",category:"Conditions",keywords:"petrified incapacitated resistance poison weight",source:"2014 Player’s Handbook · Appendix A: Conditions",summary:"A petrified creature is transformed, incapacitated, and unaware of its surroundings. It has resistance to all damage and immunity to poison and disease, among other effects.",tableUse:"Use the condition’s complete list of effects; it changes more than movement."},
  {id:"poisoned",title:"Poisoned",category:"Conditions",keywords:"poisoned disadvantage attack rolls ability checks",source:"2014 Player’s Handbook · Appendix A: Conditions",summary:"A poisoned creature has disadvantage on attack rolls and ability checks. The condition itself does not impose disadvantage on saving throws.",tableUse:"Do not extend the listed disadvantage to saving throws unless another effect says so."},
  {id:"prone",title:"Prone",category:"Conditions",keywords:"prone crawl stand melee ranged attacks",source:"2014 Player’s Handbook · Appendix A: Conditions",summary:"A prone creature can crawl or spend movement to stand. Its attack rolls have disadvantage; attacks against it have advantage from nearby attackers and disadvantage from farther away.",tableUse:"Standing costs movement equal to half the creature’s speed."},
  {id:"restrained",title:"Restrained",category:"Conditions",keywords:"restrained speed zero attacks dexterity saves",source:"2014 Player’s Handbook · Appendix A: Conditions",summary:"A restrained creature’s speed becomes 0. Its attack rolls have disadvantage, attacks against it have advantage, and it has disadvantage on Dexterity saving throws.",tableUse:"Distinguish restrained from grappled: restrained also affects attack rolls and Dexterity saves."},
  {id:"stunned",title:"Stunned",category:"Conditions",keywords:"stunned incapacitated speed zero strength dexterity saves",source:"2014 Player’s Handbook · Appendix A: Conditions",summary:"A stunned creature is incapacitated, cannot move, and can speak only falteringly. It automatically fails Strength and Dexterity saves, and attacks against it have advantage.",tableUse:"Remember that stunned includes incapacitation and the specified saving-throw effects."},
  {id:"unconscious",title:"Unconscious",category:"Conditions",keywords:"unconscious incapacitated prone unaware strength dexterity saves critical",source:"2014 Player’s Handbook · Appendix A: Conditions",summary:"An unconscious creature is incapacitated, cannot move or speak, and is unaware of its surroundings. It drops what it holds, falls prone, and automatically fails Strength and Dexterity saves.",tableUse:"Attacks against it have advantage; hits from within 5 feet are critical hits."},
  {id:"exhaustion",title:"Exhaustion",category:"Conditions",keywords:"exhaustion levels disadvantage ability checks speed death",source:"2014 Player’s Handbook · Appendix A: Conditions",summary:"Exhaustion is cumulative and has six levels. Each level adds a defined penalty; reaching level 6 causes death. Effects and recovery follow the 2014 exhaustion rules.",tableUse:"Track the level, not merely an exhausted yes/no flag. Use the selected 2014 rules text for exact penalties."},
  {id:"light-armor",title:"Light Armor",category:"Equipment",keywords:"padded leather studded leather armor class dexterity",source:"2014 Player’s Handbook · Equipment",summary:"Light armor allows the wearer to add the full Dexterity modifier to the armor’s listed base AC. Each armor type has its own base value and weight.",tableUse:"Check proficiency and the specific armor entry; armor proficiency affects more than AC."},
  {id:"medium-armor",title:"Medium Armor",category:"Equipment",keywords:"hide chain shirt scale mail breastplate half plate dexterity cap",source:"2014 Player’s Handbook · Equipment",summary:"Medium armor generally allows up to +2 from the wearer’s Dexterity modifier to AC. Individual armor types have different base AC, weight, and drawbacks.",tableUse:"Apply the Dexterity cap and any stealth or strength notes for the specific armor."},
  {id:"heavy-armor",title:"Heavy Armor",category:"Equipment",keywords:"ring mail chain mail splint plate strength stealth dexterity",source:"2014 Player’s Handbook · Equipment",summary:"Heavy armor uses its listed AC and does not add a Dexterity modifier. Some heavy armor imposes a Strength requirement or disadvantage on Stealth checks.",tableUse:"Check the exact armor entry for Strength and Stealth consequences."},
  {id:"shield",title:"Shields",category:"Equipment",keywords:"shield armor class ac don doff",source:"2014 Player’s Handbook · Equipment",summary:"A shield provides its listed AC benefit while wielded and used according to the equipment rules. A creature can benefit from only one shield at a time.",tableUse:"A shield occupies a hand; verify whether the character can perform required somatic components."},
  {id:"weapon-properties",title:"Weapon Properties",category:"Equipment",keywords:"ammunition finesse heavy light loading reach thrown two handed versatile",source:"2014 Player’s Handbook · Equipment",summary:"Weapon properties define how a weapon can be used: for example, finesse permits Strength or Dexterity, reach extends reach, and loading limits ammunition attacks.",tableUse:"Read each property before resolving an attack; properties can change action options and modifiers."},
  {id:"encumbrance",title:"Carrying Capacity",category:"Equipment",keywords:"carry lift drag push weight encumbrance strength",source:"2014 Player’s Handbook · Adventuring",summary:"Carrying capacity is based on Strength. The 2014 rules also provide optional encumbrance rules that impose additional limits and penalties.",tableUse:"Decide whether the table uses the optional encumbrance variant and apply it consistently."},
  {id:"darkvision",title:"Darkvision",category:"Adventuring",keywords:"darkvision dim light darkness vision color",source:"2014 Player’s Handbook · Adventuring",summary:"Darkvision lets a creature see in darkness within a specified range as if it were dim light, and in dim light as if it were bright light. It does not reveal color in darkness.",tableUse:"Darkness seen with darkvision is still treated as dim light, with its visibility consequences."},
  {id:"surprise",title:"Surprise",category:"Combat",keywords:"surprise stealth initiative first round",source:"2014 Player’s Handbook · Combat",summary:"The DM determines whether creatures are surprised at the start of an encounter, usually by comparing hiding with passive Perception. A surprised creature cannot move or take an action on its first turn and cannot take a reaction until that turn ends.",tableUse:"Surprise is determined creature by creature; it is not a separate surprise round."},
  {id:"spell-levels",title:"Spell Levels & Cantrips",category:"Spellcasting",keywords:"cantrip level spell level upcast slot",source:"2014 Player’s Handbook · Spellcasting",summary:"Cantrips are spells that can be cast without expending spell slots. Other spells have levels from 1 through 9; a spell’s level is distinct from a character’s level.",tableUse:"A higher-level slot may improve a spell only when its description says so."},
  {id:"fireball",title:"Fireball",category:"Spells",keywords:"spell fireball 3rd-level evocation a burst of flame fills a 20-foot-radius sphere centered on a point in range creatures in the area make dexterity saves, taking fire damage on a failure and half as much on a success",source:"2014 Player’s Handbook · Spell Descriptions; SRD 5.1",summary:"A burst of flame fills a 20-foot-radius sphere centered on a point in range. Creatures in the area make Dexterity saves, taking fire damage on a failure and half as much on a success.",tableUse:"Check line of effect and the area’s shape. The spell can affect objects and ignite flammable objects not being worn or carried.",spellLevel:"3rd-level evocation",castingTime:"1 action",range:"150 feet",components:"V, S, M (a tiny ball of bat guano and sulfur)",duration:"Instantaneous"},
  {id:"cure-wounds",title:"Cure Wounds",category:"Spells",keywords:"spell cure wounds 1st-level evocation a creature touched regains hit points the amount restored increases when the spell is cast using a higher-level slot",source:"2014 Player’s Handbook · Spell Descriptions; SRD 5.1",summary:"A creature touched regains hit points. The amount restored increases when the spell is cast using a higher-level slot.",tableUse:"The caster must touch the target; this spell does not affect undead or constructs.",spellLevel:"1st-level evocation",castingTime:"1 action",range:"Touch",components:"V, S",duration:"Instantaneous"},
  {id:"healing-word",title:"Healing Word",category:"Spells",keywords:"spell healing word 1st-level evocation a creature the caster can see within range regains hit points the healing increases when cast with a higher-level slot",source:"2014 Player’s Handbook · Spell Descriptions; SRD 5.1",summary:"A creature the caster can see within range regains hit points. The healing increases when cast with a higher-level slot.",tableUse:"Its bonus-action casting time matters when the caster also wants to cast another spell on the same turn.",spellLevel:"1st-level evocation",castingTime:"1 bonus action",range:"60 feet",components:"V",duration:"Instantaneous"},
  {id:"magic-missile",title:"Magic Missile",category:"Spells",keywords:"spell magic missile 1st-level evocation the caster creates three magical darts each dart automatically hits a creature chosen by the caster and deals force damage; darts can be directed at one or several targets",source:"2014 Player’s Handbook · Spell Descriptions; SRD 5.1",summary:"The caster creates three magical darts. Each dart automatically hits a creature chosen by the caster and deals force damage; darts can be directed at one or several targets.",tableUse:"Resolve the darts as described by the spell; force damage is rarely resisted.",spellLevel:"1st-level evocation",castingTime:"1 action",range:"120 feet",components:"V, S",duration:"Instantaneous"},
  {id:"shield-spell",title:"Shield",category:"Spells",keywords:"spell shield 1st-level abjuration a brief magical barrier increases the caster’s ac, including against the triggering attack, and prevents damage from magic missile",source:"2014 Player’s Handbook · Spell Descriptions; SRD 5.1",summary:"A brief magical barrier increases the caster’s AC, including against the triggering attack, and prevents damage from magic missile.",tableUse:"The reaction trigger is specific. Its AC benefit lasts until the start of the caster’s next turn.",spellLevel:"1st-level abjuration",castingTime:"1 reaction, when hit by an attack or targeted by magic missile",range:"Self",components:"V, S",duration:"1 round"},
  {id:"mage-armor",title:"Mage Armor",category:"Spells",keywords:"spell mage armor 1st-level abjuration the spell protects a willing creature that is not wearing armor, setting its base ac to 13 plus its dexterity modifier",source:"2014 Player’s Handbook · Spell Descriptions; SRD 5.1",summary:"The spell protects a willing creature that is not wearing armor, setting its base AC to 13 plus its Dexterity modifier.",tableUse:"It ends if the target dons armor. It does not provide a shield bonus.",spellLevel:"1st-level abjuration",castingTime:"1 action",range:"Touch",components:"V, S, M (a piece of cured leather)",duration:"8 hours"},
  {id:"burning-hands",title:"Burning Hands",category:"Spells",keywords:"spell burning hands 1st-level evocation flames project from the caster in a cone creatures in the area make dexterity saves, taking fire damage on a failure and half on a success",source:"2014 Player’s Handbook · Spell Descriptions; SRD 5.1",summary:"Flames project from the caster in a cone. Creatures in the area make Dexterity saves, taking fire damage on a failure and half on a success.",tableUse:"The cone originates from the caster’s hands; flammable unattended objects in the area can ignite.",spellLevel:"1st-level evocation",castingTime:"1 action",range:"Self (15-foot cone)",components:"V, S",duration:"Instantaneous"},
  {id:"detect-magic",title:"Detect Magic",category:"Spells",keywords:"spell detect magic 1st-level divination (ritual) for the duration, the caster senses magic within 30 feet the spell can reveal an aura around visible magical creatures or objects and help identify the school of magic",source:"2014 Player’s Handbook · Spell Descriptions; SRD 5.1",summary:"For the duration, the caster senses magic within 30 feet. The spell can reveal an aura around visible magical creatures or objects and help identify the school of magic.",tableUse:"A barrier can block the sense under the conditions specified in the spell. Use an action to see auras around visible sources.",spellLevel:"1st-level divination (ritual)",castingTime:"1 action",range:"Self",components:"V, S",duration:"Concentration, up to 10 minutes"},
  {id:"light-spell",title:"Light",category:"Spells",keywords:"spell light evocation cantrip an object touched sheds bright light in a 20-foot radius and dim light for another 20 feet the spell ends early under its stated conditions",source:"2014 Player’s Handbook · Spell Descriptions; SRD 5.1",summary:"An object touched sheds bright light in a 20-foot radius and dim light for another 20 feet. The spell ends early under its stated conditions.",tableUse:"The spell affects one object and can be covered to block the light.",spellLevel:"Evocation cantrip",castingTime:"1 action",range:"Touch",components:"V, M (a firefly or phosphorescent moss)",duration:"1 hour"},
  {id:"guidance",title:"Guidance",category:"Spells",keywords:"spell guidance divination cantrip the touched willing creature can add a d4 to one ability check of its choice before the spell ends",source:"2014 Player’s Handbook · Spell Descriptions; SRD 5.1",summary:"The touched willing creature can add a d4 to one ability check of its choice before the spell ends.",tableUse:"The target chooses when to use the die; it applies to an ability check, not an attack roll or saving throw.",spellLevel:"Divination cantrip",castingTime:"1 action",range:"Touch",components:"V, S",duration:"Concentration, up to 1 minute"},
  {id:"sacred-flame",title:"Sacred Flame",category:"Spells",keywords:"spell sacred flame evocation cantrip radiant flame descends on a creature the caster can see the target makes a dexterity save or takes radiant damage cover benefits do not apply as they normally would to this effect",source:"2014 Player’s Handbook · Spell Descriptions; SRD 5.1",summary:"Radiant flame descends on a creature the caster can see. The target makes a Dexterity save or takes radiant damage. Cover benefits do not apply as they normally would to this effect.",tableUse:"The target’s Dexterity save resolves the spell; check the special cover clause.",spellLevel:"Evocation cantrip",castingTime:"1 action",range:"60 feet",components:"V, S",duration:"Instantaneous"},
  {id:"mage-hand",title:"Mage Hand",category:"Spells",keywords:"spell mage hand conjuration cantrip spectral hand manipulate objects range 30 feet",source:"SRD 5.1 · Spells",summary:"A spectral hand appears at a point you choose within range. It can manipulate objects, open an unlocked door or container, retrieve or stow an item, or pour out a vial, within the spell’s limits.",tableUse:"The hand cannot attack, activate magic items, or carry more than 10 pounds. Keep its 30-foot range in view.",spellLevel:"Conjuration cantrip",castingTime:"1 action",range:"30 feet",components:"V, S",duration:"1 minute"},
  {id:"ray-of-frost",title:"Ray of Frost",category:"Spells",keywords:"spell ray of frost evocation cantrip cold damage reduce speed",source:"SRD 5.1 · Spells",summary:"A frigid beam of blue-white light streaks toward a creature. On a hit, the target takes cold damage and its speed is reduced until the start of your next turn.",tableUse:"Track the speed reduction separately from difficult terrain or other movement effects.",spellLevel:"Evocation cantrip",castingTime:"1 action",range:"60 feet",components:"V, S",duration:"Instantaneous"},
  {id:"eldritch-blast",title:"Eldritch Blast",category:"Spells",keywords:"spell eldritch blast evocation cantrip force beam attack",source:"SRD 5.1 · Spells",summary:"A beam of crackling energy streaks toward a creature within range. Make a ranged spell attack; on a hit, the target takes force damage. The spell creates additional beams at higher character levels.",tableUse:"Resolve each beam separately; beams can target the same creature or different ones.",spellLevel:"Evocation cantrip",castingTime:"1 action",range:"120 feet",components:"V, S",duration:"Instantaneous"},
  {id:"prestidigitation",title:"Prestidigitation",category:"Spells",keywords:"spell prestidigitation transmutation cantrip harmless sensory effects minor magic",source:"SRD 5.1 · Spells",summary:"This minor magical trick creates a brief sensory effect, lights or snuffs a small flame, cleans or soils an object, chills or warms nonliving material, or produces a small mark or trinket-like effect within the spell’s limits.",tableUse:"It is minor utility magic, not a substitute for a spell that produces substantial damage or lasting transformation.",spellLevel:"Transmutation cantrip",castingTime:"1 action",range:"10 feet",components:"V, S",duration:"Up to 1 hour"},
  {id:"bless",title:"Bless",category:"Spells",keywords:"spell bless 1st-level enchantment d4 attack rolls saving throws concentration",source:"SRD 5.1 · Spells",summary:"Up to three creatures of your choice gain a d4 bonus to attack rolls and saving throws for the duration.",tableUse:"The caster must maintain concentration. Remember to add the d4 to both qualifying attacks and saving throws.",spellLevel:"1st-level enchantment",castingTime:"1 action",range:"30 feet",components:"V, S, M (a sprinkling of holy water)",duration:"Concentration, up to 1 minute"},
  {id:"command",title:"Command",category:"Spells",keywords:"spell command 1st-level enchantment one word wisdom saving throw",source:"SRD 5.1 · Spells",summary:"You speak a one-word command to a creature you can see within range. On a failed Wisdom save, it follows the command on its next turn, subject to the spell’s restrictions.",tableUse:"The command must not be directly harmful, and creatures that cannot understand your language are unaffected.",spellLevel:"1st-level enchantment",castingTime:"1 action",range:"60 feet",components:"V",duration:"1 round"},
  {id:"guiding-bolt",title:"Guiding Bolt",category:"Spells",keywords:"spell guiding bolt 1st-level evocation radiant damage next attack advantage",source:"SRD 5.1 · Spells",summary:"A flash of light streaks toward a creature. On a hit, it takes radiant damage, and the next attack roll against it before the end of your next turn has advantage.",tableUse:"Track the advantage rider; it benefits the next attack against the target, not every attack.",spellLevel:"1st-level evocation",castingTime:"1 action",range:"120 feet",components:"V, S",duration:"1 round"},
  {id:"misty-step",title:"Misty Step",category:"Spells",keywords:"spell misty step 2nd-level conjuration bonus action teleport 30 feet",source:"SRD 5.1 · Spells",summary:"Briefly surrounded by silvery mist, you teleport up to 30 feet to an unoccupied space you can see.",tableUse:"The destination must be visible and unoccupied; this is teleportation rather than ordinary movement.",spellLevel:"2nd-level conjuration",castingTime:"1 bonus action",range:"Self",components:"V",duration:"Instantaneous"},
  {id:"scorching-ray",title:"Scorching Ray",category:"Spells",keywords:"spell scorching ray 2nd-level evocation fire rays ranged spell attacks",source:"SRD 5.1 · Spells",summary:"You create three rays of fire and make a ranged spell attack for each ray. A ray deals fire damage on a hit; rays may be directed at one target or several.",tableUse:"Roll each ray separately and assign targets before resolving the attacks.",spellLevel:"2nd-level evocation",castingTime:"1 action",range:"120 feet",components:"V, S",duration:"Instantaneous"},
  {id:"hold-person",title:"Hold Person",category:"Spells",keywords:"spell hold person 2nd-level enchantment humanoid wisdom save paralyzed concentration",source:"SRD 5.1 · Spells",summary:"Choose a humanoid you can see within range. It makes a Wisdom saving throw or becomes paralyzed for the duration, repeating the save at the end of each of its turns.",tableUse:"The target type is humanoid. Apply the paralyzed condition and repeat the saving throw at the end of each affected turn.",spellLevel:"2nd-level enchantment",castingTime:"1 action",range:"60 feet",components:"V, S, M (a small, straight piece of iron)",duration:"Concentration, up to 1 minute"},
  {id:"spiritual-weapon",title:"Spiritual Weapon",category:"Spells",keywords:"spell spiritual weapon 2nd-level evocation bonus action force damage melee spell attack",source:"SRD 5.1 · Spells",summary:"You create a floating spectral weapon that makes melee spell attacks against creatures within its reach. After casting, you can move it and attack again with a bonus action on later turns.",tableUse:"The weapon is not a creature and does not occupy a space. Track the bonus action needed to move and attack with it.",spellLevel:"2nd-level evocation",castingTime:"1 bonus action",range:"60 feet",components:"V, S",duration:"1 minute"},
  {id:"counterspell",title:"Counterspell",category:"Spells",keywords:"spell counterspell 3rd-level abjuration reaction interrupt spellcasting ability check",source:"SRD 5.1 · Spells",summary:"You attempt to interrupt a creature you can see that is casting a spell. The spell automatically fails if its level is within the counterspell’s automatic threshold; otherwise an ability check determines whether it is interrupted.",tableUse:"The reaction is taken when you see a creature within range casting a spell. Apply the higher-level spell check rules carefully.",spellLevel:"3rd-level abjuration",castingTime:"1 reaction",range:"60 feet",components:"S",duration:"Instantaneous"},
  {id:"dispel-magic",title:"Dispel Magic",category:"Spells",keywords:"spell dispel magic 3rd-level abjuration end spell effect ability check",source:"SRD 5.1 · Spells",summary:"Choose one creature, object, or magical effect within range. Spells of 3rd level or lower on the target end; for higher-level spells, make an ability check to end each qualifying effect.",tableUse:"Identify the spell level of each effect. Dispel Magic does not automatically end every magical property of an object.",spellLevel:"3rd-level abjuration",castingTime:"1 action",range:"120 feet",components:"V, S",duration:"Instantaneous"},
  {id:"fly",title:"Fly",category:"Spells",keywords:"spell fly 3rd-level transmutation flying speed 60 feet concentration",source:"SRD 5.1 · Spells",summary:"A willing creature you touch gains a flying speed of 60 feet for the duration. When the spell ends, a target still aloft falls unless it can stop the fall.",tableUse:"Track altitude and remaining movement. Plan for the spell ending while the target is airborne.",spellLevel:"3rd-level transmutation",castingTime:"1 action",range:"Touch",components:"V, S, M (a wing feather from any bird)",duration:"Concentration, up to 10 minutes"},
  {id:"haste",title:"Haste",category:"Spells",keywords:"spell haste 3rd-level transmutation speed ac advantage dexterity saves extra action concentration lethargy",source:"SRD 5.1 · Spells",summary:"A willing creature gains increased speed, a bonus to AC, advantage on Dexterity saves, and a limited additional action each turn. When the spell ends, the target cannot move or take actions until after its next turn.",tableUse:"The extra action has a restricted list of uses. Remember the lethargy when concentration ends.",spellLevel:"3rd-level transmutation",castingTime:"1 action",range:"30 feet",components:"V, S, M (a shaving of licorice root)",duration:"Concentration, up to 1 minute"},
  {id:"lightning-bolt",title:"Lightning Bolt",category:"Spells",keywords:"spell lightning bolt 3rd-level evocation lightning damage dexterity save line",source:"SRD 5.1 · Spells",summary:"A line of lightning 100 feet long and 5 feet wide blasts from you. Creatures in the line make Dexterity saves, taking lightning damage on a failure and half as much on a success.",tableUse:"Measure the line from the caster and apply the spell’s interaction with objects in its path.",spellLevel:"3rd-level evocation",castingTime:"1 action",range:"Self (100-foot line)",components:"V, S, M (a bit of fur and a rod of amber, crystal, or glass)",duration:"Instantaneous"},
  {id:"revivify",title:"Revivify",category:"Spells",keywords:"spell revivify 3rd-level necromancy restore life creature died within last minute diamond consumed",source:"SRD 5.1 · Spells",summary:"You touch a creature that has died within the last minute and return it to life with 1 hit point. The spell cannot restore a creature that died of old age and does not restore missing body parts.",tableUse:"The diamond component is consumed. The one-minute limit is measured from the creature’s death.",spellLevel:"3rd-level necromancy",castingTime:"1 action",range:"Touch",components:"V, S, M (diamonds worth 300 gp, consumed)",duration:"Instantaneous"},
  {id:"thunderwave",title:"Thunderwave",category:"Spells",keywords:"spell thunderwave 1st-level evocation a wave of thunderous force bursts from the caster creatures in the area make constitution saves, taking thunder damage and being pushed on a failure, or taking half damage without the push on a success",source:"2014 Player’s Handbook · Spell Descriptions; SRD 5.1",summary:"A wave of thunderous force bursts from the caster. Creatures in the area make Constitution saves, taking thunder damage and being pushed on a failure, or taking half damage without the push on a success.",tableUse:"The effect is audible at a substantial distance; account for the push and nearby hazards.",spellLevel:"1st-level evocation",castingTime:"1 action",range:"Self (15-foot cube)",components:"V, S",duration:"Instantaneous"},
  {"id":"acid-splash","title":"Acid Splash","category":"Spells","keywords":"acid splash spell conjuration cantrip conjuration you hurl a bubble of acid at one or two creatures within range that are close to each other. each target makes a dexterity saving throw or takes acid damage. check the distance between the two targets; both must satisfy the spell's targeting condition.","source":"SRD 5.1 · Spells","summary":"You hurl a bubble of acid at one or two creatures within range that are close to each other. Each target makes a Dexterity saving throw or takes acid damage.","tableUse":"Check the distance between the two targets; both must satisfy the spell's targeting condition.","spellLevel":"Conjuration cantrip","castingTime":"1 action","range":"60 feet","components":"V, S","duration":"Instantaneous"},
  {"id":"chill-touch","title":"Chill Touch","category":"Spells","keywords":"chill touch spell necromancy cantrip necromancy a spectral skeletal hand reaches for a creature. on a hit, the target takes necrotic damage and cannot regain hit points until the start of your next turn. the spell also imposes a special disadvantage against the caster for undead targets.","source":"SRD 5.1 · Spells","summary":"A spectral skeletal hand reaches for a creature. On a hit, the target takes necrotic damage and cannot regain hit points until the start of your next turn.","tableUse":"The spell also imposes a special disadvantage against the caster for undead targets.","spellLevel":"Necromancy cantrip","castingTime":"1 action","range":"120 feet","components":"V, S","duration":"1 round"},
  {"id":"dancing-lights","title":"Dancing Lights","category":"Spells","keywords":"dancing lights spell evocation cantrip evocation you create up to four torch-sized lights that can move within the spell's range and illuminate their surroundings. the lights can be combined into one vaguely humanoid shape; track the caster's bonus-action control.","source":"SRD 5.1 · Spells","summary":"You create up to four torch-sized lights that can move within the spell's range and illuminate their surroundings.","tableUse":"The lights can be combined into one vaguely humanoid shape; track the caster's bonus-action control.","spellLevel":"Evocation cantrip","castingTime":"1 action","range":"120 feet","components":"V, S, M (a bit of phosphorus or wychwood, or a glowworm)","duration":"Concentration, up to 1 minute"},
  {"id":"fire-bolt","title":"Fire Bolt","category":"Spells","keywords":"fire bolt spell evocation cantrip evocation you hurl a mote of fire at a creature or object. make a ranged spell attack; a hit deals fire damage, and an unattended flammable object can ignite. the spell can target an object, which can be useful for environmental interactions.","source":"SRD 5.1 · Spells","summary":"You hurl a mote of fire at a creature or object. Make a ranged spell attack; a hit deals fire damage, and an unattended flammable object can ignite.","tableUse":"The spell can target an object, which can be useful for environmental interactions.","spellLevel":"Evocation cantrip","castingTime":"1 action","range":"120 feet","components":"V, S","duration":"Instantaneous"},
  {"id":"friends","title":"Friends","category":"Spells","keywords":"friends spell enchantment cantrip enchantment for the duration, you have advantage on charisma checks directed at one non-hostile creature of your choice that is not already hostile toward you. when the spell ends, the target realizes magic influenced its mood and may react negatively.","source":"SRD 5.1 · Spells","summary":"For the duration, you have advantage on Charisma checks directed at one non-hostile creature of your choice that is not already hostile toward you.","tableUse":"When the spell ends, the target realizes magic influenced its mood and may react negatively.","spellLevel":"Enchantment cantrip","castingTime":"1 action","range":"Self","components":"S, M (a small amount of makeup)","duration":"Concentration, up to 1 minute"},
  {"id":"minor-illusion","title":"Minor Illusion","category":"Spells","keywords":"minor illusion spell illusion cantrip illusion you create a sound or a static image of an object within range. the illusion ends if dismissed or if you cast the spell again. a creature can use an action to examine the image and identify it as an illusion with a successful investigation check.","source":"SRD 5.1 · Spells","summary":"You create a sound or a static image of an object within range. The illusion ends if dismissed or if you cast the spell again.","tableUse":"A creature can use an action to examine the image and identify it as an illusion with a successful Investigation check.","spellLevel":"Illusion cantrip","castingTime":"1 action","range":"30 feet","components":"S, M (a bit of fleece)","duration":"1 minute"},
  {"id":"poison-spray","title":"Poison Spray","category":"Spells","keywords":"poison spray spell conjuration cantrip conjuration you extend your hand toward a creature you can see and project a puff of noxious gas. the target makes a constitution saving throw or takes poison damage. many creatures resist or are immune to poison; check the target's traits.","source":"SRD 5.1 · Spells","summary":"You extend your hand toward a creature you can see and project a puff of noxious gas. The target makes a Constitution saving throw or takes poison damage.","tableUse":"Many creatures resist or are immune to poison; check the target's traits.","spellLevel":"Conjuration cantrip","castingTime":"1 action","range":"10 feet","components":"V, S","duration":"Instantaneous"},
  {"id":"shocking-grasp","title":"Shocking Grasp","category":"Spells","keywords":"shocking grasp spell evocation cantrip evocation lightning springs from your hand to deliver an electric shock. make a melee spell attack; a hit deals lightning damage and prevents the target from taking reactions until its next turn. the attack has advantage if the target is wearing metal armor.","source":"SRD 5.1 · Spells","summary":"Lightning springs from your hand to deliver an electric shock. Make a melee spell attack; a hit deals lightning damage and prevents the target from taking reactions until its next turn.","tableUse":"The attack has advantage if the target is wearing metal armor.","spellLevel":"Evocation cantrip","castingTime":"1 action","range":"Touch","components":"V, S","duration":"Instantaneous"},
  {"id":"spare-the-dying","title":"Spare the Dying","category":"Spells","keywords":"spare the dying spell necromancy cantrip necromancy you touch a living creature at 0 hit points and stabilize it. the spell has no effect on undead or constructs. stabilizing prevents death saving throws but does not restore hit points.","source":"SRD 5.1 · Spells","summary":"You touch a living creature at 0 hit points and stabilize it. The spell has no effect on undead or constructs.","tableUse":"Stabilizing prevents death saving throws but does not restore hit points.","spellLevel":"Necromancy cantrip","castingTime":"1 action","range":"Touch","components":"V, S","duration":"Instantaneous"},
  {"id":"thaumaturgy","title":"Thaumaturgy","category":"Spells","keywords":"thaumaturgy spell transmutation cantrip transmutation you produce a minor supernatural effect, such as a harmless tremor, a dramatic voice, a flickering flame, or an instantaneous sound. the spell permits several effects at once within its stated limit; it does not create substantial mechanical advantages by itself.","source":"SRD 5.1 · Spells","summary":"You produce a minor supernatural effect, such as a harmless tremor, a dramatic voice, a flickering flame, or an instantaneous sound.","tableUse":"The spell permits several effects at once within its stated limit; it does not create substantial mechanical advantages by itself.","spellLevel":"Transmutation cantrip","castingTime":"1 action","range":"30 feet","components":"V","duration":"Up to 1 minute"},
  {"id":"vicious-mockery","title":"Vicious Mockery","category":"Spells","keywords":"vicious mockery spell enchantment cantrip enchantment you unleash a string of insults infused with subtle enchantment. a creature that can hear you makes a wisdom saving throw or takes psychic damage and has disadvantage on its next attack roll. the target must be able to hear you; apply the disadvantage only to its next attack roll before the end of its next turn.","source":"SRD 5.1 · Spells","summary":"You unleash a string of insults infused with subtle enchantment. A creature that can hear you makes a Wisdom saving throw or takes psychic damage and has disadvantage on its next attack roll.","tableUse":"The target must be able to hear you; apply the disadvantage only to its next attack roll before the end of its next turn.","spellLevel":"Enchantment cantrip","castingTime":"1 action","range":"60 feet","components":"V","duration":"Instantaneous"},
  {"id":"animal-friendship","title":"Animal Friendship","category":"Spells","keywords":"animal friendship spell 1st-level enchantment enchantment you convince a beast that you mean it no harm. the beast makes a wisdom saving throw; on a failure, it is charmed for the duration. the spell's target must be a beast and its intelligence must meet the spell's limit.","source":"SRD 5.1 · Spells","summary":"You convince a beast that you mean it no harm. The beast makes a Wisdom saving throw; on a failure, it is charmed for the duration.","tableUse":"The spell's target must be a beast and its Intelligence must meet the spell's limit.","spellLevel":"1st-level enchantment","castingTime":"1 action","range":"30 feet","components":"V, S, M (a morsel of food)","duration":"24 hours"},
  {"id":"bane","title":"Bane","category":"Spells","keywords":"bane spell 1st-level enchantment enchantment up to three creatures you can see make charisma saving throws. on a failure, a target subtracts a d4 from attack rolls and saving throws for the duration. track the penalty on both attack rolls and saving throws; the caster must maintain concentration.","source":"SRD 5.1 · Spells","summary":"Up to three creatures you can see make Charisma saving throws. On a failure, a target subtracts a d4 from attack rolls and saving throws for the duration.","tableUse":"Track the penalty on both attack rolls and saving throws; the caster must maintain concentration.","spellLevel":"1st-level enchantment","castingTime":"1 action","range":"30 feet","components":"V, S, M (a drop of blood)","duration":"Concentration, up to 1 minute"},
  {"id":"charm-person","title":"Charm Person","category":"Spells","keywords":"charm person spell 1st-level enchantment enchantment you attempt to charm a humanoid you can see. it makes a wisdom saving throw, with advantage if you or your companions are fighting it. when the spell ends, the target knows it was charmed by you.","source":"SRD 5.1 · Spells","summary":"You attempt to charm a humanoid you can see. It makes a Wisdom saving throw, with advantage if you or your companions are fighting it.","tableUse":"When the spell ends, the target knows it was charmed by you.","spellLevel":"1st-level enchantment","castingTime":"1 action","range":"30 feet","components":"V, S","duration":"1 hour"},
  {"id":"color-spray","title":"Color Spray","category":"Spells","keywords":"color spray spell 1st-level illusion illusion a dazzling array of flashing colors springs from your hand. creatures in the area are affected in order of their current hit points, beginning with the lowest. the spell affects creatures based on current hit points, not hit-die size or maximum hit points.","source":"SRD 5.1 · Spells","summary":"A dazzling array of flashing colors springs from your hand. Creatures in the area are affected in order of their current hit points, beginning with the lowest.","tableUse":"The spell affects creatures based on current hit points, not hit-die size or maximum hit points.","spellLevel":"1st-level illusion","castingTime":"1 action","range":"Self (15-foot cone)","components":"V, S, M (a pinch of powder or sand colored red, yellow, and blue)","duration":"1 round"},
  {"id":"comprehend-languages","title":"Comprehend Languages","category":"Spells","keywords":"comprehend languages spell 1st-level divination (ritual) divination (ritual) for the duration, you understand the literal meaning of spoken language you hear and written language you touch, subject to the spell's limits. the spell does not decode secret messages or automatically reveal meaning hidden in a text.","source":"SRD 5.1 · Spells","summary":"For the duration, you understand the literal meaning of spoken language you hear and written language you touch, subject to the spell's limits.","tableUse":"The spell does not decode secret messages or automatically reveal meaning hidden in a text.","spellLevel":"1st-level divination (ritual)","castingTime":"1 action","range":"Self","components":"V, S, M (a pinch of soot and salt)","duration":"1 hour"},
  {"id":"create-or-destroy-water","title":"Create or Destroy Water","category":"Spells","keywords":"create or destroy water spell 1st-level transmutation transmutation you create up to 10 gallons of clean water in an open container or cause an equivalent amount of exposed water to vanish; alternatively, affect water in a specified area. the spell cannot create water inside a creature or destroy water in a creature.","source":"SRD 5.1 · Spells","summary":"You create up to 10 gallons of clean water in an open container or cause an equivalent amount of exposed water to vanish; alternatively, affect water in a specified area.","tableUse":"The spell cannot create water inside a creature or destroy water in a creature.","spellLevel":"1st-level transmutation","castingTime":"1 action","range":"30 feet","components":"V, S, M (a drop of water for creation or a few grains of sand for destruction)","duration":"Instantaneous"},
  {"id":"detect-poison-and-disease","title":"Detect Poison and Disease","category":"Spells","keywords":"detect poison and disease spell 1st-level divination (ritual) divination (ritual) for the duration, you sense the presence and location of poisons, poisonous creatures, and diseases within range, and identify the kind of poison or disease in each case. the spell is blocked by qualifying barriers; sensing does not necessarily identify the source's full history or cure it.","source":"SRD 5.1 · Spells","summary":"For the duration, you sense the presence and location of poisons, poisonous creatures, and diseases within range, and identify the kind of poison or disease in each case.","tableUse":"The spell is blocked by qualifying barriers; sensing does not necessarily identify the source's full history or cure it.","spellLevel":"1st-level divination (ritual)","castingTime":"1 action","range":"Self","components":"V, S, M (a yew leaf)","duration":"Concentration, up to 10 minutes"},
  {"id":"disguise-self","title":"Disguise Self","category":"Spells","keywords":"disguise self spell 1st-level illusion illusion you make yourself, including clothing and equipment, look different. the illusion changes appearance but not physical interaction or sound. a creature can use an action to inspect the disguise and make an investigation check against the spell save dc.","source":"SRD 5.1 · Spells","summary":"You make yourself, including clothing and equipment, look different. The illusion changes appearance but not physical interaction or sound.","tableUse":"A creature can use an action to inspect the disguise and make an Investigation check against the spell save DC.","spellLevel":"1st-level illusion","castingTime":"1 action","range":"Self","components":"V, S","duration":"1 hour"},
  {"id":"entangle","title":"Entangle","category":"Spells","keywords":"entangle spell 1st-level conjuration conjuration grasping weeds and vines sprout in a 20-foot square. creatures in the area when it appears make strength saving throws or become restrained. the area is difficult terrain for the duration; a restrained creature can use an action to attempt to escape.","source":"SRD 5.1 · Spells","summary":"Grasping weeds and vines sprout in a 20-foot square. Creatures in the area when it appears make Strength saving throws or become restrained.","tableUse":"The area is difficult terrain for the duration; a restrained creature can use an action to attempt to escape.","spellLevel":"1st-level conjuration","castingTime":"1 action","range":"90 feet","components":"V, S","duration":"Concentration, up to 1 minute"},
  {"id":"faerie-fire","title":"Faerie Fire","category":"Spells","keywords":"faerie fire spell 1st-level evocation evocation objects and creatures in a 20-foot cube are outlined in colored light if they fail a dexterity saving throw. attacks against affected creatures have advantage when the attacker can see them. the light prevents affected creatures from benefiting from invisibility under the spell's terms.","source":"SRD 5.1 · Spells","summary":"Objects and creatures in a 20-foot cube are outlined in colored light if they fail a Dexterity saving throw. Attacks against affected creatures have advantage when the attacker can see them.","tableUse":"The light prevents affected creatures from benefiting from invisibility under the spell's terms.","spellLevel":"1st-level evocation","castingTime":"1 action","range":"60 feet","components":"V","duration":"Concentration, up to 1 minute"},
  {"id":"feather-fall","title":"Feather Fall","category":"Spells","keywords":"feather fall spell 1st-level transmutation transmutation choose up to five falling creatures. their rate of descent slows, and they take no damage from landing before the spell ends. the reaction must be taken while the targets are falling; it does not prevent other hazards on landing.","source":"SRD 5.1 · Spells","summary":"Choose up to five falling creatures. Their rate of descent slows, and they take no damage from landing before the spell ends.","tableUse":"The reaction must be taken while the targets are falling; it does not prevent other hazards on landing.","spellLevel":"1st-level transmutation","castingTime":"1 reaction, when you or a creature within range falls","range":"60 feet","components":"V, M (a small feather or piece of down)","duration":"1 minute"},
  {"id":"find-familiar","title":"Find Familiar","category":"Spells","keywords":"find familiar spell 1st-level conjuration (ritual) conjuration (ritual) you gain the service of a spirit that takes the form of a chosen small animal. the familiar acts independently but obeys your commands. the familiar can deliver touch spells under the spell's rules; it cannot attack.","source":"SRD 5.1 · Spells","summary":"You gain the service of a spirit that takes the form of a chosen small animal. The familiar acts independently but obeys your commands.","tableUse":"The familiar can deliver touch spells under the spell's rules; it cannot attack.","spellLevel":"1st-level conjuration (ritual)","castingTime":"1 hour","range":"10 feet","components":"V, S, M (materials worth 10 gp, consumed)","duration":"Instantaneous"},
  {"id":"fog-cloud","title":"Fog Cloud","category":"Spells","keywords":"fog cloud spell 1st-level conjuration conjuration you create a sphere of fog that heavily obscures its area. the cloud spreads around corners and its size increases when cast using a higher-level slot. wind disperses the cloud under the conditions stated in the spell; heavily obscured areas affect sight-based tasks.","source":"SRD 5.1 · Spells","summary":"You create a sphere of fog that heavily obscures its area. The cloud spreads around corners and its size increases when cast using a higher-level slot.","tableUse":"Wind disperses the cloud under the conditions stated in the spell; heavily obscured areas affect sight-based tasks.","spellLevel":"1st-level conjuration","castingTime":"1 action","range":"120 feet","components":"V, S","duration":"Concentration, up to 1 hour"},
  {"id":"goodberry","title":"Goodberry","category":"Spells","keywords":"goodberry spell 1st-level transmutation transmutation up to ten berries appear in your hand. a creature can use an action to eat one berry, gaining nourishment and a small amount of healing. the berries provide enough nourishment for a day; they lose potency after the stated duration.","source":"SRD 5.1 · Spells","summary":"Up to ten berries appear in your hand. A creature can use an action to eat one berry, gaining nourishment and a small amount of healing.","tableUse":"The berries provide enough nourishment for a day; they lose potency after the stated duration.","spellLevel":"1st-level transmutation","castingTime":"1 action","range":"Touch","components":"V, S, M (a sprig of mistletoe)","duration":"Instantaneous"},
  {"id":"heroism","title":"Heroism","category":"Spells","keywords":"heroism spell 1st-level enchantment enchantment a willing creature you touch is immune to being frightened and gains temporary hit points at the start of each of its turns. the temporary hit points do not stack; replace the old amount if the new amount is higher.","source":"SRD 5.1 · Spells","summary":"A willing creature you touch is immune to being frightened and gains temporary hit points at the start of each of its turns.","tableUse":"The temporary hit points do not stack; replace the old amount if the new amount is higher.","spellLevel":"1st-level enchantment","castingTime":"1 action","range":"Touch","components":"V, S","duration":"Concentration, up to 1 minute"},
  {"id":"identify","title":"Identify","category":"Spells","keywords":"identify spell 1st-level divination (ritual) divination (ritual) you choose one object you touch and learn its magical properties and how to use them, whether it requires attunement, and how many charges it has, if any. the spell has specific limits for certain magical effects and artifacts; it is not a universal way to reveal every secret.","source":"SRD 5.1 · Spells","summary":"You choose one object you touch and learn its magical properties and how to use them, whether it requires attunement, and how many charges it has, if any.","tableUse":"The spell has specific limits for certain magical effects and artifacts; it is not a universal way to reveal every secret.","spellLevel":"1st-level divination (ritual)","castingTime":"1 minute","range":"Touch","components":"V, S, M (a pearl worth at least 100 gp and an owl feather)","duration":"Instantaneous"},
  {"id":"inflict-wounds","title":"Inflict Wounds","category":"Spells","keywords":"inflict wounds spell 1st-level necromancy necromancy make a melee spell attack against a creature within reach. on a hit, the target takes necrotic damage, increasing when cast with a higher-level slot. this is a melee spell attack, not a saving throw; apply resistance or vulnerability to necrotic damage.","source":"SRD 5.1 · Spells","summary":"Make a melee spell attack against a creature within reach. On a hit, the target takes necrotic damage, increasing when cast with a higher-level slot.","tableUse":"This is a melee spell attack, not a saving throw; apply resistance or vulnerability to necrotic damage.","spellLevel":"1st-level necromancy","castingTime":"1 action","range":"Touch","components":"V, S","duration":"Instantaneous"},
  {"id":"jump","title":"Jump","category":"Spells","keywords":"jump spell 1st-level transmutation transmutation you touch a creature and triple its jump distance for the duration. the creature's available movement still limits how far it can jump on its turn.","source":"SRD 5.1 · Spells","summary":"You touch a creature and triple its jump distance for the duration.","tableUse":"The creature's available movement still limits how far it can jump on its turn.","spellLevel":"1st-level transmutation","castingTime":"1 action","range":"Touch","components":"V, S, M (a grasshopper's hind leg)","duration":"1 minute"},
  {"id":"longstrider","title":"Longstrider","category":"Spells","keywords":"longstrider spell 1st-level transmutation transmutation you touch a creature and increase its speed by 10 feet until the spell ends. the increase applies to the target's walking speed and can be extended to additional targets with a higher-level slot.","source":"SRD 5.1 · Spells","summary":"You touch a creature and increase its speed by 10 feet until the spell ends.","tableUse":"The increase applies to the target's walking speed and can be extended to additional targets with a higher-level slot.","spellLevel":"1st-level transmutation","castingTime":"1 action","range":"Touch","components":"V, S, M (a pinch of dirt)","duration":"1 hour"},
  {"id":"protection-from-evil-and-good","title":"Protection from Evil and Good","category":"Spells","keywords":"protection from evil and good spell 1st-level abjuration abjuration a willing creature is protected against specified creature types. those creatures have disadvantage on attacks against it, and the target gains protection from certain charm, fear, and possession effects. the protected creature must be willing; check the spell's listed creature types rather than applying it to all hostile foes.","source":"SRD 5.1 · Spells","summary":"A willing creature is protected against specified creature types. Those creatures have disadvantage on attacks against it, and the target gains protection from certain charm, fear, and possession effects.","tableUse":"The protected creature must be willing; check the spell's listed creature types rather than applying it to all hostile foes.","spellLevel":"1st-level abjuration","castingTime":"1 action","range":"Touch","components":"V, S, M (holy water or powdered silver and iron)","duration":"Concentration, up to 10 minutes"},
  {"id":"purify-food-and-drink","title":"Purify Food and Drink","category":"Spells","keywords":"purify food and drink spell 1st-level transmutation (ritual) transmutation (ritual) you purify and render free of poison and disease nonmagical food and drink in a sphere within range. the spell does not remove magical contamination unless the rules specifically classify it as poison or disease.","source":"SRD 5.1 · Spells","summary":"You purify and render free of poison and disease nonmagical food and drink in a sphere within range.","tableUse":"The spell does not remove magical contamination unless the rules specifically classify it as poison or disease.","spellLevel":"1st-level transmutation (ritual)","castingTime":"1 action","range":"10 feet","components":"V, S","duration":"Instantaneous"},
  {"id":"sanctuary","title":"Sanctuary","category":"Spells","keywords":"sanctuary spell 1st-level abjuration abjuration you ward a creature against attack. a creature that targets it with an attack or harmful spell must first make a wisdom saving throw or choose a new target or lose the attack or spell. the ward ends if the protected creature makes an attack, casts a spell that affects an enemy, or deals damage under the spell's terms.","source":"SRD 5.1 · Spells","summary":"You ward a creature against attack. A creature that targets it with an attack or harmful spell must first make a Wisdom saving throw or choose a new target or lose the attack or spell.","tableUse":"The ward ends if the protected creature makes an attack, casts a spell that affects an enemy, or deals damage under the spell's terms.","spellLevel":"1st-level abjuration","castingTime":"1 bonus action","range":"30 feet","components":"V, S, M (a small silver mirror)","duration":"1 minute"},
  {"id":"sleep","title":"Sleep","category":"Spells","keywords":"sleep spell 1st-level enchantment enchantment creatures in a 20-foot-radius area fall unconscious in ascending order of current hit points, beginning with the lowest, until the spell's hit-point pool is used. the spell does not affect undead or creatures immune to being charmed; damage or an action can wake a target as specified.","source":"SRD 5.1 · Spells","summary":"Creatures in a 20-foot-radius area fall unconscious in ascending order of current hit points, beginning with the lowest, until the spell's hit-point pool is used.","tableUse":"The spell does not affect undead or creatures immune to being charmed; damage or an action can wake a target as specified.","spellLevel":"1st-level enchantment","castingTime":"1 action","range":"90 feet","components":"V, S, M (a pinch of fine sand, rose petals, or a cricket)","duration":"1 minute"},
  {"id":"speak-with-animals","title":"Speak with Animals","category":"Spells","keywords":"speak with animals spell 1st-level divination (ritual) divination (ritual) you gain the ability to comprehend and verbally communicate with beasts for the duration. beasts can share information about nearby locations and perceived events. the spell does not make beasts more intelligent or guarantee that they will cooperate.","source":"SRD 5.1 · Spells","summary":"You gain the ability to comprehend and verbally communicate with beasts for the duration. Beasts can share information about nearby locations and perceived events.","tableUse":"The spell does not make beasts more intelligent or guarantee that they will cooperate.","spellLevel":"1st-level divination (ritual)","castingTime":"1 action","range":"Self","components":"V, S","duration":"10 minutes"},
  {"id":"tasha-s-hideous-laughter","title":"Tasha's Hideous Laughter","category":"Spells","keywords":"tasha's hideous laughter spell 1st-level enchantment enchantment a creature of your choice that you can see makes a wisdom saving throw or falls prone and becomes incapacitated with laughter. the target can repeat its save when it takes damage and at the end of each of its turns; creatures with very low intelligence are unaffected.","source":"SRD 5.1 · Spells","summary":"A creature of your choice that you can see makes a Wisdom saving throw or falls prone and becomes incapacitated with laughter.","tableUse":"The target can repeat its save when it takes damage and at the end of each of its turns; creatures with very low Intelligence are unaffected.","spellLevel":"1st-level enchantment","castingTime":"1 action","range":"30 feet","components":"V, S, M (tiny tarts and a feather waved in the air)","duration":"Concentration, up to 1 minute"},
  {"id":"unseen-servant","title":"Unseen Servant","category":"Spells","keywords":"unseen servant spell 1st-level conjuration (ritual) conjuration (ritual) you create an invisible, mindless, shapeless force that performs simple tasks at your command within range. it cannot attack, activate magic items, or carry more than the spell's weight limit.","source":"SRD 5.1 · Spells","summary":"You create an invisible, mindless, shapeless force that performs simple tasks at your command within range.","tableUse":"It cannot attack, activate magic items, or carry more than the spell's weight limit.","spellLevel":"1st-level conjuration (ritual)","castingTime":"1 action","range":"60 feet","components":"V, S, M (a piece of string and a bit of wood)","duration":"1 hour"},
  {"id":"aid","title":"Aid","category":"Spells","keywords":"aid spell 2nd-level abjuration abjuration your spell bolsters up to three creatures, increasing each target's current and maximum hit points for the duration. aid increases maximum and current hit points; it is not temporary hit points.","source":"SRD 5.1 · Spells","summary":"Your spell bolsters up to three creatures, increasing each target's current and maximum hit points for the duration.","tableUse":"Aid increases maximum and current hit points; it is not temporary hit points.","spellLevel":"2nd-level abjuration","castingTime":"1 action","range":"30 feet","components":"V, S, M (a tiny strip of white cloth)","duration":"8 hours"},
  {"id":"alter-self","title":"Alter Self","category":"Spells","keywords":"alter self spell 2nd-level transmutation transmutation you assume a different appearance, adapt your body for an aquatic environment, or grow natural weapons, choosing one of the spell's modes. only one mode is active at a time; the appearance option does not change game statistics.","source":"SRD 5.1 · Spells","summary":"You assume a different appearance, adapt your body for an aquatic environment, or grow natural weapons, choosing one of the spell's modes.","tableUse":"Only one mode is active at a time; the appearance option does not change game statistics.","spellLevel":"2nd-level transmutation","castingTime":"1 action","range":"Self","components":"V, S","duration":"Concentration, up to 1 hour"},
  {"id":"blindness-deafness","title":"Blindness/Deafness","category":"Spells","keywords":"blindness/deafness spell 2nd-level necromancy necromancy you can blind or deafen a foe. the target makes a constitution saving throw; on a failure, it suffers the chosen condition and repeats the save at the end of each turn. the effect does not require concentration; use the condition rules for the consequences.","source":"SRD 5.1 · Spells","summary":"You can blind or deafen a foe. The target makes a Constitution saving throw; on a failure, it suffers the chosen condition and repeats the save at the end of each turn.","tableUse":"The effect does not require concentration; use the condition rules for the consequences.","spellLevel":"2nd-level necromancy","castingTime":"1 action","range":"30 feet","components":"V","duration":"1 minute"},
  {"id":"blur","title":"Blur","category":"Spells","keywords":"blur spell 2nd-level illusion illusion your body becomes blurred and shifting. creatures have disadvantage on attack rolls against you unless they rely on a sense other than sight or can see through illusions. the spell does not protect against effects that do not require attack rolls.","source":"SRD 5.1 · Spells","summary":"Your body becomes blurred and shifting. Creatures have disadvantage on attack rolls against you unless they rely on a sense other than sight or can see through illusions.","tableUse":"The spell does not protect against effects that do not require attack rolls.","spellLevel":"2nd-level illusion","castingTime":"1 action","range":"Self","components":"V","duration":"Concentration, up to 1 minute"},
  {"id":"calm-emotions","title":"Calm Emotions","category":"Spells","keywords":"calm emotions spell 2nd-level enchantment enchantment you attempt to suppress strong emotions in a 20-foot-radius sphere, either calming humanoids or suppressing effects that cause a target to be charmed or frightened. targets can choose to fail the save; suppressed effects resume when the spell ends if their duration has not expired.","source":"SRD 5.1 · Spells","summary":"You attempt to suppress strong emotions in a 20-foot-radius sphere, either calming humanoids or suppressing effects that cause a target to be charmed or frightened.","tableUse":"Targets can choose to fail the save; suppressed effects resume when the spell ends if their duration has not expired.","spellLevel":"2nd-level enchantment","castingTime":"1 action","range":"60 feet","components":"V, S","duration":"Concentration, up to 1 minute"},
  {"id":"darkness","title":"Darkness","category":"Spells","keywords":"darkness spell 2nd-level evocation evocation magical darkness spreads from a point within range and fills a sphere. nonmagical light cannot illuminate it, and specified forms of darkvision cannot see through it. covering the source or using a qualifying higher-level light effect can change the battlefield; track the sphere's movement with its source.","source":"SRD 5.1 · Spells","summary":"Magical darkness spreads from a point within range and fills a sphere. Nonmagical light cannot illuminate it, and specified forms of darkvision cannot see through it.","tableUse":"Covering the source or using a qualifying higher-level light effect can change the battlefield; track the sphere's movement with its source.","spellLevel":"2nd-level evocation","castingTime":"1 action","range":"60 feet","components":"V, M (bat fur and a drop of pitch or a piece of coal)","duration":"Concentration, up to 10 minutes"},
  {"id":"enhance-ability","title":"Enhance Ability","category":"Spells","keywords":"enhance ability spell 2nd-level transmutation transmutation you touch a creature and grant it one of several magical enhancements tied to an ability score, including advantage on related checks and a special benefit. choose the ability when casting; the spell's benefits differ by ability and do not grant proficiency.","source":"SRD 5.1 · Spells","summary":"You touch a creature and grant it one of several magical enhancements tied to an ability score, including advantage on related checks and a special benefit.","tableUse":"Choose the ability when casting; the spell's benefits differ by ability and do not grant proficiency.","spellLevel":"2nd-level transmutation","castingTime":"1 action","range":"Touch","components":"V, S, M (fur or a feather from a beast)","duration":"Concentration, up to 1 hour"},
  {"id":"enlarge-reduce","title":"Enlarge/Reduce","category":"Spells","keywords":"enlarge/reduce spell 2nd-level transmutation transmutation you cause a creature or object to grow or shrink. the target can make a constitution saving throw if unwilling, and its size and related capabilities change under the spell's rules. apply the weapon damage adjustment and strength-related effects only as specified; equipment changes size with the target.","source":"SRD 5.1 · Spells","summary":"You cause a creature or object to grow or shrink. The target can make a Constitution saving throw if unwilling, and its size and related capabilities change under the spell's rules.","tableUse":"Apply the weapon damage adjustment and Strength-related effects only as specified; equipment changes size with the target.","spellLevel":"2nd-level transmutation","castingTime":"1 action","range":"30 feet","components":"V, S, M (a pinch of powdered iron)","duration":"Concentration, up to 1 minute"},
  {"id":"find-traps","title":"Find Traps","category":"Spells","keywords":"find traps spell 2nd-level divination divination you sense the presence of a trap within range that is within line of sight. the spell indicates the general nature of the danger but not its exact location or how to disable it. the spell detects traps as defined by the rules; it does not reveal every hazard or hidden threat.","source":"SRD 5.1 · Spells","summary":"You sense the presence of a trap within range that is within line of sight. The spell indicates the general nature of the danger but not its exact location or how to disable it.","tableUse":"The spell detects traps as defined by the rules; it does not reveal every hazard or hidden threat.","spellLevel":"2nd-level divination","castingTime":"1 action","range":"120 feet","components":"V, S","duration":"Instantaneous"},
  {"id":"flaming-sphere","title":"Flaming Sphere","category":"Spells","keywords":"flaming sphere spell 2nd-level conjuration conjuration you create a rolling sphere of fire that damages nearby creatures and can be moved as a bonus action. the sphere can be rammed into creatures; account for its movement, nearby flammable objects, and the save timing.","source":"SRD 5.1 · Spells","summary":"You create a rolling sphere of fire that damages nearby creatures and can be moved as a bonus action.","tableUse":"The sphere can be rammed into creatures; account for its movement, nearby flammable objects, and the save timing.","spellLevel":"2nd-level conjuration","castingTime":"1 action","range":"60 feet","components":"V, S, M (a bit of tallow, a pinch of brimstone, and a dusting of powdered iron)","duration":"Concentration, up to 1 minute"},
  {"id":"gust-of-wind","title":"Gust of Wind","category":"Spells","keywords":"gust of wind spell 2nd-level evocation evocation a line of strong wind blasts from you. creatures in the line make strength saves or are pushed away; the wind affects movement and disperses gases and vapors. the line can make movement toward the caster difficult; track its direction and the effect on unsecured objects.","source":"SRD 5.1 · Spells","summary":"A line of strong wind blasts from you. Creatures in the line make Strength saves or are pushed away; the wind affects movement and disperses gases and vapors.","tableUse":"The line can make movement toward the caster difficult; track its direction and the effect on unsecured objects.","spellLevel":"2nd-level evocation","castingTime":"1 action","range":"Self (60-foot line)","components":"V, S, M (a legume seed)","duration":"Concentration, up to 1 minute"},
  {"id":"invisibility","title":"Invisibility","category":"Spells","keywords":"invisibility spell 2nd-level illusion illusion a creature you touch becomes invisible until the spell ends or it attacks or casts a spell. invisibility does not automatically hide a creature; sound, tracks, and other evidence can reveal its location.","source":"SRD 5.1 · Spells","summary":"A creature you touch becomes invisible until the spell ends or it attacks or casts a spell.","tableUse":"Invisibility does not automatically hide a creature; sound, tracks, and other evidence can reveal its location.","spellLevel":"2nd-level illusion","castingTime":"1 action","range":"Touch","components":"V, S, M (an eyelash encased in gum arabic)","duration":"Concentration, up to 1 hour"},
  {"id":"knock","title":"Knock","category":"Spells","keywords":"knock spell 2nd-level transmutation transmutation a loud knock opens a locked, stuck, or barred object, or suppresses the arcane lock effect for a short time. the sound is audible at a substantial distance and can alert nearby creatures.","source":"SRD 5.1 · Spells","summary":"A loud knock opens a locked, stuck, or barred object, or suppresses the arcane lock effect for a short time.","tableUse":"The sound is audible at a substantial distance and can alert nearby creatures.","spellLevel":"2nd-level transmutation","castingTime":"1 action","range":"60 feet","components":"V","duration":"Instantaneous"},
  {"id":"lesser-restoration","title":"Lesser Restoration","category":"Spells","keywords":"lesser restoration spell 2nd-level abjuration abjuration you touch a creature and end one disease or one condition affecting it: blinded, deafened, paralyzed, or poisoned. the spell removes one qualifying condition or disease, not every effect on the target.","source":"SRD 5.1 · Spells","summary":"You touch a creature and end one disease or one condition affecting it: blinded, deafened, paralyzed, or poisoned.","tableUse":"The spell removes one qualifying condition or disease, not every effect on the target.","spellLevel":"2nd-level abjuration","castingTime":"1 action","range":"Touch","components":"V, S","duration":"Instantaneous"},
  {"id":"levitate","title":"Levitate","category":"Spells","keywords":"levitate spell 2nd-level transmutation transmutation one creature or loose object rises vertically up to 20 feet and remains suspended. the target can move only by pushing or pulling against a fixed object or surface. an unwilling creature can make a constitution saving throw; horizontal movement requires something to push or pull against.","source":"SRD 5.1 · Spells","summary":"One creature or loose object rises vertically up to 20 feet and remains suspended. The target can move only by pushing or pulling against a fixed object or surface.","tableUse":"An unwilling creature can make a Constitution saving throw; horizontal movement requires something to push or pull against.","spellLevel":"2nd-level transmutation","castingTime":"1 action","range":"60 feet","components":"V, S, M (a small leather loop or a piece of golden wire bent into a cup shape)","duration":"Concentration, up to 10 minutes"},
  {"id":"locate-object","title":"Locate Object","category":"Spells","keywords":"locate object spell 2nd-level divination divination you sense the direction to a familiar object or the nearest object of a particular kind, provided it is within range and not blocked by qualifying barriers. the spell cannot locate an object if any thickness of lead blocks the direct path; familiarity matters for a specific object.","source":"SRD 5.1 · Spells","summary":"You sense the direction to a familiar object or the nearest object of a particular kind, provided it is within range and not blocked by qualifying barriers.","tableUse":"The spell cannot locate an object if any thickness of lead blocks the direct path; familiarity matters for a specific object.","spellLevel":"2nd-level divination","castingTime":"1 action","range":"Self","components":"V, S, M (a forked twig)","duration":"Concentration, up to 10 minutes"},
  {"id":"prayer-of-healing","title":"Prayer of Healing","category":"Spells","keywords":"prayer of healing spell 2nd-level evocation evocation up to six creatures you can see regain hit points. the spell has no effect on undead or constructs. its long casting time makes it unsuitable for combat; it cannot affect a creature more than once per casting.","source":"SRD 5.1 · Spells","summary":"Up to six creatures you can see regain hit points. The spell has no effect on undead or constructs.","tableUse":"Its long casting time makes it unsuitable for combat; it cannot affect a creature more than once per casting.","spellLevel":"2nd-level evocation","castingTime":"10 minutes","range":"30 feet","components":"V","duration":"Instantaneous"},
  {"id":"protection-from-poison","title":"Protection from Poison","category":"Spells","keywords":"protection from poison spell 2nd-level abjuration abjuration you touch a creature and neutralize one poison affecting it. for the duration, the target has advantage on saving throws against being poisoned and resistance to poison damage. it can neutralize one poison already affecting the target, but does not remove the poisoned condition if another cause remains.","source":"SRD 5.1 · Spells","summary":"You touch a creature and neutralize one poison affecting it. For the duration, the target has advantage on saving throws against being poisoned and resistance to poison damage.","tableUse":"It can neutralize one poison already affecting the target, but does not remove the poisoned condition if another cause remains.","spellLevel":"2nd-level abjuration","castingTime":"1 action","range":"Touch","components":"V, S","duration":"1 hour"},
  {"id":"silence","title":"Silence","category":"Spells","keywords":"silence spell 2nd-level illusion (ritual) illusion (ritual) a 20-foot-radius sphere becomes soundless. creatures and objects entirely inside are immune to thunder damage, and verbal spell components cannot be used there. the sphere blocks sound passing through it; a caster inside cannot provide verbal components.","source":"SRD 5.1 · Spells","summary":"A 20-foot-radius sphere becomes soundless. Creatures and objects entirely inside are immune to thunder damage, and verbal spell components cannot be used there.","tableUse":"The sphere blocks sound passing through it; a caster inside cannot provide verbal components.","spellLevel":"2nd-level illusion (ritual)","castingTime":"1 action","range":"120 feet","components":"V, S","duration":"Concentration, up to 10 minutes"},
  {"id":"spider-climb","title":"Spider Climb","category":"Spells","keywords":"spider climb spell 2nd-level transmutation transmutation a willing creature gains the ability to move up, down, and across vertical surfaces and ceilings while leaving its hands free. the target must have its hands free to climb in this way; track movement across ceilings and overhangs.","source":"SRD 5.1 · Spells","summary":"A willing creature gains the ability to move up, down, and across vertical surfaces and ceilings while leaving its hands free.","tableUse":"The target must have its hands free to climb in this way; track movement across ceilings and overhangs.","spellLevel":"2nd-level transmutation","castingTime":"1 action","range":"Touch","components":"V, S, M (a drop of bitumen and a spider)","duration":"Concentration, up to 1 hour"},
  {"id":"suggestion","title":"Suggestion","category":"Spells","keywords":"suggestion spell 2nd-level enchantment enchantment you suggest a course of activity to a creature that can hear and understand you. the target makes a wisdom saving throw or pursues the activity to the best of its ability. the suggestion must be worded to make the course of action sound reasonable; obviously harmful orders end the spell's effect.","source":"SRD 5.1 · Spells","summary":"You suggest a course of activity to a creature that can hear and understand you. The target makes a Wisdom saving throw or pursues the activity to the best of its ability.","tableUse":"The suggestion must be worded to make the course of action sound reasonable; obviously harmful orders end the spell's effect.","spellLevel":"2nd-level enchantment","castingTime":"1 action","range":"30 feet","components":"V, M (a snake's tongue and either a bit of honeycomb or a drop of sweet oil)","duration":"Concentration, up to 8 hours"},
  {"id":"warding-bond","title":"Warding Bond","category":"Spells","keywords":"warding bond spell 2nd-level abjuration abjuration you create a mystic connection with a willing creature. the target gains a bonus to ac and saving throws and resistance to all damage; you take the same amount of damage it takes. the spell ends if the casters are too far apart or if the listed conditions occur; track shared damage carefully.","source":"SRD 5.1 · Spells","summary":"You create a mystic connection with a willing creature. The target gains a bonus to AC and saving throws and resistance to all damage; you take the same amount of damage it takes.","tableUse":"The spell ends if the casters are too far apart or if the listed conditions occur; track shared damage carefully.","spellLevel":"2nd-level abjuration","castingTime":"1 action","range":"Touch","components":"V, S, M (a pair of platinum rings worth at least 50 gp each, which you and target must wear)","duration":"1 hour"},
  {"id":"zone-of-truth","title":"Zone of Truth","category":"Spells","keywords":"zone of truth spell 2nd-level enchantment enchantment you create a zone that guards against deliberate lies. a creature entering or starting its turn in the area makes a charisma saving throw or cannot deliberately speak a lie while there. affected creatures know the zone is active; the spell does not force them to speak or answer questions.","source":"SRD 5.1 · Spells","summary":"You create a zone that guards against deliberate lies. A creature entering or starting its turn in the area makes a Charisma saving throw or cannot deliberately speak a lie while there.","tableUse":"Affected creatures know the zone is active; the spell does not force them to speak or answer questions.","spellLevel":"2nd-level enchantment","castingTime":"1 action","range":"60 feet","components":"V, S","duration":"10 minutes"},
  {"id":"beacon-of-hope","title":"Beacon of Hope","category":"Spells","keywords":"beacon of hope spell 3rd-level abjuration abjuration this spell bestows hope and vitality. choose creatures in range; they have advantage on wisdom saving throws and death saving throws, and regain the maximum possible hit points from healing. the maximum-healing benefit applies to healing received while the spell is active.","source":"SRD 5.1 · Spells","summary":"This spell bestows hope and vitality. Choose creatures in range; they have advantage on Wisdom saving throws and death saving throws, and regain the maximum possible hit points from healing.","tableUse":"The maximum-healing benefit applies to healing received while the spell is active.","spellLevel":"3rd-level abjuration","castingTime":"1 action","range":"30 feet","components":"V, S","duration":"Concentration, up to 1 minute"},
  {"id":"bestow-curse","title":"Bestow Curse","category":"Spells","keywords":"bestow curse spell 3rd-level necromancy necromancy you touch a creature, which makes a wisdom saving throw or becomes cursed. choose one of the spell's listed curse effects. higher-level slots can extend the duration and remove concentration; the selected curse effect matters.","source":"SRD 5.1 · Spells","summary":"You touch a creature, which makes a Wisdom saving throw or becomes cursed. Choose one of the spell's listed curse effects.","tableUse":"Higher-level slots can extend the duration and remove concentration; the selected curse effect matters.","spellLevel":"3rd-level necromancy","castingTime":"1 action","range":"Touch","components":"V, S","duration":"Concentration, up to 1 minute"},
  {"id":"clairvoyance","title":"Clairvoyance","category":"Spells","keywords":"clairvoyance spell 3rd-level divination divination you create an invisible sensor at a familiar location within range, allowing you to see or hear from that point. the sensor is stationary and can be detected by creatures with the appropriate abilities.","source":"SRD 5.1 · Spells","summary":"You create an invisible sensor at a familiar location within range, allowing you to see or hear from that point.","tableUse":"The sensor is stationary and can be detected by creatures with the appropriate abilities.","spellLevel":"3rd-level divination","castingTime":"10 minutes","range":"1 mile","components":"V, S, M (a focus worth at least 100 gp, either a jeweled horn for hearing or a glass eye for seeing)","duration":"Concentration, up to 10 minutes"},
  {"id":"create-food-and-water","title":"Create Food and Water","category":"Spells","keywords":"create food and water spell 3rd-level conjuration conjuration you create food and water sufficient to sustain up to fifteen humanoids or five steeds for a day. the food is bland but nourishing; it spoils after the stated period and does not provide a feast's special benefits.","source":"SRD 5.1 · Spells","summary":"You create food and water sufficient to sustain up to fifteen humanoids or five steeds for a day.","tableUse":"The food is bland but nourishing; it spoils after the stated period and does not provide a feast's special benefits.","spellLevel":"3rd-level conjuration","castingTime":"1 action","range":"30 feet","components":"V, S","duration":"Instantaneous"},
  {"id":"daylight","title":"Daylight","category":"Spells","keywords":"daylight spell 3rd-level evocation evocation a sphere of sunlight spreads from a point you choose. it sheds bright light and dim light beyond, and dispels qualifying darkness in its area. despite its name, this spell is not sunlight for every feature or vulnerability unless the rule says so.","source":"SRD 5.1 · Spells","summary":"A sphere of sunlight spreads from a point you choose. It sheds bright light and dim light beyond, and dispels qualifying darkness in its area.","tableUse":"Despite its name, this spell is not sunlight for every feature or vulnerability unless the rule says so.","spellLevel":"3rd-level evocation","castingTime":"1 action","range":"60 feet","components":"V, S","duration":"1 hour"},
  {"id":"fear","title":"Fear","category":"Spells","keywords":"fear spell 3rd-level illusion illusion you project a frightening image. creatures in the cone make wisdom saving throws or drop what they are holding and become frightened, fleeing while they can see you. a creature can repeat its save when it ends its turn out of line of sight; dropped items remain where they fall.","source":"SRD 5.1 · Spells","summary":"You project a frightening image. Creatures in the cone make Wisdom saving throws or drop what they are holding and become frightened, fleeing while they can see you.","tableUse":"A creature can repeat its save when it ends its turn out of line of sight; dropped items remain where they fall.","spellLevel":"3rd-level illusion","castingTime":"1 action","range":"Self (30-foot cone)","components":"V, S, M (a white feather or the heart of a hen)","duration":"Concentration, up to 1 minute"},
  {"id":"gaseous-form","title":"Gaseous Form","category":"Spells","keywords":"gaseous form spell 3rd-level transmutation transmutation you transform a willing creature and its equipment into a misty cloud. it gains a flying speed, can enter small spaces, and has resistance to nonmagical damage, with significant limitations. the target cannot attack or manipulate objects; track wind effects and the spell's restrictions on entering spaces.","source":"SRD 5.1 · Spells","summary":"You transform a willing creature and its equipment into a misty cloud. It gains a flying speed, can enter small spaces, and has resistance to nonmagical damage, with significant limitations.","tableUse":"The target cannot attack or manipulate objects; track wind effects and the spell's restrictions on entering spaces.","spellLevel":"3rd-level transmutation","castingTime":"1 action","range":"Touch","components":"V, S, M (a bit of gauze and a wisp of smoke)","duration":"Concentration, up to 1 hour"},
  {"id":"glyph-of-warding","title":"Glyph of Warding","category":"Spells","keywords":"glyph of warding spell 3rd-level abjuration abjuration you inscribe a harmful glyph or a spell glyph on a surface or object. it triggers when conditions you define are met. moving the object or moving the glyph beyond the permitted distance breaks the glyph; record the trigger precisely.","source":"SRD 5.1 · Spells","summary":"You inscribe a harmful glyph or a spell glyph on a surface or object. It triggers when conditions you define are met.","tableUse":"Moving the object or moving the glyph beyond the permitted distance breaks the glyph; record the trigger precisely.","spellLevel":"3rd-level abjuration","castingTime":"1 hour","range":"Touch","components":"V, S, M (incense and powdered diamond worth at least 200 gp, consumed)","duration":"Until dispelled or triggered"},
  {"id":"mass-healing-word","title":"Mass Healing Word","category":"Spells","keywords":"mass healing word spell 3rd-level evocation evocation up to six creatures you can see regain hit points. the spell has no effect on undead or constructs. it uses a bonus action and affects multiple targets; track each target's restored hit points separately.","source":"SRD 5.1 · Spells","summary":"Up to six creatures you can see regain hit points. The spell has no effect on undead or constructs.","tableUse":"It uses a bonus action and affects multiple targets; track each target's restored hit points separately.","spellLevel":"3rd-level evocation","castingTime":"1 bonus action","range":"60 feet","components":"V","duration":"Instantaneous"},
  {"id":"nondetection","title":"Nondetection","category":"Spells","keywords":"nondetection spell 3rd-level abjuration abjuration you hide a target from divination magic and from magical sensors used to watch it. the material component is consumed; the protection applies to the chosen creature or object.","source":"SRD 5.1 · Spells","summary":"You hide a target from divination magic and from magical sensors used to watch it.","tableUse":"The material component is consumed; the protection applies to the chosen creature or object.","spellLevel":"3rd-level abjuration","castingTime":"1 action","range":"Touch","components":"V, S, M (a pinch of diamond dust worth 25 gp sprinkled over the target)","duration":"8 hours"},
  {"id":"protection-from-energy","title":"Protection from Energy","category":"Spells","keywords":"protection from energy spell 3rd-level abjuration abjuration a willing creature you touch gains resistance to one chosen damage type: acid, cold, fire, lightning, or thunder. choose the damage type when casting; the spell does not grant resistance to all listed types at once.","source":"SRD 5.1 · Spells","summary":"A willing creature you touch gains resistance to one chosen damage type: acid, cold, fire, lightning, or thunder.","tableUse":"Choose the damage type when casting; the spell does not grant resistance to all listed types at once.","spellLevel":"3rd-level abjuration","castingTime":"1 action","range":"Touch","components":"V, S","duration":"Concentration, up to 1 hour"},
  {"id":"remove-curse","title":"Remove Curse","category":"Spells","keywords":"remove curse spell 3rd-level abjuration abjuration at your touch, curses affecting a creature or object end, subject to the spell's stated limits. the spell can break a target's attunement to a cursed magic item, but does not necessarily destroy or remove the item.","source":"SRD 5.1 · Spells","summary":"At your touch, curses affecting a creature or object end, subject to the spell's stated limits.","tableUse":"The spell can break a target's attunement to a cursed magic item, but does not necessarily destroy or remove the item.","spellLevel":"3rd-level abjuration","castingTime":"1 action","range":"Touch","components":"V, S","duration":"Instantaneous"},
  {"id":"sending","title":"Sending","category":"Spells","keywords":"sending spell 3rd-level evocation evocation you send a short message of twenty-five words or fewer to a creature with which you are familiar. it can reply immediately in a like manner. the spell has a small chance of failing across planes; the recipient recognizes the sender if it knows you.","source":"SRD 5.1 · Spells","summary":"You send a short message of twenty-five words or fewer to a creature with which you are familiar. It can reply immediately in a like manner.","tableUse":"The spell has a small chance of failing across planes; the recipient recognizes the sender if it knows you.","spellLevel":"3rd-level evocation","castingTime":"1 action","range":"Unlimited","components":"V, S, M (a short piece of fine copper wire)","duration":"1 round"},
  {"id":"speak-with-dead","title":"Speak with Dead","category":"Spells","keywords":"speak with dead spell 3rd-level necromancy necromancy you grant a semblance of life and intelligence to a corpse so it can answer questions. it knows only what it knew in life and cannot learn new information. the corpse is not compelled to be truthful or friendly and cannot answer if it does not know the information.","source":"SRD 5.1 · Spells","summary":"You grant a semblance of life and intelligence to a corpse so it can answer questions. It knows only what it knew in life and cannot learn new information.","tableUse":"The corpse is not compelled to be truthful or friendly and cannot answer if it does not know the information.","spellLevel":"3rd-level necromancy","castingTime":"1 action","range":"10 feet","components":"V, S, M (burning incense)","duration":"10 minutes"},
  {"id":"water-breathing","title":"Water Breathing","category":"Spells","keywords":"water breathing spell 3rd-level transmutation (ritual) transmutation (ritual) up to ten willing creatures you can see can breathe underwater until the spell ends. affected creatures retain their normal mode of breathing as well. the spell grants breathing, not a swimming speed or protection from underwater hazards.","source":"SRD 5.1 · Spells","summary":"Up to ten willing creatures you can see can breathe underwater until the spell ends. Affected creatures retain their normal mode of breathing as well.","tableUse":"The spell grants breathing, not a swimming speed or protection from underwater hazards.","spellLevel":"3rd-level transmutation (ritual)","castingTime":"1 action","range":"30 feet","components":"V, S, M (a short reed or piece of straw)","duration":"24 hours"},
  {"id":"water-walk","title":"Water Walk","category":"Spells","keywords":"water walk spell 3rd-level transmutation (ritual) transmutation (ritual) up to ten willing creatures gain the ability to move across liquid surfaces as if they were harmless solid ground. the spell can support movement over liquids, but does not protect against hazards or forceful currents.","source":"SRD 5.1 · Spells","summary":"Up to ten willing creatures gain the ability to move across liquid surfaces as if they were harmless solid ground.","tableUse":"The spell can support movement over liquids, but does not protect against hazards or forceful currents.","spellLevel":"3rd-level transmutation (ritual)","castingTime":"1 action","range":"30 feet","components":"V, S, M (a piece of cork)","duration":"1 hour"},
  {"id":"arcane-eye","title":"Arcane Eye","category":"Spells","keywords":"arcane eye spell 4th-level divination divination you create an invisible magical eye that hovers and sends you visual information as it moves within range. the eye can pass through openings but not solid barriers; use the caster's action to move it.","source":"SRD 5.1 · Spells","summary":"You create an invisible magical eye that hovers and sends you visual information as it moves within range.","tableUse":"The eye can pass through openings but not solid barriers; use the caster's action to move it.","spellLevel":"4th-level divination","castingTime":"1 action","range":"30 feet","components":"V, S, M (a bit of bat fur)","duration":"Concentration, up to 1 hour"},
  {"id":"banishment","title":"Banishment","category":"Spells","keywords":"banishment spell 4th-level abjuration abjuration you attempt to send one creature you can see to another plane of existence. the target makes a charisma saving throw or disappears for the duration. if concentration lasts the full duration, a native creature returns; a creature from another plane may be banished permanently under the spell's terms.","source":"SRD 5.1 · Spells","summary":"You attempt to send one creature you can see to another plane of existence. The target makes a Charisma saving throw or disappears for the duration.","tableUse":"If concentration lasts the full duration, a native creature returns; a creature from another plane may be banished permanently under the spell's terms.","spellLevel":"4th-level abjuration","castingTime":"1 action","range":"60 feet","components":"V, S, M (an item distasteful to the target)","duration":"Concentration, up to 1 minute"},
  {"id":"blight","title":"Blight","category":"Spells","keywords":"blight spell 4th-level necromancy necromancy necrotic energy withers a creature you can see. the target makes a constitution saving throw, taking necrotic damage on a failure and half on a success. plants have special interactions with the spell; nonmagical plants wither without a save.","source":"SRD 5.1 · Spells","summary":"Necrotic energy withers a creature you can see. The target makes a Constitution saving throw, taking necrotic damage on a failure and half on a success.","tableUse":"Plants have special interactions with the spell; nonmagical plants wither without a save.","spellLevel":"4th-level necromancy","castingTime":"1 action","range":"30 feet","components":"V, S","duration":"Instantaneous"},
  {"id":"confusion","title":"Confusion","category":"Spells","keywords":"confusion spell 4th-level enchantment enchantment creatures in a sphere make wisdom saving throws or become confused, rolling on the spell's table at the start of each turn to determine behavior. roll separately for each affected creature at the start of its turn; the effect can cause movement, inaction, or attacks.","source":"SRD 5.1 · Spells","summary":"Creatures in a sphere make Wisdom saving throws or become confused, rolling on the spell's table at the start of each turn to determine behavior.","tableUse":"Roll separately for each affected creature at the start of its turn; the effect can cause movement, inaction, or attacks.","spellLevel":"4th-level enchantment","castingTime":"1 action","range":"90 feet","components":"V, S, M (three nut shells)","duration":"Concentration, up to 1 minute"},
  {"id":"control-water","title":"Control Water","category":"Spells","keywords":"control water spell 4th-level transmutation transmutation you control water in a large area, choosing effects such as flood, part water, redirect flow, or create a whirlpool. the effects have different setup and movement rules; use the selected option's exact area and timing.","source":"SRD 5.1 · Spells","summary":"You control water in a large area, choosing effects such as flood, part water, redirect flow, or create a whirlpool.","tableUse":"The effects have different setup and movement rules; use the selected option's exact area and timing.","spellLevel":"4th-level transmutation","castingTime":"1 action","range":"300 feet","components":"V, S, M (a drop of water and a pinch of dust)","duration":"Concentration, up to 10 minutes"},
  {"id":"death-ward","title":"Death Ward","category":"Spells","keywords":"death ward spell 4th-level abjuration abjuration you touch a creature and grant protection against death. the first time it would drop to 0 hit points, it instead drops to 1; the spell can also negate an instant-death effect under its terms. the protection is expended when triggered; note the spell's duration and the target's status.","source":"SRD 5.1 · Spells","summary":"You touch a creature and grant protection against death. The first time it would drop to 0 hit points, it instead drops to 1; the spell can also negate an instant-death effect under its terms.","tableUse":"The protection is expended when triggered; note the spell's duration and the target's status.","spellLevel":"4th-level abjuration","castingTime":"1 action","range":"Touch","components":"V, S","duration":"8 hours"},
  {"id":"dimension-door","title":"Dimension Door","category":"Spells","keywords":"dimension door spell 4th-level conjuration conjuration you teleport from your current location to any spot within range. you can bring one willing creature of your size or smaller, subject to the spell's restrictions. if the destination is occupied or unsuitable, the spell's mishap rule applies; check line-of-sight is not required.","source":"SRD 5.1 · Spells","summary":"You teleport from your current location to any spot within range. You can bring one willing creature of your size or smaller, subject to the spell's restrictions.","tableUse":"If the destination is occupied or unsuitable, the spell's mishap rule applies; check line-of-sight is not required.","spellLevel":"4th-level conjuration","castingTime":"1 action","range":"500 feet","components":"V","duration":"Instantaneous"},
  {"id":"divination","title":"Divination","category":"Spells","keywords":"divination spell 4th-level divination (ritual) divination (ritual) your magic and an offering put you in contact with a god or its servants. you ask a single question about a specific goal, event, or activity within seven days. the answer may be a short phrase, rhyme, or omen; the dm determines its truth and usefulness.","source":"SRD 5.1 · Spells","summary":"Your magic and an offering put you in contact with a god or its servants. You ask a single question about a specific goal, event, or activity within seven days.","tableUse":"The answer may be a short phrase, rhyme, or omen; the DM determines its truth and usefulness.","spellLevel":"4th-level divination (ritual)","castingTime":"1 action","range":"Self","components":"V, S, M (incense and a sacrificial offering appropriate to your religion, together worth at least 25 gp, consumed)","duration":"Instantaneous"},
  {"id":"freedom-of-movement","title":"Freedom of Movement","category":"Spells","keywords":"freedom of movement spell 4th-level abjuration abjuration you touch a willing creature. its movement is unaffected by difficult terrain, and magic cannot reduce its speed or cause it to be restrained or paralyzed under the spell's terms. the spell also permits escape from nonmagical restraints and grapples with the stated movement cost.","source":"SRD 5.1 · Spells","summary":"You touch a willing creature. Its movement is unaffected by difficult terrain, and magic cannot reduce its speed or cause it to be restrained or paralyzed under the spell's terms.","tableUse":"The spell also permits escape from nonmagical restraints and grapples with the stated movement cost.","spellLevel":"4th-level abjuration","castingTime":"1 action","range":"Touch","components":"V, S, M (a leather strap bound around the arm or a similar appendage)","duration":"1 hour"},
  {"id":"greater-invisibility","title":"Greater Invisibility","category":"Spells","keywords":"greater invisibility spell 4th-level illusion illusion you or a creature you touch becomes invisible until the spell ends, including while attacking or casting spells. unlike ordinary invisibility, attacking or casting a spell does not end this effect.","source":"SRD 5.1 · Spells","summary":"You or a creature you touch becomes invisible until the spell ends, including while attacking or casting spells.","tableUse":"Unlike ordinary invisibility, attacking or casting a spell does not end this effect.","spellLevel":"4th-level illusion","castingTime":"1 action","range":"Touch","components":"V, S","duration":"Concentration, up to 1 minute"},
  {"id":"guardian-of-faith","title":"Guardian of Faith","category":"Spells","keywords":"guardian of faith spell 4th-level conjuration conjuration a large spectral guardian appears in an unoccupied space of your choice. hostile creatures that move within its range for the first time on a turn take radiant damage. the guardian does not move; track its remaining damage capacity and the trigger for each creature.","source":"SRD 5.1 · Spells","summary":"A Large spectral guardian appears in an unoccupied space of your choice. Hostile creatures that move within its range for the first time on a turn take radiant damage.","tableUse":"The guardian does not move; track its remaining damage capacity and the trigger for each creature.","spellLevel":"4th-level conjuration","castingTime":"1 action","range":"30 feet","components":"V","duration":"8 hours"},
  {"id":"hallucinatory-terrain","title":"Hallucinatory Terrain","category":"Spells","keywords":"hallucinatory terrain spell 4th-level illusion illusion you make natural terrain in a large area look, sound, and smell like another kind of natural terrain, with limits on physical interaction. physical interaction can reveal the illusion; the spell does not disguise structures or creatures.","source":"SRD 5.1 · Spells","summary":"You make natural terrain in a large area look, sound, and smell like another kind of natural terrain, with limits on physical interaction.","tableUse":"Physical interaction can reveal the illusion; the spell does not disguise structures or creatures.","spellLevel":"4th-level illusion","castingTime":"10 minutes","range":"300 feet","components":"V, S, M (a stone, a twig, and a bit of green plant)","duration":"24 hours"},
  {"id":"locate-creature","title":"Locate Creature","category":"Spells","keywords":"locate creature spell 4th-level divination divination you describe or name a creature familiar to you and sense its direction if it is within range, subject to barriers and the spell's other restrictions. the spell can fail if the creature is moving water or is blocked by qualifying barriers; familiarity and description matter.","source":"SRD 5.1 · Spells","summary":"You describe or name a creature familiar to you and sense its direction if it is within range, subject to barriers and the spell's other restrictions.","tableUse":"The spell can fail if the creature is moving water or is blocked by qualifying barriers; familiarity and description matter.","spellLevel":"4th-level divination","castingTime":"1 action","range":"Self","components":"V, S, M (a bit of fur from a bloodhound)","duration":"Concentration, up to 1 hour"},
  {"id":"stone-shape","title":"Stone Shape","category":"Spells","keywords":"stone shape spell 4th-level transmutation transmutation you touch a stone object of medium size or smaller or a section of stone and form it into a shape that suits your purpose. the object cannot trap or injure a creature directly; detailed mechanical devices are beyond the spell's scope.","source":"SRD 5.1 · Spells","summary":"You touch a stone object of Medium size or smaller or a section of stone and form it into a shape that suits your purpose.","tableUse":"The object cannot trap or injure a creature directly; detailed mechanical devices are beyond the spell's scope.","spellLevel":"4th-level transmutation","castingTime":"1 action","range":"Touch","components":"V, S, M (soft clay, which must be worked into roughly the desired shape)","duration":"Instantaneous"},
  {"id":"animate-objects","title":"Animate Objects","category":"Spells","keywords":"animate objects spell 5th-level transmutation transmutation objects come to life at your command. you animate a number of objects based on their size, and they act as a group under the spell's rules. use the spell's object statistics by size; track each object's hit points and the caster's bonus action to command them.","source":"SRD 5.1 · Spells","summary":"Objects come to life at your command. You animate a number of objects based on their size, and they act as a group under the spell's rules.","tableUse":"Use the spell's object statistics by size; track each object's hit points and the caster's bonus action to command them.","spellLevel":"5th-level transmutation","castingTime":"1 action","range":"120 feet","components":"V, S","duration":"Concentration, up to 1 minute"},
  {"id":"cloudkill","title":"Cloudkill","category":"Spells","keywords":"cloudkill spell 5th-level conjuration conjuration you create a poisonous fog that moves away from you at the start of each turn. creatures inside make constitution saves or take poison damage. the cloud is heavier than air and sinks; wind and open spaces affect its movement as described.","source":"SRD 5.1 · Spells","summary":"You create a poisonous fog that moves away from you at the start of each turn. Creatures inside make Constitution saves or take poison damage.","tableUse":"The cloud is heavier than air and sinks; wind and open spaces affect its movement as described.","spellLevel":"5th-level conjuration","castingTime":"1 action","range":"120 feet","components":"V, S","duration":"Concentration, up to 10 minutes"},
  {"id":"cone-of-cold","title":"Cone of Cold","category":"Spells","keywords":"cone of cold spell 5th-level evocation evocation a blast of cold air erupts from your hands. creatures in the cone make constitution saving throws, taking cold damage on a failure and half on a success. the spell can freeze nonmagical liquids in the area; check the area shape carefully.","source":"SRD 5.1 · Spells","summary":"A blast of cold air erupts from your hands. Creatures in the cone make Constitution saving throws, taking cold damage on a failure and half on a success.","tableUse":"The spell can freeze nonmagical liquids in the area; check the area shape carefully.","spellLevel":"5th-level evocation","castingTime":"1 action","range":"Self (60-foot cone)","components":"V, S, M (a small crystal or glass cone)","duration":"Instantaneous"},
  {"id":"conjure-elemental","title":"Conjure Elemental","category":"Spells","keywords":"conjure elemental spell 5th-level conjuration conjuration you summon an elemental that appears in an unoccupied space within range and obeys your verbal commands, subject to the spell's terms. if concentration ends, the elemental may become hostile; track the caster's control and the elemental's initiative.","source":"SRD 5.1 · Spells","summary":"You summon an elemental that appears in an unoccupied space within range and obeys your verbal commands, subject to the spell's terms.","tableUse":"If concentration ends, the elemental may become hostile; track the caster's control and the elemental's initiative.","spellLevel":"5th-level conjuration","castingTime":"1 minute","range":"90 feet","components":"V, S, M (burning incense for air, soft clay for earth, sulfur and phosphorus for fire, or water and sand for water)","duration":"Concentration, up to 1 hour"},
  {"id":"contagion","title":"Contagion","category":"Spells","keywords":"contagion spell 5th-level necromancy necromancy your touch inflicts disease. the target makes a constitution saving throw; on a failure, it is poisoned and suffers the spell's disease progression. the disease's effects progress over multiple failed saves; record the target's saves and the selected disease.","source":"SRD 5.1 · Spells","summary":"Your touch inflicts disease. The target makes a Constitution saving throw; on a failure, it is poisoned and suffers the spell's disease progression.","tableUse":"The disease's effects progress over multiple failed saves; record the target's saves and the selected disease.","spellLevel":"5th-level necromancy","castingTime":"1 action","range":"Touch","components":"V, S","duration":"7 days"},
  {"id":"dispel-evil-and-good","title":"Dispel Evil and Good","category":"Spells","keywords":"dispel evil and good spell 5th-level abjuration abjuration shimmering energy surrounds you, granting protection against specified creature types and options to end certain effects or attempt to send a creature away. the spell has several distinct action options; check the target type and saving throw before resolving an attempt to dismiss.","source":"SRD 5.1 · Spells","summary":"Shimmering energy surrounds you, granting protection against specified creature types and options to end certain effects or attempt to send a creature away.","tableUse":"The spell has several distinct action options; check the target type and saving throw before resolving an attempt to dismiss.","spellLevel":"5th-level abjuration","castingTime":"1 action","range":"Self","components":"V, S, M (holy water or powdered silver and iron)","duration":"Concentration, up to 1 minute"},
  {"id":"dominate-person","title":"Dominate Person","category":"Spells","keywords":"dominate person spell 5th-level enchantment enchantment you attempt to control a humanoid you can see. it makes a wisdom saving throw or becomes charmed, and you can issue telepathic commands while it is on the same plane. the target gains advantage on the save if you or your allies are fighting it; damage can trigger a new save.","source":"SRD 5.1 · Spells","summary":"You attempt to control a humanoid you can see. It makes a Wisdom saving throw or becomes charmed, and you can issue telepathic commands while it is on the same plane.","tableUse":"The target gains advantage on the save if you or your allies are fighting it; damage can trigger a new save.","spellLevel":"5th-level enchantment","castingTime":"1 action","range":"60 feet","components":"V, S","duration":"Concentration, up to 1 minute"},
  {"id":"dream","title":"Dream","category":"Spells","keywords":"dream spell 5th-level illusion illusion you shape a creature's dreams by sending a message to a sleeping target on the same plane. you can also make the dream terrifying and cause psychic harm. the target must be asleep; creatures that do not sleep or cannot dream are unaffected.","source":"SRD 5.1 · Spells","summary":"You shape a creature's dreams by sending a message to a sleeping target on the same plane. You can also make the dream terrifying and cause psychic harm.","tableUse":"The target must be asleep; creatures that do not sleep or cannot dream are unaffected.","spellLevel":"5th-level illusion","castingTime":"1 minute","range":"Special","components":"V, S, M (a handful of sand, a dab of ink, and a writing quill)","duration":"8 hours"},
  {"id":"flame-strike","title":"Flame Strike","category":"Spells","keywords":"flame strike spell 5th-level evocation evocation a vertical column of divine fire roars down in a cylinder. creatures in the area make dexterity saving throws, taking fire and radiant damage on a failure and half on a success. separate the damage types when applying resistance or vulnerability.","source":"SRD 5.1 · Spells","summary":"A vertical column of divine fire roars down in a cylinder. Creatures in the area make Dexterity saving throws, taking fire and radiant damage on a failure and half on a success.","tableUse":"Separate the damage types when applying resistance or vulnerability.","spellLevel":"5th-level evocation","castingTime":"1 action","range":"60 feet","components":"V, S, M (a pinch of sulfur)","duration":"Instantaneous"},
  {"id":"greater-restoration","title":"Greater Restoration","category":"Spells","keywords":"greater restoration spell 5th-level abjuration abjuration you imbue a creature with positive energy to undo a debilitating effect, such as exhaustion, a reduction to an ability score, or certain curses and conditions. the spell lists specific effects it can end; it is not a universal cure for every magical affliction.","source":"SRD 5.1 · Spells","summary":"You imbue a creature with positive energy to undo a debilitating effect, such as exhaustion, a reduction to an ability score, or certain curses and conditions.","tableUse":"The spell lists specific effects it can end; it is not a universal cure for every magical affliction.","spellLevel":"5th-level abjuration","castingTime":"1 action","range":"Touch","components":"V, S, M (diamond dust worth at least 100 gp, consumed)","duration":"Instantaneous"},
  {"id":"insect-plague","title":"Insect Plague","category":"Spells","keywords":"insect plague spell 5th-level conjuration conjuration swarming locusts fill a large sphere. creatures in the area take piercing damage and the area is heavily obscured. the swarm moves only as the spell permits; account for wind and the difficult terrain created by the swarm.","source":"SRD 5.1 · Spells","summary":"Swarming locusts fill a large sphere. Creatures in the area take piercing damage and the area is heavily obscured.","tableUse":"The swarm moves only as the spell permits; account for wind and the difficult terrain created by the swarm.","spellLevel":"5th-level conjuration","castingTime":"1 action","range":"300 feet","components":"V, S, M (a few grains of sugar, some kernels of grain, and a smear of fat)","duration":"Concentration, up to 10 minutes"},
  {"id":"legend-lore","title":"Legend Lore","category":"Spells","keywords":"legend lore spell 5th-level divination divination you name or describe a person, place, or object. the spell brings to mind a brief summary of significant lore about the subject. the information may be obscure or cryptic; the more information you already know, the more precise the result can be.","source":"SRD 5.1 · Spells","summary":"You name or describe a person, place, or object. The spell brings to mind a brief summary of significant lore about the subject.","tableUse":"The information may be obscure or cryptic; the more information you already know, the more precise the result can be.","spellLevel":"5th-level divination","castingTime":"10 minutes","range":"Self","components":"V, S, M (incense worth at least 250 gp, consumed, and four ivory strips worth at least 50 gp each)","duration":"Instantaneous"},
  {"id":"mass-cure-wounds","title":"Mass Cure Wounds","category":"Spells","keywords":"mass cure wounds spell 5th-level evocation evocation a wave of healing energy washes out from a point you choose. up to six creatures in a 30-foot-radius sphere regain hit points. the spell cannot heal undead or constructs; choose the point so the intended creatures are in the area.","source":"SRD 5.1 · Spells","summary":"A wave of healing energy washes out from a point you choose. Up to six creatures in a 30-foot-radius sphere regain hit points.","tableUse":"The spell cannot heal undead or constructs; choose the point so the intended creatures are in the area.","spellLevel":"5th-level evocation","castingTime":"1 action","range":"60 feet","components":"V, S","duration":"Instantaneous"},
  {"id":"passwall","title":"Passwall","category":"Spells","keywords":"passwall spell 5th-level transmutation transmutation a passage appears in a wooden, plaster, or stone surface, creating a tunnel through the material within the spell's limits. the tunnel has defined dimensions and duration; the passage closes when the spell ends.","source":"SRD 5.1 · Spells","summary":"A passage appears in a wooden, plaster, or stone surface, creating a tunnel through the material within the spell's limits.","tableUse":"The tunnel has defined dimensions and duration; the passage closes when the spell ends.","spellLevel":"5th-level transmutation","castingTime":"1 action","range":"30 feet","components":"V, S, M (a pinch of sesame seeds)","duration":"1 hour"},
  {"id":"raise-dead","title":"Raise Dead","category":"Spells","keywords":"raise dead spell 5th-level necromancy necromancy you return a dead creature to life if it has been dead no longer than the spell's limit. the spell does not restore missing body parts and imposes a temporary penalty. the spell cannot restore creatures that died of old age and does not remove magical curses or diseases unless specified.","source":"SRD 5.1 · Spells","summary":"You return a dead creature to life if it has been dead no longer than the spell's limit. The spell does not restore missing body parts and imposes a temporary penalty.","tableUse":"The spell cannot restore creatures that died of old age and does not remove magical curses or diseases unless specified.","spellLevel":"5th-level necromancy","castingTime":"1 hour","range":"Touch","components":"V, S, M (a diamond worth at least 500 gp, consumed)","duration":"Instantaneous"},
  {"id":"scrying","title":"Scrying","category":"Spells","keywords":"scrying spell 5th-level divination divination you can see and hear a particular creature on the same plane. the target makes a wisdom saving throw modified by your knowledge and connection to it. the target may notice the sensor; apply the saving throw modifiers for familiarity and physical connection.","source":"SRD 5.1 · Spells","summary":"You can see and hear a particular creature on the same plane. The target makes a Wisdom saving throw modified by your knowledge and connection to it.","tableUse":"The target may notice the sensor; apply the saving throw modifiers for familiarity and physical connection.","spellLevel":"5th-level divination","castingTime":"10 minutes","range":"Self","components":"V, S, M (a focus worth at least 1,000 gp, such as a crystal ball or silver mirror)","duration":"Concentration, up to 10 minutes"},
  {"id":"seeming","title":"Seeming","category":"Spells","keywords":"seeming spell 5th-level illusion illusion you change the appearance of any number of creatures you can see within range, giving each a new illusory appearance. the spell changes appearance, not physical capabilities; an action and investigation check can reveal the illusion.","source":"SRD 5.1 · Spells","summary":"You change the appearance of any number of creatures you can see within range, giving each a new illusory appearance.","tableUse":"The spell changes appearance, not physical capabilities; an action and Investigation check can reveal the illusion.","spellLevel":"5th-level illusion","castingTime":"1 action","range":"30 feet","components":"V, S","duration":"8 hours"},
  {"id":"telekinesis","title":"Telekinesis","category":"Spells","keywords":"telekinesis spell 5th-level transmutation transmutation you move or manipulate a creature or object by thought. each turn, you can exert control again, with different rules for creatures and objects. a creature can contest your control; the spell's weight limit and action economy matter.","source":"SRD 5.1 · Spells","summary":"You move or manipulate a creature or object by thought. Each turn, you can exert control again, with different rules for creatures and objects.","tableUse":"A creature can contest your control; the spell's weight limit and action economy matter.","spellLevel":"5th-level transmutation","castingTime":"1 action","range":"60 feet","components":"V, S","duration":"Concentration, up to 10 minutes"},
  {"id":"teleportation-circle","title":"Teleportation Circle","category":"Spells","keywords":"teleportation circle spell 5th-level conjuration conjuration you create a magical circle that links to a permanent teleportation circle whose sigil sequence you know. the spell requires a known destination sequence; the temporary circle lasts only for the duration stated.","source":"SRD 5.1 · Spells","summary":"You create a magical circle that links to a permanent teleportation circle whose sigil sequence you know.","tableUse":"The spell requires a known destination sequence; the temporary circle lasts only for the duration stated.","spellLevel":"5th-level conjuration","castingTime":"1 minute","range":"10 feet","components":"V, M (rare chalks and inks infused with precious gems worth 50 gp, consumed)","duration":"1 round"},
  {"id":"wall-of-force","title":"Wall of Force","category":"Spells","keywords":"wall of force spell 5th-level evocation evocation an invisible wall of force springs into existence at a point you choose. it can be shaped as a flat surface or sphere and is immune to ordinary damage. the wall blocks physical passage and many effects; disintegrate destroys it, and it extends into the ethereal plane.","source":"SRD 5.1 · Spells","summary":"An invisible wall of force springs into existence at a point you choose. It can be shaped as a flat surface or sphere and is immune to ordinary damage.","tableUse":"The wall blocks physical passage and many effects; disintegrate destroys it, and it extends into the Ethereal Plane.","spellLevel":"5th-level evocation","castingTime":"1 action","range":"120 feet","components":"V, S, M (a pinch of powder made by crushing a clear gemstone)","duration":"Concentration, up to 10 minutes"},
  {"id":"wall-of-stone","title":"Wall of Stone","category":"Spells","keywords":"wall of stone spell 5th-level evocation evocation a nonmagical wall of solid stone appears at a point you choose. it can be shaped into panels and can become permanent if concentration is maintained for the required duration. check panel dimensions and support; a large unsupported wall may collapse under its own weight.","source":"SRD 5.1 · Spells","summary":"A nonmagical wall of solid stone appears at a point you choose. It can be shaped into panels and can become permanent if concentration is maintained for the required duration.","tableUse":"Check panel dimensions and support; a large unsupported wall may collapse under its own weight.","spellLevel":"5th-level evocation","castingTime":"1 action","range":"120 feet","components":"V, S, M (a small block of granite)","duration":"Concentration, up to 10 minutes"},
  {"id":"chain-lightning","title":"Chain Lightning","category":"Spells","keywords":"chain lightning spell 6th-level evocation evocation a bolt of lightning arcs toward a target, then leaps to additional creatures of your choice within range. each target makes a dexterity saving throw. choose secondary targets within the spell's range of the initial target; resolve each save and damage separately.","source":"SRD 5.1 · Spells","summary":"A bolt of lightning arcs toward a target, then leaps to additional creatures of your choice within range. Each target makes a Dexterity saving throw.","tableUse":"Choose secondary targets within the spell's range of the initial target; resolve each save and damage separately.","spellLevel":"6th-level evocation","castingTime":"1 action","range":"150 feet","components":"V, S, M (a bit of fur; a piece of amber, glass, or a crystal rod; and three silver pins)","duration":"Instantaneous"},
  {"id":"circle-of-death","title":"Circle of Death","category":"Spells","keywords":"circle of death spell 6th-level necromancy necromancy a sphere of negative energy ripples through a large area. creatures in the area make constitution saving throws or take necrotic damage. the costly component is not consumed; apply the large radius carefully in crowded encounters.","source":"SRD 5.1 · Spells","summary":"A sphere of negative energy ripples through a large area. Creatures in the area make Constitution saving throws or take necrotic damage.","tableUse":"The costly component is not consumed; apply the large radius carefully in crowded encounters.","spellLevel":"6th-level necromancy","castingTime":"1 action","range":"150 feet","components":"V, S, M (the powder of a crushed black pearl worth at least 500 gp)","duration":"Instantaneous"},
  {"id":"disintegrate","title":"Disintegrate","category":"Spells","keywords":"disintegrate spell 6th-level transmutation transmutation a thin green ray strikes a target. a creature makes a dexterity saving throw, taking force damage on a failure; a creature reduced to 0 hit points is disintegrated under the spell's terms. a successful save avoids the effect; objects and magical effects have separate interactions described in the spell.","source":"SRD 5.1 · Spells","summary":"A thin green ray strikes a target. A creature makes a Dexterity saving throw, taking force damage on a failure; a creature reduced to 0 hit points is disintegrated under the spell's terms.","tableUse":"A successful save avoids the effect; objects and magical effects have separate interactions described in the spell.","spellLevel":"6th-level transmutation","castingTime":"1 action","range":"60 feet","components":"V, S, M (a lodestone and a pinch of dust)","duration":"Instantaneous"},
  {"id":"eyebite","title":"Eyebite","category":"Spells","keywords":"eyebite spell 6th-level necromancy necromancy your eyes become an inky void and you gain a gaze attack. on each turn, you can target a creature with one of the spell's listed effects. choose the effect each turn and track whether the target is asleep, panicked, or sickened.","source":"SRD 5.1 · Spells","summary":"Your eyes become an inky void and you gain a gaze attack. On each turn, you can target a creature with one of the spell's listed effects.","tableUse":"Choose the effect each turn and track whether the target is asleep, panicked, or sickened.","spellLevel":"6th-level necromancy","castingTime":"1 action","range":"Self","components":"V, S","duration":"Concentration, up to 1 minute"},
  {"id":"globe-of-invulnerability","title":"Globe of Invulnerability","category":"Spells","keywords":"globe of invulnerability spell 6th-level abjuration abjuration an immobile barrier surrounds you and excludes spells of specified levels from affecting creatures and objects inside, subject to the spell's rules. higher-level spells can penetrate depending on their slot level; the globe does not block every magical effect.","source":"SRD 5.1 · Spells","summary":"An immobile barrier surrounds you and excludes spells of specified levels from affecting creatures and objects inside, subject to the spell's rules.","tableUse":"Higher-level spells can penetrate depending on their slot level; the globe does not block every magical effect.","spellLevel":"6th-level abjuration","castingTime":"1 action","range":"Self (10-foot radius)","components":"V, S, M (a glass or crystal bead that shatters when the spell ends)","duration":"Concentration, up to 1 minute"},
  {"id":"heal","title":"Heal","category":"Spells","keywords":"heal spell 6th-level evocation evocation choose a creature you can see. a surge of positive energy restores a large amount of hit points and ends certain conditions and diseases. the spell has a fixed healing amount and specific conditions it ends; it does not affect constructs or undead.","source":"SRD 5.1 · Spells","summary":"Choose a creature you can see. A surge of positive energy restores a large amount of hit points and ends certain conditions and diseases.","tableUse":"The spell has a fixed healing amount and specific conditions it ends; it does not affect constructs or undead.","spellLevel":"6th-level evocation","castingTime":"1 action","range":"60 feet","components":"V, S","duration":"Instantaneous"},
  {"id":"heroes-feast","title":"Heroes' Feast","category":"Spells","keywords":"heroes' feast spell 6th-level conjuration conjuration you bring forth a great feast that benefits up to twelve creatures. participants gain increased hit points, advantage on certain saves, and resistance to poison and fear effects. the feast takes time to consume and its benefits begin after eating; the costly bowl is consumed.","source":"SRD 5.1 · Spells","summary":"You bring forth a great feast that benefits up to twelve creatures. Participants gain increased hit points, advantage on certain saves, and resistance to poison and fear effects.","tableUse":"The feast takes time to consume and its benefits begin after eating; the costly bowl is consumed.","spellLevel":"6th-level conjuration","castingTime":"10 minutes","range":"30 feet","components":"V, S, M (a gem-encrusted bowl worth at least 1,000 gp, consumed)","duration":"24 hours"},
  {"id":"mass-suggestion","title":"Mass Suggestion","category":"Spells","keywords":"mass suggestion spell 6th-level enchantment enchantment you suggest a course of activity to up to twelve creatures that can hear and understand you. each target makes a wisdom saving throw or pursues the activity. the suggestion must sound reasonable and cannot be directly harmful; higher-level slots extend duration.","source":"SRD 5.1 · Spells","summary":"You suggest a course of activity to up to twelve creatures that can hear and understand you. Each target makes a Wisdom saving throw or pursues the activity.","tableUse":"The suggestion must sound reasonable and cannot be directly harmful; higher-level slots extend duration.","spellLevel":"6th-level enchantment","castingTime":"1 action","range":"60 feet","components":"V, M (a snake's tongue and either a bit of honeycomb or a drop of sweet oil)","duration":"24 hours"},
  {"id":"move-earth","title":"Move Earth","category":"Spells","keywords":"move earth spell 6th-level transmutation transmutation choose an area of terrain and reshape dirt, sand, or clay, changing elevations, creating or filling trenches, or forming a wall. the spell moves loose earth rather than solid stone; large-scale changes take time and can be slow during combat.","source":"SRD 5.1 · Spells","summary":"Choose an area of terrain and reshape dirt, sand, or clay, changing elevations, creating or filling trenches, or forming a wall.","tableUse":"The spell moves loose earth rather than solid stone; large-scale changes take time and can be slow during combat.","spellLevel":"6th-level transmutation","castingTime":"1 action","range":"120 feet","components":"V, S, M (an iron blade and a small bag containing a mixture of soils)","duration":"Concentration, up to 2 hours"},
  {"id":"sunbeam","title":"Sunbeam","category":"Spells","keywords":"sunbeam spell 6th-level evocation evocation a beam of brilliant light flashes from your hand. creatures in the line make constitution saving throws or take radiant damage and are blinded until your next turn. undead and oozes have special disadvantage on the save; the caster can create another beam on later turns.","source":"SRD 5.1 · Spells","summary":"A beam of brilliant light flashes from your hand. Creatures in the line make Constitution saving throws or take radiant damage and are blinded until your next turn.","tableUse":"Undead and oozes have special disadvantage on the save; the caster can create another beam on later turns.","spellLevel":"6th-level evocation","castingTime":"1 action","range":"Self (60-foot line)","components":"V, S, M (a magnifying glass)","duration":"Concentration, up to 1 minute"},
  {"id":"true-seeing","title":"True Seeing","category":"Spells","keywords":"true seeing spell 6th-level divination divination you touch a willing creature and grant it truesight, allowing it to see through certain illusions, darkness, and transformations within range. truesight has defined limits; it does not reveal every secret or automatically identify all magical effects.","source":"SRD 5.1 · Spells","summary":"You touch a willing creature and grant it truesight, allowing it to see through certain illusions, darkness, and transformations within range.","tableUse":"Truesight has defined limits; it does not reveal every secret or automatically identify all magical effects.","spellLevel":"6th-level divination","castingTime":"1 action","range":"Touch","components":"V, S, M (an ointment for the eyes worth 25 gp, made from mushroom powder, saffron, and fat, consumed)","duration":"1 hour"},
  {"id":"delayed-blast-fireball","title":"Delayed Blast Fireball","category":"Spells","keywords":"delayed blast fireball spell 7th-level evocation evocation a bead of fire appears at a point within range. it grows brighter and more damaging while you maintain concentration, then detonates when released or when concentration ends. track the rounds of concentration to determine the damage; the bead can be moved only under the spell's stated conditions.","source":"SRD 5.1 · Spells","summary":"A bead of fire appears at a point within range. It grows brighter and more damaging while you maintain concentration, then detonates when released or when concentration ends.","tableUse":"Track the rounds of concentration to determine the damage; the bead can be moved only under the spell's stated conditions.","spellLevel":"7th-level evocation","castingTime":"1 action","range":"150 feet","components":"V, S, M (a tiny ball of bat guano and sulfur)","duration":"Concentration, up to 1 minute"},
  {"id":"etherealness","title":"Etherealness","category":"Spells","keywords":"etherealness spell 7th-level transmutation transmutation you step into the border regions of the ethereal plane, where you can move through certain creatures and objects on the material plane with restrictions. movement and visibility differ between planes; force effects and certain planar features can block passage.","source":"SRD 5.1 · Spells","summary":"You step into the border regions of the Ethereal Plane, where you can move through certain creatures and objects on the Material Plane with restrictions.","tableUse":"Movement and visibility differ between planes; force effects and certain planar features can block passage.","spellLevel":"7th-level transmutation","castingTime":"1 action","range":"Self","components":"V, S","duration":"Up to 8 hours"},
  {"id":"finger-of-death","title":"Finger of Death","category":"Spells","keywords":"finger of death spell 7th-level necromancy necromancy you send negative energy through a creature. it makes a constitution saving throw, taking necrotic damage on a failure and half on a success; a humanoid killed by it can rise as a zombie under the spell's terms. the zombie creation clause applies only to a humanoid killed by this spell.","source":"SRD 5.1 · Spells","summary":"You send negative energy through a creature. It makes a Constitution saving throw, taking necrotic damage on a failure and half on a success; a humanoid killed by it can rise as a zombie under the spell's terms.","tableUse":"The zombie creation clause applies only to a humanoid killed by this spell.","spellLevel":"7th-level necromancy","castingTime":"1 action","range":"60 feet","components":"V, S","duration":"Instantaneous"},
  {"id":"fire-storm","title":"Fire Storm","category":"Spells","keywords":"fire storm spell 7th-level evocation evocation a storm of roaring flame appears in a large area you choose. creatures in the area make dexterity saving throws, taking fire damage on a failure and half on a success. the spell's area can be shaped into multiple contiguous cubes; account for line of effect and objects in the area.","source":"SRD 5.1 · Spells","summary":"A storm of roaring flame appears in a large area you choose. Creatures in the area make Dexterity saving throws, taking fire damage on a failure and half on a success.","tableUse":"The spell's area can be shaped into multiple contiguous cubes; account for line of effect and objects in the area.","spellLevel":"7th-level evocation","castingTime":"1 action","range":"150 feet","components":"V, S","duration":"Instantaneous"},
  {"id":"plane-shift","title":"Plane Shift","category":"Spells","keywords":"plane shift spell 7th-level conjuration conjuration you and up to eight willing creatures who link hands are transported to another plane of existence, or you can attempt to banish an unwilling creature with a melee spell attack. travel to a specific location requires the appropriate tuning fork; an unwilling target gets a charisma saving throw.","source":"SRD 5.1 · Spells","summary":"You and up to eight willing creatures who link hands are transported to another plane of existence, or you can attempt to banish an unwilling creature with a melee spell attack.","tableUse":"Travel to a specific location requires the appropriate tuning fork; an unwilling target gets a Charisma saving throw.","spellLevel":"7th-level conjuration","castingTime":"1 action","range":"Touch","components":"V, S, M (a forked metal rod attuned to a specific plane, worth at least 250 gp)","duration":"Instantaneous"},
  {"id":"regenerate","title":"Regenerate","category":"Spells","keywords":"regenerate spell 7th-level transmutation transmutation you touch a creature and stimulate its natural healing. it regains hit points, recovers hit points at the start of each turn, and can regrow severed body parts over time. the initial healing and ongoing regeneration have separate timing; regrowth takes time and the creature must survive.","source":"SRD 5.1 · Spells","summary":"You touch a creature and stimulate its natural healing. It regains hit points, recovers hit points at the start of each turn, and can regrow severed body parts over time.","tableUse":"The initial healing and ongoing regeneration have separate timing; regrowth takes time and the creature must survive.","spellLevel":"7th-level transmutation","castingTime":"1 minute","range":"Touch","components":"V, S, M (a prayer wheel and holy water)","duration":"1 hour"},
  {"id":"resurrection","title":"Resurrection","category":"Spells","keywords":"resurrection spell 7th-level necromancy necromancy you touch a dead creature and return it to life if it has been dead within the spell's time limit. the spell restores missing body parts and cures nonmagical diseases and poisons. the spell cannot restore a creature that died of old age; the target suffers a temporary penalty after returning.","source":"SRD 5.1 · Spells","summary":"You touch a dead creature and return it to life if it has been dead within the spell's time limit. The spell restores missing body parts and cures nonmagical diseases and poisons.","tableUse":"The spell cannot restore a creature that died of old age; the target suffers a temporary penalty after returning.","spellLevel":"7th-level necromancy","castingTime":"1 hour","range":"Touch","components":"V, S, M (a diamond worth at least 1,000 gp, consumed)","duration":"Instantaneous"},
  {"id":"reverse-gravity","title":"Reverse Gravity","category":"Spells","keywords":"reverse gravity spell 7th-level transmutation transmutation this spell reverses gravity in a cylinder. creatures and objects fall upward unless they can hold onto something; when the spell ends, affected creatures fall back down. resolve falling damage when the effect ends and consider ceilings, restraints, and objects in the area.","source":"SRD 5.1 · Spells","summary":"This spell reverses gravity in a cylinder. Creatures and objects fall upward unless they can hold onto something; when the spell ends, affected creatures fall back down.","tableUse":"Resolve falling damage when the effect ends and consider ceilings, restraints, and objects in the area.","spellLevel":"7th-level transmutation","castingTime":"1 action","range":"100 feet","components":"V, S, M (a lodestone and iron filings)","duration":"Concentration, up to 1 minute"},
  {"id":"symbol","title":"Symbol","category":"Spells","keywords":"symbol spell 7th-level abjuration abjuration you inscribe a harmful magical glyph on a surface or within an object. when triggered, it unleashes one of several magical effects in its area. the spell has a costly consumed component and a trigger condition; record the chosen symbol effect and detection rules.","source":"SRD 5.1 · Spells","summary":"You inscribe a harmful magical glyph on a surface or within an object. When triggered, it unleashes one of several magical effects in its area.","tableUse":"The spell has a costly consumed component and a trigger condition; record the chosen symbol effect and detection rules.","spellLevel":"7th-level abjuration","castingTime":"1 minute","range":"Touch","components":"V, S, M (mercury, phosphorus, and powdered diamond and opal worth at least 1,000 gp, consumed)","duration":"Until dispelled or triggered"},
  {"id":"antimagic-field","title":"Antimagic Field","category":"Spells","keywords":"antimagic field spell 8th-level abjuration abjuration an invisible sphere surrounds you and suppresses most magic within it, including spells and magical effects, subject to listed exceptions. the field moves with the caster; distinguish suppressed magic from dispelled magic and check artifact exceptions.","source":"SRD 5.1 · Spells","summary":"An invisible sphere surrounds you and suppresses most magic within it, including spells and magical effects, subject to listed exceptions.","tableUse":"The field moves with the caster; distinguish suppressed magic from dispelled magic and check artifact exceptions.","spellLevel":"8th-level abjuration","castingTime":"1 action","range":"Self (10-foot radius)","components":"V, S, M (a pinch of powdered iron or iron filings)","duration":"Concentration, up to 1 hour"},
  {"id":"control-weather","title":"Control Weather","category":"Spells","keywords":"control weather spell 8th-level transmutation transmutation you take control of the weather within a large area, gradually changing conditions such as precipitation, temperature, and wind. changes occur gradually and depend on the current climate and season; this is not an instant combat effect.","source":"SRD 5.1 · Spells","summary":"You take control of the weather within a large area, gradually changing conditions such as precipitation, temperature, and wind.","tableUse":"Changes occur gradually and depend on the current climate and season; this is not an instant combat effect.","spellLevel":"8th-level transmutation","castingTime":"10 minutes","range":"Self (5-mile radius)","components":"V, S, M (burning incense and bits of earth and wood mixed in water)","duration":"Concentration, up to 8 hours"},
  {"id":"earthquake","title":"Earthquake","category":"Spells","keywords":"earthquake spell 8th-level evocation evocation you create an intense tremor in a large area. the ground becomes difficult terrain, structures can be damaged, and creatures may fall or lose concentration. resolve fissures and structural damage according to the spell's separate effects; the area can disrupt allies as well as foes.","source":"SRD 5.1 · Spells","summary":"You create an intense tremor in a large area. The ground becomes difficult terrain, structures can be damaged, and creatures may fall or lose concentration.","tableUse":"Resolve fissures and structural damage according to the spell's separate effects; the area can disrupt allies as well as foes.","spellLevel":"8th-level evocation","castingTime":"1 action","range":"500 feet","components":"V, S, M (a pinch of dirt, a piece of rock, and a lump of clay)","duration":"Concentration, up to 1 minute"},
  {"id":"feeblemind","title":"Feeblemind","category":"Spells","keywords":"feeblemind spell 8th-level enchantment enchantment you blast the mind of a creature you can see. it makes an intelligence saving throw or suffers a severe reduction in mental ability and loses the ability to cast spells or communicate coherently. the target repeats its save after the stated interval; the effect can be ended by the listed restorative magic.","source":"SRD 5.1 · Spells","summary":"You blast the mind of a creature you can see. It makes an Intelligence saving throw or suffers a severe reduction in mental ability and loses the ability to cast spells or communicate coherently.","tableUse":"The target repeats its save after the stated interval; the effect can be ended by the listed restorative magic.","spellLevel":"8th-level enchantment","castingTime":"1 action","range":"150 feet","components":"V, S, M (a handful of clay, crystal, glass, or mineral spheres)","duration":"Instantaneous"},
  {"id":"maze","title":"Maze","category":"Spells","keywords":"maze spell 8th-level conjuration conjuration you banish a creature you can see into a labyrinthine demiplane. it can attempt to escape by using an action to make an intelligence check. the spell does not allow a saving throw initially; the escape check and concentration determine how long the target remains absent.","source":"SRD 5.1 · Spells","summary":"You banish a creature you can see into a labyrinthine demiplane. It can attempt to escape by using an action to make an Intelligence check.","tableUse":"The spell does not allow a saving throw initially; the escape check and concentration determine how long the target remains absent.","spellLevel":"8th-level conjuration","castingTime":"1 action","range":"60 feet","components":"V, S","duration":"Concentration, up to 10 minutes"},
  {"id":"mind-blank","title":"Mind Blank","category":"Spells","keywords":"mind blank spell 8th-level abjuration abjuration you touch a willing creature and protect its mind against specified psychic damage, mind-reading, and divination effects. the protection blocks many mental effects but does not make the target immune to every condition or magical attack.","source":"SRD 5.1 · Spells","summary":"You touch a willing creature and protect its mind against specified psychic damage, mind-reading, and divination effects.","tableUse":"The protection blocks many mental effects but does not make the target immune to every condition or magical attack.","spellLevel":"8th-level abjuration","castingTime":"1 action","range":"Touch","components":"V, S","duration":"24 hours"},
  {"id":"power-word-stun","title":"Power Word Stun","category":"Spells","keywords":"power word stun spell 8th-level enchantment enchantment you speak a word of power that can overwhelm one creature with a limited number of hit points. the target is stunned until it can make a constitution saving throw to recover. the spell has a hit-point threshold; confirm current hit points before applying the effect.","source":"SRD 5.1 · Spells","summary":"You speak a word of power that can overwhelm one creature with a limited number of hit points. The target is stunned until it can make a Constitution saving throw to recover.","tableUse":"The spell has a hit-point threshold; confirm current hit points before applying the effect.","spellLevel":"8th-level enchantment","castingTime":"1 action","range":"60 feet","components":"V","duration":"Instantaneous"},
  {"id":"sunburst","title":"Sunburst","category":"Spells","keywords":"sunburst spell 8th-level evocation evocation brilliant sunlight flashes in a large radius. creatures make constitution saving throws, taking radiant damage and becoming blinded on a failure. undead and oozes have special disadvantage on the save; the light can dispel qualifying darkness.","source":"SRD 5.1 · Spells","summary":"Brilliant sunlight flashes in a large radius. Creatures make Constitution saving throws, taking radiant damage and becoming blinded on a failure.","tableUse":"Undead and oozes have special disadvantage on the save; the light can dispel qualifying darkness.","spellLevel":"8th-level evocation","castingTime":"1 action","range":"150 feet","components":"V, S, M (fire and a piece of sunstone)","duration":"Instantaneous"},
  {"id":"astral-projection","title":"Astral Projection","category":"Spells","keywords":"astral projection spell 9th-level necromancy necromancy you and willing companions project astral bodies into the astral plane, leaving physical bodies behind in a state of suspended animation. the silver cord and physical body create significant risks; the spell's material components are consumed for each target.","source":"SRD 5.1 · Spells","summary":"You and willing companions project astral bodies into the Astral Plane, leaving physical bodies behind in a state of suspended animation.","tableUse":"The silver cord and physical body create significant risks; the spell's material components are consumed for each target.","spellLevel":"9th-level necromancy","castingTime":"1 hour","range":"10 feet","components":"V, S, M (for each target, one jacinth worth at least 1,000 gp and one ornate bar of silver worth at least 100 gp, consumed)","duration":"Special"},
  {"id":"foresight","title":"Foresight","category":"Spells","keywords":"foresight spell 9th-level divination divination you touch a willing creature and grant it extraordinary insight into the immediate future. it cannot be surprised and gains advantage on attack rolls, ability checks, and saving throws; attacks against it have disadvantage. the spell has no concentration requirement; its broad benefits last the full duration unless ended early.","source":"SRD 5.1 · Spells","summary":"You touch a willing creature and grant it extraordinary insight into the immediate future. It cannot be surprised and gains advantage on attack rolls, ability checks, and saving throws; attacks against it have disadvantage.","tableUse":"The spell has no concentration requirement; its broad benefits last the full duration unless ended early.","spellLevel":"9th-level divination","castingTime":"1 minute","range":"Touch","components":"V, S, M (a hummingbird feather)","duration":"8 hours"},
  {"id":"gate","title":"Gate","category":"Spells","keywords":"gate spell 9th-level conjuration conjuration you create a portal linking an unoccupied space you can see to a precise location on another plane, or use the portal to call a specific creature by name. calling a creature does not compel it to pass through; the portal's destination and planar context matter.","source":"SRD 5.1 · Spells","summary":"You create a portal linking an unoccupied space you can see to a precise location on another plane, or use the portal to call a specific creature by name.","tableUse":"Calling a creature does not compel it to pass through; the portal's destination and planar context matter.","spellLevel":"9th-level conjuration","castingTime":"1 action","range":"60 feet","components":"V, S, M (a diamond worth at least 5,000 gp)","duration":"Concentration, up to 1 minute"},
  {"id":"imprisonment","title":"Imprisonment","category":"Spells","keywords":"imprisonment spell 9th-level abjuration abjuration you create magical restraints to imprison a creature. choose one of several forms, each with its own means of containment and escape. the spell requires a costly component and a failed wisdom save; each form has distinct countermeasures and conditions.","source":"SRD 5.1 · Spells","summary":"You create magical restraints to imprison a creature. Choose one of several forms, each with its own means of containment and escape.","tableUse":"The spell requires a costly component and a failed Wisdom save; each form has distinct countermeasures and conditions.","spellLevel":"9th-level abjuration","castingTime":"1 minute","range":"30 feet","components":"V, S, M (a vellum depiction or carved statuette of the target, and special components worth at least 500 gp per Hit Die of the target)","duration":"Until dispelled"},
  {"id":"meteor-swarm","title":"Meteor Swarm","category":"Spells","keywords":"meteor swarm spell 9th-level evocation evocation blazing orbs of fire plunge to the ground at four points you choose. creatures in the affected areas make dexterity saving throws, taking fire and bludgeoning damage on a failure and half on a success. each impact has its own area; account for overlapping areas and damage types.","source":"SRD 5.1 · Spells","summary":"Blazing orbs of fire plunge to the ground at four points you choose. Creatures in the affected areas make Dexterity saving throws, taking fire and bludgeoning damage on a failure and half on a success.","tableUse":"Each impact has its own area; account for overlapping areas and damage types.","spellLevel":"9th-level evocation","castingTime":"1 action","range":"1 mile","components":"V, S","duration":"Instantaneous"},
  {"id":"power-word-kill","title":"Power Word Kill","category":"Spells","keywords":"power word kill spell 9th-level enchantment enchantment you utter a word of power that can kill one creature you can see if it has no more than the spell's hit-point threshold. check current hit points before resolving; the spell has no saving throw when the target is within its threshold.","source":"SRD 5.1 · Spells","summary":"You utter a word of power that can kill one creature you can see if it has no more than the spell's hit-point threshold.","tableUse":"Check current hit points before resolving; the spell has no saving throw when the target is within its threshold.","spellLevel":"9th-level enchantment","castingTime":"1 action","range":"60 feet","components":"V","duration":"Instantaneous"},
  {"id":"shapechange","title":"Shapechange","category":"Spells","keywords":"shapechange spell 9th-level transmutation transmutation you assume the form of another creature with a specified challenge rating or lower, gaining its game statistics subject to the spell's restrictions. the spell preserves certain mental statistics and class features; track hit points and form changes carefully.","source":"SRD 5.1 · Spells","summary":"You assume the form of another creature with a specified challenge rating or lower, gaining its game statistics subject to the spell's restrictions.","tableUse":"The spell preserves certain mental statistics and class features; track hit points and form changes carefully.","spellLevel":"9th-level transmutation","castingTime":"1 action","range":"Self","components":"V, S, M (a jade circlet worth at least 1,500 gp)","duration":"Concentration, up to 1 hour"},
  {"id":"time-stop","title":"Time Stop","category":"Spells","keywords":"time stop spell 9th-level transmutation transmutation you briefly stop the flow of time for everyone but yourself, taking a number of turns in rapid succession until the spell's ending condition occurs. effects that directly affect another creature or its possessions can end the stopped-time sequence early.","source":"SRD 5.1 · Spells","summary":"You briefly stop the flow of time for everyone but yourself, taking a number of turns in rapid succession until the spell's ending condition occurs.","tableUse":"Effects that directly affect another creature or its possessions can end the stopped-time sequence early.","spellLevel":"9th-level transmutation","castingTime":"1 action","range":"Self","components":"V","duration":"Instantaneous"},
  {"id":"true-polymorph","title":"True Polymorph","category":"Spells","keywords":"true polymorph spell 9th-level transmutation transmutation you transform a creature or object into a different creature or object of the permitted challenge rating or size. the transformation can become permanent if maintained for the full duration. the spell has separate creature-to-creature, object-to-creature, and creature-to-object rules; track the target's original form and statistics.","source":"SRD 5.1 · Spells","summary":"You transform a creature or object into a different creature or object of the permitted challenge rating or size. The transformation can become permanent if maintained for the full duration.","tableUse":"The spell has separate creature-to-creature, object-to-creature, and creature-to-object rules; track the target's original form and statistics.","spellLevel":"9th-level transmutation","castingTime":"1 action","range":"30 feet","components":"V, S, M (a drop of mercury, a dollop of gum arabic, and a wisp of smoke)","duration":"Concentration, up to 1 hour"},
  {"id":"weird","title":"Weird","category":"Spells","keywords":"weird spell 9th-level illusion illusion you draw on a creature's deepest fears, creating illusory manifestations visible only to it. affected creatures make wisdom saves or become frightened and take psychic damage under the spell's rules. the spell's effects are resolved per target; frightened creatures can repeat saves as specified.","source":"SRD 5.1 · Spells","summary":"You draw on a creature's deepest fears, creating illusory manifestations visible only to it. Affected creatures make Wisdom saves or become frightened and take psychic damage under the spell's rules.","tableUse":"The spell's effects are resolved per target; frightened creatures can repeat saves as specified.","spellLevel":"9th-level illusion","castingTime":"1 action","range":"120 feet","components":"V, S","duration":"Concentration, up to 1 minute"},
  {"id":"wish","title":"Wish","category":"Spells","keywords":"wish spell 9th-level conjuration conjuration wish is the most powerful spell a mortal creature can cast. it can duplicate another spell of 8th level or lower without its normal requirements, or attempt a broader effect with significant risks and dm adjudication. the broader uses can strain or permanently alter the caster; use the spell's explicit stress and inability-to-cast-again rules.","source":"SRD 5.1 · Spells","summary":"Wish is the most powerful spell a mortal creature can cast. It can duplicate another spell of 8th level or lower without its normal requirements, or attempt a broader effect with significant risks and DM adjudication.","tableUse":"The broader uses can strain or permanently alter the caster; use the spell's explicit stress and inability-to-cast-again rules.","spellLevel":"9th-level conjuration","castingTime":"1 action","range":"Self","components":"V","duration":"Instantaneous"},
{"id": "club", "title": "Club", "category": "Equipment", "keywords": "weapon club simple melee light bludgeoning", "source": "SRD 5.1 · Equipment", "summary": "Simple melee weapon with the light property.", "tableUse": "A club is easy to improvise; use the listed weapon profile when it is treated as a weapon.", "referenceFacts": [["Type", "Simple melee weapon"], ["Damage / AC", "1d4 bludgeoning"], ["Cost", "5 cp"], ["Weight", "2 lb"]]},
{"id": "dagger", "title": "Dagger", "category": "Equipment", "keywords": "weapon dagger finesse light thrown 20 60 piercing", "source": "SRD 5.1 · Equipment", "summary": "A light blade that can be used in melee or thrown at short range.", "tableUse": "Its finesse, light, and thrown properties make it versatile for many builds.", "referenceFacts": [["Type", "Simple melee weapon"], ["Damage / AC", "1d4 piercing"], ["Cost", "2 gp"], ["Weight", "1 lb"]]},
{"id": "greatclub", "title": "Greatclub", "category": "Equipment", "keywords": "weapon greatclub two handed bludgeoning", "source": "SRD 5.1 · Equipment", "summary": "A heavy two-handed wooden weapon.", "tableUse": "It is a simple weapon, but its heavy weight and two-handed use matter for small creatures and equipment choices.", "referenceFacts": [["Type", "Simple melee weapon"], ["Damage / AC", "1d8 bludgeoning"], ["Cost", "2 sp"], ["Weight", "10 lb"]]},
{"id": "handaxe", "title": "Handaxe", "category": "Equipment", "keywords": "weapon handaxe light thrown 20 60 slashing", "source": "SRD 5.1 · Equipment", "summary": "A compact axe suitable for melee or throwing.", "tableUse": "It has the light and thrown properties; note its 20/60-foot normal and long ranges.", "referenceFacts": [["Type", "Simple melee weapon"], ["Damage / AC", "1d6 slashing"], ["Cost", "5 gp"], ["Weight", "2 lb"]]},
{"id": "javelin", "title": "Javelin", "category": "Equipment", "keywords": "weapon javelin thrown 30 120 piercing", "source": "SRD 5.1 · Equipment", "summary": "A throwing spear designed for ranged attacks.", "tableUse": "It has the thrown property and a 30/120-foot range; it is not a ranged weapon for features that distinguish weapon types.", "referenceFacts": [["Type", "Simple melee weapon"], ["Damage / AC", "1d6 piercing"], ["Cost", "5 sp"], ["Weight", "2 lb"]]},
{"id": "light-hammer", "title": "Light Hammer", "category": "Equipment", "keywords": "weapon light hammer simple melee thrown", "source": "SRD 5.1 · Equipment", "summary": "A small hammer balanced for melee or throwing.", "tableUse": "It has the light and thrown properties, with a 20/60-foot range.", "referenceFacts": [["Type", "Simple melee weapon"], ["Damage / AC", "1d4 bludgeoning"], ["Cost", "2 gp"], ["Weight", "2 lb"]]},
{"id": "mace", "title": "Mace", "category": "Equipment", "keywords": "weapon mace bludgeoning", "source": "SRD 5.1 · Equipment", "summary": "A blunt one-handed weapon.", "tableUse": "It has no special weapon property; compare its damage and cost with other simple weapons.", "referenceFacts": [["Type", "Simple melee weapon"], ["Damage / AC", "1d6 bludgeoning"], ["Cost", "5 gp"], ["Weight", "4 lb"]]},
{"id": "quarterstaff", "title": "Quarterstaff", "category": "Equipment", "keywords": "weapon quarterstaff versatile 1d8", "source": "SRD 5.1 · Equipment", "summary": "A versatile wooden staff.", "tableUse": "The versatile property allows 1d8 damage when wielded with two hands.", "referenceFacts": [["Type", "Simple melee weapon"], ["Damage / AC", "1d6 bludgeoning"], ["Cost", "2 sp"], ["Weight", "4 lb"]]},
{"id": "sickle", "title": "Sickle", "category": "Equipment", "keywords": "weapon sickle light slashing", "source": "SRD 5.1 · Equipment", "summary": "A small curved blade.", "tableUse": "It has the light property and is commonly available as a tool-like weapon.", "referenceFacts": [["Type", "Simple melee weapon"], ["Damage / AC", "1d4 slashing"], ["Cost", "1 gp"], ["Weight", "2 lb"]]},
{"id": "spear", "title": "Spear", "category": "Equipment", "keywords": "weapon spear versatile thrown", "source": "SRD 5.1 · Equipment", "summary": "A basic thrusting weapon that can also be thrown.", "tableUse": "The versatile property allows 1d8 damage when used with two hands; thrown range is 20/60 feet.", "referenceFacts": [["Type", "Simple melee weapon"], ["Damage / AC", "1d6 piercing"], ["Cost", "1 gp"], ["Weight", "3 lb"]]},
{"id": "light-crossbow", "title": "Light Crossbow", "category": "Equipment", "keywords": "weapon crossbow ammunition loading two handed range 80 320", "source": "SRD 5.1 · Equipment", "summary": "A mechanical ranged weapon that uses bolts.", "tableUse": "It has ammunition, loading, and two-handed properties; loading limits it to one piece of ammunition per action, bonus action, or reaction.", "referenceFacts": [["Type", "Simple ranged weapon"], ["Damage / AC", "1d8 piercing"], ["Cost", "25 gp"], ["Weight", "5 lb"]]},
{"id": "shortbow", "title": "Shortbow", "category": "Equipment", "keywords": "weapon shortbow ammunition two handed range 80 320", "source": "SRD 5.1 · Equipment", "summary": "A compact bow for ranged attacks.", "tableUse": "It has ammunition and two-handed properties, with a range of 80/320 feet.", "referenceFacts": [["Type", "Simple ranged weapon"], ["Damage / AC", "1d6 piercing"], ["Cost", "25 gp"], ["Weight", "2 lb"]]},
{"id": "sling", "title": "Sling", "category": "Equipment", "keywords": "weapon sling ammunition range 30 120", "source": "SRD 5.1 · Equipment", "summary": "A simple ranged weapon that launches sling bullets or suitable stones.", "tableUse": "It has the ammunition property and a 30/120-foot range.", "referenceFacts": [["Type", "Simple ranged weapon"], ["Damage / AC", "1d4 bludgeoning"], ["Cost", "1 sp"], ["Weight", "—"]]},
{"id": "battleaxe", "title": "Battleaxe", "category": "Equipment", "keywords": "weapon battleaxe martial versatile 1d10", "source": "SRD 5.1 · Equipment", "summary": "A martial axe with a versatile grip.", "tableUse": "The versatile property allows 1d10 damage when wielded with two hands.", "referenceFacts": [["Type", "Martial melee weapon"], ["Damage / AC", "1d8 slashing"], ["Cost", "10 gp"], ["Weight", "4 lb"]]},
{"id": "flail", "title": "Flail", "category": "Equipment", "keywords": "weapon flail martial bludgeoning", "source": "SRD 5.1 · Equipment", "summary": "A weighted striking weapon on a chain or flexible handle.", "tableUse": "It has no special weapon property in the 2014 table.", "referenceFacts": [["Type", "Martial melee weapon"], ["Damage / AC", "1d8 bludgeoning"], ["Cost", "10 gp"], ["Weight", "2 lb"]]},
{"id": "glaive", "title": "Glaive", "category": "Equipment", "keywords": "weapon glaive heavy reach two handed", "source": "SRD 5.1 · Equipment", "summary": "A polearm with a blade mounted at its end.", "tableUse": "It has heavy, reach, and two-handed properties.", "referenceFacts": [["Type", "Martial melee weapon"], ["Damage / AC", "1d10 slashing"], ["Cost", "20 gp"], ["Weight", "6 lb"]]},
{"id": "greataxe", "title": "Greataxe", "category": "Equipment", "keywords": "weapon greataxe heavy two handed", "source": "SRD 5.1 · Equipment", "summary": "A large two-handed axe.", "tableUse": "Its heavy and two-handed properties affect who can wield it effectively.", "referenceFacts": [["Type", "Martial melee weapon"], ["Damage / AC", "1d12 slashing"], ["Cost", "30 gp"], ["Weight", "7 lb"]]},
{"id": "greatsword", "title": "Greatsword", "category": "Equipment", "keywords": "weapon greatsword heavy two handed", "source": "SRD 5.1 · Equipment", "summary": "A large two-handed sword.", "tableUse": "It has the heavy and two-handed properties.", "referenceFacts": [["Type", "Martial melee weapon"], ["Damage / AC", "2d6 slashing"], ["Cost", "50 gp"], ["Weight", "6 lb"]]},
{"id": "longsword", "title": "Longsword", "category": "Equipment", "keywords": "weapon longsword versatile 1d10", "source": "SRD 5.1 · Equipment", "summary": "A versatile straight blade.", "tableUse": "The versatile property allows 1d10 damage when wielded with two hands.", "referenceFacts": [["Type", "Martial melee weapon"], ["Damage / AC", "1d8 slashing"], ["Cost", "15 gp"], ["Weight", "3 lb"]]},
{"id": "rapier", "title": "Rapier", "category": "Equipment", "keywords": "weapon rapier finesse", "source": "SRD 5.1 · Equipment", "summary": "A slender thrusting sword.", "tableUse": "It has finesse, allowing Strength or Dexterity for attack and damage rolls.", "referenceFacts": [["Type", "Martial melee weapon"], ["Damage / AC", "1d8 piercing"], ["Cost", "25 gp"], ["Weight", "2 lb"]]},
{"id": "scimitar", "title": "Scimitar", "category": "Equipment", "keywords": "weapon scimitar finesse light", "source": "SRD 5.1 · Equipment", "summary": "A curved, light martial blade.", "tableUse": "It has finesse and light properties, making it suitable for two-weapon fighting.", "referenceFacts": [["Type", "Martial melee weapon"], ["Damage / AC", "1d6 slashing"], ["Cost", "25 gp"], ["Weight", "3 lb"]]},
{"id": "shortsword", "title": "Shortsword", "category": "Equipment", "keywords": "weapon shortsword finesse light", "source": "SRD 5.1 · Equipment", "summary": "A short, light martial blade.", "tableUse": "It has finesse and light properties.", "referenceFacts": [["Type", "Martial melee weapon"], ["Damage / AC", "1d6 piercing"], ["Cost", "10 gp"], ["Weight", "2 lb"]]},
{"id": "warhammer", "title": "Warhammer", "category": "Equipment", "keywords": "weapon warhammer versatile", "source": "SRD 5.1 · Equipment", "summary": "A martial hammer built for powerful strikes.", "tableUse": "The versatile property allows 1d10 damage when wielded with two hands.", "referenceFacts": [["Type", "Martial melee weapon"], ["Damage / AC", "1d8 bludgeoning"], ["Cost", "15 gp"], ["Weight", "2 lb"]]},
{"id": "longbow", "title": "Longbow", "category": "Equipment", "keywords": "weapon longbow ammunition heavy two handed 150 600", "source": "SRD 5.1 · Equipment", "summary": "A powerful bow for long-distance attacks.", "tableUse": "It has ammunition, heavy, and two-handed properties; range is 150/600 feet.", "referenceFacts": [["Type", "Martial ranged weapon"], ["Damage / AC", "1d8 piercing"], ["Cost", "50 gp"], ["Weight", "2 lb"]]},
{"id": "padded-armor", "title": "Padded Armor", "category": "Equipment", "keywords": "armor padded light ac 11 dex stealth disadvantage", "source": "SRD 5.1 · Equipment", "summary": "Quilted layers provide basic protection.", "tableUse": "Padded armor imposes disadvantage on Dexterity (Stealth) checks.", "referenceFacts": [["Type", "Light armor"], ["Damage / AC", "11 + Dexterity modifier"], ["Cost", "5 gp"], ["Weight", "8 lb"]]},
{"id": "leather-armor", "title": "Leather Armor", "category": "Equipment", "keywords": "armor leather light ac 11 dex", "source": "SRD 5.1 · Equipment", "summary": "A flexible leather cuirass and protective layers.", "tableUse": "Light armor allows the wearer to add the full Dexterity modifier to AC.", "referenceFacts": [["Type", "Light armor"], ["Damage / AC", "11 + Dexterity modifier"], ["Cost", "10 gp"], ["Weight", "10 lb"]]},
{"id": "studded-leather", "title": "Studded Leather", "category": "Equipment", "keywords": "armor studded leather light ac 12 dex", "source": "SRD 5.1 · Equipment", "summary": "Leather armor reinforced with close-set rivets.", "tableUse": "It is a common higher-protection light armor option and has no Stealth disadvantage.", "referenceFacts": [["Type", "Light armor"], ["Damage / AC", "12 + Dexterity modifier"], ["Cost", "45 gp"], ["Weight", "13 lb"]]},
{"id": "hide-armor", "title": "Hide Armor", "category": "Equipment", "keywords": "armor hide medium ac 12 dexterity maximum 2", "source": "SRD 5.1 · Equipment", "summary": "Rough natural materials form a basic medium armor.", "tableUse": "Medium armor limits the Dexterity modifier added to AC to +2.", "referenceFacts": [["Type", "Medium armor"], ["Damage / AC", "12 + Dexterity modifier (max 2)"], ["Cost", "10 gp"], ["Weight", "12 lb"]]},
{"id": "chain-shirt", "title": "Chain Shirt", "category": "Equipment", "keywords": "armor chain shirt medium ac 13 dexterity max 2", "source": "SRD 5.1 · Equipment", "summary": "Interlocking metal rings protect the torso.", "tableUse": "It provides medium armor protection without imposing Stealth disadvantage.", "referenceFacts": [["Type", "Medium armor"], ["Damage / AC", "13 + Dexterity modifier (max 2)"], ["Cost", "50 gp"], ["Weight", "20 lb"]]},
{"id": "scale-mail", "title": "Scale Mail", "category": "Equipment", "keywords": "armor scale mail medium ac 14 stealth disadvantage", "source": "SRD 5.1 · Equipment", "summary": "Overlapping scales cover the body.", "tableUse": "Scale mail imposes disadvantage on Dexterity (Stealth) checks.", "referenceFacts": [["Type", "Medium armor"], ["Damage / AC", "14 + Dexterity modifier (max 2)"], ["Cost", "50 gp"], ["Weight", "45 lb"]]},
{"id": "breastplate", "title": "Breastplate", "category": "Equipment", "keywords": "armor breastplate medium ac 14 stealth", "source": "SRD 5.1 · Equipment", "summary": "A fitted metal chest piece protects vital areas.", "tableUse": "It does not impose Stealth disadvantage, making it a quieter medium armor choice.", "referenceFacts": [["Type", "Medium armor"], ["Damage / AC", "14 + Dexterity modifier (max 2)"], ["Cost", "400 gp"], ["Weight", "20 lb"]]},
{"id": "half-plate", "title": "Half Plate", "category": "Equipment", "keywords": "armor half plate medium ac 15 stealth disadvantage", "source": "SRD 5.1 · Equipment", "summary": "Shaped metal plates cover most of the body.", "tableUse": "It imposes disadvantage on Dexterity (Stealth) checks.", "referenceFacts": [["Type", "Medium armor"], ["Damage / AC", "15 + Dexterity modifier (max 2)"], ["Cost", "750 gp"], ["Weight", "40 lb"]]},
{"id": "ring-mail", "title": "Ring Mail", "category": "Equipment", "keywords": "armor ring mail heavy ac 14 stealth disadvantage", "source": "SRD 5.1 · Equipment", "summary": "Leather armor with heavy rings sewn into it.", "tableUse": "Heavy armor does not add Dexterity to AC and imposes Stealth disadvantage.", "referenceFacts": [["Type", "Heavy armor"], ["Damage / AC", "14"], ["Cost", "30 gp"], ["Weight", "40 lb"]]},
{"id": "chain-mail", "title": "Chain Mail", "category": "Equipment", "keywords": "armor chain mail heavy ac 16 strength 13 stealth", "source": "SRD 5.1 · Equipment", "summary": "Interlocking metal rings form a protective suit.", "tableUse": "It requires Strength 13 to avoid the speed reduction and imposes Stealth disadvantage.", "referenceFacts": [["Type", "Heavy armor"], ["Damage / AC", "16"], ["Cost", "75 gp"], ["Weight", "55 lb"]]},
{"id": "splint-armor", "title": "Splint Armor", "category": "Equipment", "keywords": "armor splint heavy ac 17 strength 15 stealth", "source": "SRD 5.1 · Equipment", "summary": "Vertical metal strips are riveted to a padded backing.", "tableUse": "It requires Strength 15 to avoid the speed reduction and imposes Stealth disadvantage.", "referenceFacts": [["Type", "Heavy armor"], ["Damage / AC", "17"], ["Cost", "200 gp"], ["Weight", "60 lb"]]},
{"id": "plate-armor", "title": "Plate Armor", "category": "Equipment", "keywords": "armor plate heavy ac 18 strength 15 stealth", "source": "SRD 5.1 · Equipment", "summary": "A full suit of fitted interlocking plates.", "tableUse": "It requires Strength 15 to avoid the speed reduction and imposes Stealth disadvantage.", "referenceFacts": [["Type", "Heavy armor"], ["Damage / AC", "18"], ["Cost", "1,500 gp"], ["Weight", "65 lb"]]},
{"id": "healers-kit", "title": "Healer’s Kit", "category": "Equipment", "keywords": "gear healing stabilize 10 uses action", "source": "SRD 5.1 · Equipment", "summary": "A kit of bandages and medical supplies used to stabilize the dying without a Wisdom (Medicine) check.", "tableUse": "Using one use takes an action; it stabilizes a creature at 0 hit points without restoring hit points.", "referenceFacts": [["Type", "Adventuring gear"], ["Damage / AC", "10 uses"], ["Cost", "5 gp"], ["Weight", "3 lb"]]},
{"id": "rope-hempen", "title": "Rope, Hempen (50 feet)", "category": "Equipment", "keywords": "gear rope hempen 50 feet ac 11 hp 2 dc 17", "source": "SRD 5.1 · Equipment", "summary": "A 50-foot length of sturdy hemp rope.", "tableUse": "The rules give rope AC 11 and 2 hit points; use the listed DC to break it with a Strength check.", "referenceFacts": [["Type", "Adventuring gear"], ["Damage / AC", "2 hit points; DC 17 Strength check to burst"], ["Cost", "1 gp"], ["Weight", "10 lb"]]},
{"id": "rope-silk", "title": "Rope, Silk (50 feet)", "category": "Equipment", "keywords": "gear rope silk 50 feet", "source": "SRD 5.1 · Equipment", "summary": "A lighter 50-foot length of silk rope.", "tableUse": "It uses the same basic rope durability rules as hempen rope, while weighing less.", "referenceFacts": [["Type", "Adventuring gear"], ["Damage / AC", "2 hit points; DC 17 Strength check to burst"], ["Cost", "10 gp"], ["Weight", "5 lb"]]},
{"id": "torch", "title": "Torch", "category": "Equipment", "keywords": "gear torch light fire duration 1 hour", "source": "SRD 5.1 · Equipment", "summary": "A burning torch illuminates nearby spaces and can be used as an improvised weapon.", "tableUse": "It burns for 1 hour and deals fire damage on a hit as specified by the equipment rules.", "referenceFacts": [["Type", "Adventuring gear"], ["Damage / AC", "Bright 20 ft; dim 20 ft more"], ["Cost", "1 cp"], ["Weight", "1 lb"]]},
{"id": "lantern-hooded", "title": "Lantern, Hooded", "category": "Equipment", "keywords": "gear lantern hooded light oil 6 hours", "source": "SRD 5.1 · Equipment", "summary": "A hooded lantern provides controllable illumination.", "tableUse": "It burns oil for 6 hours on a flask; lowering the hood reduces the light to dim light in a 5-foot radius.", "referenceFacts": [["Type", "Adventuring gear"], ["Damage / AC", "Bright 30 ft; dim 30 ft more"], ["Cost", "5 gp"], ["Weight", "2 lb"]]},
{"id": "oil-flask", "title": "Oil (flask)", "category": "Equipment", "keywords": "gear oil flask fire lamp lantern", "source": "SRD 5.1 · Equipment", "summary": "A flask of oil fuels a lamp or lantern and can be used to create a flammable hazard.", "tableUse": "When thrown, use the equipment rules for the oil surface and ignition; do not assume every creature automatically catches fire.", "referenceFacts": [["Type", "Adventuring gear"], ["Damage / AC", "Burns for 2 rounds when ignited"], ["Cost", "1 sp"], ["Weight", "1 lb"]]},
{"id": "rations", "title": "Rations (1 day)", "category": "Equipment", "keywords": "gear rations food daily", "source": "SRD 5.1 · Equipment", "summary": "Preserved travel food for one character for one day.", "tableUse": "Track daily food and water needs when using the campaign’s food and starvation rules.", "referenceFacts": [["Type", "Adventuring gear"], ["Damage / AC", "1 day of food"], ["Cost", "5 sp"], ["Weight", "2 lb"]]},
{"id": "waterskin", "title": "Waterskin", "category": "Equipment", "keywords": "gear waterskin water capacity 4 pints", "source": "SRD 5.1 · Equipment", "summary": "A portable container for carrying water.", "tableUse": "Track capacity and the party’s water needs during travel and exploration.", "referenceFacts": [["Type", "Adventuring gear"], ["Damage / AC", "Holds 4 pints"], ["Cost", "2 sp"], ["Weight", "5 lb (full)"]]},
{"id": "backpack", "title": "Backpack", "category": "Equipment", "keywords": "gear backpack storage capacity", "source": "SRD 5.1 · Equipment", "summary": "A standard pack for carrying adventuring equipment.", "tableUse": "Apply carrying capacity and object interaction rules where relevant; a pack is not an extradimensional container.", "referenceFacts": [["Type", "Adventuring gear"], ["Damage / AC", "Capacity 1 cubic foot / 30 pounds"], ["Cost", "2 gp"], ["Weight", "5 lb"]]},
{"id": "bedroll", "title": "Bedroll", "category": "Equipment", "keywords": "gear bedroll camping rest", "source": "SRD 5.1 · Equipment", "summary": "A portable roll of bedding for resting outdoors.", "tableUse": "A bedroll is equipment, not a guarantee of safe or comfortable rest conditions.", "referenceFacts": [["Type", "Adventuring gear"], ["Damage / AC", "—"], ["Cost", "1 gp"], ["Weight", "7 lb"]]},
{"id": "grappling-hook", "title": "Grappling Hook", "category": "Equipment", "keywords": "gear grappling hook climb rope", "source": "SRD 5.1 · Equipment", "summary": "A hooked climbing tool attached to a rope.", "tableUse": "The DM determines whether the hook catches securely; climbing still uses the relevant movement and ability rules.", "referenceFacts": [["Type", "Adventuring gear"], ["Damage / AC", "—"], ["Cost", "2 gp"], ["Weight", "4 lb"]]},
{"id": "manacles", "title": "Manacles", "category": "Equipment", "keywords": "gear manacles restraints escape break dc 20", "source": "SRD 5.1 · Equipment", "summary": "Metal restraints designed to bind a creature.", "tableUse": "A creature proficient with thieves’ tools can use them to pick the lock; the rules specify the relevant DCs.", "referenceFacts": [["Type", "Adventuring gear"], ["Damage / AC", "Escape DC 20; break DC 20"], ["Cost", "2 gp"], ["Weight", "6 lb"]]},
{"id": "spyglass", "title": "Spyglass", "category": "Equipment", "keywords": "gear spyglass optics vision", "source": "SRD 5.1 · Equipment", "summary": "A compact optical instrument for viewing distant objects.", "tableUse": "It magnifies visual details but does not change the actual range of spells, attacks, or senses.", "referenceFacts": [["Type", "Adventuring gear"], ["Damage / AC", "Magnifies objects to twice their size"], ["Cost", "1,000 gp"], ["Weight", "1 lb"]]},
{"id": "thieves-tools", "title": "Thieves’ Tools", "category": "Equipment", "keywords": "tool thieves tools lock trap proficiency", "source": "SRD 5.1 · Equipment", "summary": "A set of tools for picking locks and disabling traps.", "tableUse": "Proficiency may apply to checks made with these tools; the DM determines the relevant ability and DC.", "referenceFacts": [["Type", "Tool"], ["Damage / AC", "—"], ["Cost", "25 gp"], ["Weight", "1 lb"]]},
{"id": "herbalism-kit", "title": "Herbalism Kit", "category": "Equipment", "keywords": "tool herbalism kit herbs medicine", "source": "SRD 5.1 · Equipment", "summary": "Tools for identifying and applying herbs.", "tableUse": "Proficiency can apply to checks involving herbs and can support crafting antitoxin or potions of healing when the campaign uses the relevant downtime rules.", "referenceFacts": [["Type", "Tool"], ["Damage / AC", "—"], ["Cost", "5 gp"], ["Weight", "3 lb"]]},
  // Phase 3.6 Bestiary: concise creature reference data based on SRD 5.1 (CC BY 4.0).
  {id:"goblin",title:"Goblin",category:"Creatures",keywords:"goblin humanoid 1/4 forest hills underground nimble escape: can take disengage or hide as a bonus action. scimitar: +4 to hit, 1d6+2 slashing. shortbow: +4 to hit, 1d6+2 piercing.",source:"SRD 5.1 · Monsters (CC BY 4.0)",summary:"Goblin is a humanoid creature rated challenge 1/4. It has AC 15, 7 hit points, and a speed of 30 ft.. Use its listed traits and attacks to run it in an encounter.",tableUse:"Actions and traits: Nimble Escape: can take Disengage or Hide as a bonus action. Attack profile: Scimitar: +4 to hit, 1d6+2 slashing. Shortbow: +4 to hit, 1d6+2 piercing.",creatureType:"Humanoid",challengeRating:"1/4",environment:"Forest, hills, underground",referenceFacts:[["Creature type", "Humanoid"], ["Challenge rating", "1/4"], ["Armor Class", "15"], ["Hit Points", "7"], ["Speed", "30 ft."], ["Ability scores (STR DEX CON INT WIS CHA)", "8 / 14 / 10 / 10 / 8 / 8"], ["Senses / defenses", "Darkvision 60 ft.; passive Perception 9"], ["Environment", "Forest, hills, underground"]]},
  {id:"orc",title:"Orc",category:"Creatures",keywords:"orc humanoid 1/2 arctic hills mountains forests aggressive: can move up to its speed toward a hostile creature it can see as a bonus action. greataxe: +5 to hit, 1d12+3 slashing. javelin: +5 to hit, 1d6+3 piercing.",source:"SRD 5.1 · Monsters (CC BY 4.0)",summary:"Orc is a humanoid creature rated challenge 1/2. It has AC 13, 15 hit points, and a speed of 30 ft.. Use its listed traits and attacks to run it in an encounter.",tableUse:"Actions and traits: Aggressive: can move up to its speed toward a hostile creature it can see as a bonus action. Attack profile: Greataxe: +5 to hit, 1d12+3 slashing. Javelin: +5 to hit, 1d6+3 piercing.",creatureType:"Humanoid",challengeRating:"1/2",environment:"Arctic, hills, mountains, forests",referenceFacts:[["Creature type", "Humanoid"], ["Challenge rating", "1/2"], ["Armor Class", "13"], ["Hit Points", "15"], ["Speed", "30 ft."], ["Ability scores (STR DEX CON INT WIS CHA)", "16 / 12 / 16 / 7 / 11 / 10"], ["Senses / defenses", "Darkvision 60 ft.; passive Perception 10"], ["Environment", "Arctic, hills, mountains, forests"]]},
  {id:"kobold",title:"Kobold",category:"Creatures",keywords:"kobold humanoid 1/8 coastal forest hills underground pack tactics: advantage on an attack roll when an ally is within 5 ft. of the target. sunlight sensitivity. dagger: +4 to hit, 1d4+2 piercing. sling: +4 to hit, 1d4+2 bludgeoning.",source:"SRD 5.1 · Monsters (CC BY 4.0)",summary:"Kobold is a humanoid creature rated challenge 1/8. It has AC 12, 5 hit points, and a speed of 30 ft.. Use its listed traits and attacks to run it in an encounter.",tableUse:"Actions and traits: Pack Tactics: advantage on an attack roll when an ally is within 5 ft. of the target. Sunlight Sensitivity. Attack profile: Dagger: +4 to hit, 1d4+2 piercing. Sling: +4 to hit, 1d4+2 bludgeoning.",creatureType:"Humanoid",challengeRating:"1/8",environment:"Coastal, forest, hills, underground",referenceFacts:[["Creature type", "Humanoid"], ["Challenge rating", "1/8"], ["Armor Class", "12"], ["Hit Points", "5"], ["Speed", "30 ft."], ["Ability scores (STR DEX CON INT WIS CHA)", "7 / 15 / 9 / 8 / 7 / 8"], ["Senses / defenses", "Darkvision 60 ft.; passive Perception 8"], ["Environment", "Coastal, forest, hills, underground"]]},
  {id:"skeleton",title:"Skeleton",category:"Creatures",keywords:"skeleton undead 1/4 desert dungeon ruins underground undead nature; does not require air, food, drink, or sleep. shortsword: +4 to hit, 1d6+2 piercing. shortbow: +4 to hit, 1d6+2 piercing.",source:"SRD 5.1 · Monsters (CC BY 4.0)",summary:"Skeleton is a undead creature rated challenge 1/4. It has AC 13, 13 hit points, and a speed of 30 ft.. Use its listed traits and attacks to run it in an encounter.",tableUse:"Actions and traits: Undead nature; does not require air, food, drink, or sleep. Attack profile: Shortsword: +4 to hit, 1d6+2 piercing. Shortbow: +4 to hit, 1d6+2 piercing.",creatureType:"Undead",challengeRating:"1/4",environment:"Desert, dungeon, ruins, underground",referenceFacts:[["Creature type", "Undead"], ["Challenge rating", "1/4"], ["Armor Class", "13"], ["Hit Points", "13"], ["Speed", "30 ft."], ["Ability scores (STR DEX CON INT WIS CHA)", "10 / 14 / 15 / 6 / 8 / 5"], ["Senses / defenses", "Vulnerable to bludgeoning; immune to poison and exhaustion; darkvision 60 ft."], ["Environment", "Desert, dungeon, ruins, underground"]]},
  {id:"zombie",title:"Zombie",category:"Creatures",keywords:"zombie undead 1/4 swamp ruins underground undead fortitude: may make a constitution save to drop to 1 hp instead of 0, unless damage is radiant or a critical hit. slam: +3 to hit, 1d6+1 bludgeoning.",source:"SRD 5.1 · Monsters (CC BY 4.0)",summary:"Zombie is a undead creature rated challenge 1/4. It has AC 8, 22 hit points, and a speed of 20 ft.. Use its listed traits and attacks to run it in an encounter.",tableUse:"Actions and traits: Undead Fortitude: may make a Constitution save to drop to 1 HP instead of 0, unless damage is radiant or a critical hit. Attack profile: Slam: +3 to hit, 1d6+1 bludgeoning.",creatureType:"Undead",challengeRating:"1/4",environment:"Swamp, ruins, underground",referenceFacts:[["Creature type", "Undead"], ["Challenge rating", "1/4"], ["Armor Class", "8"], ["Hit Points", "22"], ["Speed", "20 ft."], ["Ability scores (STR DEX CON INT WIS CHA)", "13 / 6 / 16 / 3 / 6 / 5"], ["Senses / defenses", "Wisdom save proficiency; darkvision 60 ft.; immune to poison"], ["Environment", "Swamp, ruins, underground"]]},
  {id:"wolf",title:"Wolf",category:"Creatures",keywords:"wolf beast 1/4 forest hills mountains pack tactics: advantage on attacks when an ally is within 5 ft. of the target; bite can knock a target prone (dc 11 strength save). bite: +4 to hit, 2d4+2 piercing.",source:"SRD 5.1 · Monsters (CC BY 4.0)",summary:"Wolf is a beast creature rated challenge 1/4. It has AC 13, 11 hit points, and a speed of 40 ft.. Use its listed traits and attacks to run it in an encounter.",tableUse:"Actions and traits: Pack Tactics: advantage on attacks when an ally is within 5 ft. of the target; bite can knock a target prone (DC 11 Strength save). Attack profile: Bite: +4 to hit, 2d4+2 piercing.",creatureType:"Beast",challengeRating:"1/4",environment:"Forest, hills, mountains",referenceFacts:[["Creature type", "Beast"], ["Challenge rating", "1/4"], ["Armor Class", "13"], ["Hit Points", "11"], ["Speed", "40 ft."], ["Ability scores (STR DEX CON INT WIS CHA)", "12 / 15 / 12 / 3 / 12 / 6"], ["Senses / defenses", "Keen hearing and smell; passive Perception 13"], ["Environment", "Forest, hills, mountains"]]},
  {id:"giant-rat",title:"Giant Rat",category:"Creatures",keywords:"giant rat beast 1/8 urban sewer dungeon pack tactics: advantage on attacks when an ally is within 5 ft. of the target. bite: +4 to hit, 1d4+2 piercing.",source:"SRD 5.1 · Monsters (CC BY 4.0)",summary:"Giant Rat is a beast creature rated challenge 1/8. It has AC 12, 7 hit points, and a speed of 30 ft., climb 30 ft.. Use its listed traits and attacks to run it in an encounter.",tableUse:"Actions and traits: Pack Tactics: advantage on attacks when an ally is within 5 ft. of the target. Attack profile: Bite: +4 to hit, 1d4+2 piercing.",creatureType:"Beast",challengeRating:"1/8",environment:"Urban, sewer, dungeon",referenceFacts:[["Creature type", "Beast"], ["Challenge rating", "1/8"], ["Armor Class", "12"], ["Hit Points", "7"], ["Speed", "30 ft., climb 30 ft."], ["Ability scores (STR DEX CON INT WIS CHA)", "7 / 15 / 11 / 2 / 10 / 4"], ["Senses / defenses", "Keen smell; darkvision 60 ft.; passive Perception 10"], ["Environment", "Urban, sewer, dungeon"]]},
  {id:"giant-spider",title:"Giant Spider",category:"Creatures",keywords:"giant spider beast 1 forest cave dungeon spider climb; web walker. web attack restrains on a hit (escape dc 12). bite: +5 to hit, 1d8+3 piercing plus 2d8 poison (dc 11 constitution save, half poison on success).",source:"SRD 5.1 · Monsters (CC BY 4.0)",summary:"Giant Spider is a beast creature rated challenge 1. It has AC 14, 26 hit points, and a speed of 30 ft., climb 30 ft.. Use its listed traits and attacks to run it in an encounter.",tableUse:"Actions and traits: Spider Climb; Web Walker. Web attack restrains on a hit (escape DC 12). Attack profile: Bite: +5 to hit, 1d8+3 piercing plus 2d8 poison (DC 11 Constitution save, half poison on success).",creatureType:"Beast",challengeRating:"1",environment:"Forest, cave, dungeon",referenceFacts:[["Creature type", "Beast"], ["Challenge rating", "1"], ["Armor Class", "14"], ["Hit Points", "26"], ["Speed", "30 ft., climb 30 ft."], ["Ability scores (STR DEX CON INT WIS CHA)", "14 / 16 / 12 / 2 / 11 / 4"], ["Senses / defenses", "Blindsight 10 ft.; darkvision 60 ft.; web sense; passive Perception 10"], ["Environment", "Forest, cave, dungeon"]]},
  {id:"bandit",title:"Bandit",category:"Creatures",keywords:"bandit humanoid 1/8 urban road coast hills ordinary humanoid raider; often relies on numbers, ambushes, and ranged support. scimitar: +3 to hit, 1d6+1 slashing. light crossbow: +3 to hit, 1d8+1 piercing.",source:"SRD 5.1 · Monsters (CC BY 4.0)",summary:"Bandit is a humanoid creature rated challenge 1/8. It has AC 12, 11 hit points, and a speed of 30 ft.. Use its listed traits and attacks to run it in an encounter.",tableUse:"Actions and traits: Ordinary humanoid raider; often relies on numbers, ambushes, and ranged support. Attack profile: Scimitar: +3 to hit, 1d6+1 slashing. Light crossbow: +3 to hit, 1d8+1 piercing.",creatureType:"Humanoid",challengeRating:"1/8",environment:"Urban, road, coast, hills",referenceFacts:[["Creature type", "Humanoid"], ["Challenge rating", "1/8"], ["Armor Class", "12"], ["Hit Points", "11"], ["Speed", "30 ft."], ["Ability scores (STR DEX CON INT WIS CHA)", "11 / 12 / 12 / 10 / 10 / 10"], ["Senses / defenses", "Passive Perception 10"], ["Environment", "Urban, road, coast, hills"]]},
  {id:"cultist",title:"Cultist",category:"Creatures",keywords:"cultist humanoid 1/8 urban ruins any inhabited region dark devotion: advantage on saves against being charmed or frightened. scimitar: +3 to hit, 1d6+1 slashing.",source:"SRD 5.1 · Monsters (CC BY 4.0)",summary:"Cultist is a humanoid creature rated challenge 1/8. It has AC 12, 9 hit points, and a speed of 30 ft.. Use its listed traits and attacks to run it in an encounter.",tableUse:"Actions and traits: Dark Devotion: advantage on saves against being charmed or frightened. Attack profile: Scimitar: +3 to hit, 1d6+1 slashing.",creatureType:"Humanoid",challengeRating:"1/8",environment:"Urban, ruins, any inhabited region",referenceFacts:[["Creature type", "Humanoid"], ["Challenge rating", "1/8"], ["Armor Class", "12"], ["Hit Points", "9"], ["Speed", "30 ft."], ["Ability scores (STR DEX CON INT WIS CHA)", "11 / 12 / 10 / 10 / 11 / 10"], ["Senses / defenses", "Passive Perception 10"], ["Environment", "Urban, ruins, any inhabited region"]]},
  {id:"acolyte",title:"Acolyte",category:"Creatures",keywords:"acolyte humanoid 1/4 temple urban settlement spellcasting: sacred flame and light; 1st-level slots for bless and cure wounds. club: +2 to hit, 1d4 bludgeoning.",source:"SRD 5.1 · Monsters (CC BY 4.0)",summary:"Acolyte is a humanoid creature rated challenge 1/4. It has AC 10, 9 hit points, and a speed of 30 ft.. Use its listed traits and attacks to run it in an encounter.",tableUse:"Actions and traits: Spellcasting: sacred flame and light; 1st-level slots for bless and cure wounds. Attack profile: Club: +2 to hit, 1d4 bludgeoning.",creatureType:"Humanoid",challengeRating:"1/4",environment:"Temple, urban, settlement",referenceFacts:[["Creature type", "Humanoid"], ["Challenge rating", "1/4"], ["Armor Class", "10"], ["Hit Points", "9"], ["Speed", "30 ft."], ["Ability scores (STR DEX CON INT WIS CHA)", "10 / 10 / 10 / 10 / 14 / 11"], ["Senses / defenses", "Passive Perception 12"], ["Environment", "Temple, urban, settlement"]]},
  {id:"hobgoblin",title:"Hobgoblin",category:"Creatures",keywords:"hobgoblin humanoid 1/2 hills plains fortress underground martial advantage: once per turn, extra 2d6 damage when an ally is within 5 ft. of the target. longsword: +3 to hit, 1d8+1 slashing (1d10+1 versatile). longbow: +3 to hit, 1d8+1 piercing.",source:"SRD 5.1 · Monsters (CC BY 4.0)",summary:"Hobgoblin is a humanoid creature rated challenge 1/2. It has AC 18, 11 hit points, and a speed of 30 ft.. Use its listed traits and attacks to run it in an encounter.",tableUse:"Actions and traits: Martial Advantage: once per turn, extra 2d6 damage when an ally is within 5 ft. of the target. Attack profile: Longsword: +3 to hit, 1d8+1 slashing (1d10+1 versatile). Longbow: +3 to hit, 1d8+1 piercing.",creatureType:"Humanoid",challengeRating:"1/2",environment:"Hills, plains, fortress, underground",referenceFacts:[["Creature type", "Humanoid"], ["Challenge rating", "1/2"], ["Armor Class", "18"], ["Hit Points", "11"], ["Speed", "30 ft."], ["Ability scores (STR DEX CON INT WIS CHA)", "13 / 12 / 12 / 10 / 10 / 9"], ["Senses / defenses", "Darkvision 60 ft.; passive Perception 10"], ["Environment", "Hills, plains, fortress, underground"]]},
  {id:"bugbear",title:"Bugbear",category:"Creatures",keywords:"bugbear humanoid 1 forest hills underground brute: melee weapon deals one extra die of damage. surprise attack: extra 2d6 damage against a surprised creature. morningstar: +4 to hit, 2d8+2 piercing. javelin: +4 to hit, 2d6+2 piercing.",source:"SRD 5.1 · Monsters (CC BY 4.0)",summary:"Bugbear is a humanoid creature rated challenge 1. It has AC 16, 27 hit points, and a speed of 30 ft.. Use its listed traits and attacks to run it in an encounter.",tableUse:"Actions and traits: Brute: melee weapon deals one extra die of damage. Surprise Attack: extra 2d6 damage against a surprised creature. Attack profile: Morningstar: +4 to hit, 2d8+2 piercing. Javelin: +4 to hit, 2d6+2 piercing.",creatureType:"Humanoid",challengeRating:"1",environment:"Forest, hills, underground",referenceFacts:[["Creature type", "Humanoid"], ["Challenge rating", "1"], ["Armor Class", "16"], ["Hit Points", "27"], ["Speed", "30 ft."], ["Ability scores (STR DEX CON INT WIS CHA)", "15 / 14 / 13 / 8 / 11 / 9"], ["Senses / defenses", "Darkvision 60 ft.; stealth proficiency; passive Perception 10"], ["Environment", "Forest, hills, underground"]]},
  {id:"ogre",title:"Ogre",category:"Creatures",keywords:"ogre giant 2 hills mountains cave large brute with poor defenses but substantial reach and strength. greatclub: +6 to hit, 2d8+4 bludgeoning. javelin: +6 to hit, 2d6+4 piercing.",source:"SRD 5.1 · Monsters (CC BY 4.0)",summary:"Ogre is a giant creature rated challenge 2. It has AC 11, 59 hit points, and a speed of 40 ft.. Use its listed traits and attacks to run it in an encounter.",tableUse:"Actions and traits: Large brute with poor defenses but substantial reach and strength. Attack profile: Greatclub: +6 to hit, 2d8+4 bludgeoning. Javelin: +6 to hit, 2d6+4 piercing.",creatureType:"Giant",challengeRating:"2",environment:"Hills, mountains, cave",referenceFacts:[["Creature type", "Giant"], ["Challenge rating", "2"], ["Armor Class", "11"], ["Hit Points", "59"], ["Speed", "40 ft."], ["Ability scores (STR DEX CON INT WIS CHA)", "19 / 8 / 16 / 5 / 7 / 7"], ["Senses / defenses", "Darkvision 60 ft.; passive Perception 8"], ["Environment", "Hills, mountains, cave"]]},
  {id:"owlbear",title:"Owlbear",category:"Creatures",keywords:"owlbear monstrosity 3 forest multiattack: one beak and one claw attack. beak: +7 to hit, 1d10+5 piercing. claws: +7 to hit, 2d8+5 slashing.",source:"SRD 5.1 · Monsters (CC BY 4.0)",summary:"Owlbear is a monstrosity creature rated challenge 3. It has AC 13, 59 hit points, and a speed of 40 ft.. Use its listed traits and attacks to run it in an encounter.",tableUse:"Actions and traits: Multiattack: one beak and one claw attack. Attack profile: Beak: +7 to hit, 1d10+5 piercing. Claws: +7 to hit, 2d8+5 slashing.",creatureType:"Monstrosity",challengeRating:"3",environment:"Forest",referenceFacts:[["Creature type", "Monstrosity"], ["Challenge rating", "3"], ["Armor Class", "13"], ["Hit Points", "59"], ["Speed", "40 ft."], ["Ability scores (STR DEX CON INT WIS CHA)", "20 / 12 / 17 / 3 / 12 / 7"], ["Senses / defenses", "Keen sight and smell; passive Perception 13"], ["Environment", "Forest"]]},
  {id:"mimic",title:"Mimic",category:"Creatures",keywords:"mimic monstrosity 2 dungeon ruins shapechanger; adhesive: creatures touching it can become stuck. false appearance while motionless. pseudopod: +5 to hit, 1d8+3 bludgeoning plus 1d8 acid. bite: +5 to hit, 1d8+3 piercing plus 1d8 acid.",source:"SRD 5.1 · Monsters (CC BY 4.0)",summary:"Mimic is a monstrosity creature rated challenge 2. It has AC 12, 58 hit points, and a speed of 15 ft.. Use its listed traits and attacks to run it in an encounter.",tableUse:"Actions and traits: Shapechanger; Adhesive: creatures touching it can become stuck. False Appearance while motionless. Attack profile: Pseudopod: +5 to hit, 1d8+3 bludgeoning plus 1d8 acid. Bite: +5 to hit, 1d8+3 piercing plus 1d8 acid.",creatureType:"Monstrosity",challengeRating:"2",environment:"Dungeon, ruins",referenceFacts:[["Creature type", "Monstrosity"], ["Challenge rating", "2"], ["Armor Class", "12"], ["Hit Points", "58"], ["Speed", "15 ft."], ["Ability scores (STR DEX CON INT WIS CHA)", "17 / 12 / 15 / 5 / 13 / 8"], ["Senses / defenses", "Darkvision 60 ft.; passive Perception 11"], ["Environment", "Dungeon, ruins"]]},
  {id:"gelatinous-cube",title:"Gelatinous Cube",category:"Creatures",keywords:"gelatinous cube ooze 2 dungeon underground transparent: difficult to see while motionless. engulf can restrain and deal acid damage (dc 12 dexterity save). pseudopod: +4 to hit, 3d6 acid. engulf: 3d6 acid at start of turn while engulfed.",source:"SRD 5.1 · Monsters (CC BY 4.0)",summary:"Gelatinous Cube is a ooze creature rated challenge 2. It has AC 6, 84 hit points, and a speed of 15 ft.. Use its listed traits and attacks to run it in an encounter.",tableUse:"Actions and traits: Transparent: difficult to see while motionless. Engulf can restrain and deal acid damage (DC 12 Dexterity save). Attack profile: Pseudopod: +4 to hit, 3d6 acid. Engulf: 3d6 acid at start of turn while engulfed.",creatureType:"Ooze",challengeRating:"2",environment:"Dungeon, underground",referenceFacts:[["Creature type", "Ooze"], ["Challenge rating", "2"], ["Armor Class", "6"], ["Hit Points", "84"], ["Speed", "15 ft."], ["Ability scores (STR DEX CON INT WIS CHA)", "14 / 3 / 20 / 1 / 6 / 1"], ["Senses / defenses", "Blindsight 60 ft.; immune to blinded, charmed, deafened, exhaustion, frightened, prone"], ["Environment", "Dungeon, underground"]]},
  {id:"basilisk",title:"Basilisk",category:"Creatures",keywords:"basilisk monstrosity 3 desert underground ruins petrifying gaze: target that meets its gaze may be restrained and begin petrifying (dc 12 constitution save). bite: +5 to hit, 2d6+3 piercing plus 1d6 poison.",source:"SRD 5.1 · Monsters (CC BY 4.0)",summary:"Basilisk is a monstrosity creature rated challenge 3. It has AC 15, 52 hit points, and a speed of 20 ft.. Use its listed traits and attacks to run it in an encounter.",tableUse:"Actions and traits: Petrifying Gaze: target that meets its gaze may be restrained and begin petrifying (DC 12 Constitution save). Attack profile: Bite: +5 to hit, 2d6+3 piercing plus 1d6 poison.",creatureType:"Monstrosity",challengeRating:"3",environment:"Desert, underground, ruins",referenceFacts:[["Creature type", "Monstrosity"], ["Challenge rating", "3"], ["Armor Class", "15"], ["Hit Points", "52"], ["Speed", "20 ft."], ["Ability scores (STR DEX CON INT WIS CHA)", "16 / 8 / 15 / 2 / 8 / 7"], ["Senses / defenses", "Darkvision 60 ft.; passive Perception 9"], ["Environment", "Desert, underground, ruins"]]},
  {id:"displacer-beast",title:"Displacer Beast",category:"Creatures",keywords:"displacer beast monstrosity 3 forest hills displacement: attack rolls against it have disadvantage while its illusion is active; suppressed after a hit until its next turn. tentacles: +6 to hit, 2d6+4 piercing plus 1d6 piercing. multiattack: two tentacles.",source:"SRD 5.1 · Monsters (CC BY 4.0)",summary:"Displacer Beast is a monstrosity creature rated challenge 3. It has AC 13, 85 hit points, and a speed of 40 ft.. Use its listed traits and attacks to run it in an encounter.",tableUse:"Actions and traits: Displacement: attack rolls against it have disadvantage while its illusion is active; suppressed after a hit until its next turn. Attack profile: Tentacles: +6 to hit, 2d6+4 piercing plus 1d6 piercing. Multiattack: two tentacles.",creatureType:"Monstrosity",challengeRating:"3",environment:"Forest, hills",referenceFacts:[["Creature type", "Monstrosity"], ["Challenge rating", "3"], ["Armor Class", "13"], ["Hit Points", "85"], ["Speed", "40 ft."], ["Ability scores (STR DEX CON INT WIS CHA)", "18 / 15 / 16 / 6 / 12 / 8"], ["Senses / defenses", "Darkvision 60 ft.; passive Perception 11"], ["Environment", "Forest, hills"]]},
  {id:"dryad",title:"Dryad",category:"Creatures",keywords:"dryad fey 1 forest innate spellcasting; fey charm can charm a humanoid (dc 14 wisdom save); tree stride between trees. club: +2 to hit, 1d4 bludgeoning (2d4 while magically enhanced).",source:"SRD 5.1 · Monsters (CC BY 4.0)",summary:"Dryad is a fey creature rated challenge 1. It has AC 11, 22 hit points, and a speed of 30 ft.. Use its listed traits and attacks to run it in an encounter.",tableUse:"Actions and traits: Innate spellcasting; Fey Charm can charm a humanoid (DC 14 Wisdom save); Tree Stride between trees. Attack profile: Club: +2 to hit, 1d4 bludgeoning (2d4 while magically enhanced).",creatureType:"Fey",challengeRating:"1",environment:"Forest",referenceFacts:[["Creature type", "Fey"], ["Challenge rating", "1"], ["Armor Class", "11"], ["Hit Points", "22"], ["Speed", "30 ft."], ["Ability scores (STR DEX CON INT WIS CHA)", "10 / 12 / 11 / 14 / 15 / 18"], ["Senses / defenses", "Darkvision 60 ft.; passive Perception 12"], ["Environment", "Forest"]]},
  {id:"pegasus",title:"Pegasus",category:"Creatures",keywords:"pegasus celestial 2 grassland hills mountains a swift, intelligent winged mount; understands celestial, common, and elvish but cannot speak. hooves: +6 to hit, 2d6+4 bludgeoning.",source:"SRD 5.1 · Monsters (CC BY 4.0)",summary:"Pegasus is a celestial creature rated challenge 2. It has AC 12, 59 hit points, and a speed of 60 ft., fly 90 ft.. Use its listed traits and attacks to run it in an encounter.",tableUse:"Actions and traits: A swift, intelligent winged mount; understands Celestial, Common, and Elvish but cannot speak. Attack profile: Hooves: +6 to hit, 2d6+4 bludgeoning.",creatureType:"Celestial",challengeRating:"2",environment:"Grassland, hills, mountains",referenceFacts:[["Creature type", "Celestial"], ["Challenge rating", "2"], ["Armor Class", "12"], ["Hit Points", "59"], ["Speed", "60 ft., fly 90 ft."], ["Ability scores (STR DEX CON INT WIS CHA)", "18 / 15 / 16 / 10 / 15 / 13"], ["Senses / defenses", "Passive Perception 13"], ["Environment", "Grassland, hills, mountains"]]},
  {id:"giant-eagle",title:"Giant Eagle",category:"Creatures",keywords:"giant eagle beast 1 mountains highlands understands common and auran but cannot speak; capable aerial hunter. multiattack: beak +5 (1d6+3 piercing) and talons +5 (2d6+3 slashing).",source:"SRD 5.1 · Monsters (CC BY 4.0)",summary:"Giant Eagle is a beast creature rated challenge 1. It has AC 13, 26 hit points, and a speed of 10 ft., fly 80 ft.. Use its listed traits and attacks to run it in an encounter.",tableUse:"Actions and traits: Understands Common and Auran but cannot speak; capable aerial hunter. Attack profile: Multiattack: beak +5 (1d6+3 piercing) and talons +5 (2d6+3 slashing).",creatureType:"Beast",challengeRating:"1",environment:"Mountains, highlands",referenceFacts:[["Creature type", "Beast"], ["Challenge rating", "1"], ["Armor Class", "13"], ["Hit Points", "26"], ["Speed", "10 ft., fly 80 ft."], ["Ability scores (STR DEX CON INT WIS CHA)", "16 / 17 / 13 / 8 / 14 / 10"], ["Senses / defenses", "Keen sight; passive Perception 15"], ["Environment", "Mountains, highlands"]]},
  {id:"giant-crocodile",title:"Giant Crocodile",category:"Creatures",keywords:"giant crocodile beast 5 swamp river coast hold breath; bite can grapple and restrain a target (escape dc 16). bite: +8 to hit, 3d10+5 piercing. tail: +8 to hit, 2d8+5 bludgeoning.",source:"SRD 5.1 · Monsters (CC BY 4.0)",summary:"Giant Crocodile is a beast creature rated challenge 5. It has AC 14, 85 hit points, and a speed of 30 ft., swim 50 ft.. Use its listed traits and attacks to run it in an encounter.",tableUse:"Actions and traits: Hold Breath; bite can grapple and restrain a target (escape DC 16). Attack profile: Bite: +8 to hit, 3d10+5 piercing. Tail: +8 to hit, 2d8+5 bludgeoning.",creatureType:"Beast",challengeRating:"5",environment:"Swamp, river, coast",referenceFacts:[["Creature type", "Beast"], ["Challenge rating", "5"], ["Armor Class", "14"], ["Hit Points", "85"], ["Speed", "30 ft., swim 50 ft."], ["Ability scores (STR DEX CON INT WIS CHA)", "21 / 9 / 17 / 2 / 10 / 7"], ["Senses / defenses", "Passive Perception 10"], ["Environment", "Swamp, river, coast"]]},
  {id:"fire-elemental",title:"Fire Elemental",category:"Creatures",keywords:"fire elemental elemental 5 volcanic elemental plane ruins fire form: can enter a hostile creature’s space; ignites flammable objects. illumination. touch: +6 to hit, 2d6+3 fire; target may ignite.",source:"SRD 5.1 · Monsters (CC BY 4.0)",summary:"Fire Elemental is a elemental creature rated challenge 5. It has AC 13, 102 hit points, and a speed of 50 ft.. Use its listed traits and attacks to run it in an encounter.",tableUse:"Actions and traits: Fire Form: can enter a hostile creature’s space; ignites flammable objects. Illumination. Attack profile: Touch: +6 to hit, 2d6+3 fire; target may ignite.",creatureType:"Elemental",challengeRating:"5",environment:"Volcanic, elemental plane, ruins",referenceFacts:[["Creature type", "Elemental"], ["Challenge rating", "5"], ["Armor Class", "13"], ["Hit Points", "102"], ["Speed", "50 ft."], ["Ability scores (STR DEX CON INT WIS CHA)", "10 / 17 / 16 / 6 / 10 / 7"], ["Senses / defenses", "Darkvision 60 ft.; fire immunity; cold vulnerability; immune to poison and exhaustion"], ["Environment", "Volcanic, elemental plane, ruins"]]},
  {id:"air-elemental",title:"Air Elemental",category:"Creatures",keywords:"air elemental elemental 5 mountains open sky elemental plane air form; whirlwind can batter and carry creatures (dc 13 strength save). slam: +8 to hit, 2d8+5 bludgeoning. multiattack: two slams.",source:"SRD 5.1 · Monsters (CC BY 4.0)",summary:"Air Elemental is a elemental creature rated challenge 5. It has AC 15, 90 hit points, and a speed of 0 ft., fly 90 ft. (hover). Use its listed traits and attacks to run it in an encounter.",tableUse:"Actions and traits: Air Form; whirlwind can batter and carry creatures (DC 13 Strength save). Attack profile: Slam: +8 to hit, 2d8+5 bludgeoning. Multiattack: two slams.",creatureType:"Elemental",challengeRating:"5",environment:"Mountains, open sky, elemental plane",referenceFacts:[["Creature type", "Elemental"], ["Challenge rating", "5"], ["Armor Class", "15"], ["Hit Points", "90"], ["Speed", "0 ft., fly 90 ft. (hover)"], ["Ability scores (STR DEX CON INT WIS CHA)", "14 / 20 / 14 / 6 / 10 / 6"], ["Senses / defenses", "Darkvision 60 ft.; immune to poison, exhaustion, grappled, restrained, prone, unconscious"], ["Environment", "Mountains, open sky, elemental plane"]]},
  {id:"troll",title:"Troll",category:"Creatures",keywords:"troll giant 5 swamp hills mountains regeneration: regains 10 hp at start of turn unless affected by fire or acid; severed parts can act under specified conditions. multiattack: bite +7 (1d6+4) and two claws +7 (2d6+4 each).",source:"SRD 5.1 · Monsters (CC BY 4.0)",summary:"Troll is a giant creature rated challenge 5. It has AC 15, 84 hit points, and a speed of 30 ft.. Use its listed traits and attacks to run it in an encounter.",tableUse:"Actions and traits: Regeneration: regains 10 HP at start of turn unless affected by fire or acid; severed parts can act under specified conditions. Attack profile: Multiattack: bite +7 (1d6+4) and two claws +7 (2d6+4 each).",creatureType:"Giant",challengeRating:"5",environment:"Swamp, hills, mountains",referenceFacts:[["Creature type", "Giant"], ["Challenge rating", "5"], ["Armor Class", "15"], ["Hit Points", "84"], ["Speed", "30 ft."], ["Ability scores (STR DEX CON INT WIS CHA)", "18 / 13 / 20 / 7 / 9 / 7"], ["Senses / defenses", "Darkvision 60 ft.; passive Perception 11"], ["Environment", "Swamp, hills, mountains"]]},
  {id:"veteran",title:"Veteran",category:"Creatures",keywords:"veteran humanoid 3 any settled region fortress road disciplined combatant with multiattack and broad weapon training. multiattack: two longsword attacks (+5, 1d8+3 slashing) or two heavy crossbow attacks (+3, 1d10+1 piercing).",source:"SRD 5.1 · Monsters (CC BY 4.0)",summary:"Veteran is a humanoid creature rated challenge 3. It has AC 17, 58 hit points, and a speed of 30 ft.. Use its listed traits and attacks to run it in an encounter.",tableUse:"Actions and traits: Disciplined combatant with multiattack and broad weapon training. Attack profile: Multiattack: two longsword attacks (+5, 1d8+3 slashing) or two heavy crossbow attacks (+3, 1d10+1 piercing).",creatureType:"Humanoid",challengeRating:"3",environment:"Any settled region, fortress, road",referenceFacts:[["Creature type", "Humanoid"], ["Challenge rating", "3"], ["Armor Class", "17"], ["Hit Points", "58"], ["Speed", "30 ft."], ["Ability scores (STR DEX CON INT WIS CHA)", "16 / 13 / 14 / 10 / 11 / 10"], ["Senses / defenses", "Passive Perception 12"], ["Environment", "Any settled region, fortress, road"]]},
  {id:"knight",title:"Knight",category:"Creatures",keywords:"knight humanoid 3 castle city road brave: advantage on saves against being frightened. leadership can bolster allies. greatsword: +5 to hit, 2d6+3 slashing. heavy crossbow: +2 to hit, 1d10 piercing.",source:"SRD 5.1 · Monsters (CC BY 4.0)",summary:"Knight is a humanoid creature rated challenge 3. It has AC 18, 52 hit points, and a speed of 30 ft.. Use its listed traits and attacks to run it in an encounter.",tableUse:"Actions and traits: Brave: advantage on saves against being frightened. Leadership can bolster allies. Attack profile: Greatsword: +5 to hit, 2d6+3 slashing. Heavy crossbow: +2 to hit, 1d10 piercing.",creatureType:"Humanoid",challengeRating:"3",environment:"Castle, city, road",referenceFacts:[["Creature type", "Humanoid"], ["Challenge rating", "3"], ["Armor Class", "18"], ["Hit Points", "52"], ["Speed", "30 ft."], ["Ability scores (STR DEX CON INT WIS CHA)", "16 / 11 / 14 / 11 / 11 / 15"], ["Senses / defenses", "Saving throws Wisdom +2, Constitution +4; passive Perception 10"], ["Environment", "Castle, city, road"]]},
  {id:"werewolf",title:"Werewolf",category:"Creatures",keywords:"werewolf humanoid (shapechanger) 3 forest hills village shapechanger; damage immunity can be bypassed by silvered or magical weapons. bite: +4 to hit, 1d8+2 piercing. claws: +4 to hit, 2d4+2 slashing.",source:"SRD 5.1 · Monsters (CC BY 4.0)",summary:"Werewolf is a humanoid (shapechanger) creature rated challenge 3. It has AC 11, 58 hit points, and a speed of 30 ft.. Use its listed traits and attacks to run it in an encounter.",tableUse:"Actions and traits: Shapechanger; damage immunity can be bypassed by silvered or magical weapons. Attack profile: Bite: +4 to hit, 1d8+2 piercing. Claws: +4 to hit, 2d4+2 slashing.",creatureType:"Humanoid (shapechanger)",challengeRating:"3",environment:"Forest, hills, village",referenceFacts:[["Creature type", "Humanoid (shapechanger)"], ["Challenge rating", "3"], ["Armor Class", "11"], ["Hit Points", "58"], ["Speed", "30 ft."], ["Ability scores (STR DEX CON INT WIS CHA)", "15 / 13 / 14 / 10 / 11 / 10"], ["Senses / defenses", "Keen hearing and smell; immune to bludgeoning, piercing, slashing from nonmagical, nonsilvered attacks"], ["Environment", "Forest, hills, village"]]},
  {id:"wight",title:"Wight",category:"Creatures",keywords:"wight undead 3 ruins graveyard underground sunlight sensitivity; life drain can reduce maximum hit points (dc 13 constitution save). longsword: +4 to hit, 1d8+2 slashing. life drain: +4 to hit, 1d6+2 necrotic.",source:"SRD 5.1 · Monsters (CC BY 4.0)",summary:"Wight is a undead creature rated challenge 3. It has AC 14, 45 hit points, and a speed of 30 ft.. Use its listed traits and attacks to run it in an encounter.",tableUse:"Actions and traits: Sunlight Sensitivity; Life Drain can reduce maximum hit points (DC 13 Constitution save). Attack profile: Longsword: +4 to hit, 1d8+2 slashing. Life Drain: +4 to hit, 1d6+2 necrotic.",creatureType:"Undead",challengeRating:"3",environment:"Ruins, graveyard, underground",referenceFacts:[["Creature type", "Undead"], ["Challenge rating", "3"], ["Armor Class", "14"], ["Hit Points", "45"], ["Speed", "30 ft."], ["Ability scores (STR DEX CON INT WIS CHA)", "15 / 14 / 16 / 10 / 13 / 15"], ["Senses / defenses", "Darkvision 60 ft.; necrotic resistance; immune to poison and exhaustion"], ["Environment", "Ruins, graveyard, underground"]]},
  {id:"ghoul",title:"Ghoul",category:"Creatures",keywords:"ghoul undead 1 ruins graveyard underground claw can paralyze a target (dc 10 constitution save; elves have the stated immunity). bite: +2 to hit, 2d6+2 piercing. claws: +4 to hit, 2d4+2 slashing.",source:"SRD 5.1 · Monsters (CC BY 4.0)",summary:"Ghoul is a undead creature rated challenge 1. It has AC 12, 22 hit points, and a speed of 30 ft.. Use its listed traits and attacks to run it in an encounter.",tableUse:"Actions and traits: Claw can paralyze a target (DC 10 Constitution save; elves have the stated immunity). Attack profile: Bite: +2 to hit, 2d6+2 piercing. Claws: +4 to hit, 2d4+2 slashing.",creatureType:"Undead",challengeRating:"1",environment:"Ruins, graveyard, underground",referenceFacts:[["Creature type", "Undead"], ["Challenge rating", "1"], ["Armor Class", "12"], ["Hit Points", "22"], ["Speed", "30 ft."], ["Ability scores (STR DEX CON INT WIS CHA)", "13 / 15 / 10 / 7 / 10 / 6"], ["Senses / defenses", "Darkvision 60 ft.; immune to poison and exhaustion"], ["Environment", "Ruins, graveyard, underground"]]},
  {id:"mummy",title:"Mummy",category:"Creatures",keywords:"mummy undead 3 desert tomb ruins dreadful glare can frighten and potentially paralyze (dc 11 wisdom save); mummy rot curses targets hit by its fist. rotting fist: +5 to hit, 2d6+3 bludgeoning plus 3d6 necrotic.",source:"SRD 5.1 · Monsters (CC BY 4.0)",summary:"Mummy is a undead creature rated challenge 3. It has AC 11, 58 hit points, and a speed of 20 ft.. Use its listed traits and attacks to run it in an encounter.",tableUse:"Actions and traits: Dreadful Glare can frighten and potentially paralyze (DC 11 Wisdom save); Mummy Rot curses targets hit by its fist. Attack profile: Rotting Fist: +5 to hit, 2d6+3 bludgeoning plus 3d6 necrotic.",creatureType:"Undead",challengeRating:"3",environment:"Desert, tomb, ruins",referenceFacts:[["Creature type", "Undead"], ["Challenge rating", "3"], ["Armor Class", "11"], ["Hit Points", "58"], ["Speed", "20 ft."], ["Ability scores (STR DEX CON INT WIS CHA)", "16 / 8 / 15 / 6 / 10 / 12"], ["Senses / defenses", "Darkvision 60 ft.; vulnerable to fire; immune to necrotic, poison and exhaustion"], ["Environment", "Desert, tomb, ruins"]]},
  {id:"owl",title:"Owl",category:"Creatures",keywords:"owl beast 0 forest hills flyby: does not provoke opportunity attacks when it flies out of an enemy’s reach. talons: +3 to hit, 1 slashing.",source:"SRD 5.1 · Monsters (CC BY 4.0)",summary:"Owl is a beast creature rated challenge 0. It has AC 11, 1 hit points, and a speed of 5 ft., fly 60 ft.. Use its listed traits and attacks to run it in an encounter.",tableUse:"Actions and traits: Flyby: does not provoke opportunity attacks when it flies out of an enemy’s reach. Attack profile: Talons: +3 to hit, 1 slashing.",creatureType:"Beast",challengeRating:"0",environment:"Forest, hills",referenceFacts:[["Creature type", "Beast"], ["Challenge rating", "0"], ["Armor Class", "11"], ["Hit Points", "1"], ["Speed", "5 ft., fly 60 ft."], ["Ability scores (STR DEX CON INT WIS CHA)", "3 / 13 / 8 / 2 / 12 / 7"], ["Senses / defenses", "Keen hearing and sight; darkvision 120 ft.; passive Perception 15"], ["Environment", "Forest, hills"]]},
  {id:"dire-wolf",title:"Dire Wolf",category:"Creatures",keywords:"dire wolf beast 1 forest hills mountains pack tactics; bite can knock a target prone (dc 13 strength save). bite: +5 to hit, 2d6+3 piercing.",source:"SRD 5.1 · Monsters (CC BY 4.0)",summary:"Dire Wolf is a beast creature rated challenge 1. It has AC 14, 37 hit points, and a speed of 50 ft.. Use its listed traits and attacks to run it in an encounter.",tableUse:"Actions and traits: Pack Tactics; bite can knock a target prone (DC 13 Strength save). Attack profile: Bite: +5 to hit, 2d6+3 piercing.",creatureType:"Beast",challengeRating:"1",environment:"Forest, hills, mountains",referenceFacts:[["Creature type", "Beast"], ["Challenge rating", "1"], ["Armor Class", "14"], ["Hit Points", "37"], ["Speed", "50 ft."], ["Ability scores (STR DEX CON INT WIS CHA)", "17 / 15 / 15 / 3 / 12 / 7"], ["Senses / defenses", "Keen hearing and smell; passive Perception 13"], ["Environment", "Forest, hills, mountains"]]},
  {id:"brown-bear",title:"Brown Bear",category:"Creatures",keywords:"brown bear beast 1 forest hills multiattack with bite and claws. bite: +5 to hit, 1d8+4 piercing. claws: +5 to hit, 2d6+4 slashing.",source:"SRD 5.1 · Monsters (CC BY 4.0)",summary:"Brown Bear is a beast creature rated challenge 1. It has AC 11, 34 hit points, and a speed of 40 ft., climb 30 ft.. Use its listed traits and attacks to run it in an encounter.",tableUse:"Actions and traits: Multiattack with bite and claws. Attack profile: Bite: +5 to hit, 1d8+4 piercing. Claws: +5 to hit, 2d6+4 slashing.",creatureType:"Beast",challengeRating:"1",environment:"Forest, hills",referenceFacts:[["Creature type", "Beast"], ["Challenge rating", "1"], ["Armor Class", "11"], ["Hit Points", "34"], ["Speed", "40 ft., climb 30 ft."], ["Ability scores (STR DEX CON INT WIS CHA)", "19 / 10 / 16 / 2 / 13 / 7"], ["Senses / defenses", "Keen smell; passive Perception 13"], ["Environment", "Forest, hills"]]},
  {id:"giant-boar",title:"Giant Boar",category:"Creatures",keywords:"giant boar beast 2 forest grassland relentless: can drop to 1 hp instead of 0 once per rest. charge improves gore damage and may knock prone. tusk: +5 to hit, 2d6+3 slashing; charge adds 2d6.",source:"SRD 5.1 · Monsters (CC BY 4.0)",summary:"Giant Boar is a beast creature rated challenge 2. It has AC 12, 42 hit points, and a speed of 40 ft.. Use its listed traits and attacks to run it in an encounter.",tableUse:"Actions and traits: Relentless: can drop to 1 HP instead of 0 once per rest. Charge improves gore damage and may knock prone. Attack profile: Tusk: +5 to hit, 2d6+3 slashing; charge adds 2d6.",creatureType:"Beast",challengeRating:"2",environment:"Forest, grassland",referenceFacts:[["Creature type", "Beast"], ["Challenge rating", "2"], ["Armor Class", "12"], ["Hit Points", "42"], ["Speed", "40 ft."], ["Ability scores (STR DEX CON INT WIS CHA)", "17 / 10 / 16 / 2 / 7 / 5"], ["Senses / defenses", "Passive Perception 8"], ["Environment", "Forest, grassland"]]},
  {id:"giant-toad",title:"Giant Toad",category:"Creatures",keywords:"giant toad beast 1 swamp marsh forest standing leap; bite can grapple and swallow a small target. bite: +4 to hit, 1d10+2 piercing; swallow deals acid damage each turn.",source:"SRD 5.1 · Monsters (CC BY 4.0)",summary:"Giant Toad is a beast creature rated challenge 1. It has AC 11, 39 hit points, and a speed of 20 ft., swim 40 ft.. Use its listed traits and attacks to run it in an encounter.",tableUse:"Actions and traits: Standing Leap; bite can grapple and swallow a Small target. Attack profile: Bite: +4 to hit, 1d10+2 piercing; swallow deals acid damage each turn.",creatureType:"Beast",challengeRating:"1",environment:"Swamp, marsh, forest",referenceFacts:[["Creature type", "Beast"], ["Challenge rating", "1"], ["Armor Class", "11"], ["Hit Points", "39"], ["Speed", "20 ft., swim 40 ft."], ["Ability scores (STR DEX CON INT WIS CHA)", "15 / 13 / 13 / 2 / 10 / 3"], ["Senses / defenses", "Darkvision 30 ft.; passive Perception 10"], ["Environment", "Swamp, marsh, forest"]]},

  {id:"rule-cover-combat",title:"Cover in Combat",category:"Combat",keywords:"cover half cover three quarters total cover attack line of sight obstacle wall creature",source:"2014 Player’s Handbook · Combat",summary:"An obstacle can make a target harder to hit. The 2014 rules distinguish half cover, three-quarters cover, and total cover; the degree of obstruction determines the benefit.",tableUse:"Check the line from the attacker to the target and apply the appropriate cover category. A target with total cover cannot be targeted directly by an attack or spell that requires a clear path.",referenceFacts:[["Half cover","+2 AC and Dexterity saves"],["Three-quarters cover","+5 AC and Dexterity saves"],["Total cover","Cannot be targeted directly"]]},
  {id:"rule-opportunity-attacks",title:"Opportunity Attacks",category:"Combat",keywords:"opportunity attack leave reach reaction disengage movement hostile creature",source:"2014 Player’s Handbook · Combat",summary:"A creature can use its reaction to make a melee opportunity attack when a hostile creature it can see moves out of its reach. The Disengage action can prevent this trigger.",tableUse:"Confirm the creature can see the mover and that the movement leaves its reach. Forced movement and teleportation do not provoke opportunity attacks.",referenceFacts:[["Action economy","Uses the creature’s reaction"],["Trigger","Hostile creature leaves reach"],["Common prevention","Disengage"]]},
  {id:"rule-grappling",title:"Grappling",category:"Combat",keywords:"grapple grappling athletics acrobatics contested check escape speed restrained",source:"2014 Player’s Handbook · Combat",summary:"A grapple is a special melee attack resolved with a Strength (Athletics) check contested by the target’s Strength (Athletics) or Dexterity (Acrobatics). A grappled creature’s speed becomes 0.",tableUse:"Check size limits and whether the grappler has a free hand. A creature can use its action to escape with the same type of contested check.",referenceFacts:[["Initiation","Athletics vs. Athletics or Acrobatics"],["Effect","Target’s speed becomes 0"],["Escape","Action; contested check"]]},
  {id:"rule-shoving",title:"Shoving a Creature",category:"Combat",keywords:"shove push prone athletics acrobatics contested check",source:"2014 Player’s Handbook · Combat",summary:"A shove is a special melee attack that uses a Strength (Athletics) check contested by the target’s Strength (Athletics) or Dexterity (Acrobatics). On success, push the target 5 feet or knock it prone.",tableUse:"The target can be no more than one size larger than the attacker. Resolve the contest before applying the chosen result.",referenceFacts:[["Contest","Athletics vs. Athletics or Acrobatics"],["Success","Push 5 feet or knock prone"],["Size","Target no more than one size larger"]]},
  {id:"rule-ready-action",title:"Ready an Action",category:"Combat",keywords:"ready action trigger reaction held action spell concentration",source:"2014 Player’s Handbook · Combat",summary:"A creature can use its action to prepare a response to a perceivable circumstance, then use its reaction to perform the specified action when the trigger occurs.",tableUse:"Ask the player to state both the perceivable trigger and the response. A readied spell requires concentration and is released with the reaction when the trigger occurs.",referenceFacts:[["Setup","Action"],["Resolution","Reaction when trigger occurs"],["Readied spell","Requires concentration"]]},
  {id:"rule-concentration",title:"Maintaining Concentration",category:"Spellcasting",keywords:"concentration spell damage constitution saving throw incapacitated cast another spell",source:"2014 Player’s Handbook · Spellcasting",summary:"Some spells require concentration. Taking damage can force a Constitution saving throw to maintain it; becoming incapacitated or casting another concentration spell ends the previous concentration.",tableUse:"Track only one concentration spell per caster. For damage, the DC is 10 or half the damage taken, whichever is higher; resolve separate damage instances separately.",referenceFacts:[["Damage save DC","10 or half damage, whichever is higher"],["Ability","Constitution"],["Limit","One concentration spell at a time"]]},
  {id:"rule-spell-components",title:"Spell Components",category:"Spellcasting",keywords:"verbal somatic material components focus spellcasting hand free",source:"2014 Player’s Handbook · Spellcasting",summary:"A spell may require verbal, somatic, and/or material components. A spellcasting focus can replace specified material components when the rules allow, but it does not automatically replace costly or consumed components.",tableUse:"Check the spell's component line and any listed cost or consumption. Somatic components require the appropriate freedom of movement unless a specific feature or focus interaction applies.",referenceFacts:[["V","Verbal"],["S","Somatic"],["M","Material"]]},
  {id:"rule-short-rest",title:"Short Rests",category:"Adventuring",keywords:"short rest hour hit dice healing resources rest",source:"2014 Player’s Handbook · Adventuring",summary:"A short rest is a period of at least 1 hour during which a character does nothing more strenuous than eating, drinking, reading, or tending to wounds.",tableUse:"Characters can spend Hit Dice at the end of the rest to regain hit points. Some class features and abilities also recover on a short rest; check each feature's wording.",referenceFacts:[["Duration","At least 1 hour"],["Hit points","May spend Hit Dice"],["Recovery","Feature-specific"]]},
  {id:"rule-long-rest",title:"Long Rests",category:"Adventuring",keywords:"long rest eight hours hit points spell slots hit dice interruption",source:"2014 Player’s Handbook · Adventuring",summary:"A long rest is an extended period of at least 8 hours with no more than 2 hours of light activity, such as reading or keeping watch. A character generally regains all lost hit points and up to half their total Hit Dice, minimum one.",tableUse:"A long rest can be interrupted by at least 1 hour of walking, fighting, spellcasting, or similar strenuous activity. A character benefits from only one long rest in a 24-hour period.",referenceFacts:[["Duration","At least 8 hours"],["Hit points","Regain all lost HP"],["Hit Dice","Regain up to half total, minimum one"]]},
  {id:"rule-death-saving-throws",title:"Death Saving Throws",category:"Combat",keywords:"death saving throw dying 0 hit points successes failures natural 20 natural 1 stabilize",source:"2014 Player’s Handbook · Damage and Healing",summary:"A creature that starts its turn at 0 hit points and is not stable makes a death saving throw. Three successes stabilize it; three failures cause death.",tableUse:"A natural 20 restores 1 hit point, while a natural 1 counts as two failures. Damage while at 0 hit points can cause failures, with a critical hit causing two.",referenceFacts:[["Successes","3 stabilizes"],["Failures","3 causes death"],["Natural 20","Regain 1 HP"],["Natural 1","2 failures"]]},
  {id:"rule-difficult-terrain",title:"Difficult Terrain",category:"Adventuring",keywords:"difficult terrain movement cost double speed rubble undergrowth snow",source:"2014 Player’s Handbook · Movement and Position",summary:"Moving through difficult terrain costs 1 extra foot for every foot moved, even when multiple things in a space make it difficult terrain.",tableUse:"Apply the additional movement cost to the portion of movement spent in the affected area. Different movement modes may interact with terrain differently; check the creature's capabilities.",referenceFacts:[["Movement cost","1 extra foot per foot moved"],["Multiple sources","Do not multiply the cost again"]]},
  {id:"rule-hiding-stealth",title:"Hiding and Stealth",category:"Adventuring",keywords:"hide stealth dexterity perception unseen obscurement cover passive perception",source:"2014 Player’s Handbook · Using Ability Scores",summary:"A creature attempting to hide makes a Dexterity (Stealth) check, subject to whether circumstances allow it to hide. The DM compares the result with observers' passive or active Wisdom (Perception).",tableUse:"Being unseen is not the same as being unheard. A creature's location may be detected by noise or other signs, and attacking usually reveals the attacker's location.",referenceFacts:[["Check","Dexterity (Stealth)"],["Opposition","Passive or active Perception"],["Key judgment","Whether hiding is possible"]]},
  {id:"rule-falling",title:"Falling",category:"Adventuring",keywords:"fall falling damage distance prone",source:"2014 Player’s Handbook · Adventuring",summary:"At the end of a fall, a creature takes bludgeoning damage based on the distance fallen and lands prone unless it avoids the damage.",tableUse:"Use the 2014 falling-damage rule as a baseline and account for features or effects that alter falling. The basic rule is 1d6 bludgeoning damage per 10 feet fallen, to a maximum of 20d6.",referenceFacts:[["Damage","1d6 per 10 feet"],["Maximum","20d6"],["Landing","Prone unless damage avoided"]]},
  {id:"rule-surprise",title:"Surprise",category:"Combat",keywords:"surprise combat stealth initiative first turn cannot move action reaction",source:"2014 Player’s Handbook · Combat",summary:"The DM determines whether anyone is surprised when combat begins. A surprised creature cannot move or take an action on its first turn, and cannot take a reaction until that turn ends.",tableUse:"Determine surprise individually by comparing hiding creatures' Dexterity (Stealth) checks against the passive Wisdom (Perception) of each opposing creature.",referenceFacts:[["First turn","No movement or action"],["Reaction","Unavailable until first turn ends"],["Assessment","Individual, not automatically group-wide"]]},
  {id:"rule-difficult-check-dc",title:"Setting Ability Check DCs",category:"Core Rules",keywords:"difficulty class dc easy medium hard very hard nearly impossible ability check",source:"2014 Player’s Handbook · Using Ability Scores",summary:"The DM sets a Difficulty Class (DC) to represent how challenging an ability check is. The 2014 rules provide example DC bands from very easy through nearly impossible.",tableUse:"Choose a DC before the roll and keep it consistent for comparable circumstances. Do not call for a check when the task is routine or impossible regardless of the result.",referenceFacts:[["Very easy","DC 5"],["Easy","DC 10"],["Medium","DC 15"],["Hard","DC 20"],["Very hard","DC 25"],["Nearly impossible","DC 30"]]}
,
  // GMK Puma rules reference batch 1 — character creation and advancement.
  {"id":"puma-creation-checklist","title":"Character Creation — Start Here","category":"Core Rules","keywords":"new character setup level one ancestry race class background equipment character creation advancement player guide","source":"2014 Basic Rules · Step-by-Step Characters (mechanics summary)","summary":"Start by agreeing on the campaign's allowed options and starting level. Generate six ability scores, select ancestry and class, record background and proficiencies, establish health and defenses, and choose equipment and any spells. Record your character's personal history and motivations.","tableUse":"Use the selected class and ancestry references for the mechanical details; ask the GM to validate choices and starting equipment.","referenceFacts":[["1","Campaign and character concept"],["2","Ability scores, ancestry and class"],["3","Background, languages and skills"],["4","HP, AC, speed and other derived statistics"],["5","Gear, spells, features and character history"],["6","GM review"]]},
  {"id":"puma-ability-scores","title":"Ability Scores & Modifiers","category":"Core Rules","keywords":"strength dexterity constitution intelligence wisdom charisma ability modifier ability score character creation advancement player guide","source":"SRD 5.1 (CC BY 4.0) · Using Ability Scores","summary":"Six scores represent different capabilities. The modifier is the whole-number floor of (score − 10) / 2; a score of 9 therefore gives −1. Apply the relevant score's modifier to checks, saves, attacks or other calculations when the rule calls for it.","tableUse":"Determine the ability first. Add proficiency only when the character is trained in the applicable skill, save, tool or weapon.","referenceFacts":[["STR","Physical force"],["DEX","Agility and coordination"],["CON","Endurance"],["INT","Reasoning and knowledge"],["WIS","Awareness and judgment"],["CHA","Presence and influence"],["Example","8 → −1; 10 → 0; 16 → +3; 20 → +5"]]},
  {"id":"puma-standard-array","title":"Ability Scores — Standard Array","category":"Core Rules","keywords":"standard array stats 15 14 13 12 10 8 character creation advancement player guide","source":"2014 Basic Rules · Step-by-Step Characters (mechanics summary)","summary":"Assign each of six fixed values to a different ability. Apply the ancestry's ability-score increases afterward.","tableUse":"Choose scores to suit your character and class. The GM determines which generation methods are allowed.","referenceFacts":[["Available values","15, 14, 13, 12, 10, 8"],["Assignment","One value per ability"]]},
  {"id":"puma-point-buy","title":"Ability Scores — Point Buy","category":"Core Rules","keywords":"27 points cost point buy stats character creation advancement player guide","source":"2014 Basic Rules · Step-by-Step Characters (mechanics summary)","summary":"Begin with all six scores at 8 and allocate up to 27 points. A score may be between 8 and 15 before ancestry increases; higher scores cost progressively more.","tableUse":"Check the total cost before applying ancestry bonuses. A score bought at 15 costs 9 points, not 7.","referenceFacts":[["8","0 points"],["9","1 points"],["10","2 points"],["11","3 points"],["12","4 points"],["13","5 points"],["14","7 points"],["15","9 points"],["Budget","27 points"]]},
  {"id":"puma-rolled-abilities","title":"Ability Scores — Dice Rolling","category":"Core Rules","keywords":"roll 4d6 drop lowest dice abilities stats character creation advancement player guide","source":"2014 Basic Rules · Step-by-Step Characters (mechanics summary)","summary":"Roll four six-sided dice, remove the smallest die, and total the other three. Generate six totals and assign them to your six abilities; add ancestry adjustments afterward.","tableUse":"Confirm the GM's method before rolling. Record the results rather than rerolling unapproved scores.","referenceFacts":[["Roll","4d6 per score"],["Keep","Highest three dice"],["Repeat","Six times"]]},
  {"id":"puma-manual-character-import","title":"Importing an Existing Character","category":"Core Rules","keywords":"manual entry import character existing sheet scores character creation advancement player guide","source":"GMK · Approved campaign approach","summary":"An existing character may be entered manually with the GM's approval. Preserve their approved stats, features, items, spells and history rather than regenerating them.","tableUse":"Check the campaign's rules and level before bringing the character into active play. This entry is a workflow guide; automated validation and import are not added by this update.","referenceFacts":[["Approval","GM review"],["Record","Current character statistics and campaign history"]]},
  {"id":"puma-skill-map","title":"Skills by Ability","category":"Core Rules","keywords":"18 skills map proficiency athletics acrobatics sleight of hand stealth history arcana perception character creation advancement player guide","source":"SRD 5.1 (CC BY 4.0) · Using Ability Scores","summary":"The ability associated with a skill usually determines its modifier. A GM may pair a skill with another ability if the approach justifies it. A trained character adds proficiency to the relevant check.","tableUse":"Choose the skill that describes the actual approach, not merely the highest modifier.","referenceFacts":[["STR","Athletics"],["DEX","Acrobatics, Sleight of Hand, Stealth"],["CON","No standard associated skill"],["INT","Arcana, History, Investigation, Nature, Religion"],["WIS","Animal Handling, Insight, Medicine, Perception, Survival"],["CHA","Deception, Intimidation, Performance, Persuasion"]]},
  {"id":"puma-initial-hp","title":"Starting Hit Points and Hit Dice","category":"Core Rules","keywords":"hit dice level 1 starting hp constitution health character creation advancement player guide","source":"SRD 5.1 (CC BY 4.0) · Class features","summary":"At character level 1, maximum HP normally equals the maximum face of the starting class's Hit Die plus the Constitution modifier. One Hit Die is gained per class level; its type depends on the class.","tableUse":"Use the class's own rules for additional bonuses. Record the pool of Hit Dice separately from current and maximum HP.","referenceFacts":[["d6","Sorcerer, Wizard"],["d8","Bard, Cleric, Druid, Monk, Rogue, Warlock"],["d10","Fighter, Paladin, Ranger"],["d12","Barbarian"]]},
  {"id":"puma-starting-equipment","title":"Starting Gear and Wealth","category":"Core Rules","keywords":"starting inventory gold pack coin wealth class background character creation advancement player guide","source":"SRD 5.1 (CC BY 4.0) · Equipment","summary":"Use the equipment granted by the chosen class and background, or the permitted starting-wealth option instead. The GM can adapt starting equipment to the setting.","tableUse":"Do not take both the standard starting packages and their alternative cash allowance. Track purchases and class proficiencies.","referenceFacts":[["Package method","Class and background equipment"],["Wealth method","GM-approved class-based starting funds"],["Record","Weapons, armor, tools, supplies and currency"]]},
  {"id":"puma-backgrounds","title":"Character Backgrounds","category":"Core Rules","keywords":"background proficiencies features equipment personality custom character creation advancement player guide","source":"SRD 5.1 (CC BY 4.0) · Personality and Background","summary":"A background establishes your character's previous occupation or experiences. It typically supplies two skill proficiencies, a feature, tools or languages, and starting possessions. If skill or tool proficiency is duplicated by another source, choose a replacement of the same kind.","tableUse":"Connect the background to the character's reason for adventuring, then record both the mechanical benefits and personal history.","referenceFacts":[["Skills","Two"],["Other benefits","Tools and/or languages; background feature; gear"]]},
  {"id":"puma-custom-background","title":"Custom Backgrounds","category":"Core Rules","keywords":"create custom background two skills tool language feature GM approve character creation advancement player guide","source":"SRD 5.1 (CC BY 4.0) · Customizing a Background","summary":"Select two skills and a combined total of two tool proficiencies or languages. Choose a background feature or work with the GM on an appropriate original one. Select a starting-equipment approach and personal characteristics.","tableUse":"GM approval is required for new mechanical benefits; avoid granting extra proficiencies or stacking starting packages.","referenceFacts":[["Skills","2"],["Tools and languages","2 combined"],["Feature","One approved feature"],["Personal details","Two traits, an ideal, a bond, a flaw"]]},
  {"id":"puma-acolyte","title":"Background — Acolyte","category":"Core Rules","keywords":"background temple religion acolyte insight shelter faithful character creation advancement player guide","source":"SRD 5.1 (CC BY 4.0) · Acolyte","summary":"An acolyte has a history of religious or ceremonial service. Their affiliation can provide institutional help at appropriate places of worship, but does not itself grant class spellcasting.","tableUse":"Agree on the character's religious institution with the GM. A fellow believer's assistance is not a guarantee of free material spell components or support beyond the feature's scope.","referenceFacts":[["Skills","Insight, Religion"],["Languages","Two of choice"],["Equipment","Holy symbol, prayer book or prayer wheel, 5 incense sticks, vestments, common clothing, 15 gp"],["Shelter of the Faithful","Temple support for you and your companions; free healing/care subject to component costs; modest living support for you at an appropriate temple"]]},
  {"id":"puma-character-personality","title":"Alignment and Personal Characteristics","category":"Core Rules","keywords":"alignment lawful neutral chaotic good evil traits ideals bonds flaws character creation advancement player guide","source":"SRD 5.1 (CC BY 4.0) · Alignment","summary":"Alignment is a shorthand for a character's ethical outlook and attitude toward social order. It is a roleplaying description, not a substitute for personality. Traits describe behavior, ideals express principles, bonds establish attachments, and flaws identify weaknesses.","tableUse":"Record motivations that can drive decisions and roleplaying. Avoid treating an alignment label as a script for every choice.","referenceFacts":[["Moral axis","Good, neutral, evil"],["Order axis","Lawful, neutral, chaotic"],["Personal profile","Two traits, one ideal, one bond, one flaw"]]},
  {"id":"puma-languages","title":"Character Languages","category":"Core Rules","keywords":"languages speak read write common dwarvish elvish giant gnomish goblin orc halfling character creation advancement player guide","source":"SRD 5.1 (CC BY 4.0) · Languages","summary":"Record the languages granted by ancestry, class and background, then choose any additional languages allowed by the campaign. The GM can permit unusual or setting-specific languages.","tableUse":"Distinguish shared languages from secret class languages and regional dialects. A language does not grant knowledge of a culture's secrets.","referenceFacts":[["Common languages","Common, Dwarvish, Elvish, Giant, Gnomish, Goblin, Halfling, Orc"],["Unusual languages","Abyssal, Celestial, Draconic, Deep Speech, Infernal, Primordial, Sylvan, Undercommon"],["Secret languages","GM/class permission"]]},
  {"id":"puma-xp-advancement","title":"Experience Points — Levels 1–20","category":"Core Rules","keywords":"experience xp leveling character level proficiency threshold character creation advancement player guide","source":"SRD 5.1 (CC BY 4.0) · Character Advancement","summary":"Experience thresholds apply to total character level, even when a character has multiple classes. At the required cumulative XP total, the character qualifies for the next level, following the campaign's advancement procedure.","tableUse":"Record cumulative experience. Level advancement also requires applying the relevant class's features, health and resource changes.","referenceFacts":[["Level 1","0 XP · +2 proficiency"],["Level 2","300 XP · +2 proficiency"],["Level 3","900 XP · +2 proficiency"],["Level 4","2,700 XP · +2 proficiency"],["Level 5","6,500 XP · +3 proficiency"],["Level 6","14,000 XP · +3 proficiency"],["Level 7","23,000 XP · +3 proficiency"],["Level 8","34,000 XP · +3 proficiency"],["Level 9","48,000 XP · +4 proficiency"],["Level 10","64,000 XP · +4 proficiency"],["Level 11","85,000 XP · +4 proficiency"],["Level 12","100,000 XP · +4 proficiency"],["Level 13","120,000 XP · +5 proficiency"],["Level 14","140,000 XP · +5 proficiency"],["Level 15","165,000 XP · +5 proficiency"],["Level 16","195,000 XP · +5 proficiency"],["Level 17","225,000 XP · +6 proficiency"],["Level 18","265,000 XP · +6 proficiency"],["Level 19","305,000 XP · +6 proficiency"],["Level 20","355,000 XP · +6 proficiency"]]},
  {"id":"puma-milestone-progression","title":"Milestone Advancement","category":"Core Rules","keywords":"milestone leveling advancement story rewards character creation advancement player guide","source":"GMK · Approved campaign approach","summary":"Rather than tracking XP thresholds, the GM awards a level when the party or character completes a significant objective. The character receives the same class progression benefits as with XP advancement.","tableUse":"Agree on the advancement method at campaign setup. Announce when characters can level, and record the reason.","referenceFacts":[["Trigger","GM-approved milestone"],["Progression","Normal class and total-level rules"]]},
  {"id":"puma-level-up","title":"Leveling Up — Character Checklist","category":"Core Rules","keywords":"level up hit dice hp constitution ability score improvement features proficiency character creation advancement player guide","source":"SRD 5.1 (CC BY 4.0) · Beyond 1st Level","summary":"Add a level to the selected class, gain a Hit Die, and increase maximum HP by the class's roll or fixed value plus Constitution modifier (minimum one). Apply any newly earned class features, spells, proficiencies and score improvements.","tableUse":"Proficiency follows total level. If Constitution modifier changes, adjust maximum HP for all character levels, not only the latest.","referenceFacts":[["HP gain","Class Hit Die or fixed value plus CON (minimum 1)"],["Fixed values","d6: 4; d8: 5; d10: 6; d12: 7"],["Proficiency","+2 at 1–4; +3 at 5–8; +4 at 9–12; +5 at 13–16; +6 at 17–20"],["Review","Class feature and spell changes; score improvements"]]},
  {"id":"puma-ability-improvement","title":"Ability Score Improvements","category":"Core Rules","keywords":"asi ability score improvement feat level increase cap character creation advancement player guide","source":"SRD 5.1 (CC BY 4.0) · Beyond 1st Level","summary":"When a class grants an ability-score improvement, normally raise one score by 2 or two scores by 1 each, without exceeding 20 via that feature. If the campaign permits feats, an eligible feat may replace the improvement.","tableUse":"Check class level rather than total level for eligibility. Recalculate derived statistics after changing scores.","referenceFacts":[["Normal choice","+2 to one score or +1 to two scores"],["Usual maximum","20"],["Optional alternative","Eligible feat if GM permits"]]},
  {"id":"puma-multiclassing","title":"Multiclassing — Core Rules","category":"Core Rules","keywords":"multiclass class levels character level xp hit dice proficiency prerequisite character creation advancement player guide","source":"SRD 5.1 (CC BY 4.0) · Multiclassing","summary":"With GM permission, a character can take a level in another class after meeting the minimum ability scores for both the current class and the new class. Total level determines XP and proficiency. A later class grants its later-level HP and only designated starting proficiencies, not a fresh first-level HP maximum.","tableUse":"Check the prerequisite, proficiency and class-feature rules; track Hit Dice by type. Some class features do not stack, and spellcasting uses special combined rules.","referenceFacts":[["Barbarian","STR 13"],["Bard","CHA 13"],["Cleric","WIS 13"],["Druid","WIS 13"],["Fighter","STR 13 or DEX 13"],["Monk","DEX 13 and WIS 13"],["Paladin","STR 13 and CHA 13"],["Ranger","DEX 13 and WIS 13"],["Rogue","DEX 13"],["Sorcerer","CHA 13"],["Warlock","CHA 13"],["Wizard","INT 13"]]},
  {"id":"puma-multiclass-proficiencies","title":"Multiclassing — Added Proficiencies","category":"Core Rules","keywords":"multiclass armor weapon skills tools proficiency new class character creation advancement player guide","source":"SRD 5.1 (CC BY 4.0) · Multiclassing","summary":"On entering a new class after character level 1, gain only the listed proficiencies. You do not receive that class's usual starting equipment or saving throw proficiencies.","tableUse":"Track any duplicate proficiencies once; apply class-specific armor limitations.","referenceFacts":[["Barbarian","Shields; simple and martial weapons"],["Bard","Light armor; one skill; one instrument"],["Cleric","Light and medium armor; shields"],["Druid","Light and medium armor; shields (nonmetal)"],["Fighter","Light and medium armor; shields; simple and martial weapons"],["Monk","Simple weapons; shortswords"],["Paladin","Light and medium armor; shields; simple and martial weapons"],["Ranger","Light and medium armor; shields; simple and martial weapons; one ranger skill"],["Rogue","Light armor; one rogue skill; thieves’ tools"],["Sorcerer","None"],["Warlock","Light armor; simple weapons"],["Wizard","None"]]},
  {"id":"puma-feats","title":"Feats — Optional Advancement","category":"Core Rules","keywords":"feat optional specialization ability increase prerequisite character creation advancement player guide","source":"SRD 5.1 (CC BY 4.0) · Feats","summary":"If allowed by the GM, a feat may replace a class's ability-score improvement, provided the character meets the feat's prerequisites. Normally, a particular feat cannot be chosen more than once unless its own rules allow it.","tableUse":"Check the feat's exact prerequisites and effects, and note the feature on the character sheet. This update does not implement automatic prerequisite validation.","referenceFacts":[["Campaign option","GM enables or disables"],["Selection","Instead of an eligible ability score improvement"],["Prerequisite","Must be met to benefit"]]},
  {"id":"puma-grappler-feat","title":"Feat — Grappler","category":"Core Rules","keywords":"grappler feat strength 13 grapple advantage pin restrained character creation advancement player guide","source":"SRD 5.1 (CC BY 4.0) · Feats","summary":"A character with Strength 13 or higher may choose this feat when eligible. They have advantage on attack rolls against a creature they are grappling. They can use an action to attempt a second grapple check to pin that creature; success restrains both creatures until the grapple ends.","tableUse":"Remember that the pin restrains both participants. The ordinary grapple rules still govern size limits and escape.","referenceFacts":[["Minimum ability","STR 13"],["Attack benefit","Advantage against creature you grapple"],["Pin","Action; successful grapple check restrains both"]]},
  {"id":"puma-ancestry-human","title":"Ancestry — Human","category":"Core Rules","keywords":"ancestry race species human character creation advancement player guide","source":"SRD 5.1 (CC BY 4.0) · Races","summary":"The baseline human option is versatile, increasing every ability score by one.","tableUse":"Apply the ancestry increases after generating base scores. Other human variants are not included in this pack.","referenceFacts":[["Ability scores","+1 to all six"],["Size / speed","Medium / 30 ft"],["Languages","Common and one choice"]]},
  {"id":"puma-ancestry-hill-dwarf","title":"Ancestry — Dwarf (Hill)","category":"Core Rules","keywords":"ancestry race species dwarf (hill) character creation advancement player guide","source":"SRD 5.1 (CC BY 4.0) · Races","summary":"The SRD hill dwarf combines resilience, stonework expertise and increased health.","tableUse":"These are the base dwarf and hill-dwarf mechanical traits combined; apply them once.","referenceFacts":[["Ability scores","CON +2, WIS +1"],["Size / speed","Medium / 25 ft; heavy armor does not reduce speed"],["Darkvision","60 ft"],["Resilience","Advantage on poison saves; poison damage resistance"],["Training","Battleaxe, handaxe, light hammer, warhammer"],["Tools","Smith’s tools, brewer’s supplies or mason’s tools"],["Stonecunning","Double proficiency on History checks about the origin of stonework"],["Toughness","+1 maximum HP per character level"],["Languages","Common, Dwarvish"]]},
  {"id":"puma-ancestry-high-elf","title":"Ancestry — Elf (High)","category":"Core Rules","keywords":"ancestry race species elf (high) character creation advancement player guide","source":"SRD 5.1 (CC BY 4.0) · Races","summary":"The SRD high elf combines keen perception, a trance-based rest tradition and a minor spellcasting talent.","tableUse":"Use the chosen campaign's 2014 rest interpretation; these combine base elf and high-elf traits.","referenceFacts":[["Ability scores","DEX +2, INT +1"],["Size / speed","Medium / 30 ft"],["Darkvision","60 ft"],["Keen senses","Perception proficiency"],["Fey ancestry","Advantage on charm saves; magic cannot cause sleep"],["Trance","4 hours of meditation in place of ordinary sleep"],["Weapon training","Longsword, shortsword, shortbow, longbow"],["Cantrip","One wizard cantrip; INT casting ability"],["Languages","Common, Elvish, one choice"]]},
  {"id":"puma-ancestry-lightfoot-halfling","title":"Ancestry — Halfling (Lightfoot)","category":"Core Rules","keywords":"ancestry race species halfling (lightfoot) character creation advancement player guide","source":"SRD 5.1 (CC BY 4.0) · Races","summary":"A lightfoot halfling is small and nimble, with a chance to recover from a disastrous d20 roll.","tableUse":"Use normal hiding and movement rules; the ancestry grants the specified exceptions.","referenceFacts":[["Ability scores","DEX +2, CHA +1"],["Size / speed","Small / 25 ft"],["Lucky","On a natural 1 on attack, ability check or save, reroll and use the new result"],["Brave","Advantage on saves against fear"],["Nimbleness","Move through spaces of creatures larger than you"],["Naturally stealthy","May try hiding behind a creature at least one size larger"],["Languages","Common, Halfling"]]},
  {"id":"puma-ancestry-rock-gnome","title":"Ancestry — Gnome (Rock)","category":"Core Rules","keywords":"ancestry race species gnome (rock) character creation advancement player guide","source":"SRD 5.1 (CC BY 4.0) · Races","summary":"The SRD rock gnome has magical mental resilience and can build small clockwork devices.","tableUse":"A toy moves 5 ft randomly and makes its creature sound on each of your turns; fire starter ignites a flame with an action; music box plays a tune until it finishes or is closed.","referenceFacts":[["Ability scores","INT +2, CON +1"],["Size / speed","Small / 25 ft"],["Darkvision","60 ft"],["Cunning","Advantage on INT, WIS and CHA saves against magic"],["Artificer’s lore","Double proficiency on History checks about magic items, alchemy or technology"],["Tinker","Tinker’s tools proficiency; spend 1 hour and 10 gp materials to make Tiny device (AC 5, 1 HP); up to 3 active"],["Device duration","24 hours unless repaired for 1 hour; dismantle with action to recover materials"],["Device options","Clockwork toy, fire starter or music box"],["Languages","Common, Gnomish"]]},
  {"id":"puma-ancestry-half-elf","title":"Ancestry — Half-Elf","category":"Core Rules","keywords":"ancestry race species half-elf character creation advancement player guide","source":"SRD 5.1 (CC BY 4.0) · Races","summary":"Half-elves receive flexible abilities, skills and languages.","tableUse":"Choose two abilities other than Charisma for the additional bonuses.","referenceFacts":[["Ability scores","CHA +2; +1 to two other distinct abilities"],["Size / speed","Medium / 30 ft"],["Darkvision","60 ft"],["Fey ancestry","Advantage on charm saves; magic cannot cause sleep"],["Skill versatility","Two skill proficiencies of choice"],["Languages","Common, Elvish, one choice"]]},
  {"id":"puma-ancestry-half-orc","title":"Ancestry — Half-Orc","category":"Core Rules","keywords":"ancestry race species half-orc character creation advancement player guide","source":"SRD 5.1 (CC BY 4.0) · Races","summary":"Half-orcs have physical strength, a chance to survive being reduced to zero health, and additional critical melee damage.","tableUse":"Check whether damage would kill outright before using Relentless Endurance.","referenceFacts":[["Ability scores","STR +2, CON +1"],["Size / speed","Medium / 30 ft"],["Darkvision","60 ft"],["Menacing","Intimidation proficiency"],["Relentless endurance","When reduced to 0 HP without instant death, drop to 1 instead; once per long rest"],["Savage attacks","On melee weapon critical hit, add one additional weapon damage die"],["Languages","Common, Orc"]]},
  {"id":"puma-ancestry-dragonborn","title":"Ancestry — Dragonborn","category":"Core Rules","keywords":"ancestry race species dragonborn character creation advancement player guide","source":"SRD 5.1 (CC BY 4.0) · Races","summary":"Choose a draconic lineage to determine the damage resistance and breath weapon shape. The 2014 breath weapon consumes an action and permits a saving throw for half damage.","tableUse":"Choose one draconic lineage; the breath weapon and resistance share its element.","referenceFacts":[["Ability scores","STR +2, CHA +1"],["Size / speed","Medium / 30 ft"],["Save DC","8 + proficiency + CON modifier"],["Damage","2d6; 3d6 at level 6; 4d6 at 11; 5d6 at 16"],["Recharge","Short or long rest"],["Black / Copper","Acid, 5 × 30 ft line, DEX save"],["Blue / Bronze","Lightning, 5 × 30 ft line, DEX save"],["Brass","Fire, 5 × 30 ft line, DEX save"],["Gold / Red","Fire, 15 ft cone, DEX save"],["Green","Poison, 15 ft cone, CON save"],["Silver / White","Cold, 15 ft cone, CON save"],["Resistance","Selected lineage damage type"],["Languages","Common, Draconic"]]},
  {"id":"puma-ancestry-tiefling","title":"Ancestry — Tiefling","category":"Core Rules","keywords":"ancestry race species tiefling character creation advancement player guide","source":"SRD 5.1 (CC BY 4.0) · Races","summary":"Tieflings have darkvision, fire resistance and innate magic that develops with level.","tableUse":"Track each innate leveled spell's separate once-per-long-rest use.","referenceFacts":[["Ability scores","INT +1, CHA +2"],["Size / speed","Medium / 30 ft"],["Darkvision","60 ft"],["Resistance","Fire"],["Level 1","Thaumaturgy cantrip"],["Level 3","Hellish Rebuke as level 2 spell, once per long rest"],["Level 5","Darkness, once per long rest"],["Spellcasting ability","CHA"],["Languages","Common, Infernal"]]},
  {"id":"puma-reference-license","title":"Rules Reference — Source and License","category":"Core Rules","keywords":"license creative commons attribution source open rules srd 5.1 character creation advancement player guide","source":"SRD 5.1 · Legal Information and GMK editorial note","summary":"This work includes material taken from the System Reference Document 5.1 (“SRD 5.1”) by Wizards of the Coast LLC and available at https://dnd.wizards.com/resources/systems-reference-document. The SRD 5.1 is licensed under the Creative Commons Attribution 4.0 International License available at https://creativecommons.org/licenses/by/4.0/legalcode.","tableUse":"This update contains original summaries and adapted reference facts, not a verbatim copy of the commercial rulebooks. Some approved campaign workflows are GMK guidance rather than SRD rules.","referenceFacts":[["Core system","2014 rules; SRD 5.1"],["License","CC BY 4.0 for SRD-derived material"],["Source document","https://www.dndbeyond.com/attachments/39j2li89/SRD5.1-CCBY4.0License.pdf"]]}
,
  // GMK Puma rules reference batch 2 — first three core class references.
  {"id":"puma-class-barbarian","title":"Class — Barbarian","category":"Core Rules","keywords":"character creation class advancement level features martial barbarian class — barbarian","source":"SRD 5.1 (CC BY 4.0) · Barbarian","summary":"A front-line warrior whose rage increases physical combat resilience and output. Strength and Constitution commonly underpin this class.","tableUse":"Use the class progression card to identify newly acquired features and the separately searchable feature and subclass cards for their operation. Starting gear and saving throw proficiencies apply when this is the starting class; multiclass entry follows the separate multiclassing reference.","referenceFacts":[["Hit Die","d12 per barbarian level"],["Starting HP","12 + CON modifier"],["Later HP per level","1d12 or 7 + CON modifier"],["Armor","Light and medium armor; shields"],["Weapons","Simple and martial weapons"],["Tools","None"],["Saving throws","STR, CON"],["Skills","Choose 2: Animal Handling, Athletics, Intimidation, Nature, Perception, Survival"],["Starting equipment (plus background)","Choose greataxe or any martial melee weapon; choose two handaxes or any simple weapon; explorer’s pack and 4 javelins."],["SRD subclass","Path of the Berserker"]]},
  {"id":"puma-class-barbarian-progression","title":"Barbarian — Level 1–20 Progression","category":"Core Rules","keywords":"character creation class advancement level features martial barbarian barbarian — level 1–20 progression","source":"SRD 5.1 (CC BY 4.0) · Barbarian","summary":"Track the number of levels in this class separately from total character level. The proficiency values shown assume a single-class character; multiclass characters use total level.","tableUse":"At each class level, apply the listed new or improved feature. Use the matching feature cards for mechanics, costs and recovery. ASI means Ability Score Improvement.","referenceFacts":[["Level 1","+2 proficiency · Rage; Unarmored Defense · Rages: 2; rage damage: +2"],["Level 2","+2 proficiency · Reckless Attack; Danger Sense · Rages: 2; rage damage: +2"],["Level 3","+2 proficiency · Primal Path (Berserker: Frenzy) · Rages: 3; rage damage: +2"],["Level 4","+2 proficiency · ASI · Rages: 3; rage damage: +2"],["Level 5","+3 proficiency · Extra Attack; Fast Movement · Rages: 3; rage damage: +2"],["Level 6","+3 proficiency · Path feature (Mindless Rage) · Rages: 4; rage damage: +2"],["Level 7","+3 proficiency · Feral Instinct · Rages: 4; rage damage: +2"],["Level 8","+3 proficiency · ASI · Rages: 4; rage damage: +2"],["Level 9","+4 proficiency · Brutal Critical (1 extra die) · Rages: 4; rage damage: +3"],["Level 10","+4 proficiency · Path feature (Intimidating Presence) · Rages: 4; rage damage: +3"],["Level 11","+4 proficiency · Relentless Rage · Rages: 4; rage damage: +3"],["Level 12","+4 proficiency · ASI · Rages: 5; rage damage: +3"],["Level 13","+5 proficiency · Brutal Critical (2 extra dice) · Rages: 5; rage damage: +3"],["Level 14","+5 proficiency · Path feature (Retaliation) · Rages: 5; rage damage: +3"],["Level 15","+5 proficiency · Persistent Rage · Rages: 5; rage damage: +3"],["Level 16","+5 proficiency · ASI · Rages: 5; rage damage: +4"],["Level 17","+6 proficiency · Brutal Critical (3 extra dice) · Rages: 6; rage damage: +4"],["Level 18","+6 proficiency · Indomitable Might · Rages: 6; rage damage: +4"],["Level 19","+6 proficiency · ASI · Rages: 6; rage damage: +4"],["Level 20","+6 proficiency · Primal Champion · Rages: unlimited; rage damage: +4"]]},
  {"id":"puma-class-barbarian-rage","title":"Barbarian — Rage","category":"Core Rules","keywords":"character creation class advancement level features martial barbarian barbarian — rage","source":"SRD 5.1 (CC BY 4.0) · Barbarian","summary":"Activate rage as a bonus action. Without heavy armor you gain advantage on STR checks/saves, bonus damage on Strength-based melee weapon hits, and resistance to bludgeoning, piercing and slashing. During rage you cannot cast or concentrate on spells.","tableUse":"Rage lasts up to 1 minute. It ends early if you fall unconscious, or if your turn finishes without attacking a hostile creature since your previous turn or taking damage since then. You can voluntarily end it with a bonus action; Persistent Rage changes early termination at level 15.","referenceFacts":[["Class level","1"],["Action","Bonus action"],["Uses per long rest","2 at 1–2; 3 at 3–5; 4 at 6–11; 5 at 12–16; 6 at 17–19; unlimited at 20"],["STR melee damage bonus","+2 at 1–8; +3 at 9–15; +4 at 16–20"],["Recovery","Long rest"]]},
  {"id":"puma-class-barbarian-unarmored-defense","title":"Barbarian — Unarmored Defense","category":"Core Rules","keywords":"character creation class advancement level features martial barbarian barbarian — unarmored defense","source":"SRD 5.1 (CC BY 4.0) · Barbarian","summary":"When not wearing armor, calculate AC from 10 + Dexterity modifier + Constitution modifier. A shield is permitted.","tableUse":"Choose one compatible AC calculation. Add the shield benefit if applicable; do not stack this base formula with another unarmored AC formula.","referenceFacts":[["Class level","1"],["Base AC","10 + DEX + CON"],["Shield","Allowed"]]},
  {"id":"puma-class-barbarian-reckless-attack","title":"Barbarian — Reckless Attack","category":"Core Rules","keywords":"character creation class advancement level features martial barbarian barbarian — reckless attack","source":"SRD 5.1 (CC BY 4.0) · Barbarian","summary":"On your first attack during your turn, you may choose to attack recklessly. Your Strength-based melee weapon attack rolls have advantage for that turn; attacks against you gain advantage until your next turn.","tableUse":"The decision applies to the first attack of your turn. Remember to communicate the defensive cost to the GM.","referenceFacts":[["Class level","2"],["Activation","First attack on your turn"],["Benefit","Advantage on STR melee weapon attacks this turn"],["Risk","Advantage on attacks against you until next turn"]]},
  {"id":"puma-class-barbarian-danger-sense","title":"Barbarian — Danger Sense","category":"Core Rules","keywords":"character creation class advancement level features martial barbarian barbarian — danger sense","source":"SRD 5.1 (CC BY 4.0) · Barbarian","summary":"You have advantage on Dexterity saves against visible dangers, provided you are not blinded, deafened or incapacitated.","tableUse":"Confirm you can see the hazard; it does not grant advantage on every DEX save.","referenceFacts":[["Class level","2"],["Eligible save","DEX against visible effect"],["Excluded states","Blinded, deafened, incapacitated"]]},
  {"id":"puma-class-barbarian-extra-attack-fast-movement","title":"Barbarian — Extra Attack and Fast Movement","category":"Core Rules","keywords":"character creation class advancement level features martial barbarian barbarian — extra attack and fast movement","source":"SRD 5.1 (CC BY 4.0) · Barbarian","summary":"The Attack action on your turn allows two attacks. Your speed increases by 10 ft while not wearing heavy armor.","tableUse":"Extra Attack applies to the Attack action, not every action or reaction that includes an attack. Multiple Extra Attack class features do not stack.","referenceFacts":[["Class level","5"],["Attacks per Attack action","2"],["Speed bonus","+10 ft; no heavy armor"]]},
  {"id":"puma-class-barbarian-feral-instinct","title":"Barbarian — Feral Instinct","category":"Core Rules","keywords":"character creation class advancement level features martial barbarian barbarian — feral instinct","source":"SRD 5.1 (CC BY 4.0) · Barbarian","summary":"Roll initiative with advantage. If surprised at the start of combat and not incapacitated, you may act normally on your first turn if entering rage is the first thing you do.","tableUse":"Spend an available rage to use the surprise exception.","referenceFacts":[["Class level","7"],["Initiative","Advantage"],["Surprise exception","First turn must begin with rage"]]},
  {"id":"puma-class-barbarian-brutal-critical","title":"Barbarian — Brutal Critical","category":"Core Rules","keywords":"character creation class advancement level features martial barbarian barbarian — brutal critical","source":"SRD 5.1 (CC BY 4.0) · Barbarian","summary":"A melee critical hit adds extra weapon damage dice beyond the normal critical-hit damage.","tableUse":"Use additional dice of the weapon’s damage die, not every bonus damage die.","referenceFacts":[["Class level","9"],["Level 9","1 additional die"],["Level 13","2 additional dice"],["Level 17","3 additional dice"]]},
  {"id":"puma-class-barbarian-relentless-rage","title":"Barbarian — Relentless Rage","category":"Core Rules","keywords":"character creation class advancement level features martial barbarian barbarian — relentless rage","source":"SRD 5.1 (CC BY 4.0) · Barbarian","summary":"When reduced to 0 HP during rage without dying outright, attempt a Constitution save to remain at 1 HP instead.","tableUse":"Track the increasing save DC between rests. The feature cannot prevent outright death.","referenceFacts":[["Class level","11"],["Initial DC","10 CON save"],["Later uses","DC increases by 5 after each use"],["Reset","Short or long rest"]]},
  {"id":"puma-class-barbarian-persistent-rage","title":"Barbarian — Persistent Rage","category":"Core Rules","keywords":"character creation class advancement level features martial barbarian barbarian — persistent rage","source":"SRD 5.1 (CC BY 4.0) · Barbarian","summary":"Rage still has its normal duration, but its only early endings are falling unconscious or intentionally ending it.","tableUse":"The usual requirement to attack or take damage each turn no longer ends rage early.","referenceFacts":[["Class level","15"],["Duration","Up to 1 minute"],["Early termination","Unconsciousness or voluntary end"]]},
  {"id":"puma-class-barbarian-indomitable-might","title":"Barbarian — Indomitable Might","category":"Core Rules","keywords":"character creation class advancement level features martial barbarian barbarian — indomitable might","source":"SRD 5.1 (CC BY 4.0) · Barbarian","summary":"If the total of a Strength ability check is below your Strength score, you may substitute the score itself.","tableUse":"This replaces the final check total; it is not an attack or saving throw bonus.","referenceFacts":[["Class level","18"],["Eligible roll","STR ability check"],["Minimum at your option","STR score"]]},
  {"id":"puma-class-barbarian-primal-champion","title":"Barbarian — Primal Champion","category":"Core Rules","keywords":"character creation class advancement level features martial barbarian barbarian — primal champion","source":"SRD 5.1 (CC BY 4.0) · Barbarian","summary":"Increase Strength and Constitution by 4 each, and their maximum values become 24.","tableUse":"Recalculate ability modifiers, maximum HP for all character levels and relevant derived statistics.","referenceFacts":[["Class level","20"],["STR","+4; cap 24"],["CON","+4; cap 24"]]},
  {"id":"puma-class-barbarian-berserker","title":"Barbarian Subclass — Path of the Berserker","category":"Core Rules","keywords":"character creation class advancement level features martial barbarian barbarian subclass — path of the berserker","source":"SRD 5.1 (CC BY 4.0) · Barbarian","summary":"The SRD subclass trades endurance for powerful additional attacks and gains protections and intimidation abilities while developing.","tableUse":"Select the subclass at barbarian level 3. The listed features are gained at the specified barbarian levels.","referenceFacts":[["Level 3 · Frenzy","When entering rage, opt into frenzy. On every subsequent turn during that rage, you may make one melee weapon attack as a bonus action. Gain one exhaustion level when rage ends."],["Level 6 · Mindless Rage","Cannot be charmed or frightened while raging. Effects already active are suspended until rage ends."],["Level 10 · Intimidating Presence","Action: choose a visible creature within 30 ft that can see or hear you. WIS save (DC 8 + proficiency + CHA) or frightened until end of your next turn. Use an action on later turns to extend it to the end of your next turn. Ends if the target finishes its turn beyond 60 ft or out of sight. A successful save prevents use against that creature for 24 hours."],["Level 14 · Retaliation","When a creature within 5 ft damages you, spend your reaction to make one melee weapon attack against it."]]},
  {"id":"puma-class-fighter","title":"Class — Fighter","category":"Core Rules","keywords":"character creation class advancement level features martial fighter class — fighter","source":"SRD 5.1 (CC BY 4.0) · Fighter","summary":"A trained combatant specializing in weapons and battlefield technique. Fighters select a fighting style and develop multiple attacks and recovery abilities.","tableUse":"Use the class progression card to identify newly acquired features and the separately searchable feature and subclass cards for their operation. Starting gear and saving throw proficiencies apply when this is the starting class; multiclass entry follows the separate multiclassing reference.","referenceFacts":[["Hit Die","d10 per fighter level"],["Starting HP","10 + CON modifier"],["Later HP per level","1d10 or 6 + CON modifier"],["Armor","All armor and shields"],["Weapons","Simple and martial weapons"],["Tools","None"],["Saving throws","STR, CON"],["Skills","Choose 2: Acrobatics, Animal Handling, Athletics, History, Insight, Intimidation, Perception, Survival"],["Starting equipment (plus background)","Choose chain mail or leather armor + longbow + 20 arrows; martial weapon + shield or 2 martial weapons; light crossbow + 20 bolts or 2 handaxes; dungeoneer’s or explorer’s pack."],["SRD subclass","Champion"]]},
  {"id":"puma-class-fighter-progression","title":"Fighter — Level 1–20 Progression","category":"Core Rules","keywords":"character creation class advancement level features martial fighter fighter — level 1–20 progression","source":"SRD 5.1 (CC BY 4.0) · Fighter","summary":"Track the number of levels in this class separately from total character level. The proficiency values shown assume a single-class character; multiclass characters use total level.","tableUse":"At each class level, apply the listed new or improved feature. Use the matching feature cards for mechanics, costs and recovery. ASI means Ability Score Improvement.","referenceFacts":[["Level 1","+2 proficiency · Fighting Style; Second Wind"],["Level 2","+2 proficiency · Action Surge (1 use)"],["Level 3","+2 proficiency · Martial Archetype (Champion: Improved Critical)"],["Level 4","+2 proficiency · ASI"],["Level 5","+3 proficiency · Extra Attack (2 attacks)"],["Level 6","+3 proficiency · ASI"],["Level 7","+3 proficiency · Archetype feature (Remarkable Athlete)"],["Level 8","+3 proficiency · ASI"],["Level 9","+4 proficiency · Indomitable (1 use)"],["Level 10","+4 proficiency · Archetype feature (Additional Fighting Style)"],["Level 11","+4 proficiency · Extra Attack (3 attacks)"],["Level 12","+4 proficiency · ASI"],["Level 13","+5 proficiency · Indomitable (2 uses)"],["Level 14","+5 proficiency · ASI"],["Level 15","+5 proficiency · Archetype feature (Superior Critical)"],["Level 16","+5 proficiency · ASI"],["Level 17","+6 proficiency · Action Surge (2 uses); Indomitable (3 uses)"],["Level 18","+6 proficiency · Archetype feature (Survivor)"],["Level 19","+6 proficiency · ASI"],["Level 20","+6 proficiency · Extra Attack (4 attacks)"]]},
  {"id":"puma-class-fighter-fighting-style","title":"Fighter — Fighting Style","category":"Core Rules","keywords":"character creation class advancement level features martial fighter fighter — fighting style","source":"SRD 5.1 (CC BY 4.0) · Fighter","summary":"Choose a fighting style from the six options below. If granted an additional style later, choose a different option.","tableUse":"Apply bonuses only when all equipment and positioning requirements are met. The Protection style requires your reaction and a shield.","referenceFacts":[["Class level","1"],["Archery","+2 to attack rolls using ranged weapons"],["Defense","+1 AC while wearing armor"],["Dueling","+2 damage with a melee weapon held in one hand, no other weapon wielded"],["Great Weapon Fighting","Reroll weapon damage dice showing 1 or 2 when using a two-handed or versatile melee weapon with both hands; keep the new results"],["Protection","Reaction: impose disadvantage on an attack from a visible creature targeting someone other than you within 5 ft of you; must wield shield"],["Two-Weapon Fighting","Include ability modifier on the damage of the second attack"]]},
  {"id":"puma-class-fighter-second-wind","title":"Fighter — Second Wind","category":"Core Rules","keywords":"character creation class advancement level features martial fighter fighter — second wind","source":"SRD 5.1 (CC BY 4.0) · Fighter","summary":"Use a bonus action on your turn to recover 1d10 plus fighter level HP, up to your maximum.","tableUse":"Track this use separately from Hit Dice and resting. Regain access after either type of rest.","referenceFacts":[["Class level","1"],["Healing","1d10 + fighter level"],["Action","Bonus action"],["Recharge","Short or long rest"]]},
  {"id":"puma-class-fighter-action-surge","title":"Fighter — Action Surge","category":"Core Rules","keywords":"character creation class advancement level features martial fighter fighter — action surge","source":"SRD 5.1 (CC BY 4.0) · Fighter","summary":"Take an extra action during your own turn in addition to the regular action. You still have only the normal availability of a bonus action.","tableUse":"At level 17 you can use it twice between rests, but not twice on a single turn.","referenceFacts":[["Class level","2"],["Level 2–16","1 use"],["Level 17–20","2 uses"],["Recharge","Short or long rest"]]},
  {"id":"puma-class-fighter-extra-attack","title":"Fighter — Extra Attack","category":"Core Rules","keywords":"character creation class advancement level features martial fighter fighter — extra attack","source":"SRD 5.1 (CC BY 4.0) · Fighter","summary":"You may make multiple attacks when taking the Attack action on your turn. This number increases with fighter class level.","tableUse":"Do not stack the benefit with another class’s Extra Attack feature. Action Surge can grant an additional Attack action.","referenceFacts":[["Class level","5"],["Level 5–10","2 attacks"],["Level 11–19","3 attacks"],["Level 20","4 attacks"]]},
  {"id":"puma-class-fighter-indomitable","title":"Fighter — Indomitable","category":"Core Rules","keywords":"character creation class advancement level features martial fighter fighter — indomitable","source":"SRD 5.1 (CC BY 4.0) · Fighter","summary":"Reroll a failed saving throw; the replacement roll is mandatory.","tableUse":"This is a limited-use feature, not general advantage. Regain spent uses after a long rest.","referenceFacts":[["Class level","9"],["Level 9–12","1 use"],["Level 13–16","2 uses"],["Level 17–20","3 uses"],["Recharge","Long rest"]]},
  {"id":"puma-class-fighter-champion","title":"Fighter Subclass — Champion","category":"Core Rules","keywords":"character creation class advancement level features martial fighter fighter subclass — champion","source":"SRD 5.1 (CC BY 4.0) · Fighter","summary":"The Champion emphasizes reliable physical checks, improved weapon criticals, an extra fighting style and ongoing recovery at low HP.","tableUse":"Choose the Champion at fighter level 3. Apply its improved critical range to weapon attacks, not general ability checks.","referenceFacts":[["Level 3 · Improved Critical","Weapon attacks critically hit on natural 19 or 20."],["Level 7 · Remarkable Athlete","For STR, DEX or CON checks without proficiency, add half your proficiency bonus rounded up. Increase running long-jump distance by your STR modifier in feet."],["Level 10 · Additional Fighting Style","Choose one additional distinct Fighter Fighting Style."],["Level 15 · Superior Critical","Weapon attacks critically hit on natural 18–20."],["Level 18 · Survivor","At the start of each turn while above 0 HP and at or below half maximum HP, heal 5 + CON modifier HP."]]},
  {"id":"puma-class-rogue","title":"Class — Rogue","category":"Core Rules","keywords":"character creation class advancement level features martial rogue class — rogue","source":"SRD 5.1 (CC BY 4.0) · Rogue","summary":"A skilled specialist in tactical precision, infiltration and problem-solving. Sneak Attack rewards favorable positioning and timing rather than requiring formal stealth.","tableUse":"Use the class progression card to identify newly acquired features and the separately searchable feature and subclass cards for their operation. Starting gear and saving throw proficiencies apply when this is the starting class; multiclass entry follows the separate multiclassing reference.","referenceFacts":[["Hit Die","d8 per rogue level"],["Starting HP","8 + CON modifier"],["Later HP per level","1d8 or 5 + CON modifier"],["Armor","Light armor"],["Weapons","Simple weapons; hand crossbows, longswords, rapiers, shortswords"],["Tools","Thieves’ tools"],["Saving throws","DEX, INT"],["Skills","Choose 4: Acrobatics, Athletics, Deception, Insight, Intimidation, Investigation, Perception, Performance, Persuasion, Sleight of Hand, Stealth"],["Starting equipment (plus background)","Choose rapier or shortsword; shortbow + quiver of 20 arrows or shortsword; burglar’s, dungeoneer’s or explorer’s pack; leather armor, 2 daggers, thieves’ tools."],["SRD subclass","Thief"]]},
  {"id":"puma-class-rogue-progression","title":"Rogue — Level 1–20 Progression","category":"Core Rules","keywords":"character creation class advancement level features martial rogue rogue — level 1–20 progression","source":"SRD 5.1 (CC BY 4.0) · Rogue","summary":"Track the number of levels in this class separately from total character level. The proficiency values shown assume a single-class character; multiclass characters use total level.","tableUse":"At each class level, apply the listed new or improved feature. Use the matching feature cards for mechanics, costs and recovery. ASI means Ability Score Improvement.","referenceFacts":[["Level 1","+2 proficiency · Expertise; Sneak Attack; Thieves’ Cant · Sneak Attack: 1d6"],["Level 2","+2 proficiency · Cunning Action · Sneak Attack: 1d6"],["Level 3","+2 proficiency · Roguish Archetype (Thief: Fast Hands, Second-Story Work) · Sneak Attack: 2d6"],["Level 4","+2 proficiency · ASI · Sneak Attack: 2d6"],["Level 5","+3 proficiency · Uncanny Dodge · Sneak Attack: 3d6"],["Level 6","+3 proficiency · Expertise (2 more choices) · Sneak Attack: 3d6"],["Level 7","+3 proficiency · Evasion · Sneak Attack: 4d6"],["Level 8","+3 proficiency · ASI · Sneak Attack: 4d6"],["Level 9","+4 proficiency · Archetype feature (Supreme Sneak) · Sneak Attack: 5d6"],["Level 10","+4 proficiency · ASI · Sneak Attack: 5d6"],["Level 11","+4 proficiency · Reliable Talent · Sneak Attack: 6d6"],["Level 12","+4 proficiency · ASI · Sneak Attack: 6d6"],["Level 13","+5 proficiency · Archetype feature (Use Magic Device) · Sneak Attack: 7d6"],["Level 14","+5 proficiency · Blindsense · Sneak Attack: 7d6"],["Level 15","+5 proficiency · Slippery Mind · Sneak Attack: 8d6"],["Level 16","+5 proficiency · ASI · Sneak Attack: 8d6"],["Level 17","+6 proficiency · Archetype feature (Thief’s Reflexes) · Sneak Attack: 9d6"],["Level 18","+6 proficiency · Elusive · Sneak Attack: 9d6"],["Level 19","+6 proficiency · ASI · Sneak Attack: 10d6"],["Level 20","+6 proficiency · Stroke of Luck · Sneak Attack: 10d6"]]},
  {"id":"puma-class-rogue-expertise","title":"Rogue — Expertise","category":"Core Rules","keywords":"character creation class advancement level features martial rogue rogue — expertise","source":"SRD 5.1 (CC BY 4.0) · Rogue","summary":"Choose two trained skills, or one trained skill and your thieves’ tools proficiency. Ability checks using the chosen proficiencies double the proficiency bonus. At level 6, add two further choices from eligible skills or thieves’ tools.","tableUse":"Apply doubling only to the relevant checks. Do not repeatedly multiply proficiency if multiple features grant the same benefit.","referenceFacts":[["Class level","1"],["Level 1","2 choices"],["Level 6","2 additional choices"],["Effect","Double proficiency on eligible checks"]]},
  {"id":"puma-class-rogue-sneak-attack","title":"Rogue — Sneak Attack","category":"Core Rules","keywords":"character creation class advancement level features martial rogue rogue — sneak attack","source":"SRD 5.1 (CC BY 4.0) · Rogue","summary":"Once per turn, an attack that hits with a ranged or finesse weapon can deal extra damage when you have advantage. Alternatively, advantage is unnecessary if another enemy of the target is within 5 ft of it, that enemy is not incapacitated, and your attack does not have disadvantage.","tableUse":"The restriction is once per turn, not once per round. A qualifying reaction attack on another creature’s turn may therefore be eligible. Critical hits double the extra damage dice normally.","referenceFacts":[["Class level","1"],["Eligible weapon","Finesse or ranged"],["Frequency","Once per turn"],["Initial damage","1d6"],["Progression","+1d6 each odd rogue level, through 10d6 at level 19"]]},
  {"id":"puma-class-rogue-thieves-cant","title":"Rogue — Thieves’ Cant","category":"Core Rules","keywords":"character creation class advancement level features martial rogue rogue — thieves’ cant","source":"SRD 5.1 (CC BY 4.0) · Rogue","summary":"You know a secret verbal code and simple signs for covert communication. Others trained in the code can understand disguised messages.","tableUse":"Spoken covert messages take four times longer than plain speech. Brief symbols can convey simple warnings, territory information or other signals.","referenceFacts":[["Class level","1"],["Communication","Secret language, signs and symbols"],["Spoken message time","4× ordinary speech"]]},
  {"id":"puma-class-rogue-cunning-action","title":"Rogue — Cunning Action","category":"Core Rules","keywords":"character creation class advancement level features martial rogue rogue — cunning action","source":"SRD 5.1 (CC BY 4.0) · Rogue","summary":"You can use a bonus action each combat turn for Dash, Disengage or Hide.","tableUse":"This does not create a second bonus action; choose the best use for the turn.","referenceFacts":[["Class level","2"],["Action","Bonus action"],["Options","Dash; Disengage; Hide"]]},
  {"id":"puma-class-rogue-uncanny-dodge","title":"Rogue — Uncanny Dodge","category":"Core Rules","keywords":"character creation class advancement level features martial rogue rogue — uncanny dodge","source":"SRD 5.1 (CC BY 4.0) · Rogue","summary":"When a visible attacker hits you with an attack, use your reaction to reduce its damage by half.","tableUse":"Confirm this is an attack hit and you can see its source. It is not a general reduction for saving-throw effects or unseen attacks.","referenceFacts":[["Class level","5"],["Trigger","Hit by visible attacker"],["Cost","Reaction"],["Damage","Half"]]},
  {"id":"puma-class-rogue-evasion","title":"Rogue — Evasion","category":"Core Rules","keywords":"character creation class advancement level features martial rogue rogue — evasion","source":"SRD 5.1 (CC BY 4.0) · Rogue","summary":"For effects allowing a Dexterity save for half damage, a success instead avoids all damage while a failure takes half.","tableUse":"Only apply to effects whose normal successful DEX save halves damage.","referenceFacts":[["Class level","7"],["Successful save","No damage"],["Failed save","Half damage"]]},
  {"id":"puma-class-rogue-reliable-talent","title":"Rogue — Reliable Talent","category":"Core Rules","keywords":"character creation class advancement level features martial rogue rogue — reliable talent","source":"SRD 5.1 (CC BY 4.0) · Rogue","summary":"On ability checks that include your proficiency bonus, any d20 result below 10 may be treated as 10.","tableUse":"Apply to proficient ability checks, not attacks or saving throws.","referenceFacts":[["Class level","11"],["Minimum d20","10"],["Eligible roll","Ability check including proficiency"]]},
  {"id":"puma-class-rogue-blindsense","title":"Rogue — Blindsense","category":"Core Rules","keywords":"character creation class advancement level features martial rogue rogue — blindsense","source":"SRD 5.1 (CC BY 4.0) · Rogue","summary":"If you can hear, you know the location of hidden or invisible creatures within 10 ft.","tableUse":"Location awareness is not the same as actual sight; apply normal visibility rules where relevant.","referenceFacts":[["Class level","14"],["Range","10 ft"],["Requirement","Able to hear"]]},
  {"id":"puma-class-rogue-slippery-mind","title":"Rogue — Slippery Mind","category":"Core Rules","keywords":"character creation class advancement level features martial rogue rogue — slippery mind","source":"SRD 5.1 (CC BY 4.0) · Rogue","summary":"Add proficiency in Wisdom saving throws.","tableUse":"Recalculate the Wisdom save on the character sheet.","referenceFacts":[["Class level","15"],["Proficiency","WIS saving throws"]]},
  {"id":"puma-class-rogue-elusive","title":"Rogue — Elusive","category":"Core Rules","keywords":"character creation class advancement level features martial rogue rogue — elusive","source":"SRD 5.1 (CC BY 4.0) · Rogue","summary":"Attack rolls against you cannot have advantage unless you are incapacitated.","tableUse":"Apply the restriction even when the attacker would ordinarily gain advantage from another effect.","referenceFacts":[["Class level","18"],["Effect","No advantage on attacks against you"],["Exception","Incapacitated"]]},
  {"id":"puma-class-rogue-stroke-of-luck","title":"Rogue — Stroke of Luck","category":"Core Rules","keywords":"character creation class advancement level features martial rogue rogue — stroke of luck","source":"SRD 5.1 (CC BY 4.0) · Rogue","summary":"After missing in an attack against a target in range, you may change the result to a hit. Instead, this feature can turn a failed ability check’s d20 result into 20.","tableUse":"The attack becomes a hit, not automatically a critical hit. Either use spends the same limited resource.","referenceFacts":[["Class level","20"],["Uses","1"],["Recharge","Short or long rest"]]},
  {"id":"puma-class-rogue-thief","title":"Rogue Subclass — Thief","category":"Core Rules","keywords":"character creation class advancement level features martial rogue rogue subclass — thief","source":"SRD 5.1 (CC BY 4.0) · Rogue","summary":"The Thief specializes in quick manipulation, climbing, stealth, magic item use and acting early in an encounter.","tableUse":"Choose Thief at rogue level 3. Fast Hands uses the existing Cunning Action bonus action and does not automatically permit activation of magic items.","referenceFacts":[["Level 3 · Fast Hands","Use Cunning Action to make a DEX (Sleight of Hand) check, use thieves’ tools to disarm a trap or open a lock, or take Use an Object."],["Level 3 · Second-Story Work","Climbing costs no extra movement; running jump distance increases by DEX modifier in feet."],["Level 9 · Supreme Sneak","Advantage on DEX (Stealth) check when moving no more than half your speed that turn."],["Level 13 · Use Magic Device","Ignore class, race and level prerequisites to use magical items; other requirements still apply."],["Level 17 · Thief’s Reflexes","Take two turns in the first combat round, at normal initiative and initiative minus 10. Unavailable if surprised."]]},
  {"id":"puma-class-multiclass-feature-overlap","title":"Multiclassing — Overlapping Martial Features","category":"Core Rules","keywords":"character creation class advancement level features martial multiclassing multiclassing — overlapping martial features","source":"SRD 5.1 (CC BY 4.0) · Multiclassing","summary":"Features from separate classes do not multiply identical Extra Attack benefits. If you already have Unarmored Defense, another class does not grant that feature again. The class-level rules for differentiated abilities still apply.","tableUse":"Use total character level for proficiency and individual class level for class features. Refer to the relevant class progression and feature cards.","referenceFacts":[["Extra Attack","Use the applicable number of attacks, not a sum of separate class benefits"],["Unarmored Defense","Not acquired a second time"],["Fighting Style","Do not select the same style more than once"]]}
,
  // GMK Puma rules reference batch 3 — monk, paladin, ranger.
  {"id":"puma-class-monk","title":"Class — Monk","category":"Core Rules","keywords":"character creation class advancement level features martial monk class — monk","source":"SRD 5.1 (CC BY 4.0) · Monk","summary":"A mobile unarmored specialist employing martial discipline and a limited ki reserve. Dexterity and Wisdom guide many of the class’s abilities.","tableUse":"Use the class progression card to identify newly acquired features and the separately searchable feature and subclass cards for their operation. Starting gear and saving throw proficiencies apply when this is the starting class; multiclass entry follows the separate multiclassing reference.","referenceFacts":[["Hit Die","d8 per monk level"],["Starting HP","8 + CON modifier"],["Later HP per level","1d8 or 5 + CON modifier"],["Armor","None"],["Weapons","Simple weapons and shortswords"],["Tools","One artisan tool type or musical instrument"],["Saving throws","STR, DEX"],["Skills","Choose 2: Acrobatics, Athletics, History, Insight, Religion, Stealth"],["Starting equipment (plus background)","Shortsword or simple weapon; dungeoneer’s or explorer’s pack; 10 darts."],["SRD subclass","Way of the Open Hand"]]},
  {"id":"puma-class-monk-progression","title":"Monk — Level 1–20 Progression","category":"Core Rules","keywords":"character creation class advancement level features martial monk monk — level 1–20 progression","source":"SRD 5.1 (CC BY 4.0) · Monk","summary":"Track the number of levels in this class separately from total character level. The proficiency values shown assume a single-class character; multiclass characters use total level.","tableUse":"At each class level, apply the listed new or improved feature. Use the matching feature cards for mechanics, costs and recovery. ASI means Ability Score Improvement.","referenceFacts":[["Level 1","+2 proficiency · Unarmored Defense; Martial Arts · Martial Arts 1d4; Ki 0; unarmored speed +0 ft"],["Level 2","+2 proficiency · Ki; Unarmored Movement · Martial Arts 1d4; Ki 2; unarmored speed +10 ft"],["Level 3","+2 proficiency · Tradition (Open Hand Technique); Deflect Missiles · Martial Arts 1d4; Ki 3; unarmored speed +10 ft"],["Level 4","+2 proficiency · ASI; Slow Fall · Martial Arts 1d4; Ki 4; unarmored speed +10 ft"],["Level 5","+3 proficiency · Extra Attack; Stunning Strike · Martial Arts 1d6; Ki 5; unarmored speed +10 ft"],["Level 6","+3 proficiency · Ki-Empowered Strikes; tradition (Wholeness of Body) · Martial Arts 1d6; Ki 6; unarmored speed +15 ft"],["Level 7","+3 proficiency · Evasion; Stillness of Mind · Martial Arts 1d6; Ki 7; unarmored speed +15 ft"],["Level 8","+3 proficiency · ASI · Martial Arts 1d6; Ki 8; unarmored speed +15 ft"],["Level 9","+4 proficiency · Wall/liquid movement · Martial Arts 1d6; Ki 9; unarmored speed +15 ft"],["Level 10","+4 proficiency · Purity of Body · Martial Arts 1d6; Ki 10; unarmored speed +20 ft"],["Level 11","+4 proficiency · Tradition (Tranquility) · Martial Arts 1d8; Ki 11; unarmored speed +20 ft"],["Level 12","+4 proficiency · ASI · Martial Arts 1d8; Ki 12; unarmored speed +20 ft"],["Level 13","+5 proficiency · Tongue of the Sun and Moon · Martial Arts 1d8; Ki 13; unarmored speed +20 ft"],["Level 14","+5 proficiency · Diamond Soul · Martial Arts 1d8; Ki 14; unarmored speed +25 ft"],["Level 15","+5 proficiency · Timeless Body · Martial Arts 1d8; Ki 15; unarmored speed +25 ft"],["Level 16","+5 proficiency · ASI · Martial Arts 1d8; Ki 16; unarmored speed +25 ft"],["Level 17","+6 proficiency · Tradition (Quivering Palm) · Martial Arts 1d10; Ki 17; unarmored speed +25 ft"],["Level 18","+6 proficiency · Empty Body · Martial Arts 1d10; Ki 18; unarmored speed +30 ft"],["Level 19","+6 proficiency · ASI · Martial Arts 1d10; Ki 19; unarmored speed +30 ft"],["Level 20","+6 proficiency · Perfect Self · Martial Arts 1d10; Ki 20; unarmored speed +30 ft"]]},
  {"id":"puma-class-monk-martial-arts","title":"Monk — Martial Arts and Unarmored Defense","category":"Core Rules","keywords":"character creation class advancement level features martial monk monk — martial arts and unarmored defense","source":"SRD 5.1 (CC BY 4.0) · Monk","summary":"When unarmored and not using a shield, AC equals 10 + DEX modifier + WIS modifier. With only monk weapons or unarmed strikes and neither armor nor shield, you can use DEX instead of STR for attacks and damage, substitute the Martial Arts die for normal weapon damage, and make one bonus-action unarmed strike after an eligible Attack action on your turn.","tableUse":"Monk weapons are shortswords or simple melee weapons without the heavy or two-handed property. Use only one base AC formula; the bonus-action strike still consumes your bonus action.","referenceFacts":[["Class level","1"],["AC","10 + DEX + WIS"],["Martial Arts die","d4: 1–4; d6: 5–10; d8: 11–16; d10: 17–20"],["Weapon rule","Shortsword or eligible simple melee weapon"]]},
  {"id":"puma-class-monk-ki","title":"Monk — Ki and Basic Ki Techniques","category":"Core Rules","keywords":"character creation class advancement level features martial monk monk — ki and basic ki techniques","source":"SRD 5.1 (CC BY 4.0) · Monk","summary":"Your ki maximum equals monk level once you reach level 2. Spent ki returns after a short or long rest containing at least 30 minutes of meditation. Ki features that require saves use 8 + proficiency + WIS modifier.","tableUse":"Track ki points as one shared pool. Confirm a feature’s action cost and available ki before resolving.","referenceFacts":[["Class level","2"],["Ki save DC","8 + proficiency + WIS"],["Flurry of Blows","1 ki immediately after Attack action: two unarmed strikes as bonus action"],["Patient Defense","1 ki: Dodge as bonus action"],["Step of the Wind","1 ki: Disengage or Dash as bonus action; double jump distance this turn"],["Recovery","Short or long rest, 30 minutes meditation"]]},
  {"id":"puma-class-monk-movement","title":"Monk — Unarmored Movement","category":"Core Rules","keywords":"character creation class advancement level features martial monk monk — unarmored movement","source":"SRD 5.1 (CC BY 4.0) · Monk","summary":"Your speed increases when you have neither armor nor shield. At level 9 you can move across liquids and up vertical surfaces during your turn without falling during that movement.","tableUse":"Check your monk level for the actual movement bonus.","referenceFacts":[["Class level","2"],["Levels 2–5","+10 ft"],["6–9","+15 ft"],["10–13","+20 ft"],["14–17","+25 ft"],["18–20","+30 ft"]]},
  {"id":"puma-class-monk-deflect-missiles","title":"Monk — Deflect Missiles","category":"Core Rules","keywords":"character creation class advancement level features martial monk monk — deflect missiles","source":"SRD 5.1 (CC BY 4.0) · Monk","summary":"React to being hit by a ranged weapon attack and reduce its damage by 1d10 + DEX modifier + monk level. If reduced to zero, catch the missile if it fits in one hand and a hand is free. Spend 1 ki to throw the caught missile as part of that reaction.","tableUse":"The return attack is proficient and treats the caught object as a monk weapon; normal/long range 20/60 ft.","referenceFacts":[["Class level","3"],["Reduction","1d10 + DEX + monk level"],["Return cost","1 ki after catching"],["Range","20/60 ft"]]},
  {"id":"puma-class-monk-slow-fall","title":"Monk — Slow Fall","category":"Core Rules","keywords":"character creation class advancement level features martial monk monk — slow fall","source":"SRD 5.1 (CC BY 4.0) · Monk","summary":"As a reaction when falling, reduce the falling damage by five times your monk level.","tableUse":"Apply the reduction to fall damage rather than preventing the fall.","referenceFacts":[["Class level","4"],["Damage reduction","5 × monk level"],["Action","Reaction"]]},
  {"id":"puma-class-monk-stunning-strike","title":"Monk — Extra Attack and Stunning Strike","category":"Core Rules","keywords":"character creation class advancement level features martial monk monk — extra attack and stunning strike","source":"SRD 5.1 (CC BY 4.0) · Monk","summary":"Take two attacks when using the Attack action on your turn. When you hit a creature with a melee weapon attack, you may spend 1 ki; a failed CON save against your ki DC stuns it through the end of your next turn.","tableUse":"Extra Attack does not stack with another class’s Extra Attack. Stunning Strike is triggered by a hit, not a separate action.","referenceFacts":[["Class level","5"],["Attack action","2 attacks"],["Stun cost","1 ki"],["Save","CON vs ki DC"]]},
  {"id":"puma-class-monk-empowered-strikes","title":"Monk — Ki-Empowered Strikes","category":"Core Rules","keywords":"character creation class advancement level features martial monk monk — ki-empowered strikes","source":"SRD 5.1 (CC BY 4.0) · Monk","summary":"Your unarmed strikes are considered magical for overcoming nonmagical attack and damage resistance or immunity.","tableUse":"This does not automatically make every wielded weapon magical.","referenceFacts":[["Class level","6"],["Applies to","Unarmed strikes"]]},
  {"id":"puma-class-monk-evasion-mind","title":"Monk — Evasion and Stillness of Mind","category":"Core Rules","keywords":"character creation class advancement level features martial monk monk — evasion and stillness of mind","source":"SRD 5.1 (CC BY 4.0) · Monk","summary":"When a DEX save would normally halve incoming damage, take none on success and half on failure. You can use an action to end one effect on yourself causing charm or fear.","tableUse":"Evasion is not a blanket immunity to damage; Stillness of Mind spends an action.","referenceFacts":[["Class level","7"],["Evasion success/failure","None / half damage"],["Stillness","Action ends one charm or fear effect"]]},
  {"id":"puma-class-monk-purity-tongue","title":"Monk — Purity of Body / Tongue of the Sun and Moon","category":"Core Rules","keywords":"character creation class advancement level features martial monk monk — purity of body / tongue of the sun and moon","source":"SRD 5.1 (CC BY 4.0) · Monk","summary":"At level 10, gain immunity to poison and disease. At level 13, you understand every spoken language, and creatures capable of understanding any language can understand your speech.","tableUse":"These are separate features gained at different monk levels.","referenceFacts":[["Class level","10 and 13"],["Level 10","Poison and disease immunity"],["Level 13","Universal spoken communication"]]},
  {"id":"puma-class-monk-diamond-soul","title":"Monk — Diamond Soul","category":"Core Rules","keywords":"character creation class advancement level features martial monk monk — diamond soul","source":"SRD 5.1 (CC BY 4.0) · Monk","summary":"Gain proficiency in all saving throws. On failing a save, you may spend 1 ki to reroll and must accept the replacement result.","tableUse":"Update the saving throw proficiencies on the sheet, and spend ki only after a failed save.","referenceFacts":[["Class level","14"],["Saves","All proficient"],["Reroll cost","1 ki"]]},
  {"id":"puma-class-monk-timeless-body","title":"Monk — Timeless Body","category":"Core Rules","keywords":"character creation class advancement level features martial monk monk — timeless body","source":"SRD 5.1 (CC BY 4.0) · Monk","summary":"You do not suffer age-related frailty, cannot be magically aged, and need neither food nor water. Natural death from old age remains possible.","tableUse":"Do not confuse immunity to magical aging with immortality.","referenceFacts":[["Class level","15"],["Food/water","Not required"],["Aging","Natural lifespan still applies"]]},
  {"id":"puma-class-monk-empty-body","title":"Monk — Empty Body","category":"Core Rules","keywords":"character creation class advancement level features martial monk monk — empty body","source":"SRD 5.1 (CC BY 4.0) · Monk","summary":"Spend an action and 4 ki to turn invisible for 1 minute and gain resistance to all damage except force during that time. Alternatively, spend 8 ki to cast Astral Projection without material components; you cannot bring others.","tableUse":"Track the one-minute duration and ki costs separately from your other techniques.","referenceFacts":[["Class level","18"],["Invisibility","4 ki; action; 1 minute"],["Resistance","All except force"],["Astral Projection","8 ki; no materials; self only"]]},
  {"id":"puma-class-monk-perfect-self","title":"Monk — Perfect Self","category":"Core Rules","keywords":"character creation class advancement level features martial monk monk — perfect self","source":"SRD 5.1 (CC BY 4.0) · Monk","summary":"Upon rolling initiative with no ki remaining, recover 4 ki.","tableUse":"Only triggers if the pool is empty when initiative is rolled.","referenceFacts":[["Class level","20"],["Recovery","4 ki"],["Requirement","0 current ki at initiative"]]},
  {"id":"puma-class-monk-open-hand","title":"Monk Subclass — Way of the Open Hand","category":"Core Rules","keywords":"character creation class advancement level features martial monk monk subclass — way of the open hand","source":"SRD 5.1 (CC BY 4.0) · Monk","summary":"The Open Hand tradition enhances the monk’s Flurry of Blows, grants self-healing and protects the monk through meditation.","tableUse":"Choose the tradition at level 3. Its attack effects use the monk ki save DC.","referenceFacts":[["Level 3 · Open Hand Technique","Each successful Flurry of Blows strike may force a DEX save or knock the target prone; force a STR save or push it up to 15 ft; or prevent reactions through the end of your next turn (no save). Choose one effect per hit."],["Level 6 · Wholeness of Body","Action: heal yourself for 3 × monk level HP. Once per long rest."],["Level 11 · Tranquility","After long rest gain Sanctuary until the next long rest starts, unless ended normally. Save DC 8 + WIS + proficiency."],["Level 17 · Quivering Palm","On unarmed hit spend 3 ki to establish vibrations lasting monk level days. As an action while on the same plane, end vibrations: target CON save or drop to 0 HP; success takes 10d10 necrotic. One target at a time; may dismiss harmlessly without action."]]},
  {"id":"puma-class-paladin","title":"Class — Paladin","category":"Core Rules","keywords":"character creation class advancement level features martial paladin class — paladin","source":"SRD 5.1 (CC BY 4.0) · Paladin","summary":"A martial defender combining weapon expertise, a divine healing pool, oath abilities, magical auras and prepared divine spells.","tableUse":"Use the class progression card to identify newly acquired features and the separately searchable feature and subclass cards for their operation. Starting gear and saving throw proficiencies apply when this is the starting class; multiclass entry follows the separate multiclassing reference.","referenceFacts":[["Hit Die","d10 per paladin level"],["Starting HP","10 + CON modifier"],["Later HP per level","1d10 or 6 + CON modifier"],["Armor","All armor, shields"],["Weapons","Simple and martial weapons"],["Tools","None"],["Saving throws","WIS, CHA"],["Skills","Choose 2: Athletics, Insight, Intimidation, Medicine, Persuasion, Religion"],["Starting equipment (plus background)","Martial weapon and shield or 2 martial weapons; 5 javelins or simple melee weapon; priest’s or explorer’s pack; chain mail and holy symbol."],["SRD subclass","Oath of Devotion"]]},
  {"id":"puma-class-paladin-progression","title":"Paladin — Level 1–20 Progression","category":"Core Rules","keywords":"character creation class advancement level features martial paladin paladin — level 1–20 progression","source":"SRD 5.1 (CC BY 4.0) · Paladin","summary":"Track the number of levels in this class separately from total character level. The proficiency values shown assume a single-class character; multiclass characters use total level.","tableUse":"At each class level, apply the listed new or improved feature. Use the matching feature cards for mechanics, costs and recovery. ASI means Ability Score Improvement.","referenceFacts":[["Level 1","+2 proficiency · Divine Sense; Lay on Hands · Slots 1st→5th: —; healing pool 5 HP"],["Level 2","+2 proficiency · Fighting Style; Spellcasting; Divine Smite · Slots 1st→5th: 2; healing pool 10 HP"],["Level 3","+2 proficiency · Divine Health; Sacred Oath (Devotion) · Slots 1st→5th: 3; healing pool 15 HP"],["Level 4","+2 proficiency · ASI · Slots 1st→5th: 3; healing pool 20 HP"],["Level 5","+3 proficiency · Extra Attack · Slots 1st→5th: 4/2; healing pool 25 HP"],["Level 6","+3 proficiency · Aura of Protection · Slots 1st→5th: 4/2; healing pool 30 HP"],["Level 7","+3 proficiency · Oath feature (Aura of Devotion) · Slots 1st→5th: 4/3; healing pool 35 HP"],["Level 8","+3 proficiency · ASI · Slots 1st→5th: 4/3; healing pool 40 HP"],["Level 9","+4 proficiency · 3rd-level slots · Slots 1st→5th: 4/3/2; healing pool 45 HP"],["Level 10","+4 proficiency · Aura of Courage · Slots 1st→5th: 4/3/2; healing pool 50 HP"],["Level 11","+4 proficiency · Improved Divine Smite · Slots 1st→5th: 4/3/3; healing pool 55 HP"],["Level 12","+4 proficiency · ASI · Slots 1st→5th: 4/3/3; healing pool 60 HP"],["Level 13","+5 proficiency · 4th-level slot · Slots 1st→5th: 4/3/3/1; healing pool 65 HP"],["Level 14","+5 proficiency · Cleansing Touch · Slots 1st→5th: 4/3/3/1; healing pool 70 HP"],["Level 15","+5 proficiency · Oath feature (Purity of Spirit) · Slots 1st→5th: 4/3/3/2; healing pool 75 HP"],["Level 16","+5 proficiency · ASI · Slots 1st→5th: 4/3/3/2; healing pool 80 HP"],["Level 17","+6 proficiency · 5th-level slot · Slots 1st→5th: 4/3/3/3/1; healing pool 85 HP"],["Level 18","+6 proficiency · Aura radii increase · Slots 1st→5th: 4/3/3/3/1; healing pool 90 HP"],["Level 19","+6 proficiency · ASI · Slots 1st→5th: 4/3/3/3/2; healing pool 95 HP"],["Level 20","+6 proficiency · Oath feature (Holy Nimbus) · Slots 1st→5th: 4/3/3/3/2; healing pool 100 HP"]]},
  {"id":"puma-class-paladin-divine-sense","title":"Paladin — Divine Sense","category":"Core Rules","keywords":"character creation class advancement level features martial paladin paladin — divine sense","source":"SRD 5.1 (CC BY 4.0) · Paladin","summary":"Use an action to detect the location and type, not identity, of any celestial, fiend or undead within 60 ft and not behind total cover, until the end of your next turn. Also sense consecrated or desecrated objects and places in range.","tableUse":"Do not use it as universal alignment or intent detection.","referenceFacts":[["Class level","1"],["Range","60 ft, excludes total cover"],["Uses","1 + CHA modifier"],["Recharge","Long rest"]]},
  {"id":"puma-class-paladin-lay-on-hands","title":"Paladin — Lay on Hands","category":"Core Rules","keywords":"character creation class advancement level features martial paladin paladin — lay on hands","source":"SRD 5.1 (CC BY 4.0) · Paladin","summary":"A paladin has a healing pool of five points per paladin level. As an action, touch a creature and spend points to restore its HP. Instead, spend 5 points for each disease cured or poison neutralized; multiple can be treated in one action.","tableUse":"The ability does not affect undead or constructs. Record pool expenditure, not merely the number of times used.","referenceFacts":[["Class level","1"],["Healing pool","5 × paladin level"],["Cure cost","5 points each disease or poison"],["Recovery","Long rest"]]},
  {"id":"puma-class-paladin-fighting-style","title":"Paladin — Fighting Style","category":"Core Rules","keywords":"character creation class advancement level features martial paladin paladin — fighting style","source":"SRD 5.1 (CC BY 4.0) · Paladin","summary":"Choose Defense, Dueling, Great Weapon Fighting or Protection. You cannot select the same fighting style twice.","tableUse":"See Fighter — Fighting Style for the full mechanical explanation of these four options; other fighter styles are not paladin options in SRD 5.1.","referenceFacts":[["Class level","2"],["Defense","+1 AC armored"],["Dueling","+2 damage, one melee weapon in one hand, no other weapon"],["Great Weapon Fighting","Reroll 1s and 2s with eligible two-handed melee weapons; keep replacements"],["Protection","Shield and reaction impose disadvantage on visible attack against another target within 5 ft of you"]]},
  {"id":"puma-class-paladin-spellcasting","title":"Paladin — Spellcasting — Preparation and Slots","category":"Core Rules","keywords":"character creation class advancement level features martial paladin paladin — spellcasting — preparation and slots","source":"SRD 5.1 (CC BY 4.0) · Paladin","summary":"Select spells from the paladin list after a long rest. Prepared count equals max(1, CHA modifier + half paladin level rounded down). Select levels for which you have slots; use a slot equal to or higher than the spell level. Oath spells are always prepared and do not use the prepared count.","tableUse":"Preparation requires at least one minute per spell level per prepared spell. Casting does not erase a prepared spell. For a multiclass character use the multiclass casting rules.","referenceFacts":[["Class level","2"],["Ability","CHA"],["Save DC","8 + proficiency + CHA"],["Spell attack","Proficiency + CHA"],["Focus","Holy symbol"],["Slots recover","Long rest"],["Prepared spell count","Max(1, CHA modifier + floor(paladin level/2))"]]},
  {"id":"puma-class-paladin-divine-smite","title":"Paladin — Divine Smite and Improved Divine Smite","category":"Core Rules","keywords":"character creation class advancement level features martial paladin paladin — divine smite and improved divine smite","source":"SRD 5.1 (CC BY 4.0) · Paladin","summary":"When a melee weapon attack hits, you may expend a spell slot for 2d8 radiant using a level-1 slot, adding 1d8 per higher slot level to a base maximum of 5d8. Against an undead or fiend add another 1d8. At paladin level 11, every melee weapon hit also deals an extra 1d8 radiant without spending a slot.","tableUse":"Declare the slot expenditure after a hit; Improved Divine Smite stacks with the slot-powered damage. Critical hits use the normal damage-dice rules.","referenceFacts":[["Class level","2 and 11"],["Level 2","Slot-powered smite"],["Base damage","2d8 +1d8 per slot level above 1; cap 5d8"],["Undead or fiend","Extra 1d8"],["Level 11","Always +1d8 radiant on melee weapon hits"]]},
  {"id":"puma-class-paladin-health-oath","title":"Paladin — Divine Health and Sacred Oath","category":"Core Rules","keywords":"character creation class advancement level features martial paladin paladin — divine health and sacred oath","source":"SRD 5.1 (CC BY 4.0) · Paladin","summary":"Gain immunity to disease and choose a sacred oath. Oath spells are always prepared when unlocked. Channel Divinity becomes available for one selected oath option, with any saving throw using your paladin spell save DC.","tableUse":"The oath gives features at paladin levels 3, 7, 15 and 20. Channel Divinity recharges on either short or long rest.","referenceFacts":[["Class level","3"],["Disease","Immune"],["Channel Divinity","1 use per short or long rest"],["Oath spells","Do not count against prepared limit"]]},
  {"id":"puma-class-paladin-extra-attack","title":"Paladin — Extra Attack","category":"Core Rules","keywords":"character creation class advancement level features martial paladin paladin — extra attack","source":"SRD 5.1 (CC BY 4.0) · Paladin","summary":"You can make two attacks as part of the Attack action on your turn.","tableUse":"Do not add this feature to another class’s Extra Attack.","referenceFacts":[["Class level","5"],["Attacks","2"]]},
  {"id":"puma-class-paladin-auras","title":"Paladin — Aura of Protection and Aura of Courage","category":"Core Rules","keywords":"character creation class advancement level features martial paladin paladin — aura of protection and aura of courage","source":"SRD 5.1 (CC BY 4.0) · Paladin","summary":"At level 6 you and friendly creatures in range receive a saving-throw bonus equal to CHA modifier (minimum +1). At level 10 you and allies in range cannot be frightened. You must be conscious to provide these benefits.","tableUse":"Use the current aura radius from the paladin’s position; these features grow at level 18.","referenceFacts":[["Class level","6 and 10"],["Aura of Protection","Saving throws"],["Aura of Courage","Prevents frightened condition"],["Radius","10 ft until level 18; then 30 ft"]]},
  {"id":"puma-class-paladin-cleansing-touch","title":"Paladin — Cleansing Touch","category":"Core Rules","keywords":"character creation class advancement level features martial paladin paladin — cleansing touch","source":"SRD 5.1 (CC BY 4.0) · Paladin","summary":"Use an action to end one spell on yourself or a willing creature you touch.","tableUse":"Track the limited pool of uses; a different kind of effect is not necessarily a spell.","referenceFacts":[["Class level","14"],["Uses","CHA modifier, minimum 1"],["Recovery","Long rest"],["Action","Action; touch"]]},
  {"id":"puma-class-paladin-devotion","title":"Paladin Subclass — Oath of Devotion","category":"Core Rules","keywords":"character creation class advancement level features martial paladin paladin subclass — oath of devotion","source":"SRD 5.1 (CC BY 4.0) · Paladin","summary":"The devotion oath emphasizes truthfulness, courage, compassion, honorable conduct and responsible protection. Work with the GM on how the oath applies in your campaign.","tableUse":"The Devotion Channel Divinity options share one use. Oath spells listed below are always prepared at the corresponding paladin levels.","referenceFacts":[["Level 3 · Sacred Weapon","Action: imbue held weapon for 1 minute; attack bonus equals CHA modifier, minimum +1. Weapon becomes magical if needed, emits bright light 20 ft then dim 20 ft. May end voluntarily during another action, or if no longer carrying/holding weapon or unconscious."],["Level 3 · Turn the Unholy","Action: each fiend/undead within 30 ft that can see or hear you makes WIS save. Failure: turned for 1 min or until damaged; moves away, avoids entering 30 ft, cannot react, action only Dash or escape impediment, Dodge if unable to move."],["Level 7 · Aura of Devotion","While conscious, you and friendly creatures within 10 ft cannot be charmed; 30 ft at level 18."],["Level 15 · Purity of Spirit","Permanent Protection from Evil and Good effect."],["Level 20 · Holy Nimbus","Action: 1 minute, bright light 30 ft and dim light 30 ft more; enemies beginning turn in bright zone take 10 radiant; advantage on saves vs spells cast by undead/fiends. Once per long rest."],["Oath spells at level 3","Protection from Evil and Good; Sanctuary"],["Level 5","Lesser Restoration; Zone of Truth"],["Level 9","Beacon of Hope; Dispel Magic"],["Level 13","Freedom of Movement; Guardian of Faith"],["Level 17","Commune; Flame Strike"]]},
  {"id":"puma-class-paladin-oath-adjudication","title":"Paladin — Oath Adjudication","category":"Core Rules","keywords":"character creation class advancement level features martial paladin paladin — oath adjudication","source":"SRD 5.1 (CC BY 4.0) · Paladin","summary":"When a paladin breaches an oath, the GM and player should consider the circumstances, choices and consequences. Recommitment or a roleplayed path to reconciliation can address a lapse; a deliberate, persistent repudiation may warrant further GM-directed consequences.","tableUse":"This is a narrative judgment, not an automated alignment punishment. Discuss changes to character abilities with the player.","referenceFacts":[["Default","GM adjudication"],["Campaign choice","Oath duties and consequences disclosed to player"]]},
  {"id":"puma-class-paladin-spell-list","title":"Paladin — SRD Spell List","category":"Core Rules","keywords":"character creation class advancement level features martial paladin paladin — srd spell list","source":"SRD 5.1 (CC BY 4.0) · Paladin","summary":"Spells listed by spell level. The class must prepare eligible spells and have available slots. Oath spells are listed separately under the subclass.","tableUse":"Search individual spells in the spell library for their mechanics. Some spell descriptions are not yet in GMK and will be added or expanded during the spell-library completion pass.","referenceFacts":[["1st","Bless; Command; Cure Wounds; Detect Evil and Good; Detect Magic; Detect Poison and Disease; Divine Favor; Heroism; Protection from Evil and Good; Purify Food and Drink; Shield of Faith"],["2nd","Aid; Branding Smite; Find Steed; Lesser Restoration; Locate Object; Magic Weapon; Protection from Poison; Zone of Truth"],["3rd","Create Food and Water; Daylight; Dispel Magic; Magic Circle; Remove Curse; Revivify"],["4th","Banishment; Death Ward; Locate Creature"],["5th","Dispel Evil and Good; Geas; Raise Dead"]]},
  {"id":"puma-class-ranger","title":"Class — Ranger","category":"Core Rules","keywords":"character creation class advancement level features martial ranger class — ranger","source":"SRD 5.1 (CC BY 4.0) · Ranger","summary":"An exploration and combat specialist with favored enemies and environments, adaptable martial technique, and a limited list of nature spells known.","tableUse":"Use the class progression card to identify newly acquired features and the separately searchable feature and subclass cards for their operation. Starting gear and saving throw proficiencies apply when this is the starting class; multiclass entry follows the separate multiclassing reference.","referenceFacts":[["Hit Die","d10 per ranger level"],["Starting HP","10 + CON modifier"],["Later HP per level","1d10 or 6 + CON modifier"],["Armor","Light, medium armor and shields"],["Weapons","Simple and martial weapons"],["Tools","None"],["Saving throws","STR, DEX"],["Skills","Choose 3: Animal Handling, Athletics, Insight, Investigation, Nature, Perception, Stealth, Survival"],["Starting equipment (plus background)","Scale mail or leather armor; 2 shortswords or 2 simple melee weapons; dungeoneer’s or explorer’s pack; longbow and quiver with 20 arrows."],["SRD subclass","Hunter"]]},
  {"id":"puma-class-ranger-progression","title":"Ranger — Level 1–20 Progression","category":"Core Rules","keywords":"character creation class advancement level features martial ranger ranger — level 1–20 progression","source":"SRD 5.1 (CC BY 4.0) · Ranger","summary":"Track the number of levels in this class separately from total character level. The proficiency values shown assume a single-class character; multiclass characters use total level.","tableUse":"At each class level, apply the listed new or improved feature. Use the matching feature cards for mechanics, costs and recovery. ASI means Ability Score Improvement.","referenceFacts":[["Level 1","+2 proficiency · Favored Enemy; Natural Explorer · Spells known: 0; slots 1st→5th: —"],["Level 2","+2 proficiency · Fighting Style; Spellcasting · Spells known: 2; slots 1st→5th: 2"],["Level 3","+2 proficiency · Archetype (Hunter’s Prey); Primeval Awareness · Spells known: 3; slots 1st→5th: 3"],["Level 4","+2 proficiency · ASI · Spells known: 3; slots 1st→5th: 3"],["Level 5","+3 proficiency · Extra Attack · Spells known: 4; slots 1st→5th: 4/2"],["Level 6","+3 proficiency · Favored Enemy and Natural Explorer improvements · Spells known: 4; slots 1st→5th: 4/2"],["Level 7","+3 proficiency · Archetype feature (Defensive Tactics) · Spells known: 5; slots 1st→5th: 4/3"],["Level 8","+3 proficiency · ASI; Land’s Stride · Spells known: 5; slots 1st→5th: 4/3"],["Level 9","+4 proficiency · 3rd-level slots · Spells known: 6; slots 1st→5th: 4/3/2"],["Level 10","+4 proficiency · Natural Explorer improvement; Hide in Plain Sight · Spells known: 6; slots 1st→5th: 4/3/2"],["Level 11","+4 proficiency · Archetype feature (Multiattack) · Spells known: 7; slots 1st→5th: 4/3/3"],["Level 12","+4 proficiency · ASI · Spells known: 7; slots 1st→5th: 4/3/3"],["Level 13","+5 proficiency · 4th-level slot · Spells known: 8; slots 1st→5th: 4/3/3/1"],["Level 14","+5 proficiency · Favored Enemy improvement; Vanish · Spells known: 8; slots 1st→5th: 4/3/3/1"],["Level 15","+5 proficiency · Archetype feature (Superior Hunter’s Defense) · Spells known: 9; slots 1st→5th: 4/3/3/2"],["Level 16","+5 proficiency · ASI · Spells known: 9; slots 1st→5th: 4/3/3/2"],["Level 17","+6 proficiency · 5th-level slot · Spells known: 10; slots 1st→5th: 4/3/3/3/1"],["Level 18","+6 proficiency · Feral Senses · Spells known: 10; slots 1st→5th: 4/3/3/3/1"],["Level 19","+6 proficiency · ASI · Spells known: 11; slots 1st→5th: 4/3/3/3/2"],["Level 20","+6 proficiency · Foe Slayer · Spells known: 11; slots 1st→5th: 4/3/3/3/2"]]},
  {"id":"puma-class-ranger-favored-enemy","title":"Ranger — Favored Enemy","category":"Core Rules","keywords":"character creation class advancement level features martial ranger ranger — favored enemy","source":"SRD 5.1 (CC BY 4.0) · Ranger","summary":"Choose one creature type from the options below, or two kinds of humanoids. Gain advantage on WIS (Survival) for tracking those foes and on INT checks to recall information about them. Learn an associated language if they speak one. Choose additional favored enemies and languages at ranger levels 6 and 14.","tableUse":"Choose creature types that suit the campaign. Favored Enemy does not by itself add attack or damage bonuses.","referenceFacts":[["Class level","1"],["Types","Aberration, beast, celestial, construct, dragon, elemental, fey, fiend, giant, monstrosity, ooze, plant, undead; or 2 humanoid kinds"],["Advantage","Tracking and information checks"],["Choices","Levels 1, 6, 14"]]},
  {"id":"puma-class-ranger-natural-explorer","title":"Ranger — Natural Explorer","category":"Core Rules","keywords":"character creation class advancement level features martial ranger ranger — natural explorer","source":"SRD 5.1 (CC BY 4.0) · Ranger","summary":"Choose arctic, coast, desert, forest, grassland, mountain or swamp. Double proficiency on related INT/WIS checks that already use a proficient skill. During journeys of an hour or more in favored terrain, use the travel benefits below. Add terrain choices at levels 6 and 10.","tableUse":"These travel benefits apply in favored terrain rather than globally.","referenceFacts":[["Class level","1"],["Travel pace","Difficult terrain does not slow group travel"],["Navigation","Group cannot become lost except by magic"],["Awareness","Remain alert while foraging, navigating or tracking"],["Solo stealth","Normal pace while traveling alone stealthily"],["Foraging","Twice normal found food"],["Tracking","Know exact number, sizes and elapsed time of tracks"],["Additional terrain","Levels 6 and 10"]]},
  {"id":"puma-class-ranger-fighting-style","title":"Ranger — Fighting Style","category":"Core Rules","keywords":"character creation class advancement level features martial ranger ranger — fighting style","source":"SRD 5.1 (CC BY 4.0) · Ranger","summary":"Select Archery, Defense, Dueling or Two-Weapon Fighting. Do not choose a style you already have.","tableUse":"See Fighter — Fighting Style for matching mechanics; other Fighter styles are not available through this class in SRD 5.1.","referenceFacts":[["Class level","2"],["Archery","+2 ranged weapon attack rolls"],["Defense","+1 AC while armored"],["Dueling","+2 one-handed melee weapon damage with no other weapon"],["Two-Weapon Fighting","Add ability modifier to damage of second attack"]]},
  {"id":"puma-class-ranger-spellcasting","title":"Ranger — Spellcasting — Spells Known and Slots","category":"Core Rules","keywords":"character creation class advancement level features martial ranger ranger — spellcasting — spells known and slots","source":"SRD 5.1 (CC BY 4.0) · Ranger","summary":"Choose two first-level ranger spells when spellcasting begins. The progression table shows when new spells become known. Pick spells of a level you can cast; on gaining a ranger level you may replace one known ranger spell with another eligible one. Cast using a slot at least equal to the spell’s level.","tableUse":"Unlike a paladin, a ranger knows a limited list and does not prepare a new list each morning. No general spellcasting focus feature is granted by this SRD class.","referenceFacts":[["Class level","2"],["Ability","WIS"],["Spell save DC","8 + proficiency + WIS"],["Spell attack","Proficiency + WIS"],["Slot recovery","Long rest"],["Spells known","2 at level 2; 3 at 3; 4 at 5; 5 at 7; 6 at 9; 7 at 11; 8 at 13; 9 at 15; 10 at 17; 11 at 19"]]},
  {"id":"puma-class-ranger-primeval-awareness","title":"Ranger — Primeval Awareness","category":"Core Rules","keywords":"character creation class advancement level features martial ranger ranger — primeval awareness","source":"SRD 5.1 (CC BY 4.0) · Ranger","summary":"Use an action and one ranger spell slot to sense whether aberrations, celestials, dragons, elementals, fey, fiends or undead are present. Range is 1 mile or up to 6 miles in favored terrain; duration is one minute per slot level.","tableUse":"This detects presence only, not number or specific location. Hunter archetype is selected at this same class level.","referenceFacts":[["Class level","3"],["Cost","Action + one ranger spell slot"],["Range","1 mile; up to 6 in favored terrain"],["Duration","1 minute per slot level"]]},
  {"id":"puma-class-ranger-extra-attack","title":"Ranger — Extra Attack","category":"Core Rules","keywords":"character creation class advancement level features martial ranger ranger — extra attack","source":"SRD 5.1 (CC BY 4.0) · Ranger","summary":"When you take the Attack action on your turn, you can make two attacks.","tableUse":"This does not stack with other classes’ Extra Attack.","referenceFacts":[["Class level","5"],["Attacks","2"]]},
  {"id":"puma-class-ranger-lands-stride","title":"Ranger — Land’s Stride","category":"Core Rules","keywords":"character creation class advancement level features martial ranger ranger — land’s stride","source":"SRD 5.1 (CC BY 4.0) · Ranger","summary":"Nonmagical difficult terrain does not impose extra movement costs on you. Nonmagical plants do not slow you or harm you through thorns and similar traits. You have advantage on saves against magically manipulated or created plants that impede movement.","tableUse":"Distinguish ordinary terrain from magical effects.","referenceFacts":[["Class level","8"],["Terrain","No extra cost from nonmagical difficult terrain"],["Magical plants","Advantage on eligible saves"]]},
  {"id":"puma-class-ranger-camouflage","title":"Ranger — Hide in Plain Sight","category":"Core Rules","keywords":"character creation class advancement level features martial ranger ranger — hide in plain sight","source":"SRD 5.1 (CC BY 4.0) · Ranger","summary":"Spend one minute making camouflage from natural materials. When you attempt to hide against a solid surface at least as tall and wide as you, gain +10 to Stealth checks as long as you remain motionless and take no actions. Moving, acting or reacting requires preparing camouflage again.","tableUse":"Do not add this bonus to ordinary mobile stealth checks.","referenceFacts":[["Class level","10"],["Setup","1 minute"],["Stealth bonus","+10"],["Ends","Movement, action or reaction"]]},
  {"id":"puma-class-ranger-vanish","title":"Ranger — Vanish","category":"Core Rules","keywords":"character creation class advancement level features martial ranger ranger — vanish","source":"SRD 5.1 (CC BY 4.0) · Ranger","summary":"Use Hide as a bonus action on your turn. Nonmagical tracking cannot follow you unless you choose to leave a trail.","tableUse":"Magical tracking is not blocked by this feature.","referenceFacts":[["Class level","14"],["Hide","Bonus action"],["Tracking","Nonmagical tracking blocked unless you leave a trail"]]},
  {"id":"puma-class-ranger-feral-senses","title":"Ranger — Feral Senses","category":"Core Rules","keywords":"character creation class advancement level features martial ranger ranger — feral senses","source":"SRD 5.1 (CC BY 4.0) · Ranger","summary":"Your inability to see a creature does not itself impose disadvantage on attacks against it. You know the location of invisible creatures within 30 ft if they are not hidden from you and you are neither blinded nor deafened.","tableUse":"Other sources of disadvantage may still apply. This is not universal detection of hidden creatures.","referenceFacts":[["Class level","18"],["Invisible detection","30 ft, not hidden"],["Attack benefit","No disadvantage solely because target unseen"]]},
  {"id":"puma-class-ranger-foe-slayer","title":"Ranger — Foe Slayer","category":"Core Rules","keywords":"character creation class advancement level features martial ranger ranger — foe slayer","source":"SRD 5.1 (CC BY 4.0) · Ranger","summary":"Once per turn of your own, add WIS modifier to either an attack roll or damage roll against a favored enemy. Choose before or after rolling, before the result’s effects are applied.","tableUse":"Apply the bonus to one eligible roll, not both.","referenceFacts":[["Class level","20"],["Frequency","Once each of your turns"],["Bonus","WIS modifier"],["Target","Favored enemy"]]},
  {"id":"puma-class-ranger-hunter","title":"Ranger Subclass — Hunter","category":"Core Rules","keywords":"character creation class advancement level features martial ranger ranger subclass — hunter","source":"SRD 5.1 (CC BY 4.0) · Ranger","summary":"A Hunter chooses a combat specialization at each indicated ranger level.","tableUse":"Choose one option at each feature level, not the entire group. Record selected options on your character sheet.","referenceFacts":[["Level 3 · Colossus Slayer","Once per turn, weapon hit deals +1d8 damage if target is below maximum HP."],["Level 3 · Giant Killer","Reaction after visible Large+ creature within 5 ft attacks you, hit or miss: attack that creature."],["Level 3 · Horde Breaker","Once each of your turns when making a weapon attack, make another attack with same weapon against a different target within 5 ft of original and within weapon range."],["Level 7 · Escape the Horde","Opportunity attacks against you have disadvantage."],["Level 7 · Multiattack Defense","After creature hits you, +4 AC against its subsequent attacks for rest of turn."],["Level 7 · Steel Will","Advantage on saves against fear."],["Level 11 · Volley","Action: ranged attack each chosen creature within 10 ft of visible point within weapon range; each needs ammunition and separate roll."],["Level 11 · Whirlwind Attack","Action: separate melee attack against each chosen creature within 5 ft of you."],["Level 15 · Evasion","DEX-save-for-half effect: no damage on successful save, half on failure."],["Level 15 · Stand Against the Tide","Reaction when enemy misses you with melee attack: repeat that attack against another creature you select, not the attacker itself."],["Level 15 · Uncanny Dodge","Reaction when visible attacker hits you: halve damage from the hit."]]},
  {"id":"puma-class-ranger-spell-list","title":"Ranger — SRD Spell List","category":"Core Rules","keywords":"character creation class advancement level features martial ranger ranger — srd spell list","source":"SRD 5.1 (CC BY 4.0) · Ranger","summary":"The ranger learns eligible spells from this selection at the levels shown in its advancement table. The list identifies options, not spell mechanics.","tableUse":"Consult individual spell entries for casting requirements and effects; not all detailed spell entries are currently in the library.","referenceFacts":[["1st","Alarm; Animal Friendship; Cure Wounds; Detect Magic; Detect Poison and Disease; Fog Cloud; Goodberry; Hunter’s Mark; Jump; Longstrider; Speak with Animals"],["2nd","Animal Messenger; Barkskin; Darkvision; Find Traps; Lesser Restoration; Locate Animals or Plants; Locate Object; Pass without Trace; Protection from Poison; Silence; Spike Growth"],["3rd","Conjure Animals; Daylight; Nondetection; Plant Growth; Protection from Energy; Speak with Plants; Water Breathing; Water Walk; Wind Wall"],["4th","Conjure Woodland Beings; Freedom of Movement; Locate Creature; Stoneskin"],["5th","Commune with Nature; Tree Stride"]]}

];
function runRulingAssistant(question){
  const output=$("rulingAssistantResults"),q=(question||"").trim().toLowerCase();
  if(!q){output.innerHTML='<span class="muted">Enter a question or describe the situation first.</span>';return;}
  const tokens=q.split(/[^a-z0-9]+/).filter(t=>t.length>2);
  const ranked=rulesLibraryEntries.map(entry=>{const text=[entry.title,entry.category,entry.keywords,entry.summary,entry.tableUse].join(" ").toLowerCase();let score=0;tokens.forEach(token=>{if(text.includes(token))score+=entry.title.toLowerCase().includes(token)?4:entry.keywords.toLowerCase().includes(token)?3:1});return {entry,score}}).filter(x=>x.score>0).sort((a,b)=>b.score-a.score||a.entry.title.localeCompare(b.entry.title)).slice(0,3);
  if(!ranked.length){output.innerHTML='<div class="ruling-no-match"><strong>No close match found in this reference index.</strong><p>Try a shorter phrase or search the library below. The current collection covers core rules, combat, spellcasting, conditions, adventuring, spells, equipment, and creatures.</p></div>';return;}
  output.innerHTML='<div class="ruling-match-label">MOST RELEVANT REFERENCE TOPICS</div><div class="ruling-match-grid">'+ranked.map(({entry})=>`<article class="ruling-match"><div class="tag">${escapeHTML(entry.category.toUpperCase())}</div><h3>${escapeHTML(entry.title)}</h3><p>${escapeHTML(entry.summary)}</p><small>Reference: ${escapeHTML(entry.source)}</small><button type="button" class="text-btn" data-ruling-open="${escapeHTML(entry.id)}">Open quick reference ↗</button></article>`).join('')+'</div>';
}
$("rulingAssistantForm")?.addEventListener("submit",event=>{event.preventDefault();runRulingAssistant($("rulingQuestion").value)});
$("rulingAssistantResults")?.addEventListener("click",event=>{const b=event.target.closest("[data-ruling-open]");if(b)openRuleQuickView(b.dataset.rulingOpen)});
function renderRulesLibrary(){
  const rulingPanel=$("rulingAssistantForm")?.closest(".dm-ruling-assistant");
  if(rulingPanel)rulingPanel.style.display=currentUniverse==="fantasy"?"":"none";
  if(currentUniverse!=="fantasy"){
    $("libraryCount").textContent="No rules collection published for this universe yet";
    $("libraryResults").innerHTML=`<div class="library-card"><span class="tag">SEPARATE RULESET IN DEVELOPMENT</span><h3>${escapeHTML(universeNames[currentUniverse])}</h3><p>The current Rules Library collection is for The Chronicles of Puma and D&amp;D 5th Edition (2014). Starfleet Command and Galactic Adventures will receive their own distinct rules frameworks; their entries will not be mixed with D&amp;D rules.</p></div>`;
    return;
  }
  const query=($("librarySearch").value||"").trim().toLowerCase();
  const category=$("libraryCategory").value;
  const spellLevel=$("librarySpellLevel").value;
  const creatureType=$("libraryCreatureType").value;
  const creatureCR=$("libraryCreatureCR").value;
  const environment=$("libraryEnvironment").value;
  const matches=rulesLibraryEntries.filter(entry=>{
    const haystack=[entry.title,entry.category,entry.keywords,entry.summary,entry.tableUse,entry.source].join(" ").toLowerCase();
    const levelKey=!entry.spellLevel?"":/cantrip/i.test(entry.spellLevel)?"0":(({"1st":1,"2nd":2,"3rd":3,"4th":4,"5th":5,"6th":6,"7th":7,"8th":8,"9th":9})[(entry.spellLevel.match(/^(\d+(?:st|nd|rd|th))/i)||[])[1]]??"").toString();
    return (!query||haystack.includes(query))&&(category==="all"||entry.category===category)&&(spellLevel==="all"||entry.category!=="Spells"||levelKey===spellLevel)&&(spellLevel==="all"||entry.category==="Spells"&&levelKey===spellLevel)&&(creatureType==="all"||entry.creatureType===creatureType)&&(creatureCR==="all"||entry.challengeRating===creatureCR)&&(environment==="all"||((entry.environment||"").toLowerCase().includes(environment)));
  }).sort((a,b)=>{
    if(!query) return a.title.localeCompare(b.title);
    const rank=e=>e.title.toLowerCase().includes(query)?0:e.keywords.toLowerCase().includes(query)?1:2;
    return rank(a)-rank(b)||a.title.localeCompare(b.title);
  });
  $("libraryCount").textContent=`${matches.length} reference ${matches.length===1?"entry":"entries"}`;
  $("libraryResults").innerHTML=matches.length?matches.map(entry=>`<article class="library-card rules-entry"><div class="rules-entry-top"><span class="tag">${escapeHTML(entry.category.toUpperCase())}</span><span class="rules-edition-label">D&amp;D 5E · 2014</span></div><h3>${escapeHTML(entry.title)}</h3><p>${escapeHTML(entry.summary)}</p>${entry.referenceFacts?`<div class="spell-facts">${entry.referenceFacts.map(([label,value])=>`<span><b>${escapeHTML(label)}</b>${escapeHTML(value)}</span>`).join("")}</div>`:entry.spellLevel?`<div class="spell-facts"><span><b>Level</b>${escapeHTML(entry.spellLevel)}</span><span><b>Casting</b>${escapeHTML(entry.castingTime)}</span><span><b>Range</b>${escapeHTML(entry.range)}</span><span><b>Components</b>${escapeHTML(entry.components)}</span><span><b>Duration</b>${escapeHTML(entry.duration)}</span></div>`:""}<div class="rules-table-use"><strong>At the table</strong><p>${escapeHTML(entry.tableUse)}</p></div><div class="rules-source">Reference: ${escapeHTML(entry.source)}</div><div class="rules-card-actions"><button class="secondary-btn rule-quick-view" type="button" data-rule-open="${escapeHTML(entry.id)}">Quick View <span aria-hidden="true">↗</span></button></div></article>`).join(""):'<div class="library-card"><span class="tag">NO MATCHES</span><h3>No entries found</h3><p>Try another search term or choose a different category.</p></div>';
}
function openRuleQuickView(entryId){
  const entry=rulesLibraryEntries.find(item=>item.id===entryId);
  if(!entry)return;
  const facts=entry.referenceFacts|| (entry.spellLevel?[
    ["Level",entry.spellLevel],["Casting time",entry.castingTime],["Range",entry.range],
    ["Components",entry.components],["Duration",entry.duration]
  ]:[]);
  const factsHTML=facts.length?`<div class="rule-modal-facts">${facts.map(([label,value])=>`<div><span>${escapeHTML(label)}</span><strong>${escapeHTML(value)}</strong></div>`).join("")}</div>`:"";
  $("ruleQuickViewContent").innerHTML=`<div class="rule-modal-kicker">${escapeHTML(entry.category)} · D&amp;D 5E · 2014</div><h2 id="ruleQuickViewTitle">${escapeHTML(entry.title)}</h2><p class="rule-modal-summary">${escapeHTML(entry.summary)}</p>${factsHTML}${entry.creatureType?`<section class="rule-modal-section"><h3>Creature profile</h3><p><strong>Type:</strong> ${escapeHTML(entry.creatureType)} &nbsp; <strong>CR:</strong> ${escapeHTML(entry.challengeRating)} &nbsp; <strong>Environment:</strong> ${escapeHTML(entry.environment)}</p></section>`:""}<section class="rule-modal-section"><h3>At the table</h3><p>${escapeHTML(entry.tableUse)}</p></section><div class="rule-modal-source">Reference: ${escapeHTML(entry.source)}</div>`;
  const dialog=$("ruleQuickViewDialog");
  if(!dialog.open)dialog.showModal();
}
$("libraryResults").addEventListener("click",event=>{
  const button=event.target.closest("[data-rule-open]");
  if(button)openRuleQuickView(button.dataset.ruleOpen);
});
$("closeRuleQuickView").addEventListener("click",()=>$("ruleQuickViewDialog").close());
$("ruleQuickViewDialog").addEventListener("click",event=>{
  if(event.target===$("ruleQuickViewDialog"))$("ruleQuickViewDialog").close();
});
$("librarySearch").addEventListener("input",renderRulesLibrary);
$("libraryCategory").addEventListener("change",renderRulesLibrary);
$("librarySpellLevel").addEventListener("change",renderRulesLibrary);
$("libraryCreatureType").addEventListener("change",renderRulesLibrary);
$("libraryCreatureCR").addEventListener("change",renderRulesLibrary);
$("libraryEnvironment").addEventListener("change",renderRulesLibrary);
$("libraryEdition").addEventListener("change",renderRulesLibrary);
renderRulesLibrary();

// Character Dossiers — the foundation for consistent future Chronicle artwork.
let editingCharacterId=null, pendingPortraitData=null, existingPortraitData=null;

function selectedArtworkCampaign(){return campaigns.find(c=>c.id===$("artworkCampaignSelect").value)||null}
function renderArtworkWorkspace(){
  const select=$("artworkCampaignSelect"),previous=select.value;
  const realmCampaigns=campaignsForCurrentUniverse();
  select.innerHTML=realmCampaigns.map(c=>`<option value="${escapeHTML(c.id)}">${escapeHTML(c.name)}</option>`).join("");
  if(realmCampaigns.some(c=>c.id===previous))select.value=previous;
  const c=selectedArtworkCampaign();
  $("artworkNoCampaign").hidden=!!c;$("artworkUploadForm").hidden=!c;
  $("artworkGallery").innerHTML="";
  if(!c){$("artworkCount").textContent="0 images";return}
  c.artworks=Array.isArray(c.artworks)?c.artworks:[];
  c.sessions=Array.isArray(c.sessions)?c.sessions:[];
  const charSelect=$("artworkCharacter"),old=charSelect.value;
  charSelect.innerHTML='<option value="">No character association</option>'+(c.characters||[]).map(ch=>`<option value="${escapeHTML(ch.id)}">${escapeHTML(ch.name)}</option>`).join("");
  if((c.characters||[]).some(ch=>ch.id===old))charSelect.value=old;
  const sessionSelect=$("artworkSession"),oldSession=sessionSelect.value;
  sessionSelect.innerHTML='<option value="">No session association</option>'+c.sessions.slice().sort((a,b)=>(a.date||"").localeCompare(b.date||"")).map(s=>`<option value="${escapeHTML(s.id)}">${escapeHTML(s.date||"Undated")} · ${escapeHTML(s.title||"Untitled session")}</option>`).join("");
  if(c.sessions.some(s=>s.id===oldSession))sessionSelect.value=oldSession;

  const charFilter=$("artworkCharacterFilter"),oldCharFilter=charFilter.value;
  charFilter.innerHTML='<option value="">All characters</option>'+(c.characters||[]).map(ch=>`<option value="${escapeHTML(ch.id)}">${escapeHTML(ch.name)}</option>`).join("");
  if((c.characters||[]).some(ch=>ch.id===oldCharFilter))charFilter.value=oldCharFilter;
  const sessionFilter=$("artworkSessionFilter"),oldSessionFilter=sessionFilter.value;
  sessionFilter.innerHTML='<option value="">All sessions</option>'+c.sessions.slice().sort((a,b)=>(a.date||"").localeCompare(b.date||"")).map(s=>`<option value="${escapeHTML(s.id)}">${escapeHTML(s.date||"Undated")} · ${escapeHTML(s.title||"Untitled session")}</option>`).join("");
  if(c.sessions.some(s=>s.id===oldSessionFilter))sessionFilter.value=oldSessionFilter;
  applyArtworkFilters();
}
function applyArtworkFilters(){
  const c=selectedArtworkCampaign();if(!c)return;
  const query=$("artworkSearch").value.trim().toLowerCase();
  const type=$("artworkTypeFilter").value;
  const characterId=$("artworkCharacterFilter").value;
  const sessionId=$("artworkSessionFilter").value;
  const filtered=(c.artworks||[]).filter(a=>{
    const matchesQuery=!query||[a.title,a.chapter,a.characterName,a.sessionName,a.type].some(v=>String(v||"").toLowerCase().includes(query));
    const matchesType=!type||a.type===type||(type==="Location"&&a.type==="Location / landscape")||(type==="Scene"&&a.type==="Scene / encounter");
    const matchesCharacter=!characterId||a.characterId===characterId;
    const matchesSession=!sessionId||a.sessionId===sessionId;
    return matchesQuery&&matchesType&&matchesCharacter&&matchesSession;
  });
  $("artworkCount").textContent=`${filtered.length} of ${(c.artworks||[]).length} image${(c.artworks||[]).length===1?"":"s"}`;
  const emptyTitle=(c.artworks||[]).length?"No artwork matches these filters.":"No artwork in this campaign yet.";
  const emptyMessage=(c.artworks||[]).length?"Try clearing a filter or changing your search.":"Upload a portrait, map or illustration to begin building your visual archive.";
  $("artworkGallery").innerHTML=filtered.length?filtered.map(a=>`<article class="artwork-card"><div class="artwork-card-image"><img src="${a.data}" alt="${escapeHTML(a.title)}"></div><div class="artwork-card-body"><span class="eyebrow">${escapeHTML(a.type||"ARTWORK")}</span><h3>${escapeHTML(a.title)}</h3>${a.characterName?`<p>Character: ${escapeHTML(a.characterName)}</p>`:""}${a.sessionName?`<p>Session: ${escapeHTML(a.sessionName)}</p>`:""}${a.chapter?`<p>${escapeHTML(a.chapter)}</p>`:""}<button type="button" class="text-btn" data-delete-artwork="${escapeHTML(a.id)}">Remove artwork</button></div></article>`).join(""):`<div class="artwork-empty"><div class="placeholder-icon">✦</div><strong>${emptyTitle}</strong><p>${emptyMessage}</p></div>`;
}
$("artworkCampaignSelect").addEventListener("change",()=>{
  $("artworkSearch").value="";$("artworkTypeFilter").value="";$("artworkCharacterFilter").value="";$("artworkSessionFilter").value="";
  renderArtworkWorkspace();
});
["artworkSearch","artworkTypeFilter","artworkCharacterFilter","artworkSessionFilter"].forEach(id=>$(id).addEventListener(id==="artworkSearch"?"input":"change",applyArtworkFilters));
$("artworkUploadForm").addEventListener("submit",e=>{
  e.preventDefault();const c=selectedArtworkCampaign();const file=$("artworkFile").files?.[0];
  if(!c||!file)return;
  if(!["image/jpeg","image/png","image/webp"].includes(file.type)){toast("Please choose a JPG, PNG or WebP image.");return}
  if(file.size>700*1024){toast("Please choose an image smaller than 700 KB.");return}
  const reader=new FileReader();
  reader.onload=()=>{
    const character=(c.characters||[]).find(ch=>ch.id===$("artworkCharacter").value);
    const session=(c.sessions||[]).find(s=>s.id===$("artworkSession").value);
    c.artworks=Array.isArray(c.artworks)?c.artworks:[];
    c.artworks.push({id:makeId(),title:$("artworkTitle").value.trim(),type:$("artworkType").value,characterId:character?.id||"",characterName:character?.name||"",sessionId:session?.id||"",sessionName:session?.title||"",chapter:$("artworkChapter").value.trim(),data:String(reader.result),created:new Date().toISOString()});
    try{persistCampaigns()}catch(err){c.artworks.pop();toast("Browser storage is full. Remove a large image or export a backup.");return}
    $("artworkUploadForm").reset();renderArtworkWorkspace();toast("Artwork added to campaign gallery.");
  };
  reader.onerror=()=>toast("The image could not be read.");reader.readAsDataURL(file);
});
$("artworkGallery").addEventListener("click",e=>{
  const del=e.target.closest("[data-delete-artwork]");if(!del)return;
  const c=selectedArtworkCampaign();if(!c)return;
  if(!confirm("Remove this artwork from the campaign gallery?"))return;
  c.artworks=(c.artworks||[]).filter(a=>a.id!==del.dataset.deleteArtwork);
  try{persistCampaigns();renderArtworkWorkspace();toast("Artwork removed.")}catch{toast("Could not update the campaign gallery.")}
});

function selectedCharacterCampaign(){return campaigns.find(c=>c.id===$("characterCampaignSelect").value)||null}
function renderCharacterWorkspace(){
  const select=$("characterCampaignSelect");
  const previous=select.value;
  const options=campaignsForCurrentUniverse().slice().sort((a,b)=>a.name.localeCompare(b.name));
  select.innerHTML=options.map(c=>`<option value="${escapeHTML(c.id)}">${escapeHTML(c.name)} — ${escapeHTML(universeNames[c.universe])}</option>`).join("");
  if(options.some(c=>c.id===previous))select.value=previous;
  const has=options.length>0;
  $("characterNoCampaign").hidden=has;$("characterList").hidden=!has;
  $("newCharacter").disabled=!has;
  if(has)renderCharacterCards();
  else {$("characterList").innerHTML="";$("characterCount").textContent="0 characters";}
}
function renderCharacterCards(){
  const c=selectedCharacterCampaign();if(!c)return;
  const list=c.characters||[];
  $("characterCount").textContent=list.length+" character"+(list.length===1?"":"s");
  $("characterList").innerHTML=list.length?list.map(ch=>`<article class="character-card">
    <div class="character-card-art">${ch.portrait?`<img src="${ch.portrait}" alt="Portrait of ${escapeHTML(ch.name)}">`:'<div class="character-placeholder">♙<small>PORTRAIT NOT SET</small></div>'}</div>
    <div class="character-card-body"><div class="eyebrow">${escapeHTML(ch.role||"CAMPAIGN CHARACTER")}${ch.species?" · "+escapeHTML(ch.species):""}</div><h3>${escapeHTML(ch.name)}</h3>
    ${ch.appearance?`<p>${escapeHTML(ch.appearance)}</p>`:'<p class="muted">No appearance description recorded yet.</p>'}
    <div class="character-card-actions">${c.universe==="fantasy"?`<button class="primary-btn" data-view-character-sheet="${escapeHTML(ch.id)}">View character sheet</button>`:""}<button class="secondary-btn" data-edit-character="${escapeHTML(ch.id)}">Open dossier</button><button class="text-btn" data-delete-character="${escapeHTML(ch.id)}">Delete</button></div></div>
  </article>`).join(""):'<div class="placeholder-panel character-empty"><h3>No characters in this campaign yet</h3><p>Create your first dossier. Its portrait and appearance description can later guide consistent AI-generated illustrations.</p><button class="secondary-btn" id="firstCharacter">＋ Create first character</button></div>';
  const first=$("firstCharacter");if(first)first.addEventListener("click",()=>openCharacterDialog());
}
const sheetFields={level:"sheetLevel",background:"sheetBackground",alignment:"sheetAlignment",proficiency:"sheetProficiency",str:"sheetStr",dex:"sheetDex",con:"sheetCon",int:"sheetInt",wis:"sheetWis",cha:"sheetCha",hpCurrent:"sheetHpCurrent",hpMax:"sheetHpMax",hpTemp:"sheetHpTemp",ac:"sheetAc",speed:"sheetSpeed",initiative:"sheetInitiative",hitDice:"sheetHitDice",hitDiceRemaining:"sheetHitDiceRemaining",deathSuccesses:"sheetDeathSuccesses",deathFailures:"sheetDeathFailures",exhaustion:"sheetExhaustion",inspiration:"sheetInspiration",passivePerception:"sheetPassivePerception",saves:"sheetSaves",skills:"sheetSkills",attacks:"sheetAttacks",features:"sheetFeatures",inventory:"sheetInventory",spells:"sheetSpells",spellcasting:"sheetSpellcasting",spellAbility:"sheetSpellAbility",spellSlots:"sheetSpellSlots",equippedWeapon:"sheetEquippedWeapon",weaponAbility:"sheetWeaponAbility",equippedArmor:"sheetEquippedArmor",equippedShield:"sheetEquippedShield",weaponProficient:"sheetWeaponProficient",carriedGear:"sheetCarriedGear",conditions:"sheetConditions",notes:"sheetNotes"};
function proficiencyForLevel(level){const n=Math.max(1,Math.min(20,Number(level)||1));return 2+Math.floor((n-1)/4)}
function read5ESheet(){const out={};Object.entries(sheetFields).forEach(([key,id])=>{const el=$(id);out[key]=el.type==="number"?(el.value===""?null:Number(el.value)):el.type==="checkbox"?el.checked:el.value.trim()});out.proficiency=proficiencyForLevel(out.level);out.deathSuccesses=Math.max(0,Math.min(3,Number(out.deathSuccesses)||0));out.deathFailures=Math.max(0,Math.min(3,Number(out.deathFailures)||0));out.exhaustion=Math.max(0,Math.min(6,Number(out.exhaustion)||0));out.hitDiceRemaining=Math.max(0,Number(out.hitDiceRemaining)||0);const wis=abilityMod(out.wis);out.passivePerception=10+wis+(/\bperception\b/i.test(out.skills||"")?out.proficiency:0);if(out.spellAbility){out.spellSaveDC=8+out.proficiency+abilityMod(out[out.spellAbility]);out.spellAttackBonus=out.proficiency+abilityMod(out[out.spellAbility])}else{out.spellSaveDC=null;out.spellAttackBonus=null}const weapon=rulesLibraryEntries.find(x=>x.id===out.equippedWeapon),armor=rulesLibraryEntries.find(x=>x.id===out.equippedArmor),shield=rulesLibraryEntries.find(x=>x.id===out.equippedShield);out.weaponName=weapon?.title||"";out.weaponDamage=(weapon?.referenceFacts||[]).find(x=>/damage \/ ac/i.test(x[0]))?.[1]||"";out.weaponAttackBonus=weapon?(abilityMod(out[out.weaponAbility||"str"])+(out.weaponProficient?out.proficiency:0)):null;out.armorName=armor?.title||"";out.shieldName=shield?.title||"";out.calculatedAC=armor?calculateArmorClass(armor,out.dex,!!shield):null;if(out.calculatedAC!==null)out.ac=out.calculatedAC;return out}
function populate5ESheet(sheet){Object.entries(sheetFields).forEach(([key,id])=>{const el=$(id);if(el){if(el.type==="checkbox")el.checked=sheet[key]??(key==="weaponProficient");else el.value=sheet[key]??(el.type==="number"?(el.defaultValue||""):"")}});fillEquipmentSelects(sheet);updateSheetDerivedPreview();updateEquipmentPreview()}
function updateSheetDerivedPreview(){const level=Number($("sheetLevel")?.value)||1,prof=proficiencyForLevel(level),ability=$("sheetSpellAbility")?.value,score=ability?Number($("sheet"+ability[0].toUpperCase()+ability.slice(1))?.value)||10:10;const mod=ability?abilityMod(score):0;const preview=$("sheetDerivedPreview");if($("sheetProficiency"))$("sheetProficiency").value=prof;if(preview)preview.textContent=ability?`Proficiency bonus +${prof} · Spell save DC ${8+prof+mod} · Spell attack ${signed(prof+mod)}`:`Proficiency bonus +${prof} · Choose a spellcasting ability to calculate spell statistics.`}
function equipmentEntries(test){return rulesLibraryEntries.filter(x=>x.category==="Equipment"&&test(x))}
function fillEquipmentSelects(sheet={}){const fill=(id,items,placeholder,selected)=>{const el=$(id);if(!el)return;el.innerHTML=`<option value="">${placeholder}</option>`+items.map(x=>`<option value="${escapeHTML(x.id)}">${escapeHTML(x.title)}</option>`).join("");el.value=selected||""};fill("sheetEquippedWeapon",equipmentEntries(x=>/weapon/i.test(x.keywords+" "+x.title)),"No weapon selected",sheet.equippedWeapon);fill("sheetEquippedArmor",equipmentEntries(x=>/armor/i.test(x.keywords+" "+x.title)),"No armor selected",sheet.equippedArmor);fill("sheetEquippedShield",equipmentEntries(x=>/shield/i.test(x.title)),"No shield",sheet.equippedShield)}
function calculateArmorClass(armor,dex,hasShield){const fact=(armor.referenceFacts||[]).find(x=>/damage \/ ac/i.test(x[0]))?.[1]||"";let base=10+abilityMod(dex);const fixed=fact.match(/^(\d+)/);if(fixed)base=Number(fixed[1]);else if(/11 \+ dex/i.test(fact))base=11+abilityMod(dex);else if(/12 \+ dex/i.test(fact))base=12+Math.min(2,abilityMod(dex));else if(/13 \+ dex/i.test(fact))base=13+Math.min(2,abilityMod(dex));return base+(hasShield?2:0)}
function updateEquipmentPreview(){const weapon=rulesLibraryEntries.find(x=>x.id===$("sheetEquippedWeapon")?.value),armor=rulesLibraryEntries.find(x=>x.id===$("sheetEquippedArmor")?.value),shield=rulesLibraryEntries.find(x=>x.id===$("sheetEquippedShield")?.value);const ability=$("sheetWeaponAbility")?.value||"str",score=Number($("sheet"+ability[0].toUpperCase()+ability.slice(1))?.value)||10,prof=proficiencyForLevel($("sheetLevel")?.value),trained=$("sheetWeaponProficient")?.checked!==false;const damage=(weapon?.referenceFacts||[]).find(x=>/damage \/ ac/i.test(x[0]))?.[1]||"";const ac=armor?calculateArmorClass(armor,$("sheetDex")?.value,!!shield):null;const el=$("sheetEquipmentPreview");if(el)el.innerHTML=`${weapon?`<b>${escapeHTML(weapon.title)}</b>: attack ${signed(abilityMod(score)+(trained?prof:0))}, ${escapeHTML(damage)}.`:"No weapon selected."} ${armor?`<b>Armor Class:</b> ${ac}${shield?" (including shield)":""}.`:(shield?"Shield selected; add armor or use your manually entered AC.":"No armor selected; manual AC remains in use.")}`}
function abilityMod(score){return Math.floor(((Number(score)||10)-10)/2)}
const skillAbilities={"acrobatics":"dex","animal handling":"wis","arcana":"int","athletics":"str","deception":"cha","history":"int","insight":"wis","intimidation":"cha","investigation":"int","medicine":"wis","nature":"int","perception":"wis","performance":"cha","persuasion":"cha","religion":"int","sleight of hand":"dex","stealth":"dex","survival":"wis"};
const saveAbilities={strength:"str",dexterity:"dex",constitution:"con",intelligence:"int",wisdom:"wis",charisma:"cha"};
function parsedNames(text){return String(text||"").split(/[,;\n]+/).map(x=>x.trim().toLowerCase()).filter(Boolean)}
function derivedChecks(sh){const prof=proficiencyForLevel(sh.level),skills=parsedNames(sh.skills),saves=parsedNames(sh.saves);return {skills:Object.entries(skillAbilities).map(([name,ability])=>({name,bonus:abilityMod(sh[ability])+ (skills.includes(name)?prof:0),trained:skills.includes(name)})),saves:Object.entries(saveAbilities).map(([name,ability])=>({name,bonus:abilityMod(sh[ability])+(saves.includes(name)?prof:0),trained:saves.includes(name)}))}}
function signed(n){return n>=0?`+${n}`:String(n)}
["sheetEquippedWeapon","sheetWeaponAbility","sheetEquippedArmor","sheetEquippedShield","sheetWeaponProficient","sheetStr","sheetDex","sheetLevel"].forEach(id=>{const el=$(id);if(el)el.addEventListener("change",updateEquipmentPreview)});["sheetLevel","sheetSpellAbility","sheetInt","sheetWis","sheetCha"].forEach(id=>{const el=$(id);if(el)el.addEventListener("input",updateSheetDerivedPreview)});
function openCharacterSheet(id){const c=selectedCharacterCampaign();const ch=(c?.characters||[]).find(x=>x.id===id);if(!ch)return;const sh=ch.sheet||{};const abilities=[["Strength","STR","str"],["Dexterity","DEX","dex"],["Constitution","CON","con"],["Intelligence","INT","int"],["Wisdom","WIS","wis"],["Charisma","CHA","cha"]];const stats=abilities.map(([name,abbr,key])=>{const score=Number(sh[key]??10);return `<div class="sheet-ability"><small>${abbr}</small><strong>${score}</strong><span>${signed(abilityMod(score))}</span></div>`}).join("");const value=(key,fallback="—")=>escapeHTML(sh[key]===undefined||sh[key]===null||sh[key]===""?fallback:String(sh[key]));const block=(label,key)=>sh[key]?`<section class="sheet-detail-block"><h3>${label}</h3><p>${escapeHTML(String(sh[key]))}</p></section>`:"";$("characterSheetContent").innerHTML=`<header class="sheet-view-heading">${ch.portrait?`<img src="${ch.portrait}" alt="Portrait of ${escapeHTML(ch.name)}">`:""}<div><div class="eyebrow">${escapeHTML(ch.role||"ADVENTURER")}${ch.species?` · ${escapeHTML(ch.species)}`:""}</div><h2 id="characterSheetTitle">${escapeHTML(ch.name)}</h2><p>${value("background")} · Level ${value("level","1")} · ${value("alignment")}</p></div></header><div class="sheet-combat-strip"><div><small>HIT POINTS</small><strong>${value("hpCurrent","0")} / ${value("hpMax","0")}</strong><span>Temp ${value("hpTemp","0")}</span><div class="hp-live-controls"><button type="button" data-hp-change="-1">− HP</button><button type="button" data-hp-change="1">+ HP</button><button type="button" data-temp-hp="1">+ Temp</button><button type="button" data-death-save="success">+ Death success</button><button type="button" data-death-save="failure">+ Death failure</button><button type="button" data-hit-die="-1">− Hit Die</button><button type="button" data-hit-die="1">+ Hit Die</button><button type="button" data-inspiration="toggle">Toggle inspiration</button></div></div><div><small>ARMOR CLASS</small><strong>${value("ac")}</strong></div><div><small>INITIATIVE</small><strong>${signed(Number(sh.initiative)||0)}</strong></div><div><small>SPEED</small><strong>${value("speed")} ft</strong></div><div><small>PROFICIENCY</small><strong>+${value("proficiency","2")}</strong></div></div><h3 class="sheet-subhead">Ability scores</h3><div class="sheet-ability-grid">${stats}</div><div class="sheet-secondary-stats"><span><b>Hit Dice</b>${value("hitDiceRemaining","0")} / ${value("hitDice","—")}</span><span><b>Passive Perception</b>${value("passivePerception")}</span><span><b>Death Saves</b>${value("deathSuccesses","0")} successes · ${value("deathFailures","0")} failures</span><span><b>Exhaustion</b>${value("exhaustion","0")} / 6</span><span><b>Inspiration</b>${sh.inspiration?"Available":"Not available"}</span><span><b>Spell Save DC</b>${value("spellSaveDC")}</span><span><b>Spell Attack</b>${sh.spellAttackBonus==null?"—":signed(Number(sh.spellAttackBonus))}</span><span><b>Saving Throws</b>${value("saves")}</span><span><b>Skills</b>${value("skills")}</span></div><div class="sheet-check-lists"><section><h3>Saving throws</h3><div class="sheet-check-grid">${derivedChecks(sh).saves.map(x=>`<span class="${x.trained?"trained":""}">${x.name}<b>${signed(x.bonus)}</b></span>`).join("")}</div></section><section><h3>Skills</h3><div class="sheet-check-grid">${derivedChecks(sh).skills.map(x=>`<span class="${x.trained?"trained":""}">${x.name}<b>${signed(x.bonus)}</b></span>`).join("")}</div></section></div><div class="sheet-detail-grid">${sh.weaponName?`<section class="sheet-detail-block"><h3>Equipped weapon</h3><p>${escapeHTML(sh.weaponName)} · Attack ${signed(Number(sh.weaponAttackBonus)||0)} · ${escapeHTML(sh.weaponDamage||"")}</p></section>`:""}${sh.armorName?`<section class="sheet-detail-block"><h3>Armor & shield</h3><p>${escapeHTML(sh.armorName)}${sh.shieldName?" + "+escapeHTML(sh.shieldName):""} · Calculated AC ${escapeHTML(String(sh.calculatedAC))}</p></section>`:""}${block("Additional carried gear","carriedGear")}${block("Attacks & weapons","attacks")}${block("Features & traits","features")}${block("Inventory & treasure","inventory")}${block("Spells known / prepared","spells")}${block("Spell slot tracker","spellSlots")}${block("Conditions & effects","conditions")}${block("Spellcasting details","spellcasting")}${block("Character notes","notes")}</div><div class="sheet-view-actions"><button type="button" class="secondary-btn" id="editFromCharacterSheet">Edit character sheet</button></div>`;$("editFromCharacterSheet").addEventListener("click",()=>{$("characterSheetDialog").close();openCharacterDialog(id)});$("characterSheetContent").querySelectorAll("[data-hp-change],[data-temp-hp],[data-death-save],[data-hit-die],[data-inspiration]").forEach(btn=>btn.addEventListener("click",()=>{const liveCampaign=selectedCharacterCampaign();const liveChar=(liveCampaign?.characters||[]).find(x=>x.id===id);if(!liveChar)return;liveChar.sheet=liveChar.sheet||{};const data=liveChar.sheet;const max=Math.max(0,Number(data.hpMax)||0);if(btn.hasAttribute("data-hp-change")){const delta=Number(btn.dataset.hpChange);data.hpCurrent=Math.max(0,Math.min(max,(Number(data.hpCurrent)||0)+delta));}else if(btn.hasAttribute("data-temp-hp")){const amount=prompt("Add how many temporary hit points?","1");if(amount===null)return;data.hpTemp=Math.max(0,(Number(data.hpTemp)||0)+Math.max(0,Number(amount)||0));}else if(btn.hasAttribute("data-death-save")){const key=btn.dataset.deathSave==="success"?"deathSuccesses":"deathFailures";data[key]=Math.max(0,Math.min(3,(Number(data[key])||0)+1));}else if(btn.hasAttribute("data-hit-die")){data.hitDiceRemaining=Math.max(0,(Number(data.hitDiceRemaining)||0)+Number(btn.dataset.hitDie));}else if(btn.hasAttribute("data-inspiration")){data.inspiration=!data.inspiration;}liveCampaign.updated=new Date().toISOString();persistCampaigns();$("characterSheetDialog").close();openCharacterSheet(id);toast("Character resources updated.")}));$("characterSheetDialog").showModal()}

function openCharacterDialog(id=null){
  const c=selectedCharacterCampaign();
  if(!c){toast("Create a campaign before adding characters.");return}
  editingCharacterId=id;pendingPortraitData=null;existingPortraitData=null;
  $("characterForm").reset();$("characterId").value="";fillEquipmentSelects({});updateEquipmentPreview();
  $("portraitPreview").hidden=true;$("portraitPreview").innerHTML="";
  const character=id?(c.characters||[]).find(x=>x.id===id):null;
  $("fiveESheetEditor").hidden=c.universe!=="fantasy";
  $("characterDialogTitle").textContent=character?"Edit character dossier":"Create a character";
  $("saveCharacter").textContent=character?"Save dossier changes":"Save character dossier";
  if(character){
    $("characterId").value=character.id;$("characterName").value=character.name||"";
    $("characterRole").value=character.role||"";$("characterSpecies").value=character.species||"";
    $("characterAppearance").value=character.appearance||"";$("characterPersonality").value=character.personality||"";
    $("characterBiography").value=character.biography||"";$("characterEquipment").value=character.equipment||"";
    populate5ESheet(character.sheet||{});
    existingPortraitData=character.portrait||null;
    if(existingPortraitData)showPortraitPreview(existingPortraitData);
  }
  $("characterDialog").showModal();
}
function showPortraitPreview(src){
  $("portraitPreview").hidden=false;
  $("portraitPreview").innerHTML=`<img src="${src}" alt="Character portrait preview"><button type="button" class="text-btn" id="removeCharacterPortrait">Remove portrait</button>`;
  $("removeCharacterPortrait").addEventListener("click",()=>{pendingPortraitData="";existingPortraitData=null;$("portraitPreview").hidden=true;$("portraitPreview").innerHTML="";$("characterPortrait").value=""});
}
$("characterPortrait").addEventListener("change",e=>{
  const file=e.target.files?.[0];if(!file)return;
  if(!["image/jpeg","image/png","image/webp"].includes(file.type)){toast("Please choose a JPG, PNG or WebP image.");e.target.value="";return}
  if(file.size>700*1024){toast("Please use an image smaller than 700 KB for this local prototype.");e.target.value="";return}
  const reader=new FileReader();
  reader.onload=()=>{pendingPortraitData=String(reader.result);showPortraitPreview(pendingPortraitData)};
  reader.onerror=()=>toast("The image could not be read.");
  reader.readAsDataURL(file);
});
function buildCharacterArtPrompt(){
  const name=$("characterName").value.trim()||"the character";
  const role=$("characterRole").value.trim(), species=$("characterSpecies").value.trim();
  const appearance=$("characterAppearance").value.trim(), equipment=$("characterEquipment").value.trim();
  const personality=$("characterPersonality").value.trim(), biography=$("characterBiography").value.trim();
  const style=$("visualArtStyle").value;
  const extra=$("visualExtraDirection").value.trim();
  const parts=[
    `Create an original character portrait of ${name}.`,
    species?`Species or ancestry: ${species}.`:"",
    role?`Role or class: ${role}.`:"",
    appearance?`Physical appearance and defining visual features: ${appearance}.`:"",
    equipment?`Clothing, armor, weapons and signature items: ${equipment}.`:"",
    personality?`Personality to communicate through expression and bearing: ${personality}.`:"",
    biography?`Relevant background context for visual storytelling: ${biography}.`:"",
    `Art direction: ${style}.`,
    extra?`Additional direction: ${extra}.`:"",
    "Show one clearly recognizable individual. Keep anatomy, hands, face, clothing and equipment coherent and well rendered. Use a strong, readable composition suitable for a character reference portrait. Do not add text, captions, watermarks, logos or extra characters.",
    "Character continuity note: this image is the canonical visual reference for this character. Preserve the same face, age, build, skin tone, hair, distinctive features and signature equipment in future illustrations unless a later story event explicitly changes them."
  ].filter(Boolean);
  $("visualPromptOutput").value=parts.join("\n\n");
}
$("openVisualStudio").addEventListener("click",()=>{
  buildCharacterArtPrompt();
  $("visualStudioDialog").showModal();
});
$("visualArtStyle").addEventListener("change",buildCharacterArtPrompt);
$("refreshVisualPrompt").addEventListener("click",buildCharacterArtPrompt);
$("closeVisualStudio").addEventListener("click",()=>$("visualStudioDialog").close());
$("visualPromptDone").addEventListener("click",()=>$("visualStudioDialog").close());
$("copyVisualPrompt").addEventListener("click",async()=>{
  const value=$("visualPromptOutput").value;
  try{
    if(navigator.clipboard&&window.isSecureContext)await navigator.clipboard.writeText(value);
    else {$("visualPromptOutput").select();document.execCommand("copy");}
    toast("Artwork prompt copied.");
  }catch{$("visualPromptOutput").select();toast("Select the prompt and press Ctrl+C to copy.");}
});

$("characterForm").addEventListener("submit",e=>{
  e.preventDefault();const c=selectedCharacterCampaign();if(!c)return;
  const name=$("characterName").value.trim();if(!name){toast("Enter a character name.");return}
  c.characters=Array.isArray(c.characters)?c.characters:[];
  const previous=c.characters.find(x=>x.id===editingCharacterId)||{};
  const item={...previous,id:editingCharacterId||makeId(),name,role:$("characterRole").value.trim(),species:$("characterSpecies").value.trim(),
    appearance:$("characterAppearance").value.trim(),personality:$("characterPersonality").value.trim(),
    biography:$("characterBiography").value.trim(),equipment:$("characterEquipment").value.trim(),
    sheet:c.universe==="fantasy"?read5ESheet():(previous.sheet||null),
    portrait:pendingPortraitData!==null?(pendingPortraitData||null):existingPortraitData};
  const index=c.characters.findIndex(x=>x.id===editingCharacterId);
  if(index>=0)c.characters[index]=item;else c.characters.push(item);
  c.updated=new Date().toISOString();
  try{persistCampaigns()}catch(err){toast("Browser storage is full. Remove a large image or export a backup.");return}
  $("characterDialog").close();renderCharacterCards();render();toast(index>=0?"Character dossier updated.":"Character dossier created.");
});
$("characterCampaignSelect").addEventListener("change",renderCharacterCards);
$("newCharacter").addEventListener("click",()=>openCharacterDialog());
$("closeCharacter").addEventListener("click",()=>$("characterDialog").close());
$("cancelCharacter").addEventListener("click",()=>$("characterDialog").close());
$("closeCharacterSheet").addEventListener("click",()=>$("characterSheetDialog").close());
$("characterList").addEventListener("click",e=>{
  const view=e.target.closest("[data-view-character-sheet]"),edit=e.target.closest("[data-edit-character]"),del=e.target.closest("[data-delete-character]");
  if(view)openCharacterSheet(view.dataset.viewCharacterSheet);
  if(edit)openCharacterDialog(edit.dataset.editCharacter);
  if(del&&confirm("Delete this character dossier? This will also remove its saved portrait from this campaign.")){
    const c=selectedCharacterCampaign();if(!c)return;
    c.characters=(c.characters||[]).filter(ch=>ch.id!==del.dataset.deleteCharacter);
    persistCampaigns();renderCharacterCards();render();toast("Character dossier deleted.");
  }
});

// Chronicle Room — session records are stored inside their parent campaign.
let editingSessionId=null;
function selectedCampaign(){return campaigns.find(c=>c.id===$("sessionCampaignSelect").value)||null}
function renderSessionWorkspace(){
  const options=campaignsForCurrentUniverse().slice().sort((a,b)=>a.name.localeCompare(b.name));
  $("sessionCampaignSelect").innerHTML=options.map(c=>`<option value="${escapeHTML(c.id)}">${escapeHTML(c.name)} — ${escapeHTML(universeNames[c.universe])}</option>`).join("");
  const has=options.length>0;
  $("sessionNoCampaign").hidden=has;$("sessionEditor").hidden=!has;
  $("openChronicle").disabled=!has;
  if(has)renderSessionRecords();
}
function resetSessionForm(){
  editingSessionId=null;$("sessionForm").reset();$("sessionId").value="";
  $("sessionFormTitle").textContent="Record a session";$("saveSession").textContent="Save session record";
  $("sessionDate").value=new Date().toISOString().slice(0,10);
  if($("sessionArtworkSelect"))Array.from($("sessionArtworkSelect").options).forEach(o=>o.selected=false);
}
function renderSessionRecords(){
  const c=selectedCampaign();if(!c)return;
  const records=(c.sessions||[]).slice().sort((a,b)=>a.date.localeCompare(b.date));
  $("sessionRecordCount").textContent=records.length+" entr"+(records.length===1?"y":"ies");
  $("sessionArtworkSelect").innerHTML=(c.artworks||[]).map(a=>`<option value="${escapeHTML(a.id)}">${escapeHTML(a.title)}${a.characterName?" — "+escapeHTML(a.characterName):""}</option>`).join("");
  $("sessionAdventureSelect").innerHTML='<option value="">Not linked to a saved adventure</option>'+(c.adventures||[]).map(a=>`<option value="${escapeHTML(a.id)}">${escapeHTML(a.title)}</option>`).join("");
  $("sessionArtworkSelect").disabled=!(c.artworks||[]).length;
  $("sessionRecords").innerHTML=records.length?records.map(s=>{
    const linked=(c.artworks||[]).filter(a=>(s.artworkIds||[]).includes(a.id)||a.sessionId===s.id);
    return `<article class="session-record">
      <div class="session-record-top"><span>${escapeHTML(new Date(s.date+"T12:00:00").toLocaleDateString())}</span><div class="session-record-actions"><button class="secondary-btn" data-edit-session="${escapeHTML(s.id)}">Edit</button><button class="text-btn" data-delete-session="${escapeHTML(s.id)}">Delete</button></div></div>
      <h4>${escapeHTML(s.title)}</h4><p>${escapeHTML(s.summary)}</p>${s.cast?`<p><strong>Present:</strong> ${escapeHTML(s.cast)}</p>`:""}${s.adventureId?`<p><strong>Adventure:</strong> ${escapeHTML((c.adventures||[]).find(a=>a.id===s.adventureId)?.title||"Linked adventure")}</p>`:""}${s.turningPoint?`<p><strong>Turning points:</strong> ${escapeHTML(s.turningPoint)}</p>`:""}
      ${linked.length?`<div class="session-linked-art">${linked.map(a=>`<figure><img src="${a.data}" alt="${escapeHTML(a.title)}"><figcaption>${escapeHTML(a.title)}</figcaption></figure>`).join("")}</div>`:""}
    </article>`;
  }).join(""):'<div class="placeholder-panel"><h3>No session records yet</h3><p>Record your first game session above. These entries will form the chapters of your finished chronicle.</p></div>';
}
function saveSessionRecord(e){
  e.preventDefault();const c=selectedCampaign();if(!c)return;
  const record={id:editingSessionId||makeId(),title:$("sessionTitle").value.trim(),date:$("sessionDate").value,
    summary:$("sessionSummary").value.trim(),cast:$("sessionCast").value.trim(),turningPoint:$("sessionTurningPoint").value.trim(),
    artworkIds:Array.from($("sessionArtworkSelect").selectedOptions).map(o=>o.value),adventureId:$("sessionAdventureSelect").value||""};
  if(!record.title||!record.date||!record.summary){toast("Please complete the title, date and session summary.");return}
  c.sessions=Array.isArray(c.sessions)?c.sessions:[];
  const index=c.sessions.findIndex(s=>s.id===editingSessionId);
  if(index>=0)c.sessions[index]=record;else c.sessions.push(record);
  c.updated=new Date().toISOString();persistCampaigns();resetSessionForm();renderSessionRecords();render();toast(index>=0?"Session record updated.":"Session record saved.");
}
function buildChronicleText(c,style){
  const sessions=(c.sessions||[]).slice().sort((a,b)=>a.date.localeCompare(b.date));
  const intro=style==="historical"
    ?`This chronicle preserves the recorded history of ${c.name}. It begins with the circumstances that set the events in motion and follows the recorded sessions in the order they occurred.`
    :style==="journal"
    ?`These are the remembered adventures of ${c.name}. What follows is the account kept by those who took part, drawn from the records of each gathering.`
    :`Every great adventure begins somewhere. This is the story of ${c.name} — an account of the events, choices and turning points preserved by its Game Master.`;
  let text=`${c.name.toUpperCase()}\n\n${intro}\n\n`;
  if(c.premise)text+=`PROLOGUE\n\n${c.premise}\n\n`;
  const places=(c.places||[]), factions=(c.factions||[]);
  if(places.length){text+="CAMPAIGN ATLAS\n\n";places.forEach((p,i)=>{text+=`${i+1}. ${p.name} (${p.type||"Place"})\n`;if(p.description)text+=`${p.description}\n`;if(p.features)text+=`Notable features: ${p.features}\n`;text+="\n";});}
  if(factions.length){text+="FACTIONS & ORGANIZATIONS\n\n";factions.forEach((f,i)=>{text+=`${i+1}. ${f.name} (${f.type||"Faction"})\n`;if(f.purpose)text+=`${f.purpose}\n`;if(f.relations)text+=`Allies & rivals: ${f.relations}\n`;text+="\n";});}
  const adventures=(c.adventures||[]);
  if(adventures.length){text+="ADVENTURE FRAMEWORKS\n\n";adventures.forEach((a,i)=>{text+=`${i+1}. ${a.title}\n`;if(a.hook)text+=`Premise: ${a.hook}\n`;if(a.patron)text+=`Patron: ${a.patron}\n`;if(a.objective)text+=`Objective: ${a.objective}\n`;if(a.antagonist)text+=`Opposition: ${a.antagonist}\n`;const linkedNPCs=(a.npcIds||[]).map(id=>(c.npcs||[]).find(n=>n.id===id)?.name).filter(Boolean);const linkedCreatures=(a.creatureIds||[]).map(id=>(c.customCreatures||[]).find(x=>x.id===id)?.name).filter(Boolean);if(linkedNPCs.length)text+=`Key NPCs: ${linkedNPCs.join(", ")}\n`;if(linkedCreatures.length)text+=`Featured creatures: ${linkedCreatures.join(", ")}\n`;if(a.locations)text+=`Locations: ${a.locations}\n`;if(a.complications)text+=`Complications: ${a.complications}\n`;if(a.rewards)text+=`Rewards & consequences: ${a.rewards}\n`;text+="\n";});}
  if(!sessions.length)text+="No session records have been added to this campaign yet. Add session records in the Chronicle Room, then return here to assemble the story.\n";
  sessions.forEach((s,i)=>{
    const date=new Date(s.date+"T12:00:00").toLocaleDateString(undefined,{year:"numeric",month:"long",day:"numeric"});
    const heading=style==="historical"?`RECORD ${i+1} — ${s.title.toUpperCase()}`:style==="journal"?`ENTRY ${i+1} — ${s.title}`:`CHAPTER ${i+1}\n${s.title}`;
    text+=`${heading}\n${date}\n\n${s.summary}\n\n`;
    if(s.cast)text+=`Those present: ${s.cast}.\n\n`;
    if(s.turningPoint)text+=`Turning points and consequences:\n${s.turningPoint}\n\n`;
  });
  if(sessions.length)text+=`EPILOGUE\n\nThe recorded sessions of ${c.name} conclude here. The choices and consequences preserved in these pages remain part of this campaign's history.\n`;
  return text;
}
function openChronicleDialog(){
  const c=selectedCampaign();if(!c){toast("Choose a campaign first.");return}
  $("chronicleTitle").value=c.name;$("chronicleDedication").value="";
  $("chronicleText").value=buildChronicleText(c,$("chronicleStyle").value);
  $("chronicleDialog").showModal();
}
function refreshChronicleText(){const c=selectedCampaign();if(c)$("chronicleText").value=buildChronicleText(c,$("chronicleStyle").value)}
function printChronicle(){
  const c=selectedCampaign();if(!c)return;
  const title=$("chronicleTitle").value.trim()||c.name;
  const dedication=$("chronicleDedication").value.trim();
  const body=$("chronicleText").value;
  const popup=window.open("","_blank");
  if(!popup){toast("Please allow pop-ups for this local app to print your chronicle.");return}
  const safeTitle=escapeHTML(title),safeDedication=escapeHTML(dedication);
  const paragraphs=body.split(/\n{2,}/).map(p=>`<p>${escapeHTML(p).replace(/\n/g,"<br>")}</p>`).join("");
  const sessions=(c.sessions||[]).slice().sort((a,b)=>a.date.localeCompare(b.date));
  const illustrated=sessions.map(s=>{
    const art=(c.artworks||[]).filter(a=>(s.artworkIds||[]).includes(a.id)||a.sessionId===s.id);
    if(!art.length)return "";
    return `<section class="plate-group"><h2>${escapeHTML(s.title)}</h2><div class="plate-grid">${art.map(a=>`<figure><img src="${a.data}" alt="${escapeHTML(a.title)}"><figcaption>${escapeHTML(a.title)}${a.characterName?" · "+escapeHTML(a.characterName):""}</figcaption></figure>`).join("")}</div></section>`;
  }).filter(Boolean).join("");
  popup.document.write(`<!doctype html><html><head><meta charset="utf-8"><title>${safeTitle}</title><style>
  @page{size:auto;margin:0.8in}body{font-family:Georgia,'Times New Roman',serif;color:#222;max-width:7in;margin:0 auto;line-height:1.7}
  .cover{min-height:8.5in;display:flex;flex-direction:column;justify-content:center;text-align:center;page-break-after:always;border:double 4px #8a7446;padding:30px;box-sizing:border-box}
  .cover .kicker{letter-spacing:4px;text-transform:uppercase;font:11px Arial;color:#8a7446}.cover h1{font-size:38px;line-height:1.2;margin:30px 0}.cover .dedication{font-style:italic;margin-top:40px}
  article p{white-space:normal;margin:0 0 1.1em}article p:first-child{text-align:center;font-variant:small-caps;letter-spacing:1.5px;font-weight:bold;font-size:20px;margin-top:1.6em}
  article p:nth-child(2){text-align:center;font-style:italic;color:#666;font-size:13px;margin-top:-.8em}
  .illustrations{page-break-before:always}.illustrations>h1{text-align:center;font-size:28px;margin:0 0 1.5em}.plate-group{margin:0 0 2.5em;break-inside:avoid}.plate-group h2{font-size:18px;border-bottom:1px solid #b8aa8b;padding-bottom:7px}.plate-grid{display:grid;grid-template-columns:1fr 1fr;gap:18px}.plate-grid figure{margin:0;break-inside:avoid}.plate-grid img{width:100%;max-height:3.1in;object-fit:contain;background:#f4f1e9}.plate-grid figcaption{text-align:center;font-size:12px;font-style:italic;margin-top:7px}
  .footer{margin-top:3em;border-top:1px solid #aaa;padding-top:10px;text-align:center;color:#777;font:10px Arial;letter-spacing:2px}
  @media screen{body{padding:30px}.cover{min-height:75vh}}
  </style></head><body><section class="cover"><div class="kicker">${escapeHTML(universeNames[c.universe])}</div><h1>${safeTitle}</h1><div>A Campaign Chronicle</div>${safeDedication?`<div class="dedication">${safeDedication}</div>`:""}</section><article>${paragraphs}</article>${illustrated?`<section class="illustrations"><h1>Illustrated Plates</h1>${illustrated}</section>`:""}<div class="footer">GAME MASTER'S KEEP · CAMPAIGN CHRONICLE</div><script>window.onload=()=>setTimeout(()=>window.print(),350)<\/script></body></html>`);
  popup.document.close();
}
$("sessionCampaignSelect").addEventListener("change",()=>{resetSessionForm();renderSessionRecords()});
$("sessionForm").addEventListener("submit",saveSessionRecord);
$("cancelSessionEdit").addEventListener("click",resetSessionForm);
$("sessionRecords").addEventListener("click",e=>{
  const c=selectedCampaign();if(!c)return;
  const edit=e.target.closest("[data-edit-session]"),del=e.target.closest("[data-delete-session]");
  if(edit){
    const s=(c.sessions||[]).find(x=>x.id===edit.dataset.editSession);if(!s)return;
    editingSessionId=s.id;$("sessionId").value=s.id;$("sessionTitle").value=s.title;$("sessionDate").value=s.date;
    $("sessionSummary").value=s.summary;$("sessionCast").value=s.cast||"";$("sessionAdventureSelect").value=s.adventureId||"";$("sessionTurningPoint").value=s.turningPoint||"";
    Array.from($("sessionArtworkSelect").options).forEach(o=>o.selected=(s.artworkIds||[]).includes(o.value));
    $("sessionFormTitle").textContent="Edit session record";$("saveSession").textContent="Save changes";
    $("sessionForm").scrollIntoView({behavior:"smooth",block:"start"});
  }
  if(del&&confirm("Delete this session record? It will no longer appear in the campaign chronicle.")){
    c.sessions=(c.sessions||[]).filter(s=>s.id!==del.dataset.deleteSession);persistCampaigns();renderSessionRecords();render();toast("Session record deleted.");
  }
});
$("openChronicle").addEventListener("click",openChronicleDialog);
$("closeChronicle").addEventListener("click",()=>$("chronicleDialog").close());
$("cancelChronicle").addEventListener("click",()=>$("chronicleDialog").close());
$("chronicleStyle").addEventListener("change",refreshChronicleText);
$("printChronicle").addEventListener("click",printChronicle);

// Dungeon Master's Toolkit — original generators and 2014 5E encounter estimates.
const TOOLKIT_KEY="gmk-dm-toolkit-notes-v1";
function loadToolkitNotes(){try{return JSON.parse(workspaceStorage.getItem(TOOLKIT_KEY)||"[]")}catch{return []}}
let toolkitNotes=loadToolkitNotes();
const pick=a=>a[Math.floor(Math.random()*a.length)];
const adventureParts={places:["a market town built around a sealed well","an abandoned watchtower above a trade road","a river crossing where travelers have begun to vanish","a remote monastery whose bells ring at midnight","a border village caught between rival houses","a ruined fortress reclaimed by the forest"],problems:["supplies are disappearing and no one agrees on who is responsible","a trusted local has returned with a story that cannot be true","an old agreement has been broken and both sides are preparing for war","strange lights have appeared where an ancient road once ran","a series of accidents suggests someone is testing the settlement's defenses","a valuable guest has vanished shortly before an important ceremony"],stakes:["the region's fragile peace","the safety of a group of missing children","the only safe route through the mountains","the reputation of a respected family","a harvest the settlement cannot afford to lose","the freedom of someone wrongly accused"],twists:["the apparent enemy is trying to prevent something worse","the clues point to two people working at cross purposes","the solution requires the party to choose who receives scarce help","the original account of the event was deliberately altered","the danger is real, but the person exploiting it is not its cause","an ally knows more than they have admitted"]};
const npcParts={roles:["a traveling healer","a disgraced household guard","a cheerful but watchful innkeeper","a junior archivist","a caravan master","a village reeve","a retired adventurer","a wandering performer","a minor noble's envoy","a reclusive craftsperson"],manner:["speaks softly and watches every doorway","uses humor to avoid personal questions","is formal even in casual conversation","never gives a direct answer when a story will do","is impatient with titles but remembers every favor","seems distracted by sounds others cannot hear","offers food or tea before discussing business","keeps correcting small details in other people's stories"],goals:["recover a family heirloom","protect a sibling from a dangerous choice","repay an old debt without revealing it","earn a place in a powerful guild","expose corruption in the local court","leave town before an old rival arrives","find the truth about a missing mentor","secure safe passage for a threatened community"],secrets:["has been passing information to a rival faction","is protecting someone the party has been hired to find","once made the same mistake they now condemn","possesses a map with one location deliberately removed","is being blackmailed over an old betrayal","has mistaken the party for people from their past","knows the local legend is based on a real event"]};
const siteParts={origins:["a royal garrison","a forgotten observatory","a sanctuary built over older ruins","a mine abandoned after a cave-in","a refuge constructed during a long-ago war","a trading post on a vanished road","a prison for a threat no one remembers"],purposes:["guard a passage","hide a dangerous object","study an unusual celestial event","shelter refugees","contain a spreading blight","protect a sealed chamber","serve as a meeting place for rival powers"],features:["its doors bear fresh scratches from the inside","a working mechanism still follows an unknown schedule","the walls are covered in names, some recently added","one chamber is untouched while the rest has collapsed","a nearby stream carries objects from far upstream","the oldest structure does not match the rest of the site"],threats:["a rival expedition has arrived first","the site is slowly becoming unstable","a guardian follows an order whose meaning has been lost","someone nearby is using the place for a private purpose","the environment changes after sunset","the site reacts to a particular symbol or spoken name"]};
function saveToolkitNote(type,title,body){toolkitNotes.unshift({id:crypto.randomUUID?crypto.randomUUID():String(Date.now()),type,title,body,date:new Date().toISOString()});toolkitNotes=toolkitNotes.slice(0,40);workspaceStorage.setItem(TOOLKIT_KEY,JSON.stringify(toolkitNotes));renderToolkitNotes()}
function renderToolkitNotes(){const el=$("toolkitNotes");if(!el)return;if(!toolkitNotes.length){el.innerHTML='<div class="empty-state">Generated ideas you save will appear here.</div>';return}el.innerHTML=toolkitNotes.map(n=>`<article class="toolkit-note-item"><div><span class="tag">${escapeHTML(n.type)} · ${new Date(n.date).toLocaleDateString()}</span><h3>${escapeHTML(n.title)}</h3><p>${escapeHTML(n.body)}</p></div><button class="text-btn" data-delete-toolkit-note="${escapeHTML(n.id)}">Remove</button></article>`).join("")}
function generateAdventure(){const a=`Location: ${pick(adventureParts.places)}.\nProblem: ${pick(adventureParts.problems)}.\nWhat is at stake: ${pick(adventureParts.stakes)}.\nComplication: ${pick(adventureParts.twists)}.`;$("adventureResult").textContent=a;saveToolkitNote("ADVENTURE SEED","A new adventure",a)}
function generateNPC(){const n=`Role: ${pick(npcParts.roles)}.\nManner: ${pick(npcParts.manner)}.\nCurrent goal: ${pick(npcParts.goals)}.\nHidden complication: ${pick(npcParts.secrets)}.`;$("npcResult").textContent=n;saveToolkitNote("NPC CONCEPT","A character of the realm",n)}
function generateSite(){const n=`Formerly: ${pick(siteParts.origins)}.\nOriginal purpose: ${pick(siteParts.purposes)}.\nNotable feature: ${pick(siteParts.features)}.\nCurrent complication: ${pick(siteParts.threats)}.`;$("siteResult").textContent=n;saveToolkitNote("LOCATION CONCEPT","A forgotten place",n)}
const xpThresholds={1:[25,50,75,100],2:[50,100,150,200],3:[75,150,225,400],4:[125,250,375,500],5:[250,500,750,1100],6:[300,600,900,1400],7:[350,750,1100,1700],8:[450,900,1400,2100],9:[550,1100,1600,2400],10:[600,1200,1900,2800],11:[800,1600,2400,3600],12:[1000,2000,3000,4500],13:[1100,2200,3400,5100],14:[1250,2500,3800,5700],15:[1400,2800,4300,6400],16:[1600,3200,4800,7200],17:[2000,3900,5900,8800],18:[2100,4200,6300,9500],19:[2400,4900,7300,10900],20:[2800,5700,8500,12700]};
function calculateEncounter(){const levels=$("partyLevels").value.split(/[ ,;]+/).map(Number).filter(n=>Number.isInteger(n)&&n>=1&&n<=20);const count=Math.max(1,Math.min(30,Number($("monsterCount").value)||1));const xp=Number($("monsterCR").value);if(!levels.length){$("encounterResult").textContent="Enter at least one valid character level (1–20).";return}const thresholds=[0,0,0,0];levels.forEach(l=>xpThresholds[l].forEach((v,i)=>thresholds[i]+=v));const n=count;let mult=n===1?1:n===2?1.5:n<=6?2:n<=10?2.5:n<=14?3:4;let step=n===1?0:n===2?1:n<=6?2:n<=10?3:n<=14?4:5;if(levels.length<3)step=Math.min(5,step+1);else if(levels.length>=6)step=Math.max(0,step-1);mult=[1,1.5,2,2.5,3,4][step];const base=xp*n;const adjusted=Math.round(base*mult);const names=["Easy","Medium","Hard","Deadly"];let diff=adjusted<thresholds[0]?"Below easy":adjusted<thresholds[1]?"Easy":adjusted<thresholds[2]?"Medium":adjusted<thresholds[3]?"Hard":"Deadly";const result=`Party: ${levels.length} character(s), levels ${levels.join(", ")}.\nMonsters: ${count} · Base XP: ${base.toLocaleString()} · Adjusted XP: ${adjusted.toLocaleString()} (×${mult}).\nEstimated difficulty: ${diff}.\nParty thresholds — Easy ${thresholds[0].toLocaleString()} · Medium ${thresholds[1].toLocaleString()} · Hard ${thresholds[2].toLocaleString()} · Deadly ${thresholds[3].toLocaleString()}.`;$("encounterResult").textContent=result;saveToolkitNote("ENCOUNTER ESTIMATE",`${diff} encounter`,result)}
$("generateAdventure")?.addEventListener("click",generateAdventure);$("generateNPC")?.addEventListener("click",generateNPC);$("generateSite")?.addEventListener("click",generateSite);$("calculateEncounter")?.addEventListener("click",calculateEncounter);$("clearToolkitNotes")?.addEventListener("click",()=>{if(confirm("Clear all saved Toolkit notes from this browser?")){toolkitNotes=[];workspaceStorage.removeItem(TOOLKIT_KEY);renderToolkitNotes()}});$("toolkitNotes")?.addEventListener("click",e=>{const b=e.target.closest("[data-delete-toolkit-note]");if(b){toolkitNotes=toolkitNotes.filter(n=>n.id!==b.dataset.deleteToolkitNote);workspaceStorage.setItem(TOOLKIT_KEY,JSON.stringify(toolkitNotes));renderToolkitNotes()}});renderToolkitNotes();


// Phase 3.16 — campaign-scoped Adventure Builder and Chronicle integration.
let editingAdventureId=null;
function adventureCampaign(){return campaigns.find(c=>c.id===$("adventureCampaignSelect")?.value)||null}
function renderAdventureWorkspace(){const sel=$("adventureCampaignSelect");if(!sel)return;const old=sel.value,rows=campaignsForCurrentUniverse().slice().sort((a,b)=>a.name.localeCompare(b.name));sel.innerHTML=rows.map(c=>`<option value="${escapeHTML(c.id)}">${escapeHTML(c.name)}</option>`).join("");if(rows.some(c=>c.id===old))sel.value=old;const c=adventureCampaign(),has=!!c;$("adventureNoCampaign").hidden=has;$("adventureEditorWrap").hidden=!has;if(!has)return;renderAdventureLinkOptions(c);renderSavedAdventures()}
function renderAdventureLinkOptions(c){const npcSel=$("adventureNpcLinks"),creatureSel=$("adventureCreatureLinks"),oldNpc=Array.from(npcSel.selectedOptions).map(o=>o.value),oldCr=Array.from(creatureSel.selectedOptions).map(o=>o.value);npcSel.innerHTML=(c.npcs||[]).map(n=>`<option value="${escapeHTML(n.id)}">${escapeHTML(n.name)}${n.role?" — "+escapeHTML(n.role):""}</option>`).join("");creatureSel.innerHTML=(c.customCreatures||[]).map(x=>`<option value="${escapeHTML(x.id)}">${escapeHTML(x.name)}</option>`).join("");Array.from(npcSel.options).forEach(o=>o.selected=oldNpc.includes(o.value));Array.from(creatureSel.options).forEach(o=>o.selected=oldCr.includes(o.value))}
function resetAdventureForm(){editingAdventureId=null;$("adventureForm").reset();$("adventureId").value="";$("adventureFormHeading").textContent="Create an adventure";$("saveAdventure").textContent="Save adventure"}
function renderSavedAdventures(){const c=adventureCampaign();if(!c)return;const list=$("savedAdventureList"),items=(c.adventures||[]);$("adventureCount").textContent=`${items.length} adventure${items.length===1?"":"s"}`;list.innerHTML=items.length?items.map(a=>{const npcs=(a.npcIds||[]).map(id=>(c.npcs||[]).find(n=>n.id===id)?.name).filter(Boolean),creatures=(a.creatureIds||[]).map(id=>(c.customCreatures||[]).find(x=>x.id===id)?.name).filter(Boolean);return `<article class="saved-adventure-card"><div class="saved-adventure-top"><span class="tag">ADVENTURE FRAMEWORK</span><div><button class="secondary-btn" data-edit-adventure="${escapeHTML(a.id)}">Edit</button> <button class="text-btn" data-delete-adventure="${escapeHTML(a.id)}">Delete</button></div></div><h3>${escapeHTML(a.title)}</h3>${a.hook?`<p>${escapeHTML(a.hook)}</p>`:""}<div class="saved-adventure-facts">${a.objective?`<span><b>Objective</b>${escapeHTML(a.objective)}</span>`:""}${a.patron?`<span><b>Patron</b>${escapeHTML(a.patron)}</span>`:""}${a.antagonist?`<span><b>Opposition</b>${escapeHTML(a.antagonist)}</span>`:""}${npcs.length?`<span><b>NPCs</b>${escapeHTML(npcs.join(", "))}</span>`:""}${creatures.length?`<span><b>Creatures</b>${escapeHTML(creatures.join(", "))}</span>`:""}${a.locations?`<span><b>Locations</b>${escapeHTML(a.locations)}</span>`:""}${a.complications?`<span><b>Complications</b>${escapeHTML(a.complications)}</span>`:""}${a.rewards?`<span><b>Rewards</b>${escapeHTML(a.rewards)}</span>`:""}</div>${a.notes?`<details><summary>DM preparation notes</summary><p>${escapeHTML(a.notes)}</p></details>`:""}</article>`}).join(""):'<div class="placeholder-panel"><div class="placeholder-icon">✧</div><h3>No adventures saved yet</h3><p>Build your first adventure framework above, or generate an original story spark to get started.</p></div>'}
function saveAdventureRecord(e){e.preventDefault();const c=adventureCampaign();if(!c)return;const a={id:editingAdventureId||makeId(),title:$("adventureTitle").value.trim(),hook:$("adventureHook").value.trim(),patron:$("adventurePatron").value.trim(),objective:$("adventureObjective").value.trim(),npcIds:Array.from($("adventureNpcLinks").selectedOptions).map(o=>o.value),creatureIds:Array.from($("adventureCreatureLinks").selectedOptions).map(o=>o.value),antagonist:$("adventureAntagonist").value.trim(),locations:$("adventureLocations").value.trim(),complications:$("adventureComplications").value.trim(),rewards:$("adventureRewards").value.trim(),notes:$("adventureNotes").value.trim(),updated:new Date().toISOString()};if(!a.title){toast("Give this adventure a title first.");return}c.adventures=Array.isArray(c.adventures)?c.adventures:[];const i=c.adventures.findIndex(x=>x.id===editingAdventureId);if(i>=0)c.adventures[i]=a;else c.adventures.unshift(a);c.updated=new Date().toISOString();persistCampaigns();resetAdventureForm();renderSavedAdventures();renderSessionWorkspace();toast(i>=0?"Adventure updated.":"Adventure saved to campaign.")}
function editAdventure(id){const c=adventureCampaign(),a=(c?.adventures||[]).find(x=>x.id===id);if(!a)return;editingAdventureId=id;$("adventureId").value=id;for(const [key,id2] of Object.entries({title:"adventureTitle",hook:"adventureHook",patron:"adventurePatron",objective:"adventureObjective",antagonist:"adventureAntagonist",locations:"adventureLocations",complications:"adventureComplications",rewards:"adventureRewards",notes:"adventureNotes"}))$(id2).value=a[key]||"";Array.from($("adventureNpcLinks").options).forEach(o=>o.selected=(a.npcIds||[]).includes(o.value));Array.from($("adventureCreatureLinks").options).forEach(o=>o.selected=(a.creatureIds||[]).includes(o.value));$("adventureFormHeading").textContent="Edit adventure";$("saveAdventure").textContent="Save changes";$("adventureForm").scrollIntoView({behavior:"smooth",block:"start"})}
function generateAdventureSpark(){const hooks=["A trusted courier arrives with a sealed message that appears to have been opened from the inside.","A familiar landmark has changed overnight, and only the oldest residents remember it differently.","A routine journey is interrupted by travelers who insist the party has already met them — years from now.","A local celebration stops when every bell in the district rings once, though none has been touched.","A missing expedition returns with one extra member whom nobody can remember inviting."];const objectives=["Discover who altered the truth and why before the next public gathering.","Reach the source of the disturbance and decide whether it should be contained, restored or destroyed.","Protect the people at risk while uncovering what the original expedition awakened.","Recover the missing evidence and determine who can be trusted with it."];const complications=["The apparent victim has concealed a crucial part of the story.","A rival group is pursuing the same goal for a defensible but conflicting reason.","The evidence points toward someone the party has reason to trust.","Solving the immediate problem may create a longer-term danger."];$("adventureHook").value=hooks[Math.floor(Math.random()*hooks.length)];$("adventureObjective").value=objectives[Math.floor(Math.random()*objectives.length)];$("adventureComplications").value=complications[Math.floor(Math.random()*complications.length)];if(!$("adventureTitle").value)$("adventureTitle").value=["The Unremembered Guest","Bells at Dusk","The Changed Landmark","A Message from Tomorrow","The Returning Company"][Math.floor(Math.random()*5)];$("adventureFormHeading").textContent="Shape this generated story spark";toast("An original adventure spark has been added to the form. Review and save it when ready.")}
$("adventureCampaignSelect")?.addEventListener("change",()=>{resetAdventureForm();renderAdventureWorkspace();renderSessionWorkspace()});$("adventureForm")?.addEventListener("submit",saveAdventureRecord);$("generateAdventureFramework")?.addEventListener("click",generateAdventureSpark);$("resetAdventureForm")?.addEventListener("click",resetAdventureForm);$("savedAdventureList")?.addEventListener("click",e=>{const edit=e.target.closest("[data-edit-adventure]"),del=e.target.closest("[data-delete-adventure]");if(edit)editAdventure(edit.dataset.editAdventure);if(del&&confirm("Delete this adventure framework? Session records linked to it will remain, but their link may no longer resolve.")){const c=adventureCampaign();c.adventures=(c.adventures||[]).filter(a=>a.id!==del.dataset.deleteAdventure);(c.sessions||[]).forEach(s=>{if(s.adventureId===del.dataset.deleteAdventure)s.adventureId=""});persistCampaigns();renderSavedAdventures();renderSessionWorkspace();toast("Adventure deleted.")}});

renderSessionWorkspace();
renderAdventureWorkspace();

renderCharacterWorkspace();
render();


// Phase 3.13 — campaign-scoped NPC dossiers, custom creatures and encounter builder.
let builtEncounter=[];
function bestiaryCampaign(){return campaigns.find(c=>c.id===$("bestiaryCampaignSelect")?.value)||null}
function renderBestiary(){const sel=$("bestiaryCampaignSelect");if(!sel)return;const old=sel.value,rows=campaigns.filter(c=>c.universe===currentUniverse);sel.innerHTML=rows.map(c=>`<option value="${escapeHTML(c.id)}">${escapeHTML(c.name)}</option>`).join("");if(rows.some(c=>c.id===old))sel.value=old;const c=bestiaryCampaign();$("bestiaryNpcCount").textContent=c?(c.npcs||[]).length:0;$("bestiaryCreatureCount").textContent=c?(c.customCreatures||[]).length:0;renderNpcDossiers();renderCustomCreatures();renderReferenceCreatures();refreshEncounterOptions();renderEncounterRoster()}
function noBestiaryRecords(t){return `<div class="placeholder-panel"><div class="placeholder-icon">♜</div><h2>${escapeHTML(t)}</h2><p>Create a campaign-specific record to begin building this collection.</p></div>`}
function renderNpcDossiers(){const el=$("npcDossierList"),c=bestiaryCampaign();if(!el)return;if(!c){el.innerHTML=noBestiaryRecords("Choose a campaign");return}const q=$("npcSearch").value.toLowerCase(),a=(c.npcs||[]).filter(n=>(`${n.name} ${n.role} ${n.motivation}`).toLowerCase().includes(q));el.innerHTML=a.length?a.map(n=>`<article class="bestiary-card"><div class="bestiary-card-kicker">NPC DOSSIER · ${escapeHTML(n.disposition||"UNSPECIFIED")}</div><h3>${escapeHTML(n.name)}</h3><div class="bestiary-meta">${escapeHTML(n.role||"Person of the Realm")}</div><p>${escapeHTML(n.appearance||"No appearance notes yet.")}</p>${n.motivation?`<p><b>Motivation:</b> ${escapeHTML(n.motivation)}</p>`:""}${n.secrets?`<details><summary>Secrets &amp; relationships</summary><p>${escapeHTML(n.secrets)}</p></details>`:""}<div class="bestiary-card-actions"><button class="secondary-btn" data-edit-npc="${escapeHTML(n.id)}">Edit dossier</button><button class="text-btn" data-delete-npc="${escapeHTML(n.id)}">Delete</button></div></article>`).join(""):noBestiaryRecords("No NPC dossiers yet")}
function renderCustomCreatures(){const el=$("customCreatureList"),c=bestiaryCampaign();if(!el)return;if(!c){el.innerHTML=noBestiaryRecords("Choose a campaign");return}const q=$("customCreatureSearch").value.toLowerCase(),a=(c.customCreatures||[]).filter(n=>(`${n.name} ${n.type} ${n.cr}`).toLowerCase().includes(q));el.innerHTML=a.length?a.map(n=>`<article class="bestiary-card"><div class="bestiary-card-kicker">CUSTOM CREATURE · ${escapeHTML(n.type||"UNCLASSIFIED")}</div><h3>${escapeHTML(n.name)}</h3><div class="creature-statline"><span>CR <b>${escapeHTML(n.cr||"—")}</b></span><span>AC <b>${n.ac}</b></span><span>HP <b>${n.hp}</b></span><span>XP <b>${n.xp.toLocaleString()}</b></span></div><p><b>Speed:</b> ${escapeHTML(n.speed)} · <b>Initiative:</b> ${n.initiative>=0?"+":""}${n.initiative}</p>${n.traits?`<p><b>Traits:</b> ${escapeHTML(n.traits)}</p>`:""}${n.actions?`<p><b>Actions:</b> ${escapeHTML(n.actions)}</p>`:""}<div class="bestiary-card-actions"><button class="secondary-btn" data-edit-creature="${escapeHTML(n.id)}">Edit stat block</button><button class="text-btn" data-add-encounter="custom:${escapeHTML(n.id)}">Add to encounter</button><button class="text-btn" data-delete-creature="${escapeHTML(n.id)}">Delete</button></div></article>`).join(""):noBestiaryRecords("No custom creatures yet")}
function renderReferenceCreatures(){const el=$("referenceCreatureList");if(!el)return;const q=$("referenceCreatureSearch").value.toLowerCase(),a=rulesLibraryEntries.filter(x=>x.category==="Creatures"&&(`${x.title} ${x.keywords} ${x.creatureType||""}`).toLowerCase().includes(q));el.innerHTML=a.length?a.map(n=>{const f=Object.fromEntries(n.referenceFacts||[]);return `<article class="bestiary-card"><div class="bestiary-card-kicker">SRD 5.1 REFERENCE · ${escapeHTML(n.creatureType||"CREATURE")}</div><h3>${escapeHTML(n.title)}</h3><div class="creature-statline"><span>CR <b>${escapeHTML(n.challengeRating||"—")}</b></span><span>AC <b>${escapeHTML(f["Armor Class"]||"—")}</b></span><span>HP <b>${escapeHTML(f["Hit Points"]||"—")}</b></span></div><p>${escapeHTML(n.summary)}</p><p>${escapeHTML(n.tableUse)}</p><div class="bestiary-card-actions"><button class="text-btn" data-add-encounter="ref:${escapeHTML(n.id)}">Add to encounter</button></div></article>`}).join(""):noBestiaryRecords("No matching reference creatures")}
function openBestiaryDialog(kind,id){const c=bestiaryCampaign();if(!c){toast("Create or select a campaign first.");return}const arr=kind==="npc"?c.npcs||[]:c.customCreatures||[],v=id?arr.find(x=>x.id===id):null;$("bestiaryRecordForm").reset();$("bestiaryRecordId").value=id||"";$("bestiaryRecordKind").value=kind;$("bestiaryDialogTitle").textContent=(id?"Edit ":"Create ")+(kind==="npc"?"NPC dossier":"custom creature");$("bestiaryDialogEyebrow").textContent=kind==="npc"?"PERSON OF THE REALM":"CUSTOM STAT BLOCK";$("npcRecordFields").hidden=kind!=="npc";$("creatureRecordFields").hidden=kind!=="creature";$("bestiaryRecordName").value=v?.name||"";$("bestiaryRecordType").value=v?.role||v?.type||"";$("bestiaryRecordDisposition").value=v?.disposition||v?.size||"";
if(kind==="npc"){[["npcAppearance","appearance"],["npcMotivation","motivation"],["npcSecrets","secrets"],["npcNotes","notes"]].forEach(([a,b])=>$(a).value=v?.[b]||"")}else{[["creatureCR","cr"],["creatureXP","xp"],["creatureAC","ac"],["creatureHP","hp"],["creatureSpeed","speed"],["creatureInit","initiative"],["creatureAbilities","abilities"],["creatureTraits","traits"],["creatureActions","actions"],["creatureNotes","notes"]].forEach(([a,b])=>$(a).value=v?.[b]??({creatureXP:100,creatureAC:12,creatureHP:15,creatureSpeed:"30 ft.",creatureInit:0}[a]??""))}$("bestiaryRecordDialog").showModal()}
function saveBestiaryRecord(e){e.preventDefault();const c=bestiaryCampaign(),kind=$("bestiaryRecordKind").value,id=$("bestiaryRecordId").value||makeId();if(!c)return;const common={id,name:$("bestiaryRecordName").value.trim(),updated:new Date().toISOString()};let key,item;if(kind==="npc"){key="npcs";item={...common,role:$("bestiaryRecordType").value.trim(),disposition:$("bestiaryRecordDisposition").value.trim(),appearance:$("npcAppearance").value.trim(),motivation:$("npcMotivation").value.trim(),secrets:$("npcSecrets").value.trim(),notes:$("npcNotes").value.trim()}}else{key="customCreatures";item={...common,type:$("bestiaryRecordType").value.trim(),size:$("bestiaryRecordDisposition").value.trim(),cr:$("creatureCR").value.trim(),xp:Number($("creatureXP").value)||0,ac:Number($("creatureAC").value)||0,hp:Number($("creatureHP").value)||1,speed:$("creatureSpeed").value.trim(),initiative:Number($("creatureInit").value)||0,abilities:$("creatureAbilities").value.trim(),traits:$("creatureTraits").value.trim(),actions:$("creatureActions").value.trim(),notes:$("creatureNotes").value.trim()}}c[key]=c[key]||[];const i=c[key].findIndex(x=>x.id===id);if(i>=0)c[key][i]=item;else c[key].push(item);persistCampaigns();$("bestiaryRecordDialog").close();renderBestiary();toast("Record saved.")}
function crXP(cr){return ({"0":10,"1/8":25,"1/4":50,"1/2":100,"1":200,"2":450,"3":700,"4":1100,"5":1800,"6":2300,"7":2900,"8":3900,"9":5000,"10":5900,"11":7200,"12":8400,"13":10000,"14":11500,"15":13000,"16":15000,"17":18000,"18":20000,"19":22000,"20":25000})[String(cr)]||0}
function refreshEncounterOptions(){const s=$("encounterCreatureSelect");if(!s)return;const c=bestiaryCampaign(),a=[];(c?.customCreatures||[]).forEach(x=>a.push({v:`custom:${x.id}`,t:`${x.name} · CR ${x.cr||"—"}`}));rulesLibraryEntries.filter(x=>x.category==="Creatures").forEach(x=>a.push({v:`ref:${x.id}`,t:`${x.title} · CR ${x.challengeRating||"—"}`}));s.innerHTML='<option value="">Choose a creature…</option>'+a.map(x=>`<option value="${escapeHTML(x.v)}">${escapeHTML(x.t)}</option>`).join("")}
function addEncounter(key,qty=1){const c=bestiaryCampaign();let x;if(key.startsWith("custom:")){x=(c?.customCreatures||[]).find(v=>v.id===key.slice(7));if(x)builtEncounter.push({name:x.name,xp:x.xp||0,qty,key})}else{x=rulesLibraryEntries.find(v=>v.id===key.slice(4));if(x)builtEncounter.push({name:x.title,xp:crXP(x.challengeRating),qty,key})}renderEncounterRoster()}
function renderEncounterRoster(){const el=$("encounterRoster");if(!el)return;el.innerHTML=builtEncounter.length?builtEncounter.map((x,i)=>`<div class="encounter-roster-row"><span>${escapeHTML(x.name)} <small>× ${x.qty} · ${x.xp.toLocaleString()} XP each</small></span><b>${(x.qty*x.xp).toLocaleString()} XP</b><button class="text-btn" data-remove-encounter="${i}">Remove</button></div>`).join(""):"<p class=\"muted\">No creatures added yet.</p>"}
function evaluateBuiltEncounter(){const levels=$("builderPartyLevels").value.split(/[ ,;]+/).map(Number).filter(x=>Number.isInteger(x)&&x>=1&&x<=20);if(!levels.length)return $("builtEncounterResult").textContent="Enter at least one valid party level (1–20).";if(!builtEncounter.length)return $("builtEncounterResult").textContent="Add at least one creature first.";const count=builtEncounter.reduce((n,x)=>n+x.qty,0),base=builtEncounter.reduce((n,x)=>n+x.qty*x.xp,0),t=[0,0,0,0];levels.forEach(l=>xpThresholds[l].forEach((v,i)=>t[i]+=v));let step=count===1?0:count===2?1:count<=6?2:count<=10?3:count<=14?4:5;if(levels.length<3)step=Math.min(5,step+1);else if(levels.length>=6)step=Math.max(0,step-1);const m=[1,1.5,2,2.5,3,4][step],adj=Math.round(base*m),d=adj<t[0]?"Below easy":adj<t[1]?"Easy":adj<t[2]?"Medium":adj<t[3]?"Hard":"Deadly";$("builtEncounterResult").textContent=`Party levels: ${levels.join(", ")}\nCreatures: ${builtEncounter.map(x=>`${x.name} × ${x.qty}`).join("; ")}\nBase XP: ${base.toLocaleString()} · Adjusted XP: ${adj.toLocaleString()} (×${m})\nEstimated difficulty: ${d}\nThresholds — Easy ${t[0]} · Medium ${t[1]} · Hard ${t[2]} · Deadly ${t[3]}\n\nEstimate only. Consider action economy, terrain, abilities and party resources.`;const c=bestiaryCampaign();if(c){c.savedEncounters=c.savedEncounters||[];c.savedEncounters.unshift({id:makeId(),date:new Date().toISOString(),roster:builtEncounter.map(x=>({...x})),result:$("builtEncounterResult").textContent});c.savedEncounters=c.savedEncounters.slice(0,30);persistCampaigns()}}
$("bestiaryCampaignSelect")?.addEventListener("change",()=>{builtEncounter=[];renderBestiary()});$("newNpcRecord")?.addEventListener("click",()=>openBestiaryDialog("npc"));$("newCreatureRecord")?.addEventListener("click",()=>openBestiaryDialog("creature"));$("closeBestiaryDialog")?.addEventListener("click",()=>$("bestiaryRecordDialog").close());$("cancelBestiaryDialog")?.addEventListener("click",()=>$("bestiaryRecordDialog").close());$("bestiaryRecordForm")?.addEventListener("submit",saveBestiaryRecord);
["npcSearch","customCreatureSearch","referenceCreatureSearch"].forEach(id=>$(id)?.addEventListener("input",()=>({npcSearch:renderNpcDossiers,customCreatureSearch:renderCustomCreatures,referenceCreatureSearch:renderReferenceCreatures}[id])()));document.querySelectorAll("[data-bestiary-tab]").forEach(b=>b.addEventListener("click",()=>{document.querySelectorAll("[data-bestiary-tab]").forEach(x=>x.classList.toggle("active",x===b));document.querySelectorAll(".bestiary-panel").forEach(x=>x.classList.toggle("active",x.id===`bestiary-${b.dataset.bestiaryTab}`))}));
$("bestiary-npcs")?.addEventListener("click",e=>{const a=e.target.closest("[data-edit-npc]"),d=e.target.closest("[data-delete-npc]");if(a)openBestiaryDialog("npc",a.dataset.editNpc);if(d&&confirm("Delete this NPC dossier?")){const c=bestiaryCampaign();c.npcs=c.npcs.filter(x=>x.id!==d.dataset.deleteNpc);persistCampaigns();renderBestiary()}});
$("bestiary-custom")?.addEventListener("click",e=>{const a=e.target.closest("[data-edit-creature]"),d=e.target.closest("[data-delete-creature]"),add=e.target.closest("[data-add-encounter]");if(a)openBestiaryDialog("creature",a.dataset.editCreature);if(d&&confirm("Delete this custom creature?")){const c=bestiaryCampaign();c.customCreatures=c.customCreatures.filter(x=>x.id!==d.dataset.deleteCreature);persistCampaigns();renderBestiary()}if(add){addEncounter(add.dataset.addEncounter);document.querySelector('[data-bestiary-tab="encounters"]').click()}});
$("bestiary-reference")?.addEventListener("click",e=>{const a=e.target.closest("[data-add-encounter]");if(a){addEncounter(a.dataset.addEncounter);document.querySelector('[data-bestiary-tab="encounters"]').click()}});$("addEncounterCreature")?.addEventListener("click",()=>{const v=$("encounterCreatureSelect").value;if(v)addEncounter(v,Math.max(1,Math.min(30,Number($("encounterCreatureQty").value)||1)))});$("encounterRoster")?.addEventListener("click",e=>{const b=e.target.closest("[data-remove-encounter]");if(b){builtEncounter.splice(Number(b.dataset.removeEncounter),1);renderEncounterRoster()}});$("evaluateBuiltEncounter")?.addEventListener("click",evaluateBuiltEncounter);$("clearBuiltEncounter")?.addEventListener("click",()=>{builtEncounter=[];renderEncounterRoster();$("builtEncounterResult").textContent="Encounter cleared."});renderBestiary();


// Phase 3.14 — Spellbook & Equipment Integration (2014 5E)
function sgCampaign(){return campaigns.find(c=>c.id===$("spellgearCampaign")?.value)||null}
function sgCharacter(){const c=sgCampaign();return (c?.characters||[]).find(x=>x.id===$("spellgearCharacter")?.value)||null}
function sgEnsureCharacter(ch){if(!ch)return;ch.spellbook=Array.isArray(ch.spellbook)?ch.spellbook:[];ch.inventoryItems=Array.isArray(ch.inventoryItems)?ch.inventoryItems:[];ch.spellSlots=ch.spellSlots&&typeof ch.spellSlots==="object"?ch.spellSlots:{};for(let i=1;i<=9;i++){const k=String(i);if(!ch.spellSlots[k])ch.spellSlots[k]={max:0,used:0}}}
function sgItemFacts(x){return Object.fromEntries(x.referenceFacts||[])}
function sgEscape(v){return escapeHTML(String(v??""))}
function renderSpellGear(){const cs=$("spellgearCampaign"),oldC=cs.value;const rows=campaigns.filter(c=>c.universe===currentUniverse);cs.innerHTML=rows.map(c=>`<option value="${sgEscape(c.id)}">${sgEscape(c.name)}</option>`).join("");if(rows.some(c=>c.id===oldC))cs.value=oldC;const c=sgCampaign(),chSel=$("spellgearCharacter"),oldCh=chSel.value;chSel.innerHTML=(c?.characters||[]).map(ch=>`<option value="${sgEscape(ch.id)}">${sgEscape(ch.name)}</option>`).join("");if((c?.characters||[]).some(ch=>ch.id===oldCh))chSel.value=oldCh;const ch=sgCharacter();if(ch)sgEnsureCharacter(ch);$("spellgearCharacterStatus").textContent=ch?`${ch.name} · ${ch.role||ch.species||"Campaign character"} · Level ${ch.sheet?.level||1}`:"Choose a campaign and character. Create a character in Characters & NPCs if none are listed.";["sg-spellbook","sg-inventory"].forEach(id=>$(id).classList.toggle("sg-needs-character",!ch));renderCharacterSpellbook();renderCharacterInventory();renderSpellLibrary();renderEquipmentLibrary();renderCustomItems()}
function renderCharacterSpellbook(){const ch=sgCharacter(),el=$("characterSpellList");if(!ch){el.innerHTML=sgEmpty("Select a character to manage their spellbook.");$("spellSlotGrid").innerHTML="";return}sgEnsureCharacter(ch);const q=$("sgSpellSearch").value.toLowerCase();el.innerHTML=ch.spellbook.filter(x=>(`${x.name} ${x.level} ${x.school}`).toLowerCase().includes(q)).map(x=>`<article class="spellgear-row"><div class="spellgear-row-main"><div class="spellgear-kicker">${sgEscape(x.level||"Spell")} · ${sgEscape(x.school||"Unspecified school")}</div><h3>${sgEscape(x.name)}</h3><p>${sgEscape(x.summary||"")}</p><small>${sgEscape(x.castingTime||"")} · ${sgEscape(x.range||"")} · ${sgEscape(x.duration||"")}</small></div><label class="prepared-toggle"><input type="checkbox" data-spell-prepared="${sgEscape(x.id)}" ${x.prepared?"checked":""}> Prepared</label><button class="text-btn" data-remove-spell="${sgEscape(x.id)}">Remove</button></article>`).join("")||sgEmpty("No spells in this character's spellbook yet. Add spells from the Spell Library.");$("spellSlotGrid").innerHTML=Array.from({length:9},(_,i)=>{const n=i+1,v=ch.spellSlots[String(n)];return `<div class="spell-slot-cell"><b>Level ${n}</b><label>Max <input type="number" min="0" max="20" data-slot-max="${n}" value="${Number(v.max)||0}"></label><label>Used <input type="number" min="0" max="20" data-slot-used="${n}" value="${Number(v.used)||0}"></label><small>${Math.max(0,(Number(v.max)||0)-(Number(v.used)||0))} remaining</small></div>`}).join("")}
function renderCharacterInventory(){const ch=sgCharacter(),el=$("characterInventoryList");if(!ch){el.innerHTML=sgEmpty("Select a character to manage their inventory.");$("inventorySummary").textContent="";return}sgEnsureCharacter(ch);const q=$("sgInventorySearch").value.toLowerCase(),items=ch.inventoryItems.filter(x=>(`${x.name} ${x.category} ${x.rarity}`).toLowerCase().includes(q));const equipped=ch.inventoryItems.filter(x=>x.equipped).length;$("inventorySummary").innerHTML=`<span><b>${ch.inventoryItems.reduce((n,x)=>n+(Number(x.quantity)||0),0)}</b> total quantity</span><span><b>${equipped}</b> equipped</span><span><b>${ch.inventoryItems.length}</b> item types</span>`;el.innerHTML=items.map(x=>`<article class="spellgear-row"><div class="spellgear-row-main"><div class="spellgear-kicker">${sgEscape(x.category||"Equipment")}${x.rarity?" · "+sgEscape(x.rarity):""}</div><h3>${sgEscape(x.name)}</h3><p>${sgEscape(x.description||x.summary||"")}</p></div><label class="inventory-qty">Qty <input type="number" min="0" max="999" value="${Number(x.quantity)||1}" data-inventory-qty="${sgEscape(x.id)}"></label><label class="prepared-toggle"><input type="checkbox" data-item-equipped="${sgEscape(x.id)}" ${x.equipped?"checked":""}> Equipped</label><button class="text-btn" data-remove-inventory="${sgEscape(x.id)}">Remove</button></article>`).join("")||sgEmpty("No inventory items yet. Add gear from the Equipment Library or your custom items.")}
function sgEmpty(t){return `<div class="placeholder-panel spellgear-empty"><div class="placeholder-icon">✧</div><h3>${sgEscape(t)}</h3></div>`}
function sgAddSpell(entry){const ch=sgCharacter();if(!ch){toast("Select a character first.");return}sgEnsureCharacter(ch);if(ch.spellbook.some(x=>x.sourceId===entry.id)){toast("That spell is already in this spellbook.");return}ch.spellbook.push({id:makeId(),sourceId:entry.id,name:entry.title,level:entry.spellLevel||"Unspecified level",school:(entry.spellLevel||"").replace(/^\d+(st|nd|rd|th)-level\s*/i,""),castingTime:entry.castingTime||"",range:entry.range||"",duration:entry.duration||"",components:entry.components||"",summary:entry.summary||"",tableUse:entry.tableUse||"",prepared:false});persistCampaigns();renderCharacterSpellbook();toast("Spell added to character spellbook.")}
function sgAddInventory(entry,custom=false){const ch=sgCharacter();if(!ch){toast("Select a character first.");return}sgEnsureCharacter(ch);const id=makeId(),facts=sgItemFacts(entry);ch.inventoryItems.push({id,sourceId:entry.id||null,name:entry.title||entry.name,category:custom?(entry.category||"Custom item"):(/weapon/i.test(`${entry.title} ${entry.keywords}`)?"Weapon":/armor/i.test(`${entry.title} ${entry.keywords}`)?"Armor":/shield/i.test(entry.title)?"Shield":"Adventuring gear"),rarity:entry.rarity||"",quantity:1,equipped:false,description:entry.description||entry.summary||"",facts});persistCampaigns();renderCharacterInventory();toast("Item added to inventory.")}
function renderSpellLibrary(){const q=$("sgLibrarySpellSearch").value.toLowerCase(),a=rulesLibraryEntries.filter(x=>x.category==="Spells"&&(`${x.title} ${x.keywords} ${x.spellLevel||""}`).toLowerCase().includes(q));$("spellLibraryList").innerHTML=a.map(x=>`<article class="spellgear-card"><div class="spellgear-kicker">${sgEscape(x.spellLevel||"SPELL")}</div><h3>${sgEscape(x.title)}</h3><div class="spellgear-facts"><span>${sgEscape(x.castingTime||"—")}</span><span>${sgEscape(x.range||"—")}</span><span>${sgEscape(x.duration||"—")}</span></div><p>${sgEscape(x.summary||"")}</p><details><summary>Components &amp; table notes</summary><p><b>Components:</b> ${sgEscape(x.components||"Not specified")}</p><p>${sgEscape(x.tableUse||"")}</p></details><button class="secondary-btn" data-add-spell="${sgEscape(x.id)}">＋ Add to spellbook</button></article>`).join("")||sgEmpty("No matching spells in the current reference index.")}
function renderEquipmentLibrary(){const q=$("sgLibraryEquipmentSearch").value.toLowerCase(),type=$("sgEquipmentType").value,a=rulesLibraryEntries.filter(x=>x.category==="Equipment"&&(`${x.title} ${x.keywords}`).toLowerCase().includes(q)).filter(x=>type==="all"||(type==="weapon"&&/weapon/i.test(`${x.title} ${x.keywords}`))||(type==="armor"&&/armor/i.test(`${x.title} ${x.keywords}`))||(type==="shield"&&/shield/i.test(x.title))||(type==="gear"&&!/weapon|armor|shield/i.test(`${x.title} ${x.keywords}`)));$("equipmentLibraryList").innerHTML=a.map(x=>{const f=sgItemFacts(x);return `<article class="spellgear-card"><div class="spellgear-kicker">SRD 5.1 · EQUIPMENT</div><h3>${sgEscape(x.title)}</h3><p>${sgEscape(x.summary||"")}</p><div class="spellgear-facts">${(x.referenceFacts||[]).map(v=>`<span>${sgEscape(v[0])}: ${sgEscape(v[1])}</span>`).join("")}</div><p>${sgEscape(x.tableUse||"")}</p><button class="secondary-btn" data-add-equipment="${sgEscape(x.id)}">＋ Add to inventory</button></article>`}).join("")||sgEmpty("No matching equipment in the current reference index.")}
function renderCustomItems(){const c=sgCampaign(),el=$("customItemList");if(!c){el.innerHTML=sgEmpty("Select a campaign to view custom items.");return}c.customItems=Array.isArray(c.customItems)?c.customItems:[];el.innerHTML=c.customItems.map(x=>`<article class="spellgear-card"><div class="spellgear-kicker">${sgEscape(x.category)}${x.rarity?" · "+sgEscape(x.rarity):""}</div><h3>${sgEscape(x.name)}</h3><p>${sgEscape(x.description||"No description recorded.")}</p>${x.usage?`<small>${sgEscape(x.usage)}</small>`:""}<div class="spellgear-card-actions"><button class="secondary-btn" data-custom-to-inventory="${sgEscape(x.id)}">Add to character</button><button class="text-btn" data-delete-custom-item="${sgEscape(x.id)}">Delete</button></div></article>`).join("")||sgEmpty("No custom items yet. Create a campaign-specific magic item or treasure entry.")}
function saveCustomItem(e){e.preventDefault();const c=sgCampaign();if(!c){toast("Select a campaign first.");return}c.customItems=Array.isArray(c.customItems)?c.customItems:[];c.customItems.push({id:makeId(),name:$("customItemName").value.trim(),category:$("customItemCategory").value,rarity:$("customItemRarity").value.trim(),description:$("customItemDescription").value.trim(),usage:$("customItemUsage").value.trim(),created:new Date().toISOString()});persistCampaigns();$("customItemDialog").close();$("customItemForm").reset();renderCustomItems();toast("Custom item saved to campaign.")}
$("spellgearCampaign")?.addEventListener("change",renderSpellGear);$("spellgearCharacter")?.addEventListener("change",renderSpellGear);["sgSpellSearch","sgInventorySearch","sgLibrarySpellSearch","sgLibraryEquipmentSearch"].forEach(id=>$(id)?.addEventListener("input",()=>({sgSpellSearch:renderCharacterSpellbook,sgInventorySearch:renderCharacterInventory,sgLibrarySpellSearch:renderSpellLibrary,sgLibraryEquipmentSearch:renderEquipmentLibrary}[id])()));$("sgEquipmentType")?.addEventListener("change",renderEquipmentLibrary);
document.querySelectorAll("[data-sg-tab]").forEach(b=>b.addEventListener("click",()=>{document.querySelectorAll("[data-sg-tab]").forEach(x=>x.classList.toggle("active",x===b));document.querySelectorAll(".spellgear-panel").forEach(x=>x.classList.toggle("active",x.id===`sg-${b.dataset.sgTab}`))}));
$("spellLibraryList")?.addEventListener("click",e=>{const b=e.target.closest("[data-add-spell]");if(b){const x=rulesLibraryEntries.find(x=>x.id===b.dataset.addSpell);if(x)sgAddSpell(x)}});$("equipmentLibraryList")?.addEventListener("click",e=>{const b=e.target.closest("[data-add-equipment]");if(b){const x=rulesLibraryEntries.find(x=>x.id===b.dataset.addEquipment);if(x)sgAddInventory(x)}});
$("characterSpellList")?.addEventListener("change",e=>{const b=e.target.closest("[data-spell-prepared]");if(b){const ch=sgCharacter(),x=ch?.spellbook.find(x=>x.id===b.dataset.spellPrepared);if(x){x.prepared=b.checked;persistCampaigns();toast("Spell preparation updated.")}}});$("characterSpellList")?.addEventListener("click",e=>{const b=e.target.closest("[data-remove-spell]");if(b){const ch=sgCharacter();ch.spellbook=ch.spellbook.filter(x=>x.id!==b.dataset.removeSpell);persistCampaigns();renderCharacterSpellbook()}});
$("spellSlotGrid")?.addEventListener("change",e=>{const max=e.target.dataset.slotMax,used=e.target.dataset.slotUsed;if(!max&&!used)return;const ch=sgCharacter();if(!ch)return;sgEnsureCharacter(ch);const n=max||used,v=ch.spellSlots[n];if(max)v.max=Math.max(0,Math.min(20,Number(e.target.value)||0));if(used)v.used=Math.max(0,Math.min(v.max,Number(e.target.value)||0));persistCampaigns();renderCharacterSpellbook()});
$("characterInventoryList")?.addEventListener("change",e=>{const q=e.target.dataset.inventoryQty,eq=e.target.dataset.itemEquipped;if(!q&&!eq)return;const ch=sgCharacter(),x=ch?.inventoryItems.find(x=>x.id===(q||eq));if(!x)return;if(q)x.quantity=Math.max(0,Math.min(999,Number(e.target.value)||0));if(eq){x.equipped=e.target.checked;if(ch.sheet&&x.sourceId){const slot=/weapon/i.test(x.category)?"equippedWeapon":/armor/i.test(x.category)?"equippedArmor":/shield/i.test(x.category)?"equippedShield":null;if(slot){if(x.equipped)ch.sheet[slot]=x.sourceId;else if(ch.sheet[slot]===x.sourceId)ch.sheet[slot]=""}}}persistCampaigns();renderCharacterInventory()});$("characterInventoryList")?.addEventListener("click",e=>{const b=e.target.closest("[data-remove-inventory]");if(b){const ch=sgCharacter();ch.inventoryItems=ch.inventoryItems.filter(x=>x.id!==b.dataset.removeInventory);persistCampaigns();renderCharacterInventory()}});
$("customItemList")?.addEventListener("click",e=>{const add=e.target.closest("[data-custom-to-inventory]"),del=e.target.closest("[data-delete-custom-item]");const c=sgCampaign();if(add){const x=c.customItems.find(x=>x.id===add.dataset.customToInventory);if(x)sgAddInventory({...x,title:x.name,summary:x.description},true)}if(del&&confirm("Delete this custom item from the campaign library?")){c.customItems=c.customItems.filter(x=>x.id!==del.dataset.deleteCustomItem);persistCampaigns();renderCustomItems()}});
$("newCustomItem")?.addEventListener("click",()=>{if(!sgCampaign()){toast("Create or select a campaign first.");return}$("customItemDialog").showModal()});$("closeCustomItem")?.addEventListener("click",()=>$ ("customItemDialog").close());$("cancelCustomItem")?.addEventListener("click",()=>$ ("customItemDialog").close());$("customItemForm")?.addEventListener("submit",saveCustomItem);
renderSpellGear();


// Phase 3.17 — campaign worldbuilding
let editingPlaceId=null, editingFactionId=null;
function worldCampaign(){return campaigns.find(c=>c.id===$("worldCampaignSelect")?.value)||null}
function renderWorldWorkspace(){const sel=$("worldCampaignSelect");if(!sel)return;const old=sel.value,rows=campaignsForCurrentUniverse().slice().sort((a,b)=>a.name.localeCompare(b.name));sel.innerHTML=rows.map(c=>`<option value="${escapeHTML(c.id)}">${escapeHTML(c.name)}</option>`).join("");if(rows.some(c=>c.id===old))sel.value=old;const c=worldCampaign(),has=!!c;$("worldNoCampaign").hidden=has;$("worldEditorWrap").hidden=!has;if(!has)return;c.places=Array.isArray(c.places)?c.places:[];c.factions=Array.isArray(c.factions)?c.factions:[];$("worldCounts").textContent=`${c.places.length} places · ${c.factions.length} factions`;renderWorldLists();renderCampaignMaps();renderWorldConnections()}
function renderWorldLists(){const c=worldCampaign();if(!c)return;const pq=$("placeSearch").value.toLowerCase(),fq=$("factionSearch").value.toLowerCase();$("placeList").innerHTML=c.places.filter(x=>`${x.name} ${x.type} ${x.description} ${x.connections}`.toLowerCase().includes(pq)).map(x=>`<article class="world-record-card"><div class="saved-adventure-top"><span class="tag">${escapeHTML(x.type||"PLACE")}</span><div><button class="secondary-btn" data-edit-place="${escapeHTML(x.id)}">Edit</button> <button class="text-btn" data-delete-place="${escapeHTML(x.id)}">Delete</button></div></div><h3>${escapeHTML(x.name)}</h3>${x.ruler?`<p><b>Authority:</b> ${escapeHTML(x.ruler)}</p>`:""}${x.description?`<p>${escapeHTML(x.description)}</p>`:""}${x.features?`<p><b>Notable:</b> ${escapeHTML(x.features)}</p>`:""}${x.connections?`<p><b>Connections:</b> ${escapeHTML(x.connections)}</p>`:""}${x.notes?`<details><summary>DM notes</summary><p>${escapeHTML(x.notes)}</p></details>`:""}</article>`).join("")||'<div class="placeholder-panel"><h3>No places recorded</h3><p>Add a settlement, region, landmark or other location to begin your campaign atlas.</p></div>';
$("factionList").innerHTML=c.factions.filter(x=>`${x.name} ${x.type} ${x.purpose} ${x.relations}`.toLowerCase().includes(fq)).map(x=>`<article class="world-record-card"><div class="saved-adventure-top"><span class="tag">${escapeHTML(x.type||"FACTION")}</span><div><button class="secondary-btn" data-edit-faction="${escapeHTML(x.id)}">Edit</button> <button class="text-btn" data-delete-faction="${escapeHTML(x.id)}">Delete</button></div></div><h3>${escapeHTML(x.name)}</h3>${x.leader?`<p><b>Leadership:</b> ${escapeHTML(x.leader)}</p>`:""}${x.purpose?`<p>${escapeHTML(x.purpose)}</p>`:""}${x.resources?`<p><b>Resources:</b> ${escapeHTML(x.resources)}</p>`:""}${x.relations?`<p><b>Allies & rivals:</b> ${escapeHTML(x.relations)}</p>`:""}${x.notes?`<details><summary>DM notes</summary><p>${escapeHTML(x.notes)}</p></details>`:""}</article>`).join("")||'<div class="placeholder-panel"><h3>No factions recorded</h3><p>Add a guild, order, government, company or other organization.</p></div>';
$("worldCounts").textContent=`${c.places.length} places · ${c.factions.length} factions`}
function resetPlaceForm(){$("placeForm").reset();$("placeId").value="";editingPlaceId=null;$("placeFormHeading").textContent="Add a place"}
function resetFactionForm(){$("factionForm").reset();$("factionId").value="";editingFactionId=null;$("factionFormHeading").textContent="Add a faction"}
// Phase 3.19 — explicit campaign relationship ledger
function worldConnectionRecords(c){const rows=[];const add=(type,arr)=> (arr||[]).forEach(x=>rows.push({id:x.id,type,name:x.name||x.title||"Untitled"}));add("Place",c.places);add("Faction",c.factions);add("NPC",c.npcs);add("Creature",c.customCreatures);add("Adventure",c.adventures);return rows}
function worldConnectionName(c,id){const r=worldConnectionRecords(c).find(x=>x.id===id);return r?`${r.name} · ${r.type}`:"[Record no longer exists]"}
function renderWorldConnections(){const c=worldCampaign();if(!c)return;c.worldConnections=Array.isArray(c.worldConnections)?c.worldConnections:[];const records=worldConnectionRecords(c),from=$("connectionFrom"),to=$("connectionTo");if(!from||!to)return;const priorFrom=from.value,priorTo=to.value;const opts=records.map(r=>`<option value="${escapeHTML(r.id)}">${escapeHTML(r.name)} · ${escapeHTML(r.type)}</option>`).join("");from.innerHTML=opts||'<option value="">Create campaign records first</option>';to.innerHTML=opts||'<option value="">Create campaign records first</option>';if(records.some(r=>r.id===priorFrom))from.value=priorFrom;if(records.some(r=>r.id===priorTo))to.value=priorTo;from.disabled=to.disabled=records.length<2;const q=($("connectionSearch")?.value||"").toLowerCase();const live=c.worldConnections.filter(x=>records.some(r=>r.id===x.fromId)&&records.some(r=>r.id===x.toId));const stale=c.worldConnections.length-live.length;$("connectionSummary").innerHTML=`<div class="connection-stat"><strong>${live.length}</strong><span>active connections</span></div><div class="connection-stat"><strong>${stale}</strong><span>links needing attention</span></div><div class="connection-stat"><strong>${records.length}</strong><span>available records</span></div>`;$("worldConnectionList").innerHTML=c.worldConnections.filter(x=>`${worldConnectionName(c,x.fromId)} ${x.type} ${worldConnectionName(c,x.toId)} ${x.notes||""}`.toLowerCase().includes(q)).map(x=>{const valid=records.some(r=>r.id===x.fromId)&&records.some(r=>r.id===x.toId);return `<article class="world-record-card connection-card ${valid?"":"connection-stale"}"><div class="saved-adventure-top"><span class="tag">${valid?"CAMPAIGN CONNECTION":"NEEDS ATTENTION"}</span><button type="button" class="text-btn" data-delete-world-connection="${escapeHTML(x.id)}">Remove</button></div><h3>${escapeHTML(worldConnectionName(c,x.fromId))}</h3><div class="connection-relation">${escapeHTML(x.type||"Connected to")}</div><h3>${escapeHTML(worldConnectionName(c,x.toId))}</h3>${x.notes?`<p>${escapeHTML(x.notes)}</p>`:""}</article>`}).join("")||'<div class="placeholder-panel"><h3>No connections recorded</h3><p>Create links between campaign places, factions, NPCs, creatures and adventures.</p></div>'}
function resetWorldConnectionForm(){$("worldConnectionForm")?.reset()}
$("worldConnectionForm")?.addEventListener("submit",e=>{e.preventDefault();const c=worldCampaign();if(!c)return;const fromId=$("connectionFrom").value,toId=$("connectionTo").value;if(!fromId||!toId||fromId===toId){toast("Choose two different campaign records.");return}c.worldConnections=Array.isArray(c.worldConnections)?c.worldConnections:[];if(c.worldConnections.some(x=>x.fromId===fromId&&x.toId===toId&&x.type===$("connectionType").value)){toast("That connection already exists.");return}c.worldConnections.unshift({id:makeId(),fromId,toId,type:$("connectionType").value,notes:$("connectionNotes").value.trim(),created:new Date().toISOString()});persistCampaigns();resetWorldConnectionForm();renderWorldConnections();toast("Campaign connection saved.")});
$("resetWorldConnection")?.addEventListener("click",resetWorldConnectionForm);$("connectionSearch")?.addEventListener("input",renderWorldConnections);$("worldConnectionList")?.addEventListener("click",e=>{const b=e.target.closest("[data-delete-world-connection]");if(!b)return;const c=worldCampaign();if(!c)return;c.worldConnections=(c.worldConnections||[]).filter(x=>x.id!==b.dataset.deleteWorldConnection);persistCampaigns();renderWorldConnections();toast("Connection removed.")});
$("worldCampaignSelect")?.addEventListener("change",()=>{resetPlaceForm();resetFactionForm();renderWorldWorkspace()});
$("placeForm")?.addEventListener("submit",e=>{e.preventDefault();const c=worldCampaign();if(!c)return;c.places=Array.isArray(c.places)?c.places:[];const x={id:editingPlaceId||makeId(),name:$("placeName").value.trim(),type:$("placeType").value,ruler:$("placeRuler").value.trim(),description:$("placeDescription").value.trim(),features:$("placeFeatures").value.trim(),connections:$("placeConnections").value.trim(),notes:$("placeNotes").value.trim(),updated:new Date().toISOString()};if(!x.name)return;const i=c.places.findIndex(v=>v.id===editingPlaceId);if(i>=0)c.places[i]=x;else c.places.unshift(x);persistCampaigns();resetPlaceForm();renderWorldLists();toast(i>=0?"Place updated.":"Place added to campaign atlas.")});
$("factionForm")?.addEventListener("submit",e=>{e.preventDefault();const c=worldCampaign();if(!c)return;c.factions=Array.isArray(c.factions)?c.factions:[];const x={id:editingFactionId||makeId(),name:$("factionName").value.trim(),type:$("factionType").value,leader:$("factionLeader").value.trim(),purpose:$("factionPurpose").value.trim(),resources:$("factionResources").value.trim(),relations:$("factionRelations").value.trim(),notes:$("factionNotes").value.trim(),updated:new Date().toISOString()};if(!x.name)return;const i=c.factions.findIndex(v=>v.id===editingFactionId);if(i>=0)c.factions[i]=x;else c.factions.unshift(x);persistCampaigns();resetFactionForm();renderWorldLists();toast(i>=0?"Faction updated.":"Faction added to campaign.")});
$("resetPlaceForm")?.addEventListener("click",resetPlaceForm);$("resetFactionForm")?.addEventListener("click",resetFactionForm);$("placeSearch")?.addEventListener("input",renderWorldLists);$("factionSearch")?.addEventListener("input",renderWorldLists);
$("placeList")?.addEventListener("click",e=>{const edit=e.target.closest("[data-edit-place]"),del=e.target.closest("[data-delete-place]");const c=worldCampaign();if(edit){const x=c.places.find(v=>v.id===edit.dataset.editPlace);if(!x)return;editingPlaceId=x.id;$("placeId").value=x.id;for(const [k,id] of Object.entries({name:"placeName",type:"placeType",ruler:"placeRuler",description:"placeDescription",features:"placeFeatures",connections:"placeConnections",notes:"placeNotes"}))$(id).value=x[k]||"";$("placeFormHeading").textContent="Edit place";$("placeForm").scrollIntoView({behavior:"smooth",block:"start"})}if(del&&confirm("Delete this place from the campaign atlas?")){c.places=c.places.filter(x=>x.id!==del.dataset.deletePlace);persistCampaigns();renderWorldLists();toast("Place deleted.")}});
$("factionList")?.addEventListener("click",e=>{const edit=e.target.closest("[data-edit-faction]"),del=e.target.closest("[data-delete-faction]");const c=worldCampaign();if(edit){const x=c.factions.find(v=>v.id===edit.dataset.editFaction);if(!x)return;editingFactionId=x.id;$("factionId").value=x.id;for(const [k,id] of Object.entries({name:"factionName",type:"factionType",leader:"factionLeader",purpose:"factionPurpose",resources:"factionResources",relations:"factionRelations",notes:"factionNotes"}))$(id).value=x[k]||"";$("factionFormHeading").textContent="Edit faction";$("factionForm").scrollIntoView({behavior:"smooth",block:"start"})}if(del&&confirm("Delete this faction from the campaign?")){c.factions=c.factions.filter(x=>x.id!==del.dataset.deleteFaction);persistCampaigns();renderWorldLists();toast("Faction deleted.")}});
document.querySelectorAll("[data-world-tab]").forEach(b=>b.addEventListener("click",()=>{document.querySelectorAll("[data-world-tab]").forEach(x=>x.classList.toggle("active",x===b));document.querySelectorAll(".world-tab-panel").forEach(x=>x.classList.toggle("active",x.id===`world-${b.dataset.worldTab}`));if(b.dataset.worldTab==="connections")renderWorldConnections()}));


// Phase 3.18 — campaign maps and geography (local image maps with atlas markers)
let activeCampaignMapId=null;
function mapCampaign(){return worldCampaign()}
function ensureCampaignMaps(c){if(c&&!Array.isArray(c.campaignMaps))c.campaignMaps=[];return c?.campaignMaps||[]}
function renderCampaignMaps(){const c=mapCampaign(),sel=$("campaignMapSelect"),stage=$("campaignMapStage"),legend=$("campaignMapMarkers"),del=$("deleteCampaignMap");if(!c||!sel)return;const maps=ensureCampaignMaps(c),old=activeCampaignMapId;sel.innerHTML=maps.map(m=>`<option value="${escapeHTML(m.id)}">${escapeHTML(m.title)} · ${escapeHTML(m.type)}</option>`).join("")||'<option value="">No maps uploaded</option>';if(maps.some(m=>m.id===old))sel.value=old;else{activeCampaignMapId=maps[0]?.id||null;sel.value=activeCampaignMapId||""}const map=maps.find(m=>m.id===activeCampaignMapId);del.disabled=!map;if(!map){stage.innerHTML='<div class="placeholder-panel"><h3>Your map room is waiting</h3><p>Upload a map above to begin placing locations.</p></div>';legend.innerHTML='<p class="muted">No map selected.</p>';return}map.markers=Array.isArray(map.markers)?map.markers:[];stage.innerHTML=`<div class="campaign-map-image-wrap" id="campaignMapImageWrap"><img src="${map.imageData}" alt="${escapeHTML(map.title)}" class="campaign-map-image">${map.markers.map((m,i)=>`<button type="button" class="campaign-map-pin" style="left:${m.x}%;top:${m.y}%" data-map-marker="${escapeHTML(m.id)}" title="${escapeHTML(m.label)}"><span>${i+1}</span></button>`).join("")}</div>`;legend.innerHTML=map.markers.map((m,i)=>`<article class="map-marker-entry"><span class="map-marker-number">${i+1}</span><div><strong>${escapeHTML(m.label)}</strong><small>${escapeHTML(m.placeName||m.note||"Map marker")}</small></div><button type="button" class="text-btn" data-remove-map-marker="${escapeHTML(m.id)}" aria-label="Remove ${escapeHTML(m.label)}">×</button></article>`).join("")||'<p class="muted">No markers yet. Click the map to add one.</p>'}
$("worldCampaignSelect")?.addEventListener("change",()=>{activeCampaignMapId=null;renderCampaignMaps()});
$("campaignMapSelect")?.addEventListener("change",e=>{activeCampaignMapId=e.target.value||null;renderCampaignMaps()});
$("campaignMapForm")?.addEventListener("submit",e=>{e.preventDefault();const c=mapCampaign(),file=$("campaignMapFile").files?.[0],title=$("campaignMapTitle").value.trim();if(!c||!file||!title)return;if(!/^image\/(png|jpeg|webp)$/.test(file.type)){toast("Please choose a PNG, JPG or WebP image.");return}if(file.size>12*1024*1024){toast("That image is too large. Please choose an image under 12 MB.");return}const reader=new FileReader();reader.onload=()=>{const img=new Image();img.onload=()=>{const max=1800,scale=Math.min(1,max/Math.max(img.width,img.height)),canvas=document.createElement("canvas");canvas.width=Math.max(1,Math.round(img.width*scale));canvas.height=Math.max(1,Math.round(img.height*scale));canvas.getContext("2d").drawImage(img,0,0,canvas.width,canvas.height);const imageData=canvas.toDataURL("image/jpeg",.82);const maps=ensureCampaignMaps(c),m={id:makeId(),title,type:$("campaignMapType").value,imageData,markers:[],width:canvas.width,height:canvas.height};maps.unshift(m);activeCampaignMapId=m.id;persistCampaigns();e.target.reset();renderCampaignMaps();toast("Map added to the campaign atlas.")};img.onerror=()=>toast("The selected image could not be read.");img.src=reader.result};reader.onerror=()=>toast("The selected image could not be loaded.");reader.readAsDataURL(file)});
$("campaignMapStage")?.addEventListener("click",e=>{const pin=e.target.closest("[data-map-marker]");if(pin){const c=mapCampaign(),m=ensureCampaignMaps(c).find(x=>x.id===activeCampaignMapId),marker=m?.markers.find(x=>x.id===pin.dataset.mapMarker);if(marker)toast(`${marker.label}${marker.placeName?" · "+marker.placeName:""}`);return}const wrap=e.target.closest("#campaignMapImageWrap");if(!wrap||e.target.closest(".campaign-map-pin"))return;const c=mapCampaign(),m=ensureCampaignMaps(c).find(x=>x.id===activeCampaignMapId);if(!m)return;const rect=wrap.getBoundingClientRect(),x=Math.max(0,Math.min(100,((e.clientX-rect.left)/rect.width)*100)),y=Math.max(0,Math.min(100,((e.clientY-rect.top)/rect.height)*100));const places=Array.isArray(c.places)?c.places:[];let label=prompt("Marker label (for example, North Gate):");if(!label||!label.trim())return;let placeName="",placeId="",note="";if(places.length){const choice=prompt("Optional: enter the exact name of a saved campaign place to link it. Leave blank to use a map note.");const linked=places.find(p=>p.name.toLowerCase()===String(choice||"").trim().toLowerCase());if(linked){placeId=linked.id;placeName=linked.name}else note=choice||""}else note=prompt("Optional map note:")||"";m.markers.push({id:makeId(),label:label.trim(),x,y,placeId,placeName,note});persistCampaigns();renderCampaignMaps();toast("Map marker added.")});
$("campaignMapMarkers")?.addEventListener("click",e=>{const b=e.target.closest("[data-remove-map-marker]");if(!b)return;const c=mapCampaign(),m=ensureCampaignMaps(c).find(x=>x.id===activeCampaignMapId);if(!m)return;m.markers=m.markers.filter(x=>x.id!==b.dataset.removeMapMarker);persistCampaigns();renderCampaignMaps()});
$("deleteCampaignMap")?.addEventListener("click",()=>{const c=mapCampaign(),maps=ensureCampaignMaps(c),m=maps.find(x=>x.id===activeCampaignMapId);if(!m||!confirm(`Delete the map “${m.title}” and its markers?`))return;c.campaignMaps=maps.filter(x=>x.id!==m.id);activeCampaignMapId=null;persistCampaigns();renderCampaignMaps();toast("Map deleted.")});


// Phase 3.22 — Combat Console (local, campaign-scoped encounter tracker)
const COMBAT_STORE_KEY="gmk-combat-console-v1";
function loadStandaloneCombat(){try{return JSON.parse(workspaceStorage.getItem(COMBAT_STORE_KEY)||"{}")}catch{return {}}}
let combatStore=loadStandaloneCombat();
let activeCombatId="";
function combatCampaign(){return campaigns.find(c=>c.id===$("combatCampaignSelect")?.value)||null}
function combatScopeKey(){const c=combatCampaign();return `${currentUniverse}:${c?.id||"local"}`}
function combatEncounters(){const c=combatCampaign();if(c){if(!Array.isArray(c.combatEncounters))c.combatEncounters=[];return c.combatEncounters}const k=combatScopeKey();if(!Array.isArray(combatStore[k]))combatStore[k]=[];return combatStore[k]}
function activeCombat(){return combatEncounters().find(x=>x.id===activeCombatId)||combatEncounters()[0]||null}
function saveCombatStore(){if(combatCampaign())persistCampaigns();else workspaceStorage.setItem(COMBAT_STORE_KEY,JSON.stringify(combatStore))}
function renderCombatConsole(){
 const campaignSel=$("combatCampaignSelect"),encSel=$("combatEncounterSelect");if(!campaignSel||!encSel)return;
 const oldCampaign=campaignSel.value,rows=campaignsForCurrentUniverse().slice().sort((a,b)=>a.name.localeCompare(b.name));
 campaignSel.innerHTML='<option value="">Local encounter · no campaign</option>'+rows.map(c=>`<option value="${escapeHTML(c.id)}">${escapeHTML(c.name)}</option>`).join("");
 if(rows.some(c=>c.id===oldCampaign))campaignSel.value=oldCampaign;
 const encounters=combatEncounters();if(!encounters.some(x=>x.id===activeCombatId))activeCombatId=encounters[0]?.id||"";
 encSel.innerHTML=encounters.map(x=>`<option value="${escapeHTML(x.id)}">${escapeHTML(x.name)}</option>`).join("")||'<option value="">No saved encounters</option>';
 encSel.value=activeCombatId;
 const encounter=activeCombat();
 const chars=combatCampaign()?.characters||[];
 $("combatCharacterImport").innerHTML='<option value="">Choose a character…</option>'+chars.map(c=>`<option value="${escapeHTML(c.id)}">${escapeHTML(c.name||"Unnamed character")}</option>`).join("");
 $("deleteCombatEncounter").disabled=!encounter;
 if(!encounter){$("combatRound").textContent="1";$("combatantCount").textContent="0 combatants";$("combatCurrentTurn").textContent="Create an encounter and add combatants to begin.";$("combatantList").innerHTML='<div class="combat-empty">No encounter selected. Create one to start tracking initiative and combat.</div>';return}
 encounter.combatants=Array.isArray(encounter.combatants)?encounter.combatants:[];
 $("combatRound").textContent=String(encounter.round||1);$("combatantCount").textContent=`${encounter.combatants.length} combatant${encounter.combatants.length===1?"":"s"}`;
 const ordered=encounter.combatants.slice().sort((a,b)=>(Number(b.initiative)||0)-(Number(a.initiative)||0));
 let currentIndex=ordered.findIndex(c=>c.id===encounter.currentTurnId);
 if(currentIndex<0){currentIndex=Math.max(0,Math.min(Number(encounter.turnIndex)||0,Math.max(0,ordered.length-1)));encounter.currentTurnId=ordered[currentIndex]?.id||"";}
 encounter.turnIndex=currentIndex;
 const current=ordered[currentIndex];
 $("combatCurrentTurn").textContent=current?`CURRENT TURN · ${current.name}${current.initiativeRolled?` · Initiative ${current.initiative}`:" · Roll initiative to establish order"}`:"Add combatants to prepare the encounter.";
 $("combatantList").innerHTML=ordered.length?ordered.map((x,i)=>{const hp=Math.max(0,Number(x.hp)||0),max=Math.max(1,Number(x.maxHp)||1),pct=Math.max(0,Math.min(100,hp/max*100)),active=current&&x.id===current.id;return `<article class="combatant-row ${active?"is-active":""} ${hp<=0?"is-defeated":""}" data-combatant-row="${escapeHTML(x.id)}"><div class="combat-init">${x.initiativeRolled?Number(x.initiative)||0:"—"}</div><div class="combat-name"><strong>${escapeHTML(x.name)}</strong><small>${escapeHTML((x.type||"enemy").replace(/^./,c=>c.toUpperCase()))}${x.ac!=null?` · AC ${Number(x.ac)}`:""}</small></div><div class="combat-stat"><small>HP</small><div class="hp-track"><span style="width:${pct}%"></span></div><b>${hp}/${max}</b></div><div class="combat-hp-controls"><button type="button" data-hp-delta="-1" data-id="${escapeHTML(x.id)}" aria-label="Remove one hit point">−</button><button type="button" data-hp-delta="1" data-id="${escapeHTML(x.id)}" aria-label="Restore one hit point">+</button><button type="button" data-hp-edit="${escapeHTML(x.id)}" aria-label="Edit hit points">✎</button></div><div class="combat-stat"><small>AC</small><b>${x.ac??"—"}</b></div><div class="combat-conditions" title="${escapeHTML(x.conditions||"No conditions")}">${escapeHTML(x.conditions||"No conditions")}</div><div class="combat-row-actions"><button type="button" data-condition="${escapeHTML(x.id)}" title="Set conditions" aria-label="Set conditions">☼</button><button type="button" data-remove-combatant="${escapeHTML(x.id)}" title="Remove combatant" aria-label="Remove combatant">×</button></div></article>`}).join(""):'<div class="combat-empty">No combatants yet. Add a character, ally, or enemy to begin.</div>';
}
function createCombatEncounter(){const name=prompt("Name this encounter:","New Encounter");if(!name||!name.trim())return;const list=combatEncounters(),item={id:makeId(),name:name.trim().slice(0,70),round:1,turnIndex:0,combatants:[],created:new Date().toISOString()};list.unshift(item);activeCombatId=item.id;saveCombatStore();renderCombatConsole();toast("Encounter created.")}
$("combatCampaignSelect")?.addEventListener("change",()=>{activeCombatId="";renderCombatConsole()});
$("combatEncounterSelect")?.addEventListener("change",e=>{activeCombatId=e.target.value;renderCombatConsole()});
$("newCombatEncounter")?.addEventListener("click",createCombatEncounter);
$("deleteCombatEncounter")?.addEventListener("click",()=>{const x=activeCombat();if(!x||!confirm(`Delete encounter “${x.name}”?`))return;const list=combatEncounters();const index=list.findIndex(v=>v.id===x.id);if(index>=0)list.splice(index,1);activeCombatId="";saveCombatStore();renderCombatConsole();toast("Encounter deleted.")});
$("combatantForm")?.addEventListener("submit",e=>{e.preventDefault();let x=activeCombat();if(!x){createCombatEncounter();x=activeCombat();if(!x)return}const hp=Math.max(0,Number($("combatantHP").value)||0);x.combatants.push({id:makeId(),name:$("combatantName").value.trim(),type:$("combatantType").value,initiativeBonus:Number($("combatantInit").value)||0,initiative:0,initiativeRolled:false,hp,maxHp:hp,ac:Math.max(0,Number($("combatantAC").value)||0),conditions:""});e.target.reset();$("combatantHP").value="10";$("combatantAC").value="12";$("combatantInit").value="0";saveCombatStore();renderCombatConsole();toast("Combatant added.")});
$("importCombatCharacter")?.addEventListener("click",()=>{const c=combatCampaign(),ch=c?.characters.find(x=>x.id===$("combatCharacterImport").value);if(!ch){toast("Choose a campaign character to import.");return}let x=activeCombat();if(!x){const name=prompt("Name this encounter:","New Encounter");if(!name)return;x={id:makeId(),name:name.trim(),round:1,turnIndex:0,combatants:[]};combatEncounters().unshift(x);activeCombatId=x.id}const sh=ch.sheet||{},hp=Math.max(0,Number(sh.hpCurrent??sh.hpMax)||0),max=Math.max(1,Number(sh.hpMax)||hp||1);x.combatants.push({id:makeId(),name:ch.name,type:"player",initiativeBonus:Number(sh.initiative)||0,initiative:0,initiativeRolled:false,hp,maxHp:max,ac:Number(sh.ac)||10,conditions:""});saveCombatStore();renderCombatConsole();toast(`${ch.name} added to the encounter.`)});
$("rollInitiative")?.addEventListener("click",()=>{const x=activeCombat();if(!x||!x.combatants.length){toast("Add combatants first.");return}x.combatants.forEach(c=>{c.initiative=1+Math.floor(Math.random()*20)+(Number(c.initiativeBonus)||0);c.initiativeRolled=true});x.combatants.sort((a,b)=>b.initiative-a.initiative);x.turnIndex=0;x.currentTurnId=x.combatants[0]?.id||"";x.round=1;saveCombatStore();renderCombatConsole();toast("Initiative rolled.")});
$("nextCombatTurn")?.addEventListener("click",()=>{const x=activeCombat();if(!x||!x.combatants.length){toast("Add combatants first.");return}const living=x.combatants.filter(c=>(Number(c.hp)||0)>0);if(!living.length){toast("No active combatants remain.");return}const order=x.combatants.slice().sort((a,b)=>(Number(b.initiative)||0)-(Number(a.initiative)||0));let idx=order.findIndex(c=>c.id===x.currentTurnId);if(idx<0)idx=Math.max(0,Math.min(Number(x.turnIndex)||0,order.length-1));let next=idx;for(let tries=0;tries<order.length;tries++){next=(next+1)%order.length;if(Number(order[next].hp)>0)break}if(next<=idx)x.round=Math.max(1,Number(x.round)||1)+1;x.turnIndex=next;x.currentTurnId=order[next].id;saveCombatStore();renderCombatConsole()});
$("combatantList")?.addEventListener("click",e=>{const b=e.target.closest("button");if(!b)return;const x=activeCombat();if(!x)return;const id=b.dataset.id||b.dataset.hpEdit||b.dataset.condition||b.dataset.removeCombatant,c=x.combatants.find(v=>v.id===id);if(b.dataset.hpDelta&&c){c.hp=Math.max(0,Math.min(Number(c.maxHp)||9999,(Number(c.hp)||0)+Number(b.dataset.hpDelta)));saveCombatStore();renderCombatConsole();return}if(b.dataset.hpEdit&&c){const val=prompt(`Set current HP for ${c.name} (maximum ${c.maxHp}):`,String(c.hp));if(val===null)return;c.hp=Math.max(0,Math.min(Number(c.maxHp)||9999,Number(val)||0));saveCombatStore();renderCombatConsole();return}if(b.dataset.condition&&c){const val=prompt(`Conditions or effects for ${c.name}:`,c.conditions||"");if(val===null)return;c.conditions=val.trim().slice(0,180);saveCombatStore();renderCombatConsole();return}if(b.dataset.removeCombatant&&confirm(`Remove ${c?.name||"this combatant"} from the encounter?`)){x.combatants=x.combatants.filter(v=>v.id!==id);if(x.currentTurnId===id)x.currentTurnId="";x.turnIndex=Math.max(0,Math.min(x.turnIndex||0,x.combatants.length-1));saveCombatStore();renderCombatConsole()}});
renderCombatConsole();

/* Phase 4.3 bridge: cloud integration uses the existing campaign model and local backup. */
window.GMKCampaignBridge = Object.freeze({
  getCampaigns: () => campaigns,
  replaceCampaigns(next) {
    if (!Array.isArray(next)) throw new Error("Campaign data must be an array.");
    campaigns = next;
    persistCampaigns();
    render();
  },
  persist: () => persistCampaigns(),
  render: () => render(),
});

// Capture the initial toolkit interface, not saved account data.
const toolkitInitialResults = new Map(["adventureResult", "npcResult", "siteResult", "encounterResult"].map(id => [id, $(id)?.textContent]));
const toolkitInitialInputs = new Map(["partyLevels", "monsterCount", "monsterCR"].map(id => [id, $(id)?.value]));
function resetToolkitInterface() {
  for (const [id, value] of toolkitInitialResults) {
    if ($(id) && value !== undefined) $(id).textContent = value;
  }
  for (const [id, value] of toolkitInitialInputs) {
    if ($(id) && value !== undefined) $(id).value = value;
  }
}

// Account-scoped campaign storage. Legacy storage is intentionally left untouched.
function switchCampaignAccount(user) {
  const nextKey = user?.id ? STORE_KEY + ":account:" + encodeURIComponent(String(user.id)) : null;
  if (nextKey === campaignAccountKey) return;
  campaignAccountKey = nextKey;
  resetToolkitInterface();
  campaigns = loadCampaigns();
  archiveCatalog = loadArchiveCatalog();
  toolkitNotes = loadToolkitNotes();
  combatStore = loadStandaloneCombat();
  activeCombatId = "";
  if ($("combatCampaignSelect")) $("combatCampaignSelect").value = "";
  editingCampaignId = null;
  document.querySelectorAll("dialog[open]").forEach(dialog => dialog.close());
  render();
  renderArchives();
  renderToolkitNotes();
  renderCombatConsole();
  showView("dashboard");
}
document.addEventListener("gmk:authenticated", event => switchCampaignAccount(event.detail?.user));
document.addEventListener("gmk:signed-out", () => switchCampaignAccount(null));
// Administrator campaign management
let adminCampaignGeneration = 0;

function clearAdminCampaigns() {
    adminCampaignGeneration++;

    $("adminCampaignPanel").hidden = true;
    $("adminCampaignStatus").textContent = "";
    $("adminCampaignList").replaceChildren();
    $("adminManageCampaigns").disabled = false;
    $("adminRefreshCampaigns").disabled = false;
}

async function loadAdminCampaigns() {
    if (!document.body.classList.contains("gmk-admin")) {
        clearAdminCampaigns();
        return;
    }

    const generation = ++adminCampaignGeneration;
    const panel = $("adminCampaignPanel");
    const status = $("adminCampaignStatus");
    const list = $("adminCampaignList");
    const button = $("adminManageCampaigns");
    const refresh = $("adminRefreshCampaigns");

    panel.hidden = false;
    button.disabled = true;
    refresh.disabled = true;
    list.replaceChildren();
    status.textContent = "Loading campaigns...";

    try {
        const token = await window.GMKAuth.getAccessToken();

        if (generation !== adminCampaignGeneration) return;

        const response = await fetch(
            "https://br-wispy-forest-bd3vedg0-gmkapi.compute.c-8.us-east-2.aws.neon.tech/api/campaigns/manageable",
            {
                headers: {
                    Authorization: `Bearer ${token}`
                },
                cache: "no-store"
            }
        );

        const data = await response.json();

        if (generation !== adminCampaignGeneration) return;

        if (!document.body.classList.contains("gmk-admin")) {
            clearAdminCampaigns();
            return;
        }

        if (!response.ok) {
            throw new Error(data.error || "Unable to load campaigns.");
        }

        const records = data.campaigns || [];

        status.textContent =
            `${records.length} manageable campaigns.`;

        for (const campaign of records) {
            const card = document.createElement("div");
            card.className = "panel";
            card.style.marginTop = "12px";

            const heading = document.createElement("h3");
            heading.textContent =
                campaign.campaign_name || "Unnamed campaign";

            card.appendChild(heading);

            const details = [
                ["Universe", campaign.universe],
                ["Owner", campaign.owner_name],
                ["Status", campaign.campaign_status],
                ["Management role", campaign.management_role],
                ["Can invite players", campaign.can_invite_players ? "Yes" : "No"],
                ["Can invite DMs", campaign.can_invite_dms ? "Yes" : "No"]
            ];

            for (const [label, value] of details) {
                const line = document.createElement("p");
                line.textContent = `${label}: ${value || "Unknown"}`;
                card.appendChild(line);
            }
if (campaign.can_invite_players || campaign.can_invite_dms) {
    const inviteButton = document.createElement("button");
    inviteButton.className = "secondary-btn";
    inviteButton.type = "button";
    inviteButton.textContent = "Invite Members";

    inviteButton.addEventListener("click", () => {
        openCampaignInvitation(campaign, card, generation);
    });

    card.appendChild(inviteButton);
}
const adminMembersButton = document.createElement("button");
adminMembersButton.className = "secondary-btn";
adminMembersButton.type = "button";
adminMembersButton.textContent = "Manage Members";
adminMembersButton.style.marginLeft = "8px";

adminMembersButton.addEventListener("click", () => {
    openCampaignMembers(campaign, card, generation, "admin");
});

card.appendChild(adminMembersButton);
            list.appendChild(card);
        }
    } catch (error) {
        if (generation === adminCampaignGeneration) {
            status.textContent = error.message;
        }
    } finally {
        if (generation === adminCampaignGeneration) {
            button.disabled = false;
            refresh.disabled = false;
        }
    }
}

$("adminManageCampaigns").addEventListener(
    "click", loadAdminCampaigns
);

$("adminRefreshCampaigns").addEventListener(
    "click", loadAdminCampaigns
);

document.addEventListener(
    "gmk:authenticated", clearAdminCampaigns
);

document.addEventListener(
    "gmk:signed-out", clearAdminCampaigns
);
let myCampaignGeneration = 0;
function clearMyCampaigns() {
    myCampaignGeneration++;

    $("myCampaignsStatus").textContent = "";
    $("myCampaignsList").replaceChildren();
    $("refreshMyCampaigns").disabled = false;
}

document.addEventListener(
    "gmk:authenticated", clearMyCampaigns
);

document.addEventListener(
    "gmk:signed-out", clearMyCampaigns
    );
    function renderMyCampaignCard(campaign, list, generation) {
    const card = document.createElement("div");
    card.className = "panel";
    card.style.marginTop = "12px";

    const heading = document.createElement("h3");
    heading.textContent =
        campaign.campaign_name || "Unnamed campaign";

    card.appendChild(heading);

    const details = [
        ["Universe", campaign.universe],
        ["Owner", campaign.owner_name],
        ["Status", campaign.campaign_status],
        ["Management role",
            campaign.management_role === "owner"
                ? "Owner"
                : "Dungeon Master"],
        ["Can invite players",
            campaign.can_invite_players ? "Yes" : "No"],
        ["Can invite DMs",
            campaign.can_invite_dms ? "Yes" : "No"]
    ];

    for (const [label, value] of details) {
        const line = document.createElement("p");
        line.textContent = `${label}: ${value || "Unknown"}`;
        card.appendChild(line);
    }

    if (campaign.can_invite_players === true ||
        campaign.can_invite_dms === true) {

        const inviteButton = document.createElement("button");
        inviteButton.className = "secondary-btn";
        inviteButton.type = "button";
        inviteButton.textContent = "Invite Members";

        inviteButton.addEventListener("click", () => {
            openCampaignInvitation(
                campaign, card, generation, "member"
            );
        });

        card.appendChild(inviteButton);
    }
    const membersButton = document.createElement("button");
    membersButton.className = "secondary-btn";
    membersButton.type = "button";
    membersButton.textContent = "Manage Members";
    membersButton.style.marginLeft = "8px";

    membersButton.addEventListener("click", () => {
        openCampaignMembers(campaign, card, generation, "member");
    });

    card.appendChild(membersButton);
    
    list.appendChild(card);
}
$("refreshMyCampaigns").addEventListener(
    "click", loadMyCampaigns
);
    async function loadMyCampaigns() {
    if (!document.body.classList.contains("gmk-authenticated")) {
        clearMyCampaigns();
        return;
    }

    const generation = ++myCampaignGeneration;
    const status = $("myCampaignsStatus");
    const list = $("myCampaignsList");
    const button = $("refreshMyCampaigns");

    const isCurrent = () =>
        generation === myCampaignGeneration &&
        document.body.classList.contains("gmk-authenticated");

    button.disabled = true;
    list.replaceChildren();
    status.textContent = "Loading your campaigns...";

    try {
        const token = await window.GMKAuth.getAccessToken();

        if (!isCurrent()) return;

        const response = await fetch(
            "https://br-wispy-forest-bd3vedg0-gmkapi.compute.c-8.us-east-2.aws.neon.tech/api/campaigns/manageable",
            {
                headers: {
                    Authorization: `Bearer ${token}`
                },
                cache: "no-store"
            }
        );

        const data = await response.json();

        if (!isCurrent()) return;

        if (!response.ok) {
            throw new Error(
                data.error || "Unable to load your campaigns."
            );
        }

        const records = (data.campaigns || []).filter(
            campaign =>
                campaign.management_role === "owner" ||
                campaign.management_role === "dm"
        );

        status.textContent =
            `${records.length} manageable campaigns.`;

        for (const campaign of records) {
            renderMyCampaignCard(campaign, list, generation);
        }

    } catch (error) {
        if (isCurrent()) {
            status.textContent = error.message;
        }
    } finally {
        if (isCurrent()) {
            button.disabled = false;
        }
    }
}
async function openCampaignMembers(campaign, card, generation, scope) {
    const isCurrent = () =>
        card.isConnected &&
        document.body.classList.contains("gmk-authenticated") &&
        (scope === "admin"
            ? generation === adminCampaignGeneration &&
              document.body.classList.contains("gmk-admin")
            : scope === "member" &&
              generation === myCampaignGeneration);

    if (!isCurrent()) return;

    const existing = card.querySelector(".gmk-members-panel");

    if (existing) {
        existing.remove();
        return;
    }

    const panel = document.createElement("div");
    panel.className = "panel gmk-members-panel";
    panel.style.marginTop = "12px";
    card.appendChild(panel);

    const heading = document.createElement("h3");
    heading.textContent = "Campaign Members";
    panel.appendChild(heading);

    const status = document.createElement("p");
    status.setAttribute("role", "status");
    status.textContent = "Loading campaign members...";
    panel.appendChild(status);

    try {
        const token = await window.GMKAuth.getAccessToken();

        if (!isCurrent() || !panel.isConnected) return;

        const base = "https://br-wispy-forest-bd3vedg0-gmkapi.compute.c-8.us-east-2.aws.neon.tech";

        const response = await fetch(
            base + "/api/campaigns/members?campaignId=" +
            encodeURIComponent(campaign.campaign_id),
            {
                headers: {
                    Authorization: `Bearer ${token}`
                },
                cache: "no-store"
            }
        );

        const data = await response.json();

        if (!isCurrent() || !panel.isConnected) return;

        if (!response.ok) {
            throw new Error(data.error || "Unable to load members.");
        }

        const members = data.members || [];

        status.textContent = `${members.length} campaign member(s).`;

        for (const member of members) {
            const line = document.createElement("p");

            const role = {
                owner: "Owner",
                dm: "Dungeon Master",
                player: "Player"
            }[member.member_role] || "Unknown";

            line.textContent = `${member.member_name} — ${role}`;
            line.style.margin = "6px 0";

            const canChangeRole =
    scope === "admin" ||
    campaign.management_role === "owner";

const canRemove =
    canChangeRole ||
    (campaign.management_role === "dm" &&
     member.member_role === "player");

const addAction = (label, action, payload) => {
    const button = document.createElement("button");
    button.className = "secondary-btn";
    button.type = "button";
    button.textContent = label;
    button.style.marginLeft = "8px";
    button.style.marginTop = "4px";

    button.addEventListener("click", async () => {
        if (!isCurrent() || !panel.isConnected) return;
        if (panel.dataset.busy === "true") return;

        if (!window.confirm(
            `${label}: ${member.member_name}?`
        )) return;

        panel.dataset.busy = "true";

        const buttons = panel.querySelectorAll("button");
        buttons.forEach(b => b.disabled = true);

        try {
            const accessToken =
                await window.GMKAuth.getAccessToken();

            if (!isCurrent() || !panel.isConnected) return;

            const result = await fetch(
                base + "/api/campaigns/members/" + action,
                {
                    method: "POST",
                    headers: {
                        Authorization: `Bearer ${accessToken}`,
                        "Content-Type": "application/json"
                    },
                    body: JSON.stringify({
                        campaignId: campaign.campaign_id,
                        userId: member.member_user_id,
                        ...payload
                    })
                }
            );

            const outcome = await result.json();

            if (!isCurrent() || !panel.isConnected) return;

            if (!result.ok || outcome.success !== true) {
                throw new Error(
                    outcome.error || "Operation failed."
                );
            }

            panel.remove();

            await openCampaignMembers(
                campaign, card, generation, scope
            );

        } catch (error) {
            if (isCurrent() && panel.isConnected) {
                status.textContent = error.message;
            }
        } finally {
            panel.dataset.busy = "false";
            buttons.forEach(b => b.disabled = false);
        }
    });

    line.appendChild(button);
};

if (["player", "dm"].includes(member.member_role)) {
    if (canChangeRole) {
        const newRole =
            member.member_role === "player" ? "dm" : "player";

        addAction(
            newRole === "dm" ? "Promote to DM" : "Demote to Player",
            "role",
            { role: newRole }
        );
    }

    if (canRemove) {
        addAction("Remove Member", "remove", {});
    }
}

panel.appendChild(line);
        }
    } catch (error) {
        if (isCurrent() && panel.isConnected) {
            status.textContent = error.message;
        }
    }
}
async function openCampaignInvitation(campaign, card, generation, scope = "admin") {
    const isCurrent = () =>
        card.isConnected &&
        document.body.classList.contains("gmk-authenticated") &&
        (
            scope === "admin"
                ? generation === adminCampaignGeneration &&
                  document.body.classList.contains("gmk-admin")
                : scope === "member" &&
                  generation === myCampaignGeneration &&
                  (campaign.can_invite_players === true ||
                   campaign.can_invite_dms === true)
        );

    if (!isCurrent()) return;

    if (card.querySelector(".gmk-invitation-form")) return;

    const panel = document.createElement("div");
    panel.className = "gmk-invitation-form panel";
    panel.style.marginTop = "12px";

    const heading = document.createElement("h3");
    heading.textContent = "Invite a Member";

    const status = document.createElement("p");
    status.setAttribute("role", "status");
    status.textContent = "Loading eligible members...";

    const close = document.createElement("button");
    close.type = "button";
    close.className = "secondary-btn";
    close.textContent = "Close";
    close.addEventListener("click", () => panel.remove());

    panel.append(heading, status, close);
    card.appendChild(panel);

    try {
        const token = await window.GMKAuth.getAccessToken();

        if (!isCurrent() || !panel.isConnected) return;

        const response = await fetch(
            "https://br-wispy-forest-bd3vedg0-gmkapi.compute.c-8.us-east-2.aws.neon.tech/api/campaigns/eligible-invitees?campaignId=" +
            encodeURIComponent(campaign.campaign_id),
            {
                headers: {
                    Authorization: `Bearer ${token}`
                },
                cache: "no-store"
            }
        );

        const data = await response.json();

        if (!isCurrent() || !panel.isConnected) return;

        if (!response.ok) {
            throw new Error(data.error || "Unable to load eligible members.");
        }

        const members = data.members || [];

        if (!members.length) {
            status.textContent = "No eligible members available.";
            return;
        }

        const memberLabel = document.createElement("label");
        memberLabel.textContent = "Select member";

        const memberSelect = document.createElement("select");
        memberSelect.className = "gmk-invite-member";

        for (const member of members) {
            const option = document.createElement("option");
            option.value = member.user_id;
            option.textContent = member.member_name;
            memberSelect.appendChild(option);
        }

        memberLabel.appendChild(memberSelect);

        const roleLabel = document.createElement("label");
        roleLabel.textContent = "Campaign role";

        const roleSelect = document.createElement("select");
        roleSelect.className = "gmk-invite-role";

        if (campaign.can_invite_players) {
            roleSelect.add(new Option("Player", "player"));
        }

        if (campaign.can_invite_dms) {
            roleSelect.add(new Option("Dungeon Master", "dm"));
        }

        roleLabel.appendChild(roleSelect);

        const send = document.createElement("button");
        send.type = "button";
        send.className = "secondary-btn";
        send.textContent = "Send Invitation";
        send.disabled = false;

send.addEventListener("click", async () => {
    if (!isCurrent() || !panel.isConnected || send.disabled) return;

    const userId = memberSelect.value;
    const role = roleSelect.value;
    const memberName =
        memberSelect.options[memberSelect.selectedIndex]?.textContent;

    if (!userId || !["player", "dm"].includes(role)) return;

    const roleName = role === "dm" ? "Dungeon Master" : "Player";

    if (!window.confirm(
        `Invite ${memberName} to ${campaign.campaign_name} as ${roleName}?`
    )) return;

    send.disabled = true;
    memberSelect.disabled = true;
    roleSelect.disabled = true;
    close.disabled = true;

    status.textContent = "Sending invitation...";

    let invitationSent = false;

    try {
        const token = await window.GMKAuth.getAccessToken();

        if (!isCurrent() || !panel.isConnected) return;

        const response = await fetch(
            "https://br-wispy-forest-bd3vedg0-gmkapi.compute.c-8.us-east-2.aws.neon.tech/api/campaigns/invitations/create",
            {
                method: "POST",
                headers: {
                    Authorization: `Bearer ${token}`,
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({
                    campaignId: campaign.campaign_id,
                    userId: userId,
                    role: role
                }),
                cache: "no-store"
            }
        );

        const data = await response.json();

        if (!isCurrent() || !panel.isConnected) return;

        if (!response.ok || data.success !== true) {
            throw new Error(data.error || "Unable to send invitation.");
        }

        invitationSent = true;

        status.textContent =
            `Invitation successfully sent to ${memberName} as ${roleName}.`;

        send.textContent = "Invitation Sent";

    } catch (error) {
        if (isCurrent() && panel.isConnected) {
            status.textContent = error.message;
        }
    } finally {
        if (isCurrent() && panel.isConnected) {
            close.disabled = false;

            if (!invitationSent) {
                send.disabled = false;
                memberSelect.disabled = false;
                roleSelect.disabled = false;
            }
        }
    }
});

        status.textContent = `${members.length} eligible members.`;

        panel.insertBefore(memberLabel, close);
        panel.insertBefore(roleLabel, close);
        panel.insertBefore(send, close);

    } catch (error) {
        if (isCurrent() && panel.isConnected) {
            status.textContent = error.message;
        }
    }
}
// Campaign invitation inbox
let campaignInboxGeneration = 0;

function clearCampaignInbox() {
    campaignInboxGeneration++;

    $("incomingCampaignInvitations").replaceChildren();
    $("sentCampaignInvitations").replaceChildren();
    $("joinedCampaignsList").replaceChildren();

    $("campaignInvitationStatus").textContent = "";
    $("joinedCampaignsStatus").textContent = "";

    $("refreshCampaignInvitations").disabled = false;
}

async function loadCampaignInvitations() {
    clearCampaignInbox();

    if (!document.body.classList.contains("gmk-authenticated")) {
        return;
    }

    const generation = campaignInboxGeneration;
    const status = $("campaignInvitationStatus");
    const refresh = $("refreshCampaignInvitations");

    const isCurrent = () =>
        generation === campaignInboxGeneration &&
        document.body.classList.contains("gmk-authenticated");

    refresh.disabled = true;
    status.textContent = "Loading campaign invitations...";

    try {
        const token = await window.GMKAuth.getAccessToken();

        if (!isCurrent()) return;

        const response = await fetch(
            "https://br-wispy-forest-bd3vedg0-gmkapi.compute.c-8.us-east-2.aws.neon.tech/api/campaigns/invitations",
            {
                headers: {
                    Authorization: `Bearer ${token}`
                },
                cache: "no-store"
            }
        );

        const data = await response.json();

        if (!isCurrent()) return;

        if (!response.ok) {
            throw new Error(
                data.error || "Unable to retrieve invitations."
            );
        }

        const invitations = data.invitations || [];

        status.textContent =
            `${invitations.length} campaign invitation records.`;

        renderCampaignInvitations(invitations, generation);
        await loadJoinedCampaigns(generation);

    } catch (error) {
        if (isCurrent()) {
            status.textContent = error.message;
        }
    } finally {
        if (isCurrent()) {
            refresh.disabled = false;
        }
    }
}

$("refreshCampaignInvitations").addEventListener(
    "click", loadCampaignInvitations
);

document.addEventListener(
    "gmk:authenticated", clearCampaignInbox
);

document.addEventListener(
    "gmk:signed-out", clearCampaignInbox
);
function renderCampaignInvitations(invitations, generation) {
    if (generation !== campaignInboxGeneration) return;

    const incoming = $("incomingCampaignInvitations");
    const sent = $("sentCampaignInvitations");

    incoming.replaceChildren();
    sent.replaceChildren();

    let incomingCount = 0;
    let sentCount = 0;

    for (const invitation of invitations) {
        const direction = invitation.invitation_direction;

        if (!["incoming", "outgoing"].includes(direction)) {
            continue;
        }

        const isIncoming = direction === "incoming";
        const container = isIncoming ? incoming : sent;

        if (isIncoming) {
            incomingCount++;
        } else {
            sentCount++;
        }

        const card = document.createElement("div");
        card.className = "panel";
        card.style.marginTop = "12px";

        const heading = document.createElement("h3");
        heading.textContent =
            invitation.campaign_name || "Unnamed campaign";

        card.appendChild(heading);

        const roleName =
            invitation.invited_role === "dm"
                ? "Dungeon Master"
                : "Player";

        const details = [
            [
                isIncoming ? "Invited by" : "Invited member",
                isIncoming
                    ? invitation.inviter_name
                    : invitation.recipient_name
            ],
            ["Campaign role", roleName],
            ["Status", invitation.invitation_status],
            [
                "Sent",
                new Date(invitation.created_at).toLocaleString()
            ],
            [
                "Expires",
                new Date(invitation.expires_at).toLocaleString()
            ]
        ];

        for (const [label, value] of details) {
            const line = document.createElement("p");
            line.textContent = `${label}: ${value || "Unknown"}`;
            card.appendChild(line);
        }
if (invitation.invitation_status === "pending") {
    const actions = document.createElement("div");
    actions.style.display = "flex";
    actions.style.flexWrap = "wrap";
    actions.style.gap = "8px";
    actions.style.marginTop = "12px";

    const options = isIncoming
        ? [
            ["Accept Invitation", "accept"],
            ["Decline Invitation", "decline"]
        ]
        : [
            ["Cancel Invitation", "cancel"]
        ];

    for (const [label, action] of options) {
        const button = document.createElement("button");
        button.type = "button";
        button.className = "secondary-btn";
        button.textContent = label;

        button.addEventListener("click", () => {
            respondToCampaignInvitation(
                invitation,
                action,
                generation,
                actions
            );
        });

        actions.appendChild(button);
    }

    card.appendChild(actions);
}
        container.appendChild(card);
    }

    if (!incomingCount) {
        incoming.textContent = "No incoming invitations.";
    }

    if (!sentCount) {
        sent.textContent = "No sent invitations.";
    }
}
async function respondToCampaignInvitation(
    invitation,
    action,
    generation,
    actions
) {
    const isCurrent = () =>
        generation === campaignInboxGeneration &&
        document.body.classList.contains("gmk-authenticated") &&
        actions.isConnected;

    if (!isCurrent()) return;

    if (!["accept", "decline", "cancel"].includes(action)) return;

    const buttons = Array.from(
        actions.querySelectorAll("button")
    );

    if (buttons.some(button => button.disabled)) return;

    const messages = {
        accept: "Accept the invitation to",
        decline: "Decline the invitation to",
        cancel: "Cancel the invitation for"
    };

    if (!window.confirm(
        `${messages[action]} ${invitation.campaign_name}?`
    )) return;

    const status = $("campaignInvitationStatus");
    const refresh = $("refreshCampaignInvitations");

    buttons.forEach(button => {
        button.disabled = true;
    });

    refresh.disabled = true;
    status.textContent = "Processing invitation...";

    try {
        const token = await window.GMKAuth.getAccessToken();

        if (!isCurrent()) return;

        const endpoint = action === "cancel"
            ? "/api/campaigns/invitations/cancel"
            : "/api/campaigns/invitations/respond";

        const payload = {
            invitationId: invitation.invitation_id
        };

        if (action !== "cancel") {
            payload.accept = action === "accept";
        }

        const response = await fetch(
            "https://br-wispy-forest-bd3vedg0-gmkapi.compute.c-8.us-east-2.aws.neon.tech" +
            endpoint,
            {
                method: "POST",
                headers: {
                    Authorization: `Bearer ${token}`,
                    "Content-Type": "application/json"
                },
                body: JSON.stringify(payload),
                cache: "no-store"
            }
        );

        const data = await response.json();

        if (!isCurrent()) return;

        if (!response.ok || data.success !== true) {
            throw new Error(
                data.error || "Unable to process invitation."
            );
        }

        await loadCampaignInvitations();

    } catch (error) {
        if (isCurrent()) {
            status.textContent = error.message;
        }
    } finally {
        if (isCurrent()) {
            buttons.forEach(button => {
                button.disabled = false;
            });

            refresh.disabled = false;
        }
    }
}
async function loadJoinedCampaigns(generation) {
    const status = $("joinedCampaignsStatus");
    const list = $("joinedCampaignsList");

    const isCurrent = () =>
        generation === campaignInboxGeneration &&
        document.body.classList.contains("gmk-authenticated");

    if (!isCurrent()) return;

    list.replaceChildren();
    status.textContent = "Loading joined campaigns...";

    try {
        const token = await window.GMKAuth.getAccessToken();

        if (!isCurrent()) return;

        const response = await fetch(
            "https://br-wispy-forest-bd3vedg0-gmkapi.compute.c-8.us-east-2.aws.neon.tech/api/campaigns/joined",
            {
                headers: {
                    Authorization: `Bearer ${token}`
                },
                cache: "no-store"
            }
        );

        const data = await response.json();

        if (!isCurrent()) return;

        if (!response.ok) {
            throw new Error(
                data.error || "Unable to retrieve joined campaigns."
            );
        }

        const campaigns = data.campaigns || [];

        status.textContent =
            `${campaigns.length} joined campaigns.`;

        if (!campaigns.length) {
            list.textContent = "You have not joined any campaigns.";
            return;
        }

        const universeNames = {
            puma: "The Chronicles of Puma",
            starfleet: "Starfleet Command",
            galactic_adventures: "Galactic Adventures"
        };

        for (const campaign of campaigns) {
            const card = document.createElement("div");
            card.className = "panel";
            card.style.marginTop = "12px";

            const heading = document.createElement("h3");
            heading.textContent =
                campaign.campaign_name || "Unnamed campaign";

            card.appendChild(heading);

            const details = [
                [
                    "Universe",
                    universeNames[campaign.universe] ||
                    campaign.universe
                ],
                ["Owner", campaign.owner_name],
                ["Status", campaign.campaign_status],
                [
                    "Your role",
                    campaign.member_role === "dm"
                        ? "Dungeon Master"
                        : campaign.member_role === "player"
                            ? "Player"
                            : campaign.member_role
                ],
                [
                    "Joined",
                    new Date(campaign.joined_at).toLocaleString()
                ]
            ];

            for (const [label, value] of details) {
                const line = document.createElement("p");
                line.textContent = `${label}: ${value || "Unknown"}`;
                card.appendChild(line);
            }
if (["player", "dm"].includes(campaign.member_role)) {
    const leaveButton = document.createElement("button");
    leaveButton.className = "secondary-btn";
    leaveButton.type = "button";
    leaveButton.textContent = "Leave Campaign";

    leaveButton.addEventListener("click", async () => {
        if (!isCurrent() || !card.isConnected) return;

        if (!window.confirm(
            `Are you sure you want to leave ${campaign.campaign_name}?`
        )) return;

        leaveButton.disabled = true;
        leaveButton.textContent = "Leaving...";

        try {
            const token = await window.GMKAuth.getAccessToken();

            if (!isCurrent() || !card.isConnected) return;

            const response = await fetch(
                "https://br-wispy-forest-bd3vedg0-gmkapi.compute.c-8.us-east-2.aws.neon.tech/api/campaigns/members/leave",
                {
                    method: "POST",
                    headers: {
                        Authorization: `Bearer ${token}`,
                        "Content-Type": "application/json"
                    },
                    body: JSON.stringify({
                        campaignId: campaign.campaign_id
                    })
                }
            );

            const data = await response.json();

            if (!isCurrent() || !card.isConnected) return;

            if (!response.ok || data.left_campaign !== true) {
                throw new Error(data.error || "Unable to leave campaign.");
            }

            await loadJoinedCampaigns(generation);

            if (isCurrent()) {
                await loadMyCampaigns();
            }

        } catch (error) {
            if (isCurrent() && card.isConnected) {
                window.alert(error.message);
            }
        } finally {
            leaveButton.disabled = false;
            leaveButton.textContent = "Leave Campaign";
        }
    });

    card.appendChild(leaveButton);
}
            list.appendChild(card);
        }

    } catch (error) {
        if (isCurrent()) {
            status.textContent = error.message;
        }
    }
}
// Administrator membership management
let adminMembersGeneration = 0;

function clearAdminMembers() {
  adminMembersGeneration++;

  $("adminMembersPanel").hidden = true;
  $("adminMembersStatus").textContent = "";
  $("adminMembersList").replaceChildren();
  $("adminManageMembers").disabled = false;
}

async function loadAdminMembers() {
  if (!document.body.classList.contains("gmk-admin")) {
    clearAdminMembers();
    return;
  }

  const generation = ++adminMembersGeneration;
  const panel = $("adminMembersPanel");
  const status = $("adminMembersStatus");
  const list = $("adminMembersList");
  const button = $("adminManageMembers");

  panel.hidden = false;
  button.disabled = true;
  list.replaceChildren();
  status.textContent = "Loading membership records...";

  try {
    const token = await window.GMKAuth.getAccessToken();

    if (generation !== adminMembersGeneration) return;

    const response = await fetch(
      "https://br-wispy-forest-bd3vedg0-gmkapi.compute.c-8.us-east-2.aws.neon.tech/api/admin/members",
      {
        headers: { Authorization: `Bearer ${token}` },
        cache: "no-store"
      }
    );

    const data = await response.json();

    if (generation !== adminMembersGeneration) return;

    if (!document.body.classList.contains("gmk-admin")) {
      clearAdminMembers();
      return;
    }

    if (!response.ok) {
      throw new Error(data.error || "Unable to retrieve members.");
    }

    const members = data.members || [];

    status.textContent = `${members.length} registered membership records.`;

    for (const member of members) {
      const card = document.createElement("div");
      card.className = "panel";
      card.style.marginTop = "12px";

      const heading = document.createElement("h3");
      heading.textContent = member.member_name || "Unnamed member";
      card.appendChild(heading);

      const details = [
        ["Membership", member.approval_status || "pending"],
        ["Email verified", member.email_verified ? "Yes" : "No"],
        ["Role", member.is_admin ? "Administrator" :
          member.is_moderator ? "Moderator" : "Member"],
        ["Registered", member.registered_at ?
          new Date(member.registered_at).toLocaleDateString() : "Unknown"],
        ["Banned", member.banned ? "Yes" : "No"]
      ];

      for (const [label, value] of details) {
        const row = document.createElement("p");
        row.textContent = `${label}: ${value}`;
        card.appendChild(row);
      }
if (!member.is_admin) {
  const actions = document.createElement("div");
  actions.style.display = "flex";
  actions.style.flexWrap = "wrap";
  actions.style.gap = "8px";
  actions.style.marginTop = "12px";

  const currentStatus = member.approval_status || "pending";

  const options = currentStatus === "banned"
    ? [["pending", "Unban"]]
    : member.banned
      ? [] // Native authentication bans cannot be lifted by GMK membership changes.
      : [
          ["approved", currentStatus === "suspended" ? "Reinstate" : "Approve"],
          ["rejected", "Reject"],
          ["suspended", "Suspend"],
          ["pending", "Return to Pending"],
          ["banned", "Ban"]
        ];

  for (const [newStatus, label] of options) {
    if (newStatus === currentStatus) continue;
    if (newStatus === "approved" && !member.email_verified) continue;

    const actionButton = document.createElement("button");
    actionButton.className = "secondary-btn";
    actionButton.type = "button";
    actionButton.textContent = label;

    actionButton.addEventListener("click", () => {
      changeAdminMembershipStatus(member, newStatus, generation);
    });

    actions.appendChild(actionButton);
  }

  card.appendChild(actions);
} else {
  const protection = document.createElement("p");
  protection.textContent = "Protected administrator account";
  card.appendChild(protection);
}
      list.appendChild(card);
    }
  } catch (error) {
    if (generation === adminMembersGeneration) {
      list.replaceChildren();
      status.textContent = error.message || "Unable to retrieve members.";
    }
  } finally {
    if (generation === adminMembersGeneration) {
      button.disabled = false;
    }
  }
}
let adminMembershipChangeBusy = false;

async function changeAdminMembershipStatus(member, newStatus, generation) {
  const stillCurrent = () =>
    generation === adminMembersGeneration &&
    document.body.classList.contains("gmk-admin");

  if (!stillCurrent() || member.is_admin || adminMembershipChangeBusy) return;

  const currentStatus = member.approval_status || "pending";
  if (currentStatus === "banned" && newStatus !== "pending") return;
  if (member.banned && currentStatus !== "banned") return;
  const unbanning = currentStatus === "banned" && newStatus === "pending";

  const reason = window.prompt(
    `Enter a reason for changing ${member.member_name}'s membership to ${newStatus}:`
  );

  if (reason === null) return;

  if (!reason.trim()) {
    window.alert("A reason is required.");
    return;
  }

  if (!window.confirm(
    unbanning
      ? `Unban ${member.member_name}? Their membership will return to pending and require separate approval.`
      : newStatus === "banned"
        ? `Ban ${member.member_name}? Access to protected GMK services will be blocked until unbanned and approved.`
        : `Change ${member.member_name}'s membership status to ${newStatus}?`
  )) return;

  adminMembershipChangeBusy = true;

  try {
    const token = await window.GMKAuth.getAccessToken();

    if (!stillCurrent()) return;

    const response = await fetch(
      "https://br-wispy-forest-bd3vedg0-gmkapi.compute.c-8.us-east-2.aws.neon.tech/api/admin/members/status",
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          userId: member.user_id,
          status: newStatus,
          reason: reason.trim()
        })
      }
    );

    const data = await response.json();

    if (!stillCurrent()) return;

    if (!response.ok || data.success !== true) {
      throw new Error(data.error || "Membership update failed.");
    }

    await loadAdminMembers();

  } catch (error) {
    if (stillCurrent()) {
      window.alert(error.message || "Unable to update membership.");
    }
  } finally {
    adminMembershipChangeBusy = false;
  }
}
$("adminManageMembers").addEventListener("click", loadAdminMembers);

document.addEventListener("gmk:authenticated", clearAdminMembers);
document.addEventListener("gmk:signed-out", clearAdminMembers);