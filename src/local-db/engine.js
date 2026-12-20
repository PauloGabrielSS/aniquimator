// Escolhe o motor de armazenamento conforme o modo (veja config.js).
import { CLOUD } from "./config";
import * as local from "./engine-local";
import * as cloud from "./engine-cloud";

const impl = CLOUD ? cloud : local;

export const readCollection = (...a) => impl.readCollection(...a);
export const readDoc = (...a) => impl.readDoc(...a);
export const writeDoc = (...a) => impl.writeDoc(...a);
export const removeDoc = (...a) => impl.removeDoc(...a);
export const subscribe = (...a) => impl.subscribe(...a);
export const flush = (...a) => impl.flush(...a);
export const getSaveStatus = (...a) => impl.getSaveStatus(...a);
export const subscribeSaveStatus = (...a) => impl.subscribeSaveStatus(...a);

/** Alterações que ainda não chegaram ao servidor (no modo local, nenhuma). */
export const pendingCount = () => impl.pendingCount?.() ?? 0;

// Grupos só existem no modo nuvem; no modo local estas funções não fazem nada.
export const subscribeGroups = (fn) => (impl.subscribeGroups ? impl.subscribeGroups(fn) : () => {});
export const groupsChanged = () => impl.groupsChanged?.();
