// ワープの一覧が使う、名所の細かい決まり
import * as O from './omens.js';
import { RUINS as ALL } from './ruins.js';
import { START } from './rules.js';
export const RUINS = ALL, TOWN_START = { x: START.x, z: START.z, rot: START.rot };
// まだ気配だけで、名前を かくしておく遺跡か
export const LORDS = (s, id) => O.lords.some((k) => ALL.find((r) => r.legend === k)?.id === id && O.stage(s, k) < 3);
