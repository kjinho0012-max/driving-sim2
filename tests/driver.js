// 테스트용 자동 운전자. 실제 게임과 똑같이 방향키만 눌러서 코스를 달린다.
import { CAR, SIGNAL } from '../src/config.js';
import { laneCenter, toLeg } from '../src/courses.js';
import { steerLimit, TO_FRONT } from '../src/car.js';

/** 지금 상황에서 누를 키를 고른다. */
export function chooseKeys(run, car) {
  const { steps } = run.course;
  const step = steps[run.stepIndex];
  const { along } = toLeg(step.leg, car.x, car.z);
  const toStep = step.from - (along + TO_FRONT);

  let leg = step.leg;
  let side = currentLaneSide(run);
  let targetKmh = 45;
  const slowFor = (distance, kmh) => {
    const v = Math.sqrt((kmh / 3.6) ** 2 + 2 * 2.5 * Math.max(0, distance)) * 3.6;
    targetKmh = Math.min(targetKmh, v);
  };

  if (step.type === 'laneChange' && toStep <= 0) side = step.side;
  if (step.type === 'rightTurn') {
    slowFor(toStep, 12);
    const turnStart = step.center + laneCenter(step.nextLeg.lanes, 'right') - 6.5;
    if (along >= turnStart) {
      leg = step.nextLeg;
      side = laneCenter(leg.lanes, 'right');
    }
  }
  const signal = run.signals.find((item) => item.crossing === step);
  if (signal?.color === 'red' && toStep > -1) slowFor(toStep - SIGNAL.stopZone / 2, 0);
  if (step.type === 'goal') slowFor(step.to - 3 - (along + TO_FRONT), 0);

  const position = toLeg(leg, car.x, car.z);
  const lookahead = Math.max(5, car.speed * 0.9);
  const error = Math.atan2(side - position.side, lookahead) - wrap(car.heading - leg.heading);
  const wheel = Math.max(-1, Math.min(1, Math.atan((2 * CAR.wheelBase * Math.sin(error)) / lookahead) / steerLimit(car.speed)));
  const kmh = car.speed * 3.6;
  return {
    accelerate: kmh < targetKmh - 1 && targetKmh > 3,
    brake: kmh > targetKmh + 1 || targetKmh <= 3,
    left: wheel < car.wheel - 0.05 && wheel < 0.05,
    right: wheel > car.wheel + 0.05 && wheel > -0.05,
  };
}

function wrap(angle) {
  return Math.atan2(Math.sin(angle), Math.cos(angle));
}

function currentLaneSide(run) {
  const { steps } = run.course;
  const { leg } = steps[run.stepIndex];
  const changes = steps.slice(0, run.stepIndex).filter((s) => s.type === 'laneChange' && s.leg === leg);
  return laneCenter(leg.lanes, changes.at(-1)?.lane ?? 'right');
}
