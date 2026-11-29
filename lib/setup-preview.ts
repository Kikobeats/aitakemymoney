import { getAnswer, getPickLabel } from "./answer.ts";
import { CATALOG } from "./catalog.ts";
import { planLabel, runLabel } from "./format.ts";
import { includesSetup } from "./setup-pages.ts";
import {
  comparedSetups,
  isSameSetup,
  monthlyTasks,
  plansNotCompared,
  recommend,
  type Setup,
} from "./value.ts";

const MAX_CARDS = 3;

export type CardTone = "pick" | "current" | "other";
export type PreviewCard = { caption: string; tone: CardTone; setup: Setup };

export const getSetupPreview = (current: Setup) => {
  const recommendation = recommend(CATALOG, current);
  const { mustWin } = plansNotCompared(CATALOG, current);
  const { headline, action } = getAnswer(current, recommendation, mustWin);
  const { pick } = recommendation;
  const tradeOff = recommendation.kind === "stay" ? recommendation.tradeOff : undefined;
  const isCurrentPick = !pick || isSameSetup(pick, current);

  const describeCard = (setup: Setup): PreviewCard => {
    if (isSameSetup(setup, current)) {
      return { caption: "Current setup", tone: isCurrentPick ? "pick" : "current", setup };
    }
    if (pick && isSameSetup(setup, pick)) {
      return { caption: getPickLabel(recommendation), tone: "pick", setup };
    }
    if (tradeOff && isSameSetup(setup, tradeOff)) {
      return { caption: "Trade-off", tone: "other", setup };
    }
    return { caption: "Also compared", tone: "other", setup };
  };

  const featured = [current, ...(isCurrentPick ? [] : [pick]), ...(tradeOff ? [tradeOff] : [])];
  const isCurrentKnown = monthlyTasks(current) !== undefined;
  const others = comparedSetups(CATALOG, current, pick).filter(
    (setup) =>
      !includesSetup(featured, setup) && (!isCurrentKnown || monthlyTasks(setup) !== undefined),
  );
  const isNewCompany = ({ plan }: Setup) => featured.every((setup) => setup.plan.lab !== plan.lab);
  const ordered = [
    ...featured,
    ...others.filter(isNewCompany),
    ...others.filter((setup) => !isNewCompany(setup)),
  ];

  return {
    headline,
    action,
    description: `See how ${planLabel(current.plan)} with ${runLabel(current)} compares with other AI coding plans. Compare work, coding accuracy and speed.`,
    cards: ordered.slice(0, MAX_CARDS).map(describeCard),
  };
};
