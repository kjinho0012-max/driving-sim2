// 연습 코스 5개의 내용과, 그 내용을 실제 도로 위치로 바꾸는 계산.
// 코스는 "구간(leg)"의 목록이다. 구간과 구간 사이는 항상 우회전 교차로로 이어진다.
import { GOAL_LENGTH, ROAD } from './config.js';

const straight = (length) => ({ type: 'straight', length });
const signal = () => ({ type: 'signal' });
const laneChange = (to, length = 100) => ({ type: 'laneChange', to, length });
const goal = () => ({ type: 'goal', length: GOAL_LENGTH });

// lanes: 한쪽 방향의 차로 수 (1 = 편도 1차로, 2 = 편도 2차로)
export const COURSES = [
  {
    name: '기본',
    legs: [
      { lanes: 1, parts: [straight(200), signal(), straight(100)] },
      { lanes: 2, parts: [straight(40), laneChange('left'), straight(40), goal()] },
    ],
  },
  {
    name: '신호등',
    legs: [
      {
        lanes: 1,
        parts: [
          straight(150), signal(),
          straight(150), signal(),
          straight(150), signal(),
          straight(60), goal(),
        ],
      },
    ],
  },
  {
    name: '우회전',
    legs: [
      { lanes: 1, parts: [straight(100)] },
      { lanes: 1, parts: [straight(130)] },
      { lanes: 1, parts: [straight(80)] },
      { lanes: 1, parts: [straight(40), goal()] },
    ],
  },
  {
    name: '차선 변경',
    legs: [
      {
        lanes: 2,
        parts: [
          straight(60), laneChange('left'),
          straight(40), laneChange('right'),
          straight(40), laneChange('left'),
          straight(40), goal(),
        ],
      },
    ],
  },
  {
    name: '종합',
    legs: [
      { lanes: 1, parts: [straight(120), signal(), straight(100)] },
      {
        lanes: 2,
        parts: [
          straight(40), laneChange('left'),
          straight(100), signal(),
          straight(40), laneChange('right'),
          straight(60),
        ],
      },
      { lanes: 1, parts: [straight(120), signal(), straight(60), goal()] },
    ],
  },
];

/** 도로 가운데에서 차로 가운데까지의 거리. 우측통행이라 항상 오른쪽(양수)이다. */
export function laneCenter(lanes, lane) {
  return lane === 'left' || lanes === 1 ? ROAD.laneWidth / 2 : ROAD.laneWidth * 1.5;
}

/** 도로 가운데에서 바깥선까지의 거리 */
export function halfWidth(lanes) {
  return lanes * ROAD.laneWidth;
}

/**
 * 세계 좌표를 구간 기준 좌표로 바꾼다.
 * along: 구간 시작점에서 앞으로 간 거리, side: 도로 가운데에서 오른쪽으로 벗어난 거리
 */
export function toLeg(leg, x, z) {
  const dx = x - leg.x;
  const dz = z - leg.z;
  return {
    along: dx * leg.forwardX + dz * leg.forwardZ,
    side: -dx * leg.forwardZ + dz * leg.forwardX,
  };
}

function createLeg(x, z, turns, lanes) {
  const heading = (turns * Math.PI) / 2;
  return {
    x,
    z,
    heading,
    forwardX: Math.round(Math.sin(heading)),
    forwardZ: -Math.round(Math.cos(heading)),
    lanes,
  };
}

/**
 * 코스 내용을 실제 위치로 바꾼다.
 * legs: 도로 구간들, crossings: 교차로들, steps: 운전자가 순서대로 해야 할 행동들
 * from/to 같은 위치는 모두 그 구간의 along 값이다.
 */
export function buildCourse(definition) {
  const legs = [];
  let turn = null; // 이번 구간으로 들어오는 우회전 교차로
  const crossings = [];
  const steps = [];
  let x = 0;
  let z = 0;
  let along = 0;

  definition.legs.forEach(({ lanes, parts }, index) => {
    const leg = createLeg(x, z, index, lanes);
    leg.start = index === 0 ? -ROAD.behindStart : 0;
    legs.push(leg);
    if (turn) turn.nextLeg = leg;

    // 교차로를 하나 놓고, 교차로 끝까지 나아간다.
    const addCrossing = (type, crossLanes) => {
      const half = halfWidth(crossLanes) + ROAD.cornerRadius;
      const crossing = { type, leg, crossLanes, from: along, center: along + half, to: along + half * 2 };
      crossings.push(crossing);
      steps.push(crossing);
      along = crossing.to;
      return crossing;
    };

    let lane = 'right';
    for (const part of parts) {
      if (part.type === 'signal') {
        addCrossing('signal', 1);
        continue;
      }
      if (part.type === 'laneChange') lane = part.to;
      const from = along;
      along += part.length;
      if (part.type !== 'straight') {
        steps.push({ type: part.type, leg, lane, from, to: along, side: laneCenter(lanes, lane) });
      }
    }

    const next = definition.legs[index + 1];
    if (next) {
      turn = addCrossing('rightTurn', next.lanes);
      leg.end = turn.center;
      x = leg.x + leg.forwardX * turn.center;
      z = leg.z + leg.forwardZ * turn.center;
      along = halfWidth(lanes) + ROAD.cornerRadius;
      turn.exitAlong = along; // 다음 구간에서 교차로가 끝나는 위치
    } else {
      leg.end = along + ROAD.afterGoal;
    }
  });

  return { name: definition.name, legs, crossings, steps, startX: laneCenter(legs[0].lanes, 'right') };
}
