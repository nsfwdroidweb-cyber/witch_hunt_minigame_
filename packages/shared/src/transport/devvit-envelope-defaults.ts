import type { AbilityChromeState, CircleVoteChromeState } from "../ability-ui.js";

export function circleVoteChromeIdle(): CircleVoteChromeState {
  return {
    active: false,
    locked: false,
    myTarget: null,
    legalTargets: [],
  };
}

export function defaultAbilityChrome(): AbilityChromeState {
  return {
    showButton: false,
    label: "",
    description: "",
    available: false,
    exhausted: false,
    submitted: false,
    legalTargets: [],
    canPass: false,
    passLabel: null,
    submit: null,
    myTarget: null,
  };
}