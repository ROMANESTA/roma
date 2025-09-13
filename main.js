import { initDiscord } from './sdk.js';
import { GAME_NAME } from './env.js';
import { ensureRealtime, joinRoom, sendState, sendAnswer } from './realtime.js';

document.getElementById('gameTitle').textContent = GAME_NAME;
document.getElementById('titleTag').textContent = GAME_NAME;

const nameInput = document.getElementById('playerName');
const createRoomBtn = document.getElementById('createRoomBtn');
const joinRoomBtn = document.getElementById('joinRoomBtn');
const joinCodeInput = document.getElementById('joinCode');
const offlineModeBtn = document.getElementById('offlineModeBtn');
const roomCodeLabel = document.getElementById('roomCodeLabel');

const startQuizBtn = document.getElementById('startQuizBtn');
const nextQBtn = document.getElementById('nextQBtn');
const pushQBtn = document.getElementById('pushQBtn');
const revealBtn = document.getElementById('revealBtn');
const timerInput = document.getElementById('timerSeconds');
const questionInput = document.getElementById('questionInput');
const opts = { A: document.getElementById('optA'), B: document.getElementById('optB'), C: document.getElementById('optC'), D: document.getElementById('optD') };
const correctSelect = document.getElementById('correctSelect');
const bankSelect = document.getElementById('bankSelect');
const loadFromBankBtn = document.getElementById('loadFromBankBtn');

const qText = document.getElementById('qText');
const btns = { A: document.getElementById('btnA'), B: document.getElementById('btnB'), C: document.getElementById('btnC'), D: document.getElementById('btnD') };
const timerEl = document.getElementById('timer');
const statusMsg = document.getElementById('statusMsg');

const scoresBody = document.querySelector('#scores tbody');

let role = 'offline'; // 'host' | 'player' | 'offline'
let room = null;
let timer = null;
let timeLeft = 0;
let currentQuestion = null;
let answeredPlayers = new Map(); // name -> answer
let scores = new Map();

function renderScores(){
  const rows = Array.from(scores.entries()).sort((a,b)=> b[1]-a[1]);
  scoresBody.innerHTML = '';
  rows.forEach(([name, pts], i)=>{
    const tr = document.createElement('tr');
    tr.innerHTML = `<td>${i+1}</td><td>${name}</td><td>${pts}</td>`;
    scoresBody.appendChild(tr);
  });
}

function setQuestion(q){
  currentQuestion = q;
  qText.textContent = q.q || '—';
  btns.A.textContent = 'أ) ' + (q.A || '—');
  btns.B.textContent = 'ب) ' + (q.B || '—');
  btns.C.textContent = 'ج) ' + (q.C || '—');
  btns.D.textContent = 'د) ' + (q.D || '—');
  statusMsg.textContent = 'اختر إجابتك قبل انتهاء الوقت.';
  Object.values(btns).forEach(b=> b.classList.remove('selected'));
}

function startTimer(sec){
  clearInterval(timer); timeLeft = sec; timerEl.textContent = '⏳ ' + String(timeLeft).padStart(2,'0');
  timer = setInterval(()=>{
    timeLeft--; timerEl.textContent = '⏳ ' + String(Math.max(0,timeLeft)).padStart(2,'0');
    if (timeLeft <= 0){ clearInterval(timer); if (role==='host') revealAnswer(); }
  }, 1000);
}

function revealAnswer(){
  if (!currentQuestion) return;
  // tally answers
  const correct = currentQuestion.correct;
  let awarded = [];
  if (role === 'host'){
    // add points: +1 for each correct
    answeredPlayers.forEach((ans, name)=>{
      if (ans === correct){
        scores.set(name, (scores.get(name)||0)+1);
        awarded.push(name);
      }
    });
    renderScores();
    sendState({ type:'REVEAL', correct, awarded, scores: Object.fromEntries(scores) });
    statusMsg.textContent = 'الإجابة الصحيحة: ' + correct + (awarded.length? (' — مبروك: ' + awarded.join(', ')) : '');
  }
}

async function loadBank(){
  try{
    const res = await fetch('questions.json');
    const data = await res.json();
    bankSelect.innerHTML = '';
    data.questions.forEach((q,i)=>{
      const opt = document.createElement('option');
      opt.value = i; opt.textContent = (i+1) + ') ' + q.q.slice(0,60);
      bankSelect.appendChild(opt);
    });
    return data.questions;
  } catch(e){
    console.warn('no questions bank', e);
    return [];
  }
}

let bank = [];
loadBank().then(b=> bank = b);

loadFromBankBtn.addEventListener('click', ()=>{
  const i = parseInt(bankSelect.value || '0');
  const q = bank[i] || {};
  questionInput.value = q.q || '';
  opts.A.value = q.A || ''; opts.B.value = q.B || ''; opts.C.value = q.C || ''; opts.D.value = q.D || '';
  correctSelect.value = q.correct || 'A';
});

Object.values(btns).forEach(b=>{
  b.addEventListener('click', ()=>{
    Object.values(btns).forEach(x=> x.classList.remove('selected'));
    b.classList.add('selected');
    const k = b.dataset.k;
    if (role==='player' && room){
      const name = (nameInput.value || 'Player').slice(0,16);
      sendAnswer({ name, answer:k });
    }
  });
});

pushQBtn.addEventListener('click', ()=>{
  const q = {
    q: questionInput.value.trim(),
    A: opts.A.value.trim(),
    B: opts.B.value.trim(),
    C: opts.C.value.trim(),
    D: opts.D.value.trim(),
    correct: (correctSelect.value || 'A')
  };
  setQuestion(q);
  answeredPlayers = new Map();
  startTimer(parseInt(timerInput.value||'20'));
  if (room) sendState({ type:'QUESTION', q, seconds: parseInt(timerInput.value||'20') });
});

revealBtn.addEventListener('click', ()=> revealAnswer());

startQuizBtn.addEventListener('click', ()=>{
  scores.clear(); renderScores();
  statusMsg.textContent = 'بدأت الجولة!';
});

nextQBtn.addEventListener('click', ()=>{
  // load random from bank
  if (bank.length){
    const r = Math.floor(Math.random()*bank.length);
    const q = bank[r];
    questionInput.value = q.q || '';
    opts.A.value = q.A || ''; opts.B.value = q.B || ''; opts.C.value = q.C || ''; opts.D.value = q.D || '';
    correctSelect.value = q.correct || 'A';
  }
});

offlineModeBtn.addEventListener('click', ()=>{
  role = 'offline';
  document.querySelector('.host').style.display = 'block';
  statusMsg.textContent = 'وضع الشاشة المشتركة: المضيف فقط يتحكّم والآخرون يشاهدون.';
});

createRoomBtn.addEventListener('click', async ()=>{
  const ok = await ensureRealtime();
  if (!ok){ alert('فعّل Supabase في env.js لتشغيل وضع الأونلاين'); return; }
  const code = Math.random().toString(36).slice(2,8).toUpperCase();
  room = await joinRoom(code, (payload)=>{
    if (payload.type==='QUESTION'){ setQuestion(payload.q); startTimer(payload.seconds||20); }
    if (payload.type==='REVEAL'){ statusMsg.textContent = 'الإجابة الصحيحة: ' + payload.correct; }
  }, (payload)=>{
    // receive answers from players
    answeredPlayers.set(payload.name, payload.answer);
  }, (presence)=>{{}});
  role = 'host';
  document.querySelector('.host').style.display = 'block';
  roomCodeLabel.textContent = code;
});

joinRoomBtn.addEventListener('click', async ()=>{
  const ok = await ensureRealtime();
  if (!ok){ alert('فعّل Supabase في env.js لتشغيل وضع الأونلاين'); return; }
  const code = (joinCodeInput.value || '').trim().toUpperCase();
  if (!code) return;
  room = await joinRoom(code, (payload)=>{
    if (payload.type==='QUESTION'){ setQuestion(payload.q); startTimer(payload.seconds||20); }
    if (payload.type==='REVEAL'){ statusMsg.textContent = 'الإجابة الصحيحة: ' + payload.correct; }
  }, null, null);
  role = 'player';
  document.querySelector('.host').style.display = 'none';
  roomCodeLabel.textContent = code;
});

initDiscord();
