// 화면 위에 겹쳐 보이는 정보(속도, 전진/후진).
import { speedKmh } from './car.js';

export function createHud() {
  const speed = document.querySelector('#speed');
  const gear = document.querySelector('#gear');

  function update(car) {
    speed.textContent = Math.round(speedKmh(car));
    gear.textContent = car.gear === 1 ? '전진' : '후진';
    gear.classList.toggle('reverse', car.gear === -1);
  }

  return { update };
}
