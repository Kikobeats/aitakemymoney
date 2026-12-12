import { LabMark } from "@/components/lab-mark";
import { MODELS, type Lab } from "@/lib/models";
import { PLANS } from "@/lib/plans";

const LAB_BY_NAME = new Map<string, Lab>(
  [...PLANS, ...MODELS].map(({ name, lab }) => [name, lab]),
);

const escapeForRegExp = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const LONGEST_FIRST = [...LAB_BY_NAME.keys()].sort((a, b) => b.length - a.length);

const NAMES = new RegExp(`(${LONGEST_FIRST.map(escapeForRegExp).join("|")})`);

export function BrandText({ children }: { children: string }) {
  return children.split(NAMES).map((part, index) => {
    const lab = LAB_BY_NAME.get(part);
    if (!lab) return part;
    return (
      <span key={index} className="whitespace-nowrap">
        <LabMark lab={lab} className="mr-[0.25em] inline size-[0.9em] align-[-0.08em]" />
        {part}
      </span>
    );
  });
}
