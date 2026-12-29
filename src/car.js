// 자동차의 움직임 계산. 화면 그리기와 분리되어 있어서 자동 테스트가 가능하다.
import { CAR } from './config.js';

const KMH_PER_MS = 3.6;
const FIFTY = 50 / KMH_PER_MS;

const ACCELERATION = FIFTY / CAR.zeroTo50Seconds;
const BRAKING = FIFTY / CAR.brake50To0Seconds;
const COASTING = FIFTY / CAR.coast50To0Seconds;
const MAX_STEER = (CAR.maxSteerDegrees * Math.PI) / 180;

// 차의 위치(뒷바퀴 축)에서 앞 범퍼, 뒤 범퍼까지의 거리
export const TO_FRONT = (CAR.wheelBase + CAR.length) / 2;
export const TO_REAR = (CAR.length - CAR.wheelBase) / 2;

/**
 * x, z: 뒷바퀴 축 가운데의 위치
 * heading: 차가 바라보는 방향(라디안). 0이면 -z 방향, 커질수록 오른쪽
 * speed: 속력(m/s). 항상 0 이상이고, 앞뒤 방향은 gear가 정한다
 * gear: 1 = 전진, -1 = 후진
 * wheel: 핸들 위치. -1 = 왼쪽 끝, 0 = 가운데, 1 = 오른쪽 끝
 */
export function createCar(x = 0, z = 0) {
  return { x, z, heading: 0, speed: 0, gear: 1, wheel: 0 };
}

export function speedKmh(car) {
  return car.speed * KMH_PER_MS;
}

/** 정지 상태에서만 전진/후진을 바꾼다. */
export function toggleGear(car) {
  if (car.speed === 0) car.gear = -car.gear;
}

/** 이 속력에서 앞바퀴가 꺾일 수 있는 최대 각도(라디안). 빠를수록 작아진다. */
export function steerLimit(speed) {
  if (speed === 0) return MAX_STEER;
  return Math.min(MAX_STEER, Math.atan((CAR.wheelBase * CAR.corneringGrip) / speed ** 2));
}

/** 현재 앞바퀴 각도(라디안). 오른쪽이 양수. */
export function steerAngle(car) {
  return car.wheel * steerLimit(car.speed);
}

/** dt초만큼 차를 움직인다. input = { accelerate, brake, left, right } */
export function updateCar(car, input, dt) {
  updateSpeed(car, input, dt);
  updateWheel(car, input, dt);

  const distance = car.speed * car.gear * dt;
  car.heading += (distance / CAR.wheelBase) * Math.tan(steerAngle(car));
  car.x += Math.sin(car.heading) * distance;
  car.z -= Math.cos(car.heading) * distance;
}

function updateSpeed(car, input, dt) {
  if (input.brake) {
    car.speed = Math.max(0, car.speed - BRAKING * dt);
  } else if (input.accelerate) {
    const maxKmh = car.gear === 1 ? CAR.maxForwardKmh : CAR.maxReverseKmh;
    car.speed = Math.min(maxKmh / KMH_PER_MS, car.speed + ACCELERATION * dt);
  } else {
    car.speed = Math.max(0, car.speed - COASTING * dt);
  }
}

function updateWheel(car, input, dt) {
  const target = Number(input.right) - Number(input.left);
  const seconds = target === 0 ? CAR.steerOutSeconds : CAR.steerInSeconds;
  const step = dt / seconds;
  const difference = target - car.wheel;
  car.wheel += Math.max(-step, Math.min(step, difference));
}
