// 코스 진행 상황: 신호등 색, 지금 해야 할 행동, 안내 문구, 도착 판정.
// 화면 그리기와 분리되어 있어서 자동 테스트가 가능하다.
import { TO_FRONT, TO_REAR } from './car.js';
import { GUIDE, ROAD, SIGNAL } from './config.js';
import { halfWidth, toLeg } from './courses.js';

const LANE_NAME = { left: '왼쪽', right: '오른쪽' };

export function createRun(course) {
  return {
    course,
    stepIndex: 0,
    finished: false,
    guide: '',
    signals: course.crossings
      .filter((crossing) => crossing.type === 'signal')
      .map((crossing) => ({ crossing, color: 'green', approached: false, stopped: false, waited: 0 })),
  };
}

/** dt초만큼 진행 상황을 갱신한다. 차를 움직인 다음에 부른다. */
export function updateRun(run, car, dt) {
  for (const signal of run.signals) updateSignal(signal, car, dt);

  const { steps } = run.course;
  while (!run.finished && isDone(steps[run.stepIndex], car)) {
    if (run.stepIndex === steps.length - 1) run.finished = true;
    else run.stepIndex += 1;
  }
  run.guide = guideText(run, car);
}

/** 정지선까지 남은 거리(앞 범퍼 기준). 지나갔으면 음수. */
function distanceTo(step, car) {
  return step.from - (toLeg(step.leg, car.x, car.z).along + TO_FRONT);
}

function updateSignal(signal, car, dt) {
  const { side } = toLeg(signal.crossing.leg, car.x, car.z);
  const distance = distanceTo(signal.crossing, car);
  const onRoad = Math.abs(side) < halfWidth(signal.crossing.leg.lanes);

  if (!signal.approached && onRoad && distance > 0 && distance <= SIGNAL.redDistance) {
    signal.approached = true;
    signal.color = 'red';
  }
  if (signal.color !== 'red') return;
  if (onRoad && car.speed === 0 && distance >= 0 && distance <= SIGNAL.stopZone) signal.stopped = true;
  if (signal.stopped) {
    signal.waited += dt;
    if (signal.waited >= SIGNAL.waitSeconds) signal.color = 'green';
  }
}

function isDone(step, car) {
  const { along, side } = toLeg(step.leg, car.x, car.z);
  switch (step.type) {
    case 'signal':
      return along >= step.to;
    case 'laneChange':
      return along + TO_FRONT >= step.from && Math.abs(side - step.side) < GUIDE.laneTolerance;
    case 'rightTurn': {
      const next = toLeg(step.nextLeg, car.x, car.z);
      return next.along >= step.exitAlong && Math.abs(next.side) < halfWidth(step.nextLeg.lanes);
    }
    case 'goal':
      return (
        car.speed === 0 &&
        along - TO_REAR >= step.from &&
        along + TO_FRONT <= step.to &&
        Math.abs(side - step.side) < ROAD.laneWidth / 2
      );
    default:
      throw new Error(`알 수 없는 행동: ${step.type}`);
  }
}

function isOnLeg(leg, car, extraLength) {
  const { along, side } = toLeg(leg, car.x, car.z);
  return (
    along >= leg.start &&
    along <= leg.end + extraLength &&
    Math.abs(side) <= halfWidth(leg.lanes) + GUIDE.offRoadMargin
  );
}

function isOffRoute(step, car) {
  if (step.type !== 'rightTurn') return !isOnLeg(step.leg, car, 0);
  return !isOnLeg(step.leg, car, step.to - step.center) && !isOnLeg(step.nextLeg, car, 0);
}

function guideText(run, car) {
  if (run.finished) return '도착했어요! 숫자 키 1~5로 코스를 고를 수 있어요';

  const step = run.course.steps[run.stepIndex];
  if (isOffRoute(step, car)) return '코스를 벗어났어요. 숫자 키 1~5를 누르면 처음부터 시작해요';

  const distance = distanceTo(step, car);
  if (distance > GUIDE.previewDistance) return '직진하세요';
  const ahead = distance > 0 ? `${Math.ceil(distance / 10) * 10}m 앞, ` : '';

  switch (step.type) {
    case 'signal':
      return signalText(run.signals.find((signal) => signal.crossing === step), distance, ahead);
    case 'rightTurn':
      return `${ahead}${ahead ? '교차로에서 우회전하세요. 미리 속도를 줄이세요' : '오른쪽으로 도세요'}`;
    case 'laneChange':
      return `${ahead}${LANE_NAME[step.lane]} 차로로 바꾸세요`;
    default:
      return goalText(step, car, ahead);
  }
}

function signalText(signal, distance, ahead) {
  if (distance < 0) {
    if (signal.color === 'red' && distance >= -SIGNAL.backUpDistance) {
      return '빨간불에 정지선을 넘었어요. 멈춘 뒤 R을 눌러 정지선 뒤로 후진하세요';
    }
    return '교차로를 직진으로 지나가세요';
  }
  if (signal.color === 'green') {
    return signal.approached ? '초록불이에요. 직진하세요' : `${ahead}신호등이 있어요`;
  }
  if (signal.stopped) return '잘 멈췄어요. 초록불을 기다리세요';
  if (distance <= SIGNAL.stopZone) return '빨간불이에요. 정지선 앞에 멈추세요';
  return `${ahead}빨간불이에요. 정지선 가까이에서 멈추세요`;
}

function goalText(step, car, ahead) {
  if (ahead) return `${ahead}도착 구역이 있어요. 속도를 줄이세요`;
  const { along, side } = toLeg(step.leg, car.x, car.z);
  if (along + TO_FRONT > step.to) return '도착 구역을 지나쳤어요. 멈춘 뒤 R을 눌러 후진하세요';
  if (Math.abs(side - step.side) >= ROAD.laneWidth / 2) return '초록색 도착 구역이 있는 차로로 들어가세요';
  if (along - TO_REAR < step.from) return '조금 더 앞으로 가세요';
  return '도착 구역이에요. 여기에 멈추세요';
}
