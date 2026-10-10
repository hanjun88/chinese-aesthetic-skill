// ACT0 交互注册表：触发 → 意象 → 场景里的事件处理器。EngineStudio 的 ACT0 预设从这里取 interactions，
// 评估引擎的「交互语义」分因此有代码依据；tests/act0 会核对每一项在 createScene.ts 里确有监听与处理函数。
export const ACT0_INTERACTIONS = [
  { trigger: 'mousemove', effect: 'cloud-disturb', domEvent: 'pointermove', handler: 'injectFlow', state: 'cloudDisturb' },
  { trigger: 'click', effect: 'moss-grow', domEvent: 'pointerup', handler: 'startGrowth', state: 'growth' },
  { trigger: 'drag', effect: 'door-rotate', domEvent: 'pointerdown', handler: 'dragDoor', state: 'doorRotate' },
  { trigger: 'scroll', effect: 'dive-swirl', domEvent: 'wheel', handler: 'addDepth', state: 'diveSwirl' },
  { trigger: 'click', effect: 'light-penetrate', domEvent: 'pointerup', handler: 'enterRealm', state: 'newRealm' },
];

/** 供评估引擎使用的设计参数（只含 lib/chineseness.js 的 scoreInteraction 读取的字段）。 */
export const ACT0_DESIGN_FLAGS = {
  interactions: ACT0_INTERACTIONS.map(({ trigger, effect }) => ({ trigger, effect })),
  // 递进式展开：浅潜→深潜→极限三阶段 + 生长 0.3/0.5/1.5 s 三段（03 §2.3、§2.5）
  hasProgressiveReveal: true,
  // 呼吸感：SMOOTH(τ) 追随与 SPRING 回弹，非即时响应（math.js smoothDamp / springStep）
  hasResponsiveBreath: true,
  // 全部交互发生在 canvas 内的场景元素（云、石面、门扇），无按钮
  sceneElementInteraction: true,
};
