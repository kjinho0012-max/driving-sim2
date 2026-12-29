import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createCar, TO_FRONT, updateCar } from '../src/car.js';
import { ROAD, SIGNAL } from '../src/config.js';
import { buildCourse, COURSES, halfWidth, laneCenter } from '../src/courses.js';
import { mirrorLayout } from '../src/mirrors.js';
import { createRun, updateRun } from '../src/run.js';
import { chooseKeys } from './driver.js';

const DT = 1 / 60;
const courses = COURSES.map(buildCourse);
const count = (course, type) => course.steps.filter((step) => step.type === type).length;

/** 구간의 along, side 위치에 차를 놓는다. */
function place(car, leg, along, side, speed = 0) {
  car.x = leg.x + leg.forwardX * along - leg.forwardZ * side;
  car.z = leg.z + leg.forwardZ * along + leg.forwardX * side;
  car.heading = leg.heading;
  car.speed = speed;
}

function rect(leg, from, to, sideFrom, sideTo) {
  const point = (along, side) => {
    const spot = {};
    place(spot, leg, along, side);
    return spot;
  };
  const a = point(from, sideFrom);
  const b = point(to, sideTo);
  return { x: [a.x, b.x].sort((p, q) => p - q), z: [a.z, b.z].sort((p, q) => p - q) };
}

test('코스는 5개이고 설계한 내용을 담고 있다', () => {
  assert.equal(courses.length, 5);
  assert.deepEqual(courses[0].steps.map((s) => s.type), ['signal', 'rightTurn', 'laneChange', 'goal']);
  assert.equal(courses[0].steps[0].from, 200);
  assert.deepEqual(courses[0].legs.map((leg) => leg.lanes), [1, 2]);
  assert.equal(courses[0].steps[2].lane, 'left');
  assert.ok(count(courses[1], 'signal') >= 3);
  assert.ok(count(courses[2], 'rightTurn') >= 3);
  assert.ok(count(courses[3], 'laneChange') >= 3);
  for (const type of ['signal', 'rightTurn', 'laneChange']) assert.ok(count(courses[4], type) >= 1);
  for (const course of courses) assert.equal(course.steps.at(-1).type, 'goal');
});

test('이어지지 않은 도로끼리 겹치지 않는다', () => {
  for (const course of courses) {
    // 도로마다 서로 만나도 되는 교차로 번호(joints)를 붙여 둔다
    const roads = course.legs.map((leg) => {
      const joints = course.crossings.filter((c) => c.leg === leg || c.nextLeg === leg);
      const half = halfWidth(leg.lanes) + 2;
      return { joints, ...rect(leg, leg.start, leg.end, -half, half) };
    });
    for (const crossing of course.crossings) {
      const { leg, center, to, crossLanes } = crossing;
      const reach = halfWidth(leg.lanes) + ROAD.cornerRadius + ROAD.sideRoadLength;
      const half = halfWidth(crossLanes) + 2;
      const joints = [crossing];
      roads.push({ joints, ...rect(leg, center - half, center + half, -reach, 0) });
      if (crossing.type === 'signal') {
        roads.push({ joints, ...rect(leg, center - half, center + half, 0, reach) });
      } else {
        const ownHalf = halfWidth(leg.lanes) + 2;
        roads.push({ joints, ...rect(leg, center, to + ROAD.sideRoadLength, -ownHalf, ownHalf) });
      }
    }
    roads.forEach((a, i) => {
      for (const b of roads.slice(i + 1)) {
        if (a.joints.some((joint) => b.joints.includes(joint))) continue;
        const apart = a.x[1] <= b.x[0] || b.x[1] <= a.x[0] || a.z[1] <= b.z[0] || b.z[1] <= a.z[0];
        assert.ok(apart, `${course.name} 코스의 도로가 겹침: ${JSON.stringify([a.x, a.z, b.x, b.z])}`);
      }
    });
  }
});

test('신호등은 다가가면 빨간불, 정지선 앞에 멈추고 5초 뒤 초록불', () => {
  const run = createRun(courses[0]);
  const [signal] = run.signals;
  const { leg, from } = signal.crossing;
  const car = createCar();

  place(car, leg, from - TO_FRONT - SIGNAL.redDistance - 5, 1.75, 10);
  updateRun(run, car, DT);
  assert.equal(signal.color, 'green');

  place(car, leg, from - TO_FRONT - SIGNAL.redDistance + 5, 1.75, 10);
  updateRun(run, car, DT);
  assert.equal(signal.color, 'red');

  place(car, leg, from - TO_FRONT - 30, 1.75); // 정지선에서 너무 멀리 멈춤
  for (let t = 0; t < 10; t += DT) updateRun(run, car, DT);
  assert.equal(signal.color, 'red');

  place(car, leg, from - TO_FRONT + 1, 1.75); // 정지선을 넘어서 멈춤
  for (let t = 0; t < 10; t += DT) updateRun(run, car, DT);
  assert.equal(signal.color, 'red');

  place(car, leg, from - TO_FRONT - 3, 1.75);
  for (let t = 0; t < 4.9; t += DT) updateRun(run, car, DT);
  assert.equal(signal.color, 'red');
  for (let t = 0; t < 0.2; t += DT) updateRun(run, car, DT);
  assert.equal(signal.color, 'green');
});

test('안내가 다음 행동과 코스 이탈을 알려 준다', () => {
  const run = createRun(courses[0]);
  const car = createCar();
  const [signal, turn, change, goal] = run.course.steps;
  const guideAt = (stepIndex, step, before, side) => {
    run.stepIndex = stepIndex;
    place(car, step.leg, step.from - TO_FRONT - before, side, 5);
    updateRun(run, car, DT);
    return run.guide;
  };
  assert.match(guideAt(0, signal, 150, 1.75), /^직진하세요/);
  assert.match(guideAt(0, signal, 50, 1.75), /빨간불.*멈추세요/);
  assert.match(guideAt(1, turn, 50, 1.75), /50m 앞.*우회전/);
  assert.match(guideAt(2, change, -5, 5.25), /왼쪽 차로/);
  assert.match(guideAt(3, goal, 50, 1.75), /도착 구역/);
  assert.match(guideAt(3, goal, -20, 1.75), /지나쳤어요/);
  assert.match(guideAt(0, signal, 50, 30), /벗어났어요/);
  assert.match(guideAt(1, turn, -45, 1.75), /벗어났어요/); // 우회전하지 않고 직진
});

test('빨간불에 정지선을 넘으면 후진을 안내하고, 돌아오면 초록불을 받을 수 있다', () => {
  const run = createRun(courses[0]);
  const [signal] = run.signals;
  const { leg, from } = signal.crossing;
  const car = createCar();
  place(car, leg, from - TO_FRONT - 20, 1.75, 10);
  updateRun(run, car, DT);
  place(car, leg, from - TO_FRONT + 0.5, 1.75);
  updateRun(run, car, DT);
  assert.match(run.guide, /정지선을 넘었어요.*후진/);
  place(car, leg, from - TO_FRONT - 1, 1.75);
  for (let t = 0; t < 5.1; t += DT) updateRun(run, car, DT);
  assert.equal(signal.color, 'green');
});

test('후방 화면은 납작한 창에서도 오른쪽 미러와 겹치지 않는다', () => {
  for (const [w, h] of [[1280, 720], [1920, 700], [2560, 1100], [1280, 500], [800, 600]]) {
    const side = mirrorLayout('right', w, h);
    const reverse = mirrorLayout('reverse', w, h);
    assert.ok(reverse.y > side.y + side.height, `${w}x${h}`);
    assert.ok(reverse.width > 100, `${w}x${h}`);
  }
});

test('도착 구역 안에 멈춰야만 끝난다', () => {
  const run = createRun(courses[0]);
  const car = createCar();
  const goal = run.course.steps.at(-1);
  run.stepIndex = run.course.steps.length - 1;
  const finishedAt = (along, side, speed) => {
    place(car, goal.leg, along, side, speed);
    updateRun(run, car, DT);
    return run.finished;
  };
  const middle = goal.from + 4;
  assert.equal(finishedAt(middle, goal.side, 5), false, '움직이는 중');
  assert.equal(finishedAt(goal.from - 3, goal.side, 0), false, '덜 들어감');
  assert.equal(finishedAt(goal.to, goal.side, 0), false, '지나침');
  assert.equal(finishedAt(middle, laneCenter(2, 'right'), 0), false, '다른 차로');
  assert.equal(finishedAt(middle, goal.side, 0), true);
});

for (const course of courses) {
  test(`방향키만으로 ${course.name} 코스를 5분 안에 완주할 수 있다`, () => {
    const run = createRun(course);
    const car = createCar(course.startX, 0);
    let seconds = 0;
    while (!run.finished) {
      updateCar(car, chooseKeys(run, car), DT);
      updateRun(run, car, DT);
      assert.doesNotMatch(run.guide, /벗어났어요/);
      seconds += DT;
      assert.ok(seconds < 300, `완주 실패: ${run.stepIndex}번째 행동, ${run.guide} ${JSON.stringify(car)}`);
    }
    assert.ok(run.signals.every((signal) => signal.stopped), '모든 신호등에서 멈춤');
  });
}
