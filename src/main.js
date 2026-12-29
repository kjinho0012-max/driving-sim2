// 게임의 시작점. 화면을 준비하고, 매 순간 차를 움직인 뒤 다시 그린다.
import * as THREE from 'three';
import { CAMERA, MAX_FRAME_SECONDS, VIEW_DISTANCE } from './config.js';
import { createCar, toggleGear, updateCar } from './car.js';
import { createCockpit } from './cockpit.js';
import { buildCourse, COURSES } from './courses.js';
import { createHud } from './hud.js';
import { createInput } from './input.js';
import { COCKPIT_LAYER, createMirrors } from './mirrors.js';
import { createCourseView, createGround } from './road.js';
import { createRun, updateRun } from './run.js';

const SKY_COLOR = 0xa9d3ee;

const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
document.body.appendChild(renderer.domElement);

const scene = new THREE.Scene();
scene.background = new THREE.Color(SKY_COLOR);
scene.fog = new THREE.Fog(SKY_COLOR, VIEW_DISTANCE * 0.4, VIEW_DISTANCE);
scene.add(new THREE.HemisphereLight(0xffffff, 0x8a9a80, 2));
const sun = new THREE.DirectionalLight(0xffffff, 2);
sun.position.set(40, 80, 30);
scene.add(sun);

const camera = new THREE.PerspectiveCamera(CAMERA.fov, 1, 0.1, VIEW_DISTANCE);

const car = createCar();
const cockpit = createCockpit();
const hud = createHud();
const input = createInput({ onToggleGear: () => toggleGear(car), onSelectCourse: startCourse });
const mirrors = createMirrors(renderer, cockpit.group);
scene.add(createGround(), cockpit.group);

// 카메라를 차에 붙이면 차가 움직일 때 시점도 함께 움직인다.
camera.position.set(CAMERA.seatX, CAMERA.eyeHeight, CAMERA.eyeZ);
camera.rotation.x = -THREE.MathUtils.degToRad(CAMERA.tiltDownDegrees);
camera.layers.enable(COCKPIT_LAYER);
cockpit.group.add(camera);

let run;
let courseView;

/** 고른 코스를 처음부터 시작한다. */
function startCourse(index) {
  if (courseView) {
    scene.remove(courseView.group);
    courseView.dispose();
  }
  const course = buildCourse(COURSES[index]);
  run = createRun(course);
  courseView = createCourseView(course);
  scene.add(courseView.group);
  Object.assign(car, createCar(course.startX, 0));
  hud.showCourse(index + 1, course.name);
}
startCourse(0);

function resize() {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
  mirrors.resize(window.innerWidth, window.innerHeight);
}
window.addEventListener('resize', resize);
resize();

let previousTime = null;
renderer.setAnimationLoop((time) => {
  const elapsed = previousTime === null ? 0 : (time - previousTime) / 1000;
  previousTime = time;

  const dt = Math.min(elapsed, MAX_FRAME_SECONDS);
  updateCar(car, input, dt);
  updateRun(run, car, dt);
  cockpit.update(car);
  courseView.update(run);
  hud.update(car, run);
  renderer.render(scene, camera);
  mirrors.render(scene, car);
});

// 개발 서버에서만 브라우저 콘솔로 차와 코스의 상태를 볼 수 있게 한다. 배포용 빌드에는 들어가지 않는다.
if (import.meta.env.DEV) {
  window.__car = car;
  window.__run = () => run;
}
