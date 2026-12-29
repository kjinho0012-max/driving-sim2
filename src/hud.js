// 화면 위에 겹쳐 보이는 정보(속도, 전진/후진, 코스 이름, 다음 행동 안내).
import { speedKmh } from './car.js';

export function createHud() {
  const speed = document.querySelector('#speed');
  const gear = document.querySelector('#gear');
  const courseName = document.querySelector('#course');
  const guide = document.querySelector('#guide');

  function showCourse(number, name) {
    courseName.textContent = `코스 ${number}. ${name}`;
  }

  function update(car, run) {
    speed.textContent = Math.round(speedKmh(car));
    gear.textContent = car.gear === 1 ? '전진' : '후진';
    gear.classList.toggle('reverse', car.gear === -1);
    // 화면 읽기 프로그램이 같은 문구를 반복해서 읽지 않게, 바뀔 때만 고친다
    if (guide.textContent !== run.guide) guide.textContent = run.guide;
  }

  return { showCourse, update };
}
