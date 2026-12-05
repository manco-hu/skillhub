import { zipSkill } from './zip.js';

const el = (id) => document.getElementById(id);
const models = { deepseek: 'deepseek-flash', openai: 'gpt-4.1-mini' };
const sampleAnswers = [
  '我想让 Agent 帮我处理买家反馈收到的商品有破损。',
  '我先核对订单号、签收时间、买家描述和破损照片。订单对不上时，我先让买家提供正确的订单号。',
  '我先确认订单和商品，再看照片能不能对应到商品和问题。凭证足够时，整理信息给工单处理人。凭证不足时，先请买家补充。',
  '照片与商品不匹配、买家要求赔付，或者出现安全投诉时，我会交给人工处理，不对外承诺结果。',
  '我会整理一个处理草稿，写明订单、问题、凭证、待补信息和建议下一步。',
  '草稿必须能区分已确认事实和待核信息，同时标明是否需要人工跟进。发现缺字段就补充说明。',
];

const setupForm = el('setup-form');
const answerForm = el('answer-form');
const answerBox = el('answer');
let exampleMode = false;
let session = null;
let busy = false;
let result = null;

function updateConfiguration() {
  const provider = setupForm.elements.provider.value;
  const customRole = el('role').value === 'custom';
  el('custom-role').hidden = !customRole;
  el('custom-role').required = customRole;
  el('key-field').hidden = exampleMode;
  el('api-key').required = !exampleMode;
  el('model-hint').textContent = exampleMode ? '示例模式 · 本地规则与模板' : models[provider];
  for (const radio of setupForm.elements.provider) radio.disabled = exampleMode;
  el('example-toggle').textContent = exampleMode ? '切换回 API 模式' : '没有 Key？试用示例模式';
}

function errorAt(id, message = '') {
  const target = el(id);
  target.textContent = message;
  target.hidden = !message;
}

function showBusy(message) {
  busy = Boolean(message);
  el('busy-status').textContent = message || '';
  el('busy-status').hidden = !busy;
  syncInterface();
}

function syncInterface() {
  const inSession = Boolean(session);
  const waitingForAnswer = Boolean(session?.question);
  el('configuration').disabled = busy || inSession;
  el('example-toggle').disabled = busy || inSession;
  el('welcome').hidden = inSession;
  el('active').hidden = !inSession || Boolean(result);
  el('result').hidden = !result;
  el('reset').hidden = !inSession;
  el('reset').disabled = busy;
  el('answer').hidden = !waitingForAnswer;
  el('send-button').hidden = !waitingForAnswer;
  el('finish').hidden = !session?.turns.length;
  el('fill-example').hidden = !waitingForAnswer || session.provider !== 'example' || session.role !== '电商售后客服';
  for (const id of ['answer', 'send-button', 'finish', 'fill-example']) el(id).disabled = busy;
  el('status-badge').textContent = result ? '已生成' : inSession ? '访谈中' : '未开始';
  el('interview-subtitle').textContent = session ? session.role + ' · ' + (session.provider === 'example' ? '示例模式' : models[session.provider]) : '根据你的回答逐轮追问';
  if (session) {
    const count = session.turns.length + Number(waitingForAnswer);
    el('progress').value = count;
    el('progress').max = session.limit;
    el('progress-label').textContent = waitingForAnswer ? '第 ' + count + ' / ' + session.limit + ' 问' : '已回答 ' + count + ' 问';
    el('send-button').textContent = count === session.limit ? '发送并生成 Skill' : '发送回答';
    el('finish').textContent = waitingForAnswer ? '结束并生成 Skill' : '生成 Skill';
  }
}

function redrawTranscript() {
  const transcript = el('transcript');
  const nodes = [];
  const addMessage = (author, text) => {
    const bubble = document.createElement('div');
    bubble.className = author === '你' ? 'message reply' : 'message';
    const label = document.createElement('b');
    label.textContent = author;
    const body = document.createElement('p');
    body.textContent = text;
    bubble.append(label, body);
    nodes.push(bubble);
  };
  for (const turn of session.turns) {
    addMessage('访谈员', turn.question);
    addMessage('你', turn.answer);
  }
  if (session.question) addMessage('访谈员', session.question);
  transcript.replaceChildren(...nodes);
  transcript.scrollTop = transcript.scrollHeight;
}

async function requestInterview(action, turns = session.turns) {
  const response = await fetch('/api/interview', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ action, turns, role: session.role, provider: session.provider, apiKey: session.apiKey }),
  });
  const data = await response.json().catch(() => null);
  if (!response.ok || !data) throw new Error(data?.error || '访谈服务暂时不可用，请稍后重试。');
  return data;
}

function focusAnswer() {
  if (!busy && session?.question && !result) answerBox.focus({ preventScroll: true });
}

function clearApiKey() {
  el('api-key').value = '';
  el('api-key').type = 'password';
  el('toggle-key').textContent = '显示';
}

setupForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  if (busy || session) return;
  errorAt('setup-error');
  const role = (el('role').value === 'custom' ? el('custom-role').value : el('role').value).trim();
  const apiKey = exampleMode ? '' : el('api-key').value.trim();
  if (!role || (!exampleMode && !apiKey)) {
    errorAt('setup-error', '请填写职业和当前模式所需的 API Key。');
    return;
  }
  session = {
    role, apiKey,
    provider: exampleMode ? 'example' : setupForm.elements.provider.value,
    question: '', turns: [],
    limit: exampleMode ? 6 : 10,
  };
  showBusy('正在准备第一个问题…');
  try {
    const data = await requestInterview('ask');
    session.question = data.question;
    if (!session.question) throw new Error('未收到第一个问题，请重试。');
    redrawTranscript();
    el('interview-subtitle').scrollIntoView({ block: 'nearest' });
  } catch (error) {
    session = null;
    errorAt('setup-error', error.message);
  } finally {
    showBusy();
    focusAnswer();
  }
});

async function generateSkill() {
  showBusy('正在整理工作方法并生成 Skill…');
  const data = await requestInterview('generate');
  result = data;
  session.apiKey = '';
  clearApiKey();
  el('result-note').textContent = session.provider === 'example'
    ? '这是示例模式按模板整理的草稿。安装前请检查内容。'
    : '安装前请核对步骤、判断条件和标为「待确认」的内容。';
  el('preview').textContent = result.markdown;
  el('installation').textContent = '解压后，将 ' + result.name + ' 文件夹放入支持 Agent Skills 的工具所指定的技能目录。';
  syncInterface();
  el('result-title').scrollIntoView({ block: 'nearest' });
}

async function submitAnswer(finish) {
  if (busy || !session || result) return;
  const answer = answerBox.value.trim();
  if (!finish && (!session.question || !answer)) {
    errorAt('interview-error', '请先填写回答。');
    focusAnswer();
    return;
  }
  errorAt('interview-error');
  const turns = session.question && answer
    ? [...session.turns, { question: session.question, answer }]
    : session.turns;
  try {
    if (finish || turns.length >= session.limit) {
      session.turns = turns;
      session.question = '';
      answerBox.value = '';
      redrawTranscript();
      await generateSkill();
    } else {
      showBusy('正在根据你的回答准备追问…');
      const data = await requestInterview('ask', turns);
      if (!data.done && !data.question) throw new Error('未收到下一个问题，请重试。');
      session.turns = turns;
      session.question = data.question || '';
      answerBox.value = '';
      redrawTranscript();
      if (data.done) await generateSkill();
    }
  } catch (error) {
    errorAt('interview-error', error.message === 'Failed to fetch' ? '网络连接中断，请重试。' : error.message);
  } finally {
    showBusy();
    focusAnswer();
  }
}

answerForm.addEventListener('submit', (event) => {
  event.preventDefault();
  void submitAnswer(false);
});
el('finish').addEventListener('click', () => void submitAnswer(true));
el('fill-example').addEventListener('click', () => {
  answerBox.value = sampleAnswers[session.turns.length] || '';
  focusAnswer();
});
el('example-toggle').addEventListener('click', () => {
  exampleMode = !exampleMode;
  if (exampleMode) clearApiKey();
  updateConfiguration();
  errorAt('setup-error');
});
el('toggle-key').addEventListener('click', () => {
  const show = el('api-key').type === 'password';
  el('api-key').type = show ? 'text' : 'password';
  el('toggle-key').textContent = show ? '隐藏' : '显示';
});
el('role').addEventListener('change', updateConfiguration);
setupForm.addEventListener('change', (event) => {
  if (event.target.name !== 'provider') return;
  clearApiKey();
  updateConfiguration();
});
el('reset').addEventListener('click', () => {
  if (!result && (session.turns.length || answerBox.value.trim()) && !window.confirm('结束本次访谈并清除当前回答？')) return;
  session = null;
  result = null;
  answerBox.value = '';
  el('transcript').replaceChildren();
  el('preview').textContent = '';
  clearApiKey();
  errorAt('setup-error');
  errorAt('interview-error');
  syncInterface();
  el('start-button').focus();
});

function download(name, data, type) {
  const url = URL.createObjectURL(new Blob([data], { type }));
  const link = document.createElement('a');
  link.href = url;
  link.download = name;
  document.body.append(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 30_000);
}

el('download-md').addEventListener('click', () => download('SKILL.md', result.markdown, 'text/markdown;charset=utf-8'));
el('download-zip').addEventListener('click', () => download(result.name + '.zip', zipSkill(result.name, result.markdown), 'application/zip'));

updateConfiguration();
syncInterface();
