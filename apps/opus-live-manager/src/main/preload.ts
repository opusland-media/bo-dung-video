import { contextBridge, ipcRenderer } from "electron";

async function call(channel: string, ...args: unknown[]) {
  const res = await ipcRenderer.invoke(channel, ...args);
  if (!res.ok) throw new Error(res.error);
  return res.data;
}

contextBridge.exposeInMainWorld("api", {
  list: (t: string, where?: object) => call("db:list", t, where),
  create: (t: string, data: object) => call("db:create", t, data),
  update: (t: string, id: number, data: object) => call("db:update", t, id, data),
  remove: (t: string, id: number) => call("db:remove", t, id),
  stats: () => call("stats"),
  startSession: (id: number) => call("session:start", id),
  endSession: (id: number) => call("session:end", id),
  openExternal: (url: string) => call("open:external", url),
  exportReport: (id: number) => call("report:export", id),
  dataPath: () => call("data:path"),
});
