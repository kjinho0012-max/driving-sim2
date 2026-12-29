import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createCar, speedKmh, steerAngle, steerLimit, toggleGear, updateCar } from '../src/car.js';

const DT = 1 / 60;
const NONE = { accelerate: false, brake: false, left: false, right: false };
const keys = (...names) => ({ ...NONE, ...Object.fromEntries(names.map((name) => [name, true])) });

function drive(car, input, seconds) {
  for (let t = 0; t < seconds; t += DT) updateCar(car, input, DT);
}

function secondsUntil(car, input, done) {
  let seconds = 0;
  while (!done()) {
    updateCar(car, input, DT);
    seconds += DT;
    assert.ok(seconds < 60, '60초 안에 조건을 만족하지 못함');
  }
  return seconds;
}

function carAt(kmh) {
  const car = createCar();
  car.speed = kmh / 3.6;
  return car;
}

test('0→50km/h 가속은 약 6초', () => {
  const car = createCar();
  const seconds = secondsUntil(car, keys('accelerate'), () => speedKmh(car) >= 50);
  assert.ok(seconds > 5.5 && seconds < 6.5, `${seconds}초`);
});

test('50→0km/h 제동은 약 3초', () => {
  const car = carAt(50);
  const seconds = secondsUntil(car, keys('brake'), () => car.speed === 0);
  assert.ok(seconds > 2.5 && seconds < 3.5, `${seconds}초`);
});

test('전진은 80km/h, 후진은 10km/h를 넘지 않는다', () => {
  const car = createCar();
  drive(car, keys('accelerate'), 30);
  assert.ok(Math.abs(speedKmh(car) - 80) < 1e-6);

  const reversing = createCar();
  toggleGear(reversing);
  drive(reversing, keys('accelerate'), 30);
  assert.ok(Math.abs(speedKmh(reversing) - 10) < 1e-6);
  assert.ok(reversing.z > 0, '후진하면 뒤로 간다');
});

test('키를 떼면 브레이크보다 천천히 줄어 정확히 0에서 멈춘다', () => {
  const car = carAt(50);
  drive(car, NONE, 3);
  assert.ok(speedKmh(car) > 30 && speedKmh(car) < 50);
  drive(car, NONE, 20);
  assert.equal(car.speed, 0);
});

test('가속과 브레이크를 같이 누르면 브레이크가 우선', () => {
  const car = carAt(30);
  drive(car, keys('accelerate', 'brake'), 1);
  assert.ok(speedKmh(car) < 30);
});

test('정지 상태에서는 핸들을 돌려도 회전하지 않는다', () => {
  const car = createCar();
  drive(car, keys('right'), 2);
  assert.ok(steerAngle(car) > 0);
  assert.deepEqual([car.heading, car.x, car.z], [0, 0, 0]);
});

test('전진 중 왼쪽/오른쪽 키는 그 방향으로 움직인다', () => {
  const right = carAt(20);
  drive(right, keys('accelerate', 'right'), 1);
  assert.ok(right.x > 0 && right.heading > 0 && right.z < 0);

  const left = carAt(20);
  drive(left, keys('accelerate', 'left'), 1);
  assert.ok(left.x < 0 && left.heading < 0);
});

test('후진 중 오른쪽 키는 차 뒤쪽을 오른쪽으로 보낸다', () => {
  const car = createCar();
  toggleGear(car);
  drive(car, keys('accelerate', 'right'), 2);
  assert.ok(car.x > 0 && car.z > 0 && car.heading < 0);
});

test('빠를수록 핸들이 덜 꺾인다', () => {
  assert.ok(steerLimit(60 / 3.6) < steerLimit(20 / 3.6));
  assert.ok(steerLimit(20 / 3.6) < steerLimit(0));
});

test('전진/후진 전환은 정지 상태에서만 된다', () => {
  const car = carAt(5);
  toggleGear(car);
  assert.equal(car.gear, 1);
  car.speed = 0;
  toggleGear(car);
  assert.equal(car.gear, -1);
  toggleGear(car);
  assert.equal(car.gear, 1);
});
