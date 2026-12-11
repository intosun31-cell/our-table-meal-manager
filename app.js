(() => {
  'use strict';

  const STORAGE_KEY = 'our-table-meal-manager-v1.2';
  const DAYS = [
    { key: 'mon', short: '월', full: '월요일' }, { key: 'tue', short: '화', full: '화요일' },
    { key: 'wed', short: '수', full: '수요일' }, { key: 'thu', short: '목', full: '목요일' },
    { key: 'fri', short: '금', full: '금요일' }, { key: 'sat', short: '토', full: '토요일' },
    { key: 'sun', short: '일', full: '일요일' }
  ];
  const PROTEINS = {
    beef: ['소고기', '🥩'], pork: ['돼지고기', '🥩'], chicken: ['닭고기', '🍗'], fish: ['생선', '🐟'],
    seafood: ['해산물', '🦐'], egg: ['계란', '🥚'], tofu: ['두부', '◻️'], beans: ['콩류', '🫘'], none: ['없음', '🥗']
  };
  const CATEGORY_ICONS = { '채소':'🥬','육류':'🥩','생선·해산물':'🐟','계란·두부·콩':'🥚','유제품':'🥛','양념':'🧂','기타':'📦' };
  const NEW_MENUS = [
    menu('new-1','연어 데리야키 덮밥','fish',25,[['연어',400,'g'],['양파',1,'개'],['간장',2,'큰술'],['쌀',2,'컵']],true),
    menu('new-2','닭안심 채소볶음','chicken',25,[['닭안심',400,'g'],['파프리카',2,'개'],['양파',1,'개']],true),
    menu('new-3','새우 토마토 파스타','seafood',30,[['새우',300,'g'],['파스타면',400,'g'],['토마토소스',1,'병']],false),
    menu('new-4','두부 스테이크','tofu',25,[['두부',2,'모'],['양파',1,'개'],['버섯',1,'팩']],true),
    menu('new-5','소고기 토마토 스튜','beef',45,[['소고기',500,'g'],['토마토',4,'개'],['감자',2,'개'],['당근',1,'개']],true),
    menu('new-6','고등어 카레구이','fish',25,[['고등어',2,'마리'],['카레가루',2,'큰술'],['레몬',1,'개']],true),
    menu('new-7','렌틸콩 채소카레','beans',35,[['렌틸콩',1,'봉'],['카레',1,'팩'],['감자',2,'개'],['당근',1,'개']],true),
    menu('new-8','오징어 간장볶음','seafood',25,[['오징어',2,'마리'],['양배추',0.5,'통'],['양파',1,'개']],false),
    menu('new-9','버섯 채소덮밥','none',20,[['버섯',2,'팩'],['청경채',1,'봉'],['양파',1,'개'],['쌀',2,'컵']],true),
    menu('new-10','달걀 시금치 프리타타','egg',30,[['계란',8,'개'],['시금치',1,'봉'],['우유',200,'ml']],true),
    menu('new-11','돼지고기 된장구이','pork',35,[['돼지고기',500,'g'],['된장',2,'큰술'],['양파',1,'개']],false),
    menu('new-12','흰살생선 채소찜','fish',30,[['흰살생선',4,'조각'],['애호박',1,'개'],['버섯',1,'팩']],true)
  ];
  const PROTEIN_SIDES = [
    side('builtin-egg','계란찜','egg',[['계란',5,'개']],true),
    side('builtin-tofu','두부구이','tofu',[['두부',1,'모']],true),
    side('builtin-beans','콩조림','beans',[['콩',1,'봉']],true),
    side('builtin-fish','잔멸치볶음','fish',[['잔멸치',1,'봉']],true)
  ];

  function menu(id, name, protein, time, ingredients, seasonal=false) {
    return { id, name, protein, time, ingredients: ingredients.map(([name,qty,unit])=>({name,qty,unit})), seasonal, isDefault:true };
  }
  function side(id, name, protein, ingredients, builtIn=false) {
    return { id, name, protein, ingredients: ingredients.map(([name,qty,unit])=>({name,qty,unit})), actualHave:true, builtIn };
  }
  const DEFAULT_STATE = {
    version: '1.2',
    lunch: { mon:'', tue:'', wed:'', thu:'', fri:'' },
    fridge: [
      {id:'f1',name:'계란',category:'계란·두부·콩',qty:8,unit:'개',expiry:''},
      {id:'f2',name:'양파',category:'채소',qty:3,unit:'개',expiry:''}
    ],
    baseMenus: [
      menu('m1','소불고기','beef',30,[['소고기',500,'g'],['양파',1,'개'],['당근',1,'개'],['간장',3,'큰술']]),
      menu('m2','돼지고기 김치찌개','pork',35,[['돼지고기',400,'g'],['김치',0.5,'통'],['두부',1,'모']]),
      menu('m3','닭갈비','chicken',35,[['닭고기',500,'g'],['양배추',0.5,'통'],['고구마',2,'개']]),
      menu('m4','고등어구이','fish',20,[['고등어',2,'마리'],['레몬',1,'개']]),
      menu('m5','새우 볶음밥','seafood',20,[['새우',250,'g'],['쌀',2,'컵'],['계란',3,'개'],['대파',1,'개']]),
      menu('m6','두부조림','tofu',25,[['두부',2,'모'],['대파',1,'개'],['간장',2,'큰술']]),
      menu('m7','계란말이와 된장국','egg',25,[['계란',7,'개'],['애호박',1,'개'],['된장',2,'큰술']])
    ],
    sideDishes: [
      {id:'s1',name:'김치',protein:'none',ingredients:[{name:'김치',qty:1,unit:'통'}],actualHave:true},
      {id:'s2',name:'김',protein:'none',ingredients:[{name:'김',qty:1,unit:'봉'}],actualHave:true},
      {id:'s3',name:'멸치볶음',protein:'fish',ingredients:[{name:'잔멸치',qty:1,unit:'봉'}],actualHave:true}
    ],
    settings: { oldRatio:70, seasonal:true, avoid:'', favorite:'' },
    weekPlan: [], shopping: []
  };

  let state = loadState();
  let toastTimer = null;
  let fridgeFilter = '전체';

  const $ = (s, root=document) => root.querySelector(s);
  const $$ = (s, root=document) => [...root.querySelectorAll(s)];
  function clone(obj) { return JSON.parse(JSON.stringify(obj)); }
  const uid = prefix => `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2,7)}`;
  const esc = str => String(str ?? '').replace(/[&<>'"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;',"'":'&#39;','"':'&quot;'}[c]));
  const proteinName = key => (PROTEINS[key] || PROTEINS.none)[0];
  const hasProtein = item => item && item.protein && item.protein !== 'none';
  const formatQty = n => Number.isInteger(Number(n)) ? String(Number(n)) : String(Number(n).toFixed(1)).replace(/\.0$/,'');

  function mergeDefaults(raw) {
    const base = clone(DEFAULT_STATE);
    if (!raw || typeof raw !== 'object') return base;
    return {
      ...base, ...raw, version:'1.2',
      lunch:{...base.lunch,...(raw.lunch||raw.lunchMenus||{})},
      fridge:Array.isArray(raw.fridge)?raw.fridge:base.fridge,
      baseMenus:Array.isArray(raw.baseMenus)?raw.baseMenus:base.baseMenus,
      sideDishes:Array.isArray(raw.sideDishes)?raw.sideDishes:base.sideDishes,
      settings:{...base.settings,...(raw.settings||{})},
      weekPlan:Array.isArray(raw.weekPlan)?raw.weekPlan:[],
      shopping:Array.isArray(raw.shopping)?raw.shopping:[]
    };
  }
  function loadState() {
    try {
      const current = localStorage.getItem(STORAGE_KEY);
      if (current) return mergeDefaults(JSON.parse(current));
      for (const oldKey of ['our-table-meal-manager','mealManagerData','ourTableMealManager']) {
        const old = localStorage.getItem(oldKey);
        if (old) return mergeDefaults(JSON.parse(old));
      }
    } catch (err) { console.warn('저장 데이터 읽기 실패', err); }
    return clone(DEFAULT_STATE);
  }
  function saveState(render=false) {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); }
    catch (err) { showToast('저장 공간이 부족해요. 설정에서 백업해 주세요.'); }
    if (render) renderAll(); else renderHomeStats();
  }
  function showToast(message) {
    const el = $('#toast'); el.textContent = message; el.classList.remove('hidden');
    clearTimeout(toastTimer); toastTimer=setTimeout(()=>el.classList.add('hidden'),2400);
  }

  function navigate(page) {
    $$('.page').forEach(p=>p.classList.toggle('active',p.dataset.page===page));
    $$('.bottom-nav button').forEach(b=>b.classList.toggle('active',b.dataset.nav===page));
    window.scrollTo({top:0,behavior:'smooth'});
    if (page==='shopping') renderShopping();
  }

  function initNavigation() {
    $$('.bottom-nav button').forEach(b=>b.addEventListener('click',()=>navigate(b.dataset.nav)));
    $$('[data-go]').forEach(b=>b.addEventListener('click',()=>navigate(b.dataset.go)));
  }

  function renderAll() {
    renderLunch(); renderSettings(); renderWeek(); renderFridge(); renderHouse(); renderShopping(); renderHomeStats();
  }
  function renderHomeStats() {
    const lunchCount = Object.values(state.lunch).filter(Boolean).length;
    $('#stat-lunch').textContent=`${lunchCount}/5`;
    $('#stat-base').textContent=`${state.baseMenus.filter(m=>m.isDefault).length}개`;
    $('#stat-fridge').textContent=`${state.fridge.length}개`;
    $('#stat-plan').textContent=state.weekPlan.length===7?'7일 완성':'미생성';
    $('#home-ratio').textContent=state.settings.oldRatio;
    $('#home-ratio-ring').style.background=`conic-gradient(var(--green) ${state.settings.oldRatio}%,#dce6e1 0)`;
    const expiring = state.fridge.filter(f=>daysUntil(f.expiry)>=0 && daysUntil(f.expiry)<=3);
    const tip = $('#home-tip');
    if (expiring.length) tip.innerHTML=`<span class="tip-icon">⏳</span><div><strong>먼저 써야 할 재료 ${expiring.length}개</strong>${expiring.slice(0,3).map(x=>esc(x.name)).join(', ')}의 소비기한이 가까워요. 식단을 다시 만들면 우선 고려합니다.</div>`;
    else if (state.weekPlan.length===7) tip.innerHTML=`<span class="tip-icon">✅</span><div><strong>주간 식단이 준비됐어요</strong>상시 반찬 보유 여부만 확인하면 장보기 목록을 바로 만들 수 있어요.</div>`;
    else tip.innerHTML=`<span class="tip-icon">💡</span><div><strong>급식표부터 입력해 보세요</strong>평일 점심과 겹치지 않는 저녁을 고르는 데 도움이 됩니다.</div>`;
  }

  function renderLunch() {
    $('#lunch-fields').innerHTML=DAYS.slice(0,5).map(d=>`<label class="weekday-row"><strong>${d.full}</strong><input data-lunch="${d.key}" value="${esc(state.lunch[d.key])}" placeholder="예: 닭갈비, 콩나물국"></label>`).join('');
    $$('[data-lunch]').forEach(input=>input.addEventListener('input',e=>{state.lunch[e.target.dataset.lunch]=e.target.value.trim();saveState();}));
  }

  function openFilePicker(kind) { $(`#${kind}-input`).click(); }
  function initImageInputs() {
    $('#pick-library').addEventListener('click',()=>openFilePicker('library'));
    $('#pick-camera').addEventListener('click',()=>openFilePicker('camera'));
    ['library-input','camera-input'].forEach(id=>$("#"+id).addEventListener('change',handleImage));
    $('#clear-lunch').addEventListener('click',()=>{if(confirm('월~금 급식 내용을 모두 지울까요?')){state.lunch={mon:'',tue:'',wed:'',thu:'',fri:''};saveState(true);showToast('급식 내용을 지웠어요.');}});
  }
  async function handleImage(event) {
    const file=event.target.files?.[0]; if(!file)return;
    const preview=$('#lunch-preview');
    if(preview.dataset.url) URL.revokeObjectURL(preview.dataset.url);
    const url=URL.createObjectURL(file); preview.src=url; preview.dataset.url=url; preview.classList.remove('hidden');
    event.target.value='';
    await recognizeLunch(file);
  }
  async function loadTesseract() {
    if (window.Tesseract) return;
    await new Promise((resolve,reject)=>{
      const script=document.createElement('script'); script.src='https://cdn.jsdelivr.net/npm/tesseract.js@5/dist/tesseract.min.js'; script.onload=resolve; script.onerror=()=>reject(new Error('OCR 모듈 로드 실패')); document.head.appendChild(script);
    });
  }
  async function recognizeLunch(file) {
    const status=$('#ocr-status'), title=$('#ocr-status-title'), progress=$('#ocr-progress');
    status.classList.remove('hidden'); title.textContent='급식표를 읽고 있어요'; progress.textContent='한글 인식 모델을 준비합니다';
    try {
      await loadTesseract();
      const result=await window.Tesseract.recognize(file,'kor+eng',{logger:m=>{if(m.status==='recognizing text')progress.textContent=`글자 인식 ${Math.round((m.progress||0)*100)}%`;else if(m.status)progress.textContent='인식 엔진 준비 중';}});
      const parsed=parseLunchText(result.data.text||'');
      state.lunch={...state.lunch,...parsed}; saveState(true);
      title.textContent='인식이 끝났어요'; progress.textContent='아래 결과를 꼭 확인하고 필요한 부분을 고쳐 주세요.';
      showToast('급식표 인식 완료');
    } catch (err) {
      console.error(err); title.textContent='자동 인식을 완료하지 못했어요'; progress.textContent='인터넷 연결을 확인한 뒤 다시 시도하거나 아래에 직접 입력해 주세요.';
    } finally { setTimeout(()=>status.classList.add('hidden'),5000); }
  }
  function parseLunchText(text) {
    const clean=text.replace(/\r/g,'').replace(/[|｜]/g,' ').replace(/[ \t]+/g,' ').trim();
    const out={};
    const dayDefs=[['mon','월'],['tue','화'],['wed','수'],['thu','목'],['fri','금']];
    const marker=/(?:월|화|수|목|금)(?:요?일)?/g;
    const matches=[...clean.matchAll(marker)];
    if(matches.length>=3){
      matches.forEach((m,i)=>{
        const day=dayDefs.find(x=>m[0].startsWith(x[1])); if(!day)return;
        const end=matches[i+1]?.index ?? clean.length;
        const content=clean.slice(m.index+m[0].length,end).replace(/^\s*[:\-]?\s*/,'').split('\n').filter(Boolean).slice(0,3).join(', ').trim();
        if(content.length>1) out[day[0]]=content.slice(0,120);
      });
    }
    if(Object.keys(out).length<3){
      const candidates=clean.split('\n').map(s=>s.trim()).filter(s=>s.length>=3 && !/식단|급식|원산지|알레르기|요일|열량|kcal/i.test(s));
      dayDefs.forEach((d,i)=>{if(!out[d[0]] && candidates[i])out[d[0]]=candidates[i].slice(0,120);});
    }
    return out;
  }

  function renderSettings() {
    const r=Number(state.settings.oldRatio);
    $('#ratio-slider').value=r; $('#setting-ratio-label').textContent=`${r} : ${100-r}`;
    $('#season-toggle').checked=!!state.settings.seasonal; $('#avoid-input').value=state.settings.avoid||''; $('#favorite-input').value=state.settings.favorite||'';
    $('#week-old-ratio').textContent=`${r}%`; $('#week-new-ratio').textContent=`${100-r}%`; $('#ratio-track-fill').style.width=`${r}%`;
  }
  function initSettings() {
    const modal=$('#settings-modal');
    const open=()=>{renderSettings();modal.classList.remove('hidden');}; const close=()=>modal.classList.add('hidden');
    $('#open-settings').addEventListener('click',open); $('#week-settings').addEventListener('click',open); $$('.close-modal').forEach(b=>b.addEventListener('click',close));
    modal.addEventListener('click',e=>{if(e.target===modal)close();});
    $('#ratio-slider').addEventListener('input',e=>{$('#setting-ratio-label').textContent=`${e.target.value} : ${100-e.target.value}`;});
    $('#ratio-slider').addEventListener('change',e=>{state.settings.oldRatio=Number(e.target.value);saveState(true);showToast('추천 비율을 저장했어요.');});
    $('#season-toggle').addEventListener('change',e=>{state.settings.seasonal=e.target.checked;saveState();});
    $('#avoid-input').addEventListener('change',e=>{state.settings.avoid=e.target.value.trim();saveState();});
    $('#favorite-input').addEventListener('change',e=>{state.settings.favorite=e.target.value.trim();saveState();});
    $('#export-data').addEventListener('click',exportData); $('#reset-data').addEventListener('click',resetData);
  }
  function exportData() {
    const blob=new Blob([JSON.stringify(state,null,2)],{type:'application/json'}); const a=document.createElement('a'); a.href=URL.createObjectURL(blob); a.download=`우리집-식단-백업-${new Date().toISOString().slice(0,10)}.json`;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000);showToast('백업 파일을 만들었어요.');
  }
  function resetData(){if(confirm('모든 입력과 저장 데이터를 초기화할까요? 이 작업은 되돌릴 수 없습니다.')){state=clone(DEFAULT_STATE);saveState(true);navigate('home');$('#settings-modal').classList.add('hidden');showToast('처음 상태로 초기화했어요.');}}

  function splitTerms(value){return String(value||'').split(',').map(x=>x.trim().toLowerCase()).filter(Boolean);}
  function menuAllowed(m){const avoid=splitTerms(state.settings.avoid);return !avoid.some(x=>m.name.toLowerCase().includes(x)||m.ingredients.some(i=>i.name.toLowerCase().includes(x)));}
  function scoreMenu(m,dayIndex){let score=Math.random()*5;if(state.settings.seasonal&&m.seasonal)score+=2;const fav=splitTerms(state.settings.favorite);if(fav.some(x=>m.name.includes(x)||m.ingredients.some(i=>i.name.includes(x))))score+=3;const lunch=state.lunch[DAYS[dayIndex].key]||'';if(isLunchConflict(m,lunch))score-=20;for(const f of state.fridge){if(m.ingredients.some(i=>sameName(i.name,f.name)))score+=daysUntil(f.expiry)>=0&&daysUntil(f.expiry)<=3?5:1;}return score;}
  function isLunchConflict(m,lunch){if(!lunch)return false;const l=lunch.replace(/\s/g,'').toLowerCase();const name=m.name.replace(/\s/g,'').toLowerCase();if(l.includes(name)||name.includes(l))return true;const core=m.ingredients.filter(i=>['소고기','돼지고기','닭고기','고등어','연어','새우','오징어','두부','계란'].some(x=>i.name.includes(x)));return core.some(i=>l.includes(i.name.replace(/\s/g,'').toLowerCase()));}
  function weightedPick(pool,dayIndex,used){const sorted=pool.filter(menuAllowed).map(m=>({m,score:scoreMenu(m,dayIndex)-(used.has(m.id)?4:0)})).sort((a,b)=>b.score-a.score);if(!sorted.length)return null;const top=sorted.slice(0,Math.min(4,sorted.length));return clone(top[Math.floor(Math.random()*top.length)].m);}
  function makePlanItem(candidate,origin,dayIndex){
    const userSides=state.sideDishes.filter(s=>s.actualHave);
    const chosen=[];
    const nonProtein=userSides.filter(s=>!hasProtein(s)); if(nonProtein.length)chosen.push(clone(nonProtein[dayIndex%nonProtein.length]));
    if(!hasProtein(candidate)){
      const proteinSide=userSides.find(hasProtein) || PROTEIN_SIDES[dayIndex%PROTEIN_SIDES.length];
      if(!chosen.some(s=>s.id===proteinSide.id))chosen.push(clone(proteinSide));
    } else {
      const optional=userSides.filter(hasProtein); if(optional.length&&chosen.length===0)chosen.push(clone(optional[dayIndex%optional.length]));
    }
    return {day:DAYS[dayIndex].key,menuId:candidate.id,name:candidate.name,protein:candidate.protein,time:candidate.time||30,ingredients:clone(candidate.ingredients||[]),origin,seasonal:!!candidate.seasonal,sides:chosen};
  }
  function generatePlan(){
    const basePool=state.baseMenus.filter(m=>m.isDefault!==false);
    const ratio=Number(state.settings.oldRatio);const oldCount=Math.round(7*ratio/100);
    if(oldCount>0&&!basePool.length){showToast('기본으로 사용할 우리집 메뉴를 하나 이상 켜 주세요.');navigate('house');return;}
    const originSlots=Array(oldCount).fill('base').concat(Array(7-oldCount).fill('new'));
    for(let i=originSlots.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[originSlots[i],originSlots[j]]=[originSlots[j],originSlots[i]];}
    const used=new Set();const plan=[];
    DAYS.forEach((d,i)=>{const origin=originSlots[i];let candidate=weightedPick(origin==='base'?basePool:NEW_MENUS,i,used);if(!candidate)candidate=weightedPick(origin==='base'?NEW_MENUS:basePool,i,used);if(candidate){used.add(candidate.id);plan.push(makePlanItem(candidate,origin,i));}});
    if(plan.length!==7){showToast('메뉴 후보가 부족해 식단을 만들지 못했어요.');return;}
    state.weekPlan=plan;state.shopping=[];saveState(true);navigate('week');showToast(`${oldCount}끼 우리집 + ${7-oldCount}끼 새 메뉴로 추천했어요.`);
  }
  function renderWeek(){
    renderSettings();const box=$('#week-plan');
    if(state.weekPlan.length!==7){box.innerHTML=empty('🍽️','아직 주간 식단이 없어요','급식표·냉장고·우리집 메뉴를 반영해 7일 식단을 만들어 보세요.');return;}
    box.innerHTML=state.weekPlan.map((p,i)=>{
      const pInfo=PROTEINS[p.protein]||PROTEINS.none;const proteinSide=p.sides?.find(hasProtein);const guaranteed=hasProtein(p)||proteinSide;
      return `<article class="plan-card"><div class="plan-top"><div class="day-badge">${DAYS[i].short}</div><div class="plan-main"><h3>${esc(p.name)}</h3><div class="tag-row"><span class="tag ${p.origin==='new'?'new':''}">${p.origin==='new'?'NEW 새로운 메뉴':'⭐ 우리집 메뉴'}</span><span class="tag protein">${pInfo[1]} ${guaranteed?proteinName(hasProtein(p)?p.protein:proteinSide.protein):'확인 필요'}</span><span class="tag">⏱ ${p.time}분</span>${p.seasonal?'<span class="tag">🌿 제철</span>':''}</div></div></div><div class="plan-side"><strong>곁들임</strong> · ${(p.sides&&p.sides.length)?p.sides.map(s=>esc(s.name)).join(' · '):'밥 · 기본 반찬'}${!hasProtein(p)&&proteinSide?`<br><span class="tag warning">메인 단백질 보완 → ${esc(proteinSide.name)}</span>`:''}</div><div class="plan-actions"><button data-swap-day="${i}">↻ 이 날만 교체</button>${p.origin==='new'?`<button class="add-base" data-add-base="${i}">＋ 기본 메뉴에 추가</button>`:''}</div></article>`;
    }).join('');
    $$('[data-swap-day]').forEach(b=>b.addEventListener('click',()=>swapDay(Number(b.dataset.swapDay))));
    $$('[data-add-base]').forEach(b=>b.addEventListener('click',()=>addPlanToBase(Number(b.dataset.addBase))));
  }
  function swapDay(index){const current=state.weekPlan[index];const pool=current.origin==='base'?state.baseMenus.filter(m=>m.isDefault!==false):NEW_MENUS;const used=new Set(state.weekPlan.map(p=>p.menuId));const alternatives=pool.filter(m=>m.id!==current.menuId&&menuAllowed(m)).sort((a,b)=>scoreMenu(b,index)-scoreMenu(a,index));const next=alternatives.find(m=>!used.has(m.id))||alternatives[0];if(!next){showToast('교체할 다른 메뉴가 없어요.');return;}state.weekPlan[index]=makePlanItem(clone(next),current.origin,index);state.shopping=[];saveState(true);showToast(`${DAYS[index].full} 메뉴를 교체했어요.`);}
  function addPlanToBase(index){const p=state.weekPlan[index];if(state.baseMenus.some(m=>m.name.trim()===p.name.trim())){showToast('이미 우리집 메뉴에 있어요.');return;}state.baseMenus.push({id:uid('m'),name:p.name,protein:p.protein,time:p.time,ingredients:clone(p.ingredients),seasonal:p.seasonal,isDefault:true});saveState(true);showToast('우리집 기본 메뉴에 추가했어요.');}

  function daysUntil(date){if(!date)return 9999;const now=new Date();now.setHours(0,0,0,0);const target=new Date(date+'T00:00:00');return Math.round((target-now)/86400000);}
  function renderFridge(){
    const cats=['전체',...new Set(state.fridge.map(f=>f.category))];if(!cats.includes(fridgeFilter))fridgeFilter='전체';
    $('#fridge-filters').innerHTML=cats.map(c=>`<button class="${c===fridgeFilter?'active':''}" data-filter="${esc(c)}">${esc(c)}</button>`).join('');
    $$('[data-filter]').forEach(b=>b.addEventListener('click',()=>{fridgeFilter=b.dataset.filter;renderFridge();}));
    const items=state.fridge.filter(f=>fridgeFilter==='전체'||f.category===fridgeFilter).sort((a,b)=>daysUntil(a.expiry)-daysUntil(b.expiry));
    $('#fridge-count').textContent=`${state.fridge.length}개`;
    $('#fridge-list').innerHTML=items.length?items.map(f=>{const left=daysUntil(f.expiry);const expiry=!f.expiry?'소비기한 미입력':left<0?`${Math.abs(left)}일 지남`:left===0?'오늘까지':left<=3?`${left}일 남음`:f.expiry;return `<div class="item-card"><div class="item-icon">${CATEGORY_ICONS[f.category]||'📦'}</div><div class="item-copy"><h3>${esc(f.name)} · ${formatQty(f.qty)}${esc(f.unit)}</h3><p class="${left<=3?'expiry-soon':''}">${esc(f.category)} · ${expiry}</p></div><div class="item-tools"><button class="mini-btn" data-edit-fridge="${f.id}" aria-label="수정">✎</button><button class="mini-btn" data-delete-fridge="${f.id}" aria-label="삭제">✕</button></div></div>`;}).join(''):empty('🥬','등록된 재료가 없어요','집에 있는 주요 재료를 추가하면 식단과 장보기에 반영됩니다.');
    $$('[data-edit-fridge]').forEach(b=>b.addEventListener('click',()=>editFridge(b.dataset.editFridge)));$$('[data-delete-fridge]').forEach(b=>b.addEventListener('click',()=>deleteFridge(b.dataset.deleteFridge)));
  }
  function initFridge(){
    $('#fridge-form').addEventListener('submit',e=>{e.preventDefault();const id=$('#fridge-edit-id').value;const item={id:id||uid('f'),name:$('#fridge-name').value.trim(),category:$('#fridge-category').value,qty:Number($('#fridge-qty').value)||0,unit:$('#fridge-unit').value,expiry:$('#fridge-expiry').value};if(id){state.fridge=state.fridge.map(f=>f.id===id?item:f);}else state.fridge.push(item);resetFridgeForm();saveState(true);showToast(id?'재료를 수정했어요.':'냉장고에 추가했어요.');});
    $('#fridge-cancel').addEventListener('click',resetFridgeForm);
  }
  function editFridge(id){const f=state.fridge.find(x=>x.id===id);if(!f)return;$('#fridge-edit-id').value=f.id;$('#fridge-name').value=f.name;$('#fridge-category').value=f.category;$('#fridge-qty').value=f.qty;$('#fridge-unit').value=f.unit;$('#fridge-expiry').value=f.expiry||'';$('#fridge-submit').textContent='수정 저장';$('#fridge-cancel').classList.remove('hidden');$('#fridge-name').focus();}
  function resetFridgeForm(){$('#fridge-form').reset();$('#fridge-edit-id').value='';$('#fridge-qty').value=1;$('#fridge-submit').textContent='+ 냉장고에 추가';$('#fridge-cancel').classList.add('hidden');}
  function deleteFridge(id){const f=state.fridge.find(x=>x.id===id);if(f&&confirm(`${f.name}을(를) 냉장고에서 삭제할까요?`)){state.fridge=state.fridge.filter(x=>x.id!==id);saveState(true);}}

  function renderHouse(){
    $('#menu-list').innerHTML=state.baseMenus.length?state.baseMenus.map(m=>`<div class="item-card"><div class="item-icon">${(PROTEINS[m.protein]||PROTEINS.none)[1]}</div><div class="item-copy"><h3>${esc(m.name)}</h3><p>${proteinName(m.protein)} · ${m.time||30}분 · 재료 ${(m.ingredients||[]).length}개</p></div><button class="toggle ${m.isDefault!==false?'on':''}" data-toggle-menu="${m.id}" aria-label="기본 메뉴 사용"><i></i></button><div class="item-tools"><button class="mini-btn" data-edit-menu="${m.id}">✎</button><button class="mini-btn" data-delete-menu="${m.id}">✕</button></div></div>`).join(''):empty('⭐','기본 메뉴가 없어요','가족이 자주 먹는 메뉴를 직접 등록해 주세요.');
    $('#side-list').innerHTML=state.sideDishes.length?state.sideDishes.map(s=>`<div class="item-card"><div class="item-icon">${(PROTEINS[s.protein]||PROTEINS.none)[1]}</div><div class="item-copy"><h3>${esc(s.name)}</h3><p>${proteinName(s.protein)} · 현재 ${s.actualHave?'보유 중':'없음'}</p></div><button class="toggle ${s.actualHave?'on':''}" data-toggle-side="${s.id}" aria-label="보유 여부"><i></i></button><div class="item-tools"><button class="mini-btn" data-edit-side="${s.id}">✎</button><button class="mini-btn" data-delete-side="${s.id}">✕</button></div></div>`).join(''):empty('🥗','상시 반찬이 없어요','김치·김·멸치볶음처럼 집에 자주 있는 반찬을 등록해 주세요.');
    $$('[data-toggle-menu]').forEach(b=>b.addEventListener('click',()=>{const m=state.baseMenus.find(x=>x.id===b.dataset.toggleMenu);m.isDefault=!m.isDefault;saveState(true);}));
    $$('[data-edit-menu]').forEach(b=>b.addEventListener('click',()=>editMenu(b.dataset.editMenu)));$$('[data-delete-menu]').forEach(b=>b.addEventListener('click',()=>deleteMenu(b.dataset.deleteMenu)));
    $$('[data-toggle-side]').forEach(b=>b.addEventListener('click',()=>{const s=state.sideDishes.find(x=>x.id===b.dataset.toggleSide);s.actualHave=!s.actualHave;saveState(true);}));
    $$('[data-edit-side]').forEach(b=>b.addEventListener('click',()=>editSide(b.dataset.editSide)));$$('[data-delete-side]').forEach(b=>b.addEventListener('click',()=>deleteSide(b.dataset.deleteSide)));
  }
  function initHouse(){
    $$('[data-house-tab]').forEach(b=>b.addEventListener('click',()=>{$$('[data-house-tab]').forEach(x=>x.classList.toggle('active',x===b));$$('.house-panel').forEach(p=>p.classList.toggle('active',p.id===`house-${b.dataset.houseTab}`));}));
    $('#menu-form').addEventListener('submit',e=>{e.preventDefault();const id=$('#menu-edit-id').value;const item={id:id||uid('m'),name:$('#menu-name').value.trim(),protein:$('#menu-protein').value,time:Number($('#menu-time').value),ingredients:parseIngredients($('#menu-ingredients').value),seasonal:false,isDefault:$('#menu-default').checked};if(id)state.baseMenus=state.baseMenus.map(m=>m.id===id?item:m);else state.baseMenus.push(item);resetMenuForm();saveState(true);showToast(id?'메뉴를 수정했어요.':'우리집 메뉴를 등록했어요.');});
    $('#menu-cancel').addEventListener('click',resetMenuForm);
    $('#side-form').addEventListener('submit',e=>{e.preventDefault();const id=$('#side-edit-id').value;const item={id:id||uid('s'),name:$('#side-name').value.trim(),protein:$('#side-protein').value,ingredients:parseIngredients($('#side-ingredients').value),actualHave:$('#side-have').value==='true'};if(id)state.sideDishes=state.sideDishes.map(s=>s.id===id?item:s);else state.sideDishes.push(item);resetSideForm();saveState(true);showToast(id?'반찬을 수정했어요.':'상시 반찬을 등록했어요.');});
    $('#side-cancel').addEventListener('click',resetSideForm);
  }
  function parseIngredients(text){return String(text||'').split(',').map(x=>x.trim()).filter(Boolean).map(part=>{const m=part.match(/^(.*?)(?:\s+)?(\d+(?:\.\d+)?)\s*(g|kg|ml|L|개|팩|봉|모|마리|통|큰술|컵|병|조각)?$/i);return m?{name:m[1].trim(),qty:Number(m[2]),unit:m[3]||'개'}:{name:part,qty:1,unit:'개'};});}
  function ingredientsText(items){return (items||[]).map(i=>`${i.name} ${formatQty(i.qty)}${i.unit}`).join(', ');}
  function editMenu(id){const m=state.baseMenus.find(x=>x.id===id);if(!m)return;$('#menu-edit-id').value=m.id;$('#menu-name').value=m.name;$('#menu-protein').value=m.protein;$('#menu-time').value=m.time||30;$('#menu-ingredients').value=ingredientsText(m.ingredients);$('#menu-default').checked=m.isDefault!==false;$('#menu-submit').textContent='수정 저장';$('#menu-cancel').classList.remove('hidden');$('#menu-name').focus();}
  function resetMenuForm(){$('#menu-form').reset();$('#menu-edit-id').value='';$('#menu-default').checked=true;$('#menu-submit').textContent='+ 메뉴 등록';$('#menu-cancel').classList.add('hidden');}
  function deleteMenu(id){const m=state.baseMenus.find(x=>x.id===id);if(m&&confirm(`${m.name} 메뉴를 삭제할까요?`)){state.baseMenus=state.baseMenus.filter(x=>x.id!==id);saveState(true);}}
  function editSide(id){const s=state.sideDishes.find(x=>x.id===id);if(!s)return;$('#side-edit-id').value=s.id;$('#side-name').value=s.name;$('#side-protein').value=s.protein;$('#side-have').value=String(s.actualHave);$('#side-ingredients').value=ingredientsText(s.ingredients);$('#side-submit').textContent='수정 저장';$('#side-cancel').classList.remove('hidden');$('#side-name').focus();}
  function resetSideForm(){$('#side-form').reset();$('#side-edit-id').value='';$('#side-submit').textContent='+ 상시 반찬 등록';$('#side-cancel').classList.add('hidden');}
  function deleteSide(id){const s=state.sideDishes.find(x=>x.id===id);if(s&&confirm(`${s.name} 반찬을 삭제할까요?`)){state.sideDishes=state.sideDishes.filter(x=>x.id!==id);saveState(true);}}

  function initShopping(){
    $('#start-shopping').addEventListener('click',openStockCheck);$$('.close-stock').forEach(b=>b.addEventListener('click',()=>$('#stock-modal').classList.add('hidden')));$('#stock-modal').addEventListener('click',e=>{if(e.target.id==='stock-modal')e.target.classList.add('hidden');});$('#confirm-stock').addEventListener('click',confirmStockAndBuild);$('#share-shopping').addEventListener('click',shareShopping);$('#clear-checked').addEventListener('click',()=>{state.shopping=state.shopping.filter(x=>!x.done);saveState(true);});
  }
  function openStockCheck(){if(state.weekPlan.length!==7){showToast('7일 식단을 먼저 만들어 주세요.');navigate('week');return;}const list=$('#stock-check-list');list.innerHTML=state.sideDishes.length?state.sideDishes.map(s=>`<div class="stock-row"><input id="stock-${s.id}" data-stock-id="${s.id}" type="checkbox" ${s.actualHave?'checked':''}><label for="stock-${s.id}"><strong>${esc(s.name)}</strong><small>${hasProtein(s)?proteinName(s.protein)+' 단백질 반찬 · ':''}체크하면 현재 집에 있음</small></label></div>`).join(''):empty('🥗','등록된 상시 반찬이 없어요','바로 장보기 목록을 만들 수 있습니다.');$('#stock-modal').classList.remove('hidden');}
  function confirmStockAndBuild(){$$('[data-stock-id]').forEach(input=>{const s=state.sideDishes.find(x=>x.id===input.dataset.stockId);if(s)s.actualHave=input.checked;});buildShopping();$('#stock-modal').classList.add('hidden');saveState(true);showToast('장보기 목록을 만들었어요.');}
  function sameName(a,b){const normalize=s=>String(s).toLowerCase().replace(/\s/g,'').replace(/(국산|냉동|생|다진)/g,'');const x=normalize(a),y=normalize(b);return x===y||x.includes(y)||y.includes(x);}
  function buildShopping(){
    const need=[];
    state.weekPlan.forEach(p=>{(p.ingredients||[]).forEach(i=>need.push({...i,source:p.name}));(p.sides||[]).forEach(s=>{const live=state.sideDishes.find(x=>x.id===s.id);const have=live?live.actualHave:false;if(!have)(s.ingredients||[]).forEach(i=>need.push({...i,source:s.name}));});});
    const grouped=[];
    need.forEach(i=>{let row=grouped.find(g=>sameName(g.name,i.name)&&g.unit===i.unit);if(row){row.qty+=Number(i.qty)||1;if(!row.sources.includes(i.source))row.sources.push(i.source);}else grouped.push({name:i.name,qty:Number(i.qty)||1,unit:i.unit||'개',sources:[i.source]});});
    grouped.forEach(g=>{const stocks=state.fridge.filter(f=>sameName(f.name,g.name)&&f.unit===g.unit);g.have=stocks.reduce((sum,f)=>sum+Number(f.qty||0),0);g.buy=Math.max(0,g.qty-g.have);});
    const oldDone=new Map(state.shopping.map(x=>[`${x.name}|${x.unit}`,x.done]));
    state.shopping=grouped.filter(g=>g.buy>0).map(g=>({id:uid('shop'),name:g.name,qty:Math.round(g.buy*10)/10,unit:g.unit,sources:g.sources,done:!!oldDone.get(`${g.name}|${g.unit}`)}));
  }
  function renderShopping(){const list=$('#shopping-list');const left=state.shopping.filter(x=>!x.done);$('#shopping-summary').textContent=state.shopping.length?`총 ${state.shopping.length}개 · 남은 품목 ${left.length}개`:(state.weekPlan.length===7?'보유 여부를 확인해 목록을 만드세요.':'식단을 먼저 만들어 주세요.');list.innerHTML=state.shopping.length?state.shopping.map(x=>`<div class="shop-item ${x.done?'done':''}"><input id="shop-${x.id}" data-shop="${x.id}" type="checkbox" ${x.done?'checked':''}><label for="shop-${x.id}"><strong>${esc(x.name)} · ${formatQty(x.qty)}${esc(x.unit)}</strong><small>${esc(x.sources.slice(0,3).join(', '))}${x.sources.length>3?` 외 ${x.sources.length-3}`:''}</small></label></div>`).join(''):empty('🧺','장보기 목록이 비어 있어요','주간 식단을 만든 뒤 상시 반찬 보유 여부를 확인해 주세요.');$$('[data-shop]').forEach(input=>input.addEventListener('change',()=>{const item=state.shopping.find(x=>x.id===input.dataset.shop);item.done=input.checked;saveState();renderShopping();}));}
  async function shareShopping(){if(!state.shopping.length){showToast('공유할 장보기 목록이 없어요.');return;}const text=['🧺 우리집 장보기 목록',...state.shopping.filter(x=>!x.done).map(x=>`□ ${x.name} ${formatQty(x.qty)}${x.unit}`)].join('\n');try{if(navigator.share)await navigator.share({title:'우리집 장보기 목록',text});else{await navigator.clipboard.writeText(text);showToast('장보기 목록을 복사했어요.');}}catch(err){if(err.name!=='AbortError')showToast('공유하지 못했어요. 다시 시도해 주세요.');}}

  function empty(icon,title,desc){return `<div class="empty-state"><span>${icon}</span><strong>${title}</strong><p>${desc}</p></div>`;}
  function initActions(){
    $('#home-generate').addEventListener('click',generatePlan);$('#generate-plan').addEventListener('click',generatePlan);
  }
  function registerServiceWorker(){if('serviceWorker'in navigator&&location.protocol!=='file:')navigator.serviceWorker.register('./sw.js').catch(err=>console.warn('서비스 워커 등록 실패',err));}

  function init(){initNavigation();initImageInputs();initSettings();initFridge();initHouse();initShopping();initActions();renderAll();registerServiceWorker();}
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init);else init();
})();
