/* ---- State ---- */
const state = {
  current: '0', previous: '', operator: null,
  operatorKey: null, justEvaled: false, expression: ''
};

/* ---- DOM ---- */
const resultEl     = document.getElementById('result');
const expressionEl = document.getElementById('expression');
const themeToggle  = document.getElementById('themeToggle');

/* ---- Helpers ---- */
function fmt(val) {
  if (val === 'Error') return val;
  const n = parseFloat(val);
  if (isNaN(n)) return val;
  if ((Math.abs(n) < 1e13 && Math.abs(n) >= 1e-7) || n === 0)
    return parseFloat(n.toPrecision(10)).toString();
  return n.toExponential(4);
}

function updateDisplay() {
  resultEl.className = 'result';
  const len = state.current.length;
  if      (len > 12) resultEl.classList.add('xsmall');
  else if (len > 8)  resultEl.classList.add('small');
  resultEl.textContent     = fmt(state.current);
  expressionEl.textContent = state.expression;
}

function pop() {
  resultEl.classList.remove('pop');
  void resultEl.offsetWidth;
  resultEl.classList.add('pop');
}

function setError() {
  Object.assign(state, { current:'Error', expression:'', operator:null, operatorKey:null, previous:'' });
  resultEl.classList.add('error');
  updateDisplay();
}

/* ---- Core ---- */
function inputDigit(d) {
  if (state.current === 'Error') { state.current = d; state.justEvaled = false; updateDisplay(); return; }
  if (state.justEvaled) { state.current = d; state.justEvaled = false; }
  else if (state.current === '0') state.current = d;
  else if (state.current.length < 15) state.current += d;
  updateDisplay();
}

function inputDecimal() {
  if (state.current === 'Error') { state.current = '0.'; updateDisplay(); return; }
  if (state.justEvaled) { state.current = '0.'; state.justEvaled = false; updateDisplay(); return; }
  if (!state.current.includes('.')) state.current += '.';
  updateDisplay();
}

function toggleSign() {
  if (state.current === 'Error' || state.current === '0') return;
  state.current = state.current.startsWith('-') ? state.current.slice(1) : '-' + state.current;
  updateDisplay();
}

function percent() {
  if (state.current === 'Error') return;
  state.current = (parseFloat(state.current) / 100).toString();
  updateDisplay();
}

function clearAll() {
  Object.assign(state, { current:'0', previous:'', operator:null, operatorKey:null, justEvaled:false, expression:'' });
  document.querySelectorAll('.btn-op').forEach(b => b.classList.remove('active'));
  updateDisplay();
}

function calc(a, k, b) {
  a = parseFloat(a); b = parseFloat(b);
  if (k === '+') return a + b;
  if (k === '-') return a - b;
  if (k === '*') return a * b;
  if (k === '/') { if (b === 0) return null; return a / b; }
  return b;
}

function chooseOp(sym, key) {
  if (state.current === 'Error') return;
  if (state.operator && !state.justEvaled) {
    const r = calc(state.previous, state.operatorKey, state.current);
    if (r === null) { setError(); return; }
    state.current = parseFloat(r.toPrecision(12)).toString();
    pop();
  }
  state.previous = state.current; state.operator = sym; state.operatorKey = key;
  state.expression = fmt(state.previous) + ' ' + sym;
  document.querySelectorAll('.btn-op').forEach(b => b.classList.toggle('active', b.dataset.value === sym));
  updateDisplay(); state.justEvaled = true;
}

function equals() {
  if (!state.operator || state.current === 'Error') return;
  const expr = fmt(state.previous) + ' ' + state.operator + ' ' + fmt(state.current);
  const r = calc(state.previous, state.operatorKey, state.current);
  if (r === null) { setError(); return; }
  const rs = parseFloat(r.toPrecision(12)).toString();
  Object.assign(state, { expression: expr + ' =', previous: rs, current: rs, operator: null, operatorKey: null, justEvaled: true });
  document.querySelectorAll('.btn-op').forEach(b => b.classList.remove('active'));
  pop(); updateDisplay();
}

const OP_MAP = { '+': ['+','+'], '\u2212': ['\u2212','-'], '\u00d7': ['\u00d7','*'], '\u00f7': ['\u00f7','/'] };

/* ---- Ripple ---- */
function ripple(btn, e) {
  const rc = btn.getBoundingClientRect(), sz = Math.max(rc.width, rc.height);
  const el = document.createElement('span');
  el.className = 'ripple';
  el.style.cssText = 'width:' + sz + 'px;height:' + sz + 'px;left:' + (e.clientX - rc.left - sz/2) + 'px;top:' + (e.clientY - rc.top - sz/2) + 'px';
  btn.appendChild(el);
  el.addEventListener('animationend', () => el.remove());
}

/* ---- Click ---- */
document.querySelector('.keypad').addEventListener('click', e => {
  const btn = e.target.closest('.btn'); if (!btn) return;
  ripple(btn, e);
  const act = btn.dataset.action, val = btn.dataset.value;
  if (act === 'digit')       inputDigit(val);
  else if (act === 'decimal')     inputDecimal();
  else if (act === 'clear')       clearAll();
  else if (act === 'toggle-sign') toggleSign();
  else if (act === 'percent')     percent();
  else if (act === 'operator')    { const m = OP_MAP[val]; if (m) chooseOp(m[0], m[1]); }
  else if (act === 'equals')      equals();
});

/* ---- Keyboard ---- */
document.addEventListener('keydown', e => {
  if (e.key >= '0' && e.key <= '9') inputDigit(e.key);
  else if (e.key === '.')      inputDecimal();
  else if (e.key === '+')      chooseOp('+', '+');
  else if (e.key === '-')      chooseOp('\u2212', '-');
  else if (e.key === '*')      chooseOp('\u00d7', '*');
  else if (e.key === '/') { e.preventDefault(); chooseOp('\u00f7', '/'); }
  else if (e.key === 'Enter' || e.key === '=') equals();
  else if (e.key === 'Escape' || e.key.toLowerCase() === 'c') clearAll();
  else if (e.key === '%') percent();
  else if (e.key === 'Backspace') {
    if (state.current.length > 1 && state.current !== 'Error') state.current = state.current.slice(0,-1);
    else state.current = '0';
    updateDisplay();
  }
});

/* ---- Theme ---- */
themeToggle.addEventListener('click', () => document.body.classList.toggle('dark'));

/* ---- Init ---- */
updateDisplay();