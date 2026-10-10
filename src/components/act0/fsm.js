// ACT0 状态机（assets/ACT0/fsm.md + docs/act0/04 §0 仲裁）。纯逻辑，场景只通过 on* 回调响应状态。
export const STATES = ['idle', 'cloudDisturb', 'growth', 'doorRotate', 'diveSwirl', 'heartOpen', 'newRealm'];

/** 每个状态允许的事件 → 目标状态；表外事件一律忽略并 console.warn（fsm.md「无效转移」）。 */
const T = {
  idle: { pointerMoveCloud: 'cloudDisturb', clickGround: 'growth', dragDoor: 'doorRotate', wheel: 'diveSwirl' },
  cloudDisturb: { idleTimeout: 'idle', pointerLeave: 'idle', clickGround: 'growth', wheel: 'diveSwirl', dragDoor: 'doorRotate' },
  growth: { animationEnd: 'idle' },
  doorRotate: { dragEnd: 'idle' },
  diveSwirl: { wheelEnd: 'idle', deep: 'heartOpen' },
  heartOpen: { clickGap: 'newRealm', wheel: 'heartOpen' },
  newRealm: {},
};

/** @param {(to: string, from: string, event: string) => void} [onChange] */
export function createFsm(onChange = () => {}) {
  let state = 'idle';
  return {
    get state() { return state; },
    /** 返回是否发生转移。 */
    send(event) {
      const next = T[state][event];
      if (!next) { if (state !== 'newRealm') console.warn(`[act0] 状态 ${state} 忽略事件 ${event}`); return false; }
      const prev = state; state = next;
      if (prev !== next) onChange(next, prev, event);
      return true;
    },
    can: (event) => Boolean(T[state][event]),
  };
}
export const TRANSITIONS = T;
