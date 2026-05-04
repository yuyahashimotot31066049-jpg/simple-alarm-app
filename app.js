const clockEl    = document.getElementById('clock');
const timeInput   = document.getElementById('timeInput');
const labelInput  = document.getElementById('labelInput');
const addBtn      = document.getElementById('addBtn');
const alarmList   = document.getElementById('alarmList');
const modal       = document.getElementById('modal');
const modalTime   = document.getElementById('modalTime');
const modalLabel  = document.getElementById('modalLabel');
const dismissBtn  = document.getElementById('dismissBtn');

let alarms = JSON.parse(localStorage.getItem('alarms') || '[]');
let ringing = null;
let audioCtx = null;
let gainNode = null;

function pad(n) {
  return String(n).padStart(2, '0');
}

function now() {
  const d = new Date();
  return `${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

function nowSec() {
  const d = new Date();
  return `${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
}

function saveAlarms() {
  localStorage.setItem('alarms', JSON.stringify(alarms));
}

function renderAlarms() {
  alarmList.innerHTML = '';
  if (alarms.length === 0) {
    alarmList.innerHTML = '<li class="empty-message">アラームがありません</li>';
    return;
  }
  alarms.forEach((alarm, i) => {
    const li = document.createElement('li');
    li.className = `alarm-item ${alarm.enabled ? 'active' : 'inactive'}`;

    li.innerHTML = `
      <div class="alarm-info">
        <span class="alarm-time">${alarm.time}</span>
        <span class="alarm-label">${alarm.label || ''}</span>
      </div>
      <div class="alarm-controls">
        <label class="toggle">
          <input type="checkbox" ${alarm.enabled ? 'checked' : ''} data-i="${i}">
          <span class="toggle-slider"></span>
        </label>
        <button class="delete-btn" data-i="${i}" title="削除">✕</button>
      </div>
    `;
    alarmList.appendChild(li);
  });

  alarmList.querySelectorAll('.toggle input').forEach(cb => {
    cb.addEventListener('change', e => {
      const i = +e.target.dataset.i;
      alarms[i].enabled = e.target.checked;
      alarms[i].fired = false;
      saveAlarms();
      renderAlarms();
    });
  });

  alarmList.querySelectorAll('.delete-btn').forEach(btn => {
    btn.addEventListener('click', e => {
      const i = +e.target.dataset.i;
      alarms.splice(i, 1);
      saveAlarms();
      renderAlarms();
    });
  });
}

function startBeep() {
  audioCtx = new (window.AudioContext || window.webkitAudioContext)();
  gainNode = audioCtx.createGain();
  gainNode.gain.value = 0.4;
  gainNode.connect(audioCtx.destination);

  function beep() {
    if (!audioCtx) return;
    const osc = audioCtx.createOscillator();
    osc.type = 'sine';
    osc.frequency.value = 880;
    osc.connect(gainNode);
    osc.start();
    osc.stop(audioCtx.currentTime + 0.15);
    setTimeout(() => {
      if (audioCtx) beep();
    }, 600);
  }
  beep();
}

function stopBeep() {
  if (audioCtx) {
    audioCtx.close();
    audioCtx = null;
    gainNode = null;
  }
}

function showModal(alarm) {
  modalTime.textContent = alarm.time;
  modalLabel.textContent = alarm.label || '';
  modal.classList.remove('hidden');
  startBeep();
  ringing = alarm;
}

dismissBtn.addEventListener('click', () => {
  modal.classList.add('hidden');
  stopBeep();
  if (ringing) {
    ringing.fired = true;
    saveAlarms();
  }
  ringing = null;
});

addBtn.addEventListener('click', () => {
  const t = timeInput.value;
  if (!t) return;
  alarms.push({ time: t, label: labelInput.value.trim(), enabled: true, fired: false });
  alarms.sort((a, b) => a.time.localeCompare(b.time));
  saveAlarms();
  renderAlarms();
  labelInput.value = '';
});

timeInput.addEventListener('keydown', e => { if (e.key === 'Enter') addBtn.click(); });
labelInput.addEventListener('keydown', e => { if (e.key === 'Enter') addBtn.click(); });

function tick() {
  clockEl.textContent = nowSec();
  const current = now();
  alarms.forEach(alarm => {
    if (alarm.enabled && !alarm.fired && alarm.time === current && !ringing) {
      showModal(alarm);
    }
    if (alarm.fired && alarm.time !== current) {
      alarm.fired = false;
    }
  });
}

setInterval(tick, 1000);
tick();
renderAlarms();
