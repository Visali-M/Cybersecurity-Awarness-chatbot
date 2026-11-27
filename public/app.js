const chat = document.getElementById("chat");
const form = document.getElementById("form");
const input = document.getElementById("input");
const sendBtn = document.getElementById("send");
const chips = document.getElementById("chips");

const WELCOME = "Hi! 👋 I'm **CyberGuard**. Ask me about phishing, passwords, malware, scams, or staying safe online.";
let history = JSON.parse(localStorage.getItem("cg_history") || "[]");

// ---- safe mini-markdown (escape first, then format) ----
function esc(s){return s.replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]))}
function md(text){
  const lines = esc(text).split("\n");
  let out = "", list = null;
  const close = () => { if(list){ out += `</${list}>`; list = null; } };
  const inline = s => s.replace(/\*\*(.+?)\*\*/g,"<b>$1</b>").replace(/`(.+?)`/g,"<code>$1</code>");
  for(const raw of lines){
    const l = raw.trim();
    let m;
    if((m = l.match(/^[-*•]\s+(.*)/))){ if(list!=="ul"){close(); out+="<ul>"; list="ul";} out+=`<li>${inline(m[1])}</li>`; }
    else if((m = l.match(/^\d+[.)]\s+(.*)/))){ if(list!=="ol"){close(); out+="<ol>"; list="ol";} out+=`<li>${inline(m[1])}</li>`; }
    else if(l===""){ close(); }
    else { close(); out += `<p>${inline(l)}</p>`; }
  }
  close(); return out;
}

function addMsg(role, text, model){
  const d = document.createElement("div");
  d.className = "msg " + role;
  d.innerHTML = role === "user" ? esc(text) : md(text);
  if(model){ const m = document.createElement("div"); m.className="meta"; m.textContent="via "+model; d.appendChild(m); }
  chat.appendChild(d); chat.scrollTop = chat.scrollHeight; return d;
}
function showTyping(){
  const d = document.createElement("div");
  d.className = "msg bot typing";
  d.innerHTML = "<span></span><span></span><span></span>";
  chat.appendChild(d); chat.scrollTop = chat.scrollHeight; return d;
}
function save(){ localStorage.setItem("cg_history", JSON.stringify(history.slice(-30))); }

function render(){
  chat.innerHTML = "";
  addMsg("bot", WELCOME);
  history.forEach(m => addMsg(m.role === "user" ? "user" : "bot", m.content, m.model));
  if(history.length) chips.style.display = "none";
}

async function send(text){
  text = text.trim(); if(!text) return;
  chips.style.display = "none";
  history.push({ role:"user", content:text }); save();
  addMsg("user", text);
  input.value = ""; sendBtn.disabled = true; input.disabled = true;
  const typing = showTyping();
  try{
    const res = await fetch("/api/chat", {
      method:"POST", headers:{ "Content-Type":"application/json" },
      body: JSON.stringify({ messages: history.map(({role,content})=>({role,content})) })
    });
    const data = await res.json();
    typing.remove();
    if(!res.ok) throw new Error(data.error || "Something went wrong");
    history.push({ role:"assistant", content:data.reply, model:data.model }); save();
    addMsg("bot", data.reply, data.model);
  }catch(err){
    typing.remove(); addMsg("error", "⚠️ " + err.message);
    history.pop(); save();           // allow retry
  }finally{
    sendBtn.disabled = false; input.disabled = false; input.focus();
  }
}

form.addEventListener("submit", e => { e.preventDefault(); send(input.value); });
chips.addEventListener("click", e => { if(e.target.tagName==="BUTTON") send(e.target.textContent); });
document.getElementById("clearBtn").onclick = () => { history = []; save(); chips.style.display="flex"; render(); };
document.getElementById("themeBtn").onclick = () => {
  document.body.classList.toggle("light");
  localStorage.setItem("cg_theme", document.body.classList.contains("light") ? "light" : "dark");
};
if(localStorage.getItem("cg_theme")==="light") document.body.classList.add("light");
render();
