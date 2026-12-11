export type ChannelStatus = "active" | "paused" | "archived";
export type SessionStatus = "planned" | "live" | "ended";

export interface Staff { id: number; name: string; phone: string; note: string; }
export interface Channel {
  id: number; name: string; nickname: string; staffId: number | null;
  note: string; status: ChannelStatus; createdAt: string;
}
export interface LiveSession {
  id: number; channelId: number | null; title: string; url: string; status: SessionStatus;
  plannedAt: string | null; startedAt: string | null; endedAt: string | null; note: string; scriptId: number | null;
}
export interface Script { id: number; title: string; }
export interface ScriptSection { id: number; scriptId: number; ord: number; title: string; content: string; minutes: number; }
export interface QuickAnswer { id: number; question: string; answer: string; tag: string; }
export interface Question { id: number; sessionId: number; customer: string; content: string; answered: number; createdAt: string; }
export interface Lead { id: number; sessionId: number; name: string; phone: string; need: string; note: string; createdAt: string; }

export interface DashboardStats {
  channels: number; activeChannels: number; staff: number;
  liveNow: number; sessionsThisWeek: number; leadsTotal: number; leadsThisWeek: number;
  recentSessions: (LiveSession & { channelName: string | null; leads: number; questions: number })[];
}

export type Table = "staff" | "channels" | "sessions" | "scripts" | "sections" | "answers" | "questions" | "leads";

export interface Api {
  list<T>(table: Table, where?: Record<string, unknown>): Promise<T[]>;
  create<T>(table: Table, data: Partial<T>): Promise<T>;
  update<T>(table: Table, id: number, data: Partial<T>): Promise<T>;
  remove(table: Table, id: number): Promise<void>;
  stats(): Promise<DashboardStats>;
  startSession(id: number): Promise<LiveSession>;
  endSession(id: number): Promise<LiveSession>;
  openExternal(url: string): Promise<void>;
  exportReport(sessionId: number): Promise<string | null>;
  dataPath(): Promise<string>;
}
