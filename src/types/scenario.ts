export type NodeKind = 'start' | 'ask' | 'decision' | 'end';

export interface FieldInput {
  key: string;
  label: string;
  placeholder?: string;
  type?: 'text' | 'date';
}

export interface BranchOption {
  label: string;
  nextId: string;
  tone?: 'yes' | 'no' | 'neutral';
  noteTag?: string;
  switchScenarioId?: string;
}

export interface FlowNode {
  id: string;
  kind: NodeKind;
  title: string;
  script?: string;
  hint?: string;
  fields?: FieldInput[];
  options: BranchOption[];
  actions?: string[];
  dynamicDenialPicker?: boolean;
  col: number;
  row: number;
}

export interface Scenario {
  id: string;
  title: string;
  category: string;
  summary: string;
  tags: string[];
  sourceUrl?: string;
  updatedAt: string;
  preCallChecks: string[];
  definitions?: { term: string; detail: string }[];
  startNodeId: string;
  nodes: FlowNode[];
}
