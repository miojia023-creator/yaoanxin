// 药安心 · Atomhouse 后端接口封装（前端 fetch）。
// 同源部署时走相对路径；本地开发（localhost）无后端时调用方回退到种子数据。
const WS = 'n1vhmn9n';
const APP = 'med';
const BASE = `/api/v1/workspaces/${WS}/apps/${APP}`;

async function get(path: string, params?: Record<string, string>) {
  const url = new URL(BASE + path, window.location.origin);
  if (params) for (const [k, v] of Object.entries(params)) url.searchParams.set(k, v);
  const res = await fetch(url.toString(), { credentials: 'include' });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const json = await res.json();
  return json?.body ?? json;
}

async function post(path: string, body: unknown) {
  const csrf = readCsrf();
  const res = await fetch(BASE + path, {
    method: 'POST',
    credentials: 'include',
    headers: { 'content-type': 'application/json', ...(csrf ? { 'x-csrf-token': csrf } : {}) },
    body: JSON.stringify(body),
  });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const json = await res.json();
  return json?.body ?? json;
}

function readCsrf(): string {
  const cookies = document.cookie.split('; ');
  const exact = cookies.find((c) => c.startsWith(`atomhouse_csrf__${APP}=`));
  if (exact) return decodeURIComponent(exact.slice(`atomhouse_csrf__${APP}=`.length));
  const generic = cookies.find((c) => c.startsWith('atomhouse_csrf='));
  if (generic) return decodeURIComponent(generic.slice('atomhouse_csrf='.length));
  const candidates = cookies.map((c) => c.split('=')[0]).filter((n) => n.includes('atomhouse_csrf')).sort((a, b) => a.length - b.length);
  return candidates.length ? decodeURIComponent(cookies.find((c) => c.startsWith(candidates[0] + '='))?.split('=').slice(1).join('=') ?? '') : '';
}

// 任务状态轮询（任务在工作区层级，不在 /apps/{app}/... 下）
async function taskStatus(taskId: string) {
  const url = new URL(`/api/v1/workspaces/${WS}/tasks/${taskId}`, window.location.origin);
  const res = await fetch(url.toString(), { credentials: 'include' });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res.json();
}

export const api = {
  today: () => get('/fn/today'),
  report: () => get('/fn/report_summary'),
  deviceSync: (deviceId: string) => get('/fn/device_sync', { device_id: deviceId }),
  postEvent: (payload: unknown) => post('/fn/device_events', payload),
  heartbeat: (payload: unknown) => post('/fn/device_heartbeat', payload),
  stopDrug: (drugId: string) => post('/fn/drug_stop', { drug_id: drugId }),
  skipTask: (subTaskId: string) => post('/fn/subtask_skip', { sub_task_id: subTaskId }),
  barcodeLookup: (code: string) => get('/fn/barcode_lookup', { code }),
  aiSchedule: (payload: Record<string, unknown>) => post('/fn/ai_schedule', payload),
  aiScheduleTask: (payload: Record<string, unknown>) => post('/fn/ai_schedule/tasks', payload),
  taskStatus,
};
