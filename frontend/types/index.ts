export type Client = {
  id: string;
  name: string;
  industry: string;
  goal: string;
  manager: string;
  website: string;
  currency: string;
  enabled: boolean;
};
export type Note = {
  id: string;
  client: string;
  period: string;
  author: string;
  content: string;
  internal: boolean;
  required: boolean;
  created: string;
  updated: string;
  deleted?: boolean;
};
export type Row = Record<string, string>;
export type Data = Row[][];
export type Value = number | null;
export type Job = {
  client: string;
  period: string;
  stage: number;
  status: string;
  log: string[];
  retry: number;
  start: number;
  end?: number;
  key: string;
};
