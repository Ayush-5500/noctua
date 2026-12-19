const P={hf:{co:'Bare Anatomy',size:'100 ml'},ad:{co:'Bare Anatomy',size:'100 ml'},sp:{co:'Arata',size:'50 ml'},se:{co:'Pilgrim',size:'30 ml'}};
let uid=0;
// bottle(kind,height): drawn glass/plastic with side shading, highlight and floor shadow
function bottle(k,h){
 const i='b'+(uid++);
 const c={hf:['#0f2b22','#3f7a61','#a9d3bd','Anti Hair','Fall'],ad:['#10252e','#3b6d80','#a8d0dc','Anti','Dandruff'],sp:['#5d5443','#cfc3a6','#fff6de','Texture','Spray'],se:['#0c2116','#2f6b45','#9fd0ac','Hair Growth','Serum']}[k];
 const gold=`url(#${i}g)`,body=`url(#${i}b)`;
 const shape={
  hf:'M58 62 Q58 48 78 46 L122 46 Q142 48 142 62 L146 246 Q146 262 128 263 L72 263 Q54 262 54 246 Z',
  sp:'M70 92 Q70 76 86 72 L114 72 Q130 76 130 92 L130 250 Q130 263 116 263 L84 263 Q70 263 70 250 Z',
  se:'M54 128 Q54 104 84 96 L84 82 L116 82 L116 96 Q146 104 146 128 L146 244 Q146 263 126 263 L74 263 Q54 263 54 244 Z'};
 shape.ad=shape.hf;
 const top={
  hf:`<rect x="78" y="14" width="44" height="34" rx="6" fill="${gold}"/><rect x="78" y="22" width="44" height="1.5" fill="#0005"/>`,
  sp:`<path d="M80 30 h34 q8 0 8 8 v4 h-42z" fill="${gold}"/><rect x="66" y="34" width="16" height="7" rx="2" fill="${gold}"/><rect x="88" y="42" width="24" height="14" fill="${gold}"/><rect x="82" y="54" width="36" height="20" rx="3" fill="${gold}"/>`,
  se:`<path d="M88 46 Q86 8 100 8 Q114 8 112 46z" fill="#121a16"/><rect x="78" y="44" width="44" height="40" rx="5" fill="${gold}"/>`};
 top.ad=top.hf;
 const rib=k=='se'||k=='hf'||k=='ad'?[...Array(9)].map((_,n)=>`<rect x="${82+n*4.4}" y="${k=='se'?50:26}" width="1.3" height="${k=='se'?28:18}" fill="#0003"/>`).join(''):'';
 const ink=k=='sp'?'#2b281f':'#16291f', y=k=='se'?150:k=='sp'?135:118;
 return `<svg height="${h}" viewBox="30 0 140 285" style="display:inline-block;vertical-align:middle">
 <defs><linearGradient id="${i}b"><stop offset="0" stop-color="${c[0]}"/><stop offset=".3" stop-color="${c[1]}"/><stop offset=".55" stop-color="${c[1]}"/><stop offset=".92" stop-color="${c[0]}"/><stop offset="1" stop-color="${c[1]}"/></linearGradient>
 <linearGradient id="${i}g"><stop offset="0" stop-color="#6d5127"/><stop offset=".28" stop-color="#f8e4b0"/><stop offset=".55" stop-color="#c39b53"/><stop offset=".8" stop-color="#8a6932"/><stop offset="1" stop-color="#dfc083"/></linearGradient>
 <radialGradient id="${i}s"><stop offset="0" stop-color="#000" stop-opacity=".75"/><stop offset="1" stop-color="#000" stop-opacity="0"/></radialGradient></defs>
 <ellipse cx="102" cy="266" rx="68" ry="13" fill="url(#${i}s)"/>
 ${top[k]}${rib}<path d="${shape[k]}" fill="${body}"/>
 <rect x="${k=='sp'?78:64}" y="${k=='se'?124:96}" width="7" height="${k=='se'?122:150}" rx="3.5" fill="#fff" opacity=".22"/>
 <rect x="${k=='sp'?120:134}" y="${k=='se'?130:90}" width="2.5" height="${k=='se'?112:152}" rx="1" fill="#fff" opacity=".28"/>
 <rect x="${k=='sp'?70:54}" y="${y}" width="${k=='sp'?60:92}" height="84" fill="#efe8d6"/>
 <rect x="${k=='sp'?70:54}" y="${y}" width="${k=='sp'?60:92}" height="84" fill="url(#${i}b)" opacity=".13"/>
 <g text-anchor="middle" fill="${ink}" font-family="Sitka Display,Georgia">
 <text x="100" y="${y+19}" font-size="7" letter-spacing="2" font-family="Segoe UI">${P[k].co.toUpperCase()}</text>
 <path d="M88 ${y+27}h24" stroke="#b08d4c"/>
 <text x="100" y="${y+44}" font-size="${k=='sp'?13:14}" font-weight="600">${c[3]}</text><text x="100" y="${y+59}" font-size="${k=='sp'?13:14}" font-weight="600">${c[4]}</text>
 <text x="100" y="${y+76}" font-size="7" font-family="Segoe UI">${P[k].size}</text></g></svg>`;
}
// sample product pictures: one drawing per container shape, tinted per product
let pid=0;
function pack(shape,col){const i='k'+(pid++),f=`url(#${i})`,g=`url(#${i}g)`;
 const s={
 bottle:`<rect x="25" y="5" width="14" height="11" rx="2" fill="${g}"/><path d="M18 22q0-6 8-6h12q8 0 8 6v36q0 4-4 4H22q-4 0-4-4z" fill="${f}"/>`,
 pump:`<path d="M26 5h16v4h-9v8h-5V9h-2z" fill="${g}"/><rect x="24" y="15" width="16" height="7" fill="${g}"/><rect x="17" y="22" width="30" height="40" rx="7" fill="${f}"/>`,
 spray:`<rect x="21" y="6" width="17" height="7" rx="2" fill="${g}"/><rect x="26" y="12" width="12" height="9" fill="${g}"/><rect x="22" y="20" width="20" height="42" rx="6" fill="${f}"/>`,
 dropper:`<rect x="28" y="3" width="8" height="12" rx="4" fill="#111a15"/><rect x="24" y="14" width="16" height="11" rx="2" fill="${g}"/><path d="M19 34q0-7 9-8h8q9 1 9 8v24q0 4-4 4H23q-4 0-4-4z" fill="${f}"/>`,
 tube:`<path d="M19 7h26l-4 45H23z" fill="${f}"/><rect x="19" y="5" width="26" height="4" fill="${f}"/><rect x="24" y="52" width="16" height="10" rx="2" fill="${g}"/>`,
 jar:`<rect x="14" y="27" width="36" height="11" rx="3" fill="${g}"/><rect x="12" y="38" width="40" height="24" rx="8" fill="${f}"/>`,
 tin:`<ellipse cx="32" cy="58" rx="20" ry="5" fill="${f}"/><rect x="12" y="44" width="40" height="14" fill="${f}"/><ellipse cx="32" cy="44" rx="20" ry="5" fill="${g}"/>`,
 stick:`<rect x="24" y="10" width="16" height="18" rx="5" fill="${f}"/><rect x="22" y="28" width="20" height="34" rx="3" fill="${g}"/>`,
 sachet:`<path d="M17 8h30l-2 4 2 50H17l2-50z" fill="${f}"/><path d="M19 14h26" stroke="#fff6" stroke-dasharray="2 2"/>`,
 comb:`<rect x="10" y="24" width="44" height="12" rx="5" fill="${f}"/>${[...Array(11)].map((_,n)=>`<rect x="${13+n*3.7}" y="34" width="2" height="18" rx="1" fill="${f}"/>`).join('')}`,
 roller:`<ellipse cx="32" cy="14" rx="14" ry="8" fill="${f}"/><rect x="29" y="20" width="6" height="30" fill="${g}"/><ellipse cx="32" cy="55" rx="9" ry="7" fill="${f}"/>`};
 return `<svg width="52" height="54" viewBox="0 0 64 68"><defs><linearGradient id="${i}"><stop offset="0" stop-color="#0007"/><stop offset="0" stop-color="${col}" stop-opacity=".55"/><stop offset=".4" stop-color="${col}"/><stop offset="1" stop-color="${col}" stop-opacity=".45"/></linearGradient><linearGradient id="${i}g"><stop offset="0" stop-color="#6d5127"/><stop offset=".3" stop-color="#f8e4b0"/><stop offset="1" stop-color="#8a6932"/></linearGradient></defs><ellipse cx="32" cy="63" rx="22" ry="3" fill="#0008"/>${s[shape]}${['comb','roller','stick','tin'].includes(shape)?'':'<rect x="24" y="40" width="16" height="11" rx="1" fill="#efe8d6" opacity=".9"/>'}</svg>`;}
const HAIR=[['bottle','#4f9b7c','Shampoo'],['tube','#d9b7a0','Conditioner'],['jar','#b985a8','Hair mask'],['dropper','#3f8a57','Serum'],['bottle','#c79a3c','Hair oil'],['spray','#cfc3a6','Salt spray'],['spray','#6f9fc0','Heat guard'],['pump','#e4d9c4','Leave-in'],['tin','#7a6a5a','Wax'],['jar','#5d86a8','Gel'],['sachet','#c96f5a','Hair colour'],['comb','#c69a62','Comb']];
const SKIN=[['pump','#8fc4c0','Face wash'],['spray','#a8c99a','Toner'],['dropper','#d59a4a','Vitamin C'],['dropper','#8aa6d8','Niacinamide'],['jar','#e8e0d2','Moisturiser'],['tube','#f0c05a','Sunscreen'],['jar','#6d5f9a','Night cream'],['tube','#9fc7d8','Eye cream'],['stick','#e58b8b','Lip balm'],['bottle','#e3b7bd','Micellar'],['sachet','#b9d3c2','Sheet mask'],['roller','#8fbf9f','Face roller']];
