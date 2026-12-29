// 운전석에서 보이는 차 안쪽 모습. 기본 도형만으로 만든다.
import * as THREE from 'three';
import { TO_FRONT, TO_REAR } from './car.js';
import { CAMERA, CAR } from './config.js';
import { BODY_LAYER, COCKPIT_LAYER } from './mirrors.js';

const DASH_Z = -2.05; // 계기판 위치. 뒷바퀴 축이 0이고 앞쪽이 -z
const FRONT_Z = -TO_FRONT; // 앞 범퍼 위치
const WHEEL_TURN = (110 * Math.PI) / 180; // 핸들을 끝까지 꺾었을 때 화면에서 돌아가는 각도

function box(width, height, depth, material, x, y, z) {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(width, height, depth), material);
  mesh.position.set(x, y, z);
  return mesh;
}

function createSteeringWheel() {
  const material = new THREE.MeshLambertMaterial({ color: 0x15171a });
  const spinner = new THREE.Group();
  spinner.add(new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.016, 12, 48), material));
  spinner.add(box(0.34, 0.035, 0.02, material, 0, 0, 0));
  spinner.add(box(0.035, 0.17, 0.02, material, 0, -0.09, 0));
  spinner.add(box(0.1, 0.08, 0.04, material, 0, 0, 0));

  const tilted = new THREE.Group();
  tilted.position.set(CAMERA.seatX, 0.88, DASH_Z + 0.32);
  tilted.rotation.x = -0.4;
  tilted.add(spinner);
  return { tilted, spinner };
}

export function createCockpit() {
  const group = new THREE.Group(); // 원점은 뒷바퀴 축 가운데
  const paint = new THREE.MeshLambertMaterial({ color: 0x2f6fd6 });
  const dash = new THREE.MeshLambertMaterial({ color: 0x2b2f35 });
  const trim = new THREE.MeshLambertMaterial({ color: 0x3a3f47 });

  const hoodLength = DASH_Z - FRONT_Z;
  group.add(box(CAR.width, 0.3, hoodLength, paint, 0, 0.72, FRONT_Z + hoodLength / 2));
  group.add(box(CAR.width, 0.4, 0.35, dash, 0, 0.74, DASH_Z));
  group.add(box(CAR.width, 0.08, 0.5, trim, 0, 1.52, DASH_Z + 0.5)); // 앞유리 위쪽 지붕

  for (const side of [-1, 1]) {
    const pillar = box(0.07, 0.75, 0.07, trim, side * (CAR.width / 2 - 0.04), 1.2, DASH_Z + 0.12);
    pillar.rotation.x = 0.5; // 앞유리 기울기에 맞춰 위쪽을 운전자 쪽으로 눕힌다
    group.add(pillar);
    group.add(box(0.08, 0.5, 2, dash, side * (CAR.width / 2 - 0.04), 0.7, DASH_Z + 1)); // 문
  }

  const { tilted, spinner } = createSteeringWheel();
  group.add(tilted);
  group.traverse((part) => part.layers.set(COCKPIT_LAYER));

  // 사이드 미러 안쪽에 보이는 차 옆면
  const body = box(CAR.width, 0.9, TO_REAR - DASH_Z, paint, 0, 0.75, (TO_REAR + DASH_Z) / 2);
  body.layers.set(BODY_LAYER);
  group.add(body);

  function update(car) {
    group.position.set(car.x, 0, car.z);
    group.rotation.y = -car.heading; // Three.js는 왼쪽 회전이 양수라서 부호를 뒤집는다
    spinner.rotation.z = -car.wheel * WHEEL_TURN;
  }

  return { group, update };
}
