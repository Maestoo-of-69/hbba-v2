export type Role = "CLIENT" | "ADMIN";
export type RiskLevel = "PLANNED" | "URGENT" | "EMERGENCY";

export type User = {
  id: string;
  name: string;
  email: string;
  role: Role;
  status?: "ACTIVE" | "BLOCKED";
  createdAt?: string;
};

export type SourceRef = {
  id: string;
  org: "MedlinePlus" | "MSD Manuals" | "NICE" | "WHO" | "PubMed";
  title: string;
  topic: string;
  url: string;
};

export type BasisItem = {
  ruleId: string;
  level: RiskLevel;
  finding: string;
  basis: string;
  sources: SourceRef[];
};

export type ExpertResult = {
  riskLevel: RiskLevel;
  urgency: string;
  specialist: string;
  summary: string;
  basis: BasisItem[];
  references: SourceRef[];
  insights: string[];
  possibleFactors: string[];
  actions: string[];
  avoid: string[];
  selectedZoneLabels: string[];
  redFlagLabels: string[];
  dataQuality: string;
  disclaimer: string;
};

export type Analysis = {
  id: string;
  zones: string[];
  symptoms: string;
  redFlags: string[];
  specialist: string;
  urgency: string;
  riskLevel: RiskLevel;
  result: ExpertResult;
  createdAt: string;
};

export type KnowledgeRule = {
  id: string;
  level: "URGENT" | "EMERGENCY";
  trigger: string;
  finding: string;
  basis: string;
  sources: SourceRef[];
};

export type Org = { name: string; publisher: string; url: string; usedFor: string };
