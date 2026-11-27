import { ExternalLink } from "lucide-react";
import type { SourceRef } from "@/lib/types";

/** A link to a verified reference page. Opens in a new tab without sharing the opener. */
export function SourceLink({ source }: { source: SourceRef }) {
  return (
    <a className="src-link" href={source.url} target="_blank" rel="noopener noreferrer" title={source.topic}>
      <b>{source.org}</b>
      <span>{source.title}</span>
      <ExternalLink aria-hidden="true" />
      <span className="sr-only">(откроется в новой вкладке)</span>
    </a>
  );
}

const SHORT: Record<SourceRef["org"], string> = { MedlinePlus: "MP", "MSD Manuals": "MSD", NICE: "NICE", WHO: "WHO", PubMed: "PM" };

export function SourceCard({ source }: { source: SourceRef }) {
  return (
    <a className="ref" href={source.url} target="_blank" rel="noopener noreferrer">
      <span className="org-tile" aria-hidden="true">{SHORT[source.org]}</span>
      <small>{source.org}</small>
      <b>{source.title}</b>
      <span>{source.topic}</span>
      <span className="sr-only">(откроется в новой вкладке, на английском)</span>
    </a>
  );
}
