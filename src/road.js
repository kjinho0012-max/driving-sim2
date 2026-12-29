// 코스의 도로, 교차로, 신호등, 도착 구역을 기본 도형으로 그린다.
import * as THREE from 'three';
import { GROUND_SIZE, ROAD } from './config.js';
import { halfWidth } from './courses.js';

const LINE_WIDTH = 0.15;
const SHOULDER = 0.3; // 바깥선 밖으로 조금 더 나온 아스팔트

// 바닥에 그리는 것들의 높이. 서로 겹쳐도 깜빡이지 않게 조금씩 띄운다.
const ASPHALT_Y = 0.02;
const PAINT_Y = 0.04;

const LAMP_COLORS = { red: 0xff2b1c, yellow: 0xffc400, green: 0x1fe07a };
const LAMP_OFF = 0x2a2d30;

const lambert = (color) => new THREE.MeshLambertMaterial({ color });

/**
 * 모든 그룹은 구간 기준 좌표를 쓴다: x = 오른쪽(side), -z = 앞쪽(along).
 */
function createLegGroup(leg) {
  const group = new THREE.Group();
  group.position.set(leg.x, 0, leg.z);
  group.rotation.y = -leg.heading;
  return group;
}

export function createCourseView(course) {
  const group = new THREE.Group();
  const paint = {
    asphalt: lambert(0x4a4d52),
    white: lambert(0xffffff),
    yellow: lambert(0xf2c230),
    goal: lambert(0x2fbf71),
    barrier: lambert(0xe8622c),
    pole: lambert(0x6b7178),
    housing: lambert(0x15171a),
  };

  const box = (parent, width, height, depth, material, x, y, z) => {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(width, height, depth), material);
    mesh.position.set(x, y, z);
    parent.add(mesh);
  };
  const strip = (parent, material, side, width, from, to, y = PAINT_Y) => {
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(width, to - from), material);
    mesh.rotation.x = -Math.PI / 2;
    mesh.position.set(side, y, -(from + to) / 2);
    parent.add(mesh);
  };

  /** 교차로가 없는 도로 한 토막 */
  const roadPiece = (parent, lanes, from, to) => {
    const half = halfWidth(lanes);
    strip(parent, paint.asphalt, 0, (half + SHOULDER) * 2, from, to, ASPHALT_Y);
    strip(parent, paint.yellow, 0, LINE_WIDTH, from, to); // 중앙선
    for (const direction of [-1, 1]) {
      strip(parent, paint.white, direction * (half - LINE_WIDTH), LINE_WIDTH, from, to);
      if (lanes === 2) {
        for (let at = from + 2; at + 3 <= to; at += 8) {
          strip(parent, paint.white, direction * ROAD.laneWidth, LINE_WIDTH, at, at + 3); // 차로 사이 점선
        }
      }
    }
  };

  /** 코스가 아닌 쪽으로 뻗은 도로. 끝을 막아서 갈 수 없는 길임을 보여 준다. */
  const sideRoad = (parent, crossing, turn, lanes, startOffset) => {
    const arm = new THREE.Group();
    arm.position.z = -crossing.center;
    arm.rotation.y = -turn * (Math.PI / 2);
    parent.add(arm);
    const end = startOffset + ROAD.sideRoadLength;
    roadPiece(arm, lanes, startOffset, end);
    box(arm, halfWidth(lanes) * 2, 0.9, 0.3, paint.barrier, 0, 0.55, -end);
  };

  const crossingPad = (parent, crossing) => {
    const pad = new THREE.Mesh(
      new THREE.ShapeGeometry(
        crossingShape(halfWidth(crossing.leg.lanes) + SHOULDER, halfWidth(crossing.crossLanes) + SHOULDER),
      ),
      paint.asphalt,
    );
    pad.rotation.x = -Math.PI / 2;
    pad.position.set(0, ASPHALT_Y, -crossing.center);
    parent.add(pad);
  };

  const createSignal = (parent, crossing) => {
    const half = halfWidth(crossing.leg.lanes);
    const poleX = half + 1.2;
    const lampX = half / 2;
    const z = -crossing.to; // 교차로 건너편에 세워서 정지선에서도 보이게 한다
    box(parent, 0.22, 6, 0.22, paint.pole, poleX, 3, z);
    box(parent, poleX - lampX, 0.15, 0.15, paint.pole, (poleX + lampX) / 2, 5.7, z);
    box(parent, 2.4, 0.85, 0.3, paint.housing, lampX, 5.3, z + 0.2);

    const lamps = {};
    Object.keys(LAMP_COLORS).forEach((name, index) => {
      const lamp = new THREE.Mesh(
        new THREE.CircleGeometry(0.32, 24),
        new THREE.MeshBasicMaterial({ color: LAMP_OFF, fog: false }),
      );
      lamp.position.set(lampX + (index - 1) * 0.75, 5.3, z + 0.36);
      parent.add(lamp);
      lamps[name] = lamp;
    });
    return lamps;
  };

  const legGroups = new Map();
  for (const leg of course.legs) {
    const legGroup = createLegGroup(leg);
    legGroups.set(leg, legGroup);
    group.add(legGroup);
    for (const [from, to] of openStretches(course, leg)) roadPiece(legGroup, leg.lanes, from, to);
    legGroup.add(createPosts(course, leg));
  }

  const signalLamps = new Map();
  for (const crossing of course.crossings) {
    const legGroup = legGroups.get(crossing.leg);
    const ownHalf = halfWidth(crossing.leg.lanes);
    const exit = ownHalf + ROAD.cornerRadius;
    crossingPad(legGroup, crossing);
    sideRoad(legGroup, crossing, -1, crossing.crossLanes, exit);
    if (crossing.type === 'signal') {
      sideRoad(legGroup, crossing, 1, crossing.crossLanes, exit);
      strip(legGroup, paint.white, ownHalf / 2, ownHalf - 0.3, crossing.from, crossing.from + 0.5); // 정지선
      signalLamps.set(crossing, createSignal(legGroup, crossing));
    } else {
      sideRoad(legGroup, crossing, 0, crossing.leg.lanes, crossing.to - crossing.center);
    }
  }

  const goal = course.steps.at(-1);
  const goalGroup = legGroups.get(goal.leg);
  strip(goalGroup, paint.goal, goal.side, ROAD.laneWidth - 0.3, goal.from, goal.to);
  for (const at of [goal.from, goal.to]) {
    for (const direction of [-1, 1]) {
      const x = direction * (halfWidth(goal.leg.lanes) + 0.6);
      box(goalGroup, 0.2, 4, 0.2, paint.goal, x, 2, -at);
    }
  }
  box(goalGroup, halfWidth(goal.leg.lanes) * 2 + 1.4, 0.5, 0.2, paint.goal, 0, 4.2, -goal.to);

  function update(run) {
    for (const { crossing, color } of run.signals) {
      for (const [name, lamp] of Object.entries(signalLamps.get(crossing))) {
        lamp.material.color.setHex(name === color ? LAMP_COLORS[name] : LAMP_OFF);
      }
    }
  }

  /** 다른 코스로 바꿀 때 그래픽 메모리를 비운다. */
  function dispose() {
    group.traverse((object) => {
      if (!object.isMesh) return;
      object.geometry.dispose();
      object.material.dispose();
      if (object.isInstancedMesh) object.dispose();
    });
  }

  return { group, update, dispose };
}

export function createGround() {
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(GROUND_SIZE, GROUND_SIZE), lambert(0x6fa35a));
  ground.rotation.x = -Math.PI / 2;
  return ground;
}

/** 구간에서 교차로를 뺀 나머지 부분 [시작, 끝] 목록 */
function openStretches(course, leg) {
  const stretches = [];
  const entry = course.crossings.find((crossing) => crossing.nextLeg === leg);
  let from = entry ? entry.exitAlong : leg.start;
  for (const crossing of course.crossings.filter((item) => item.leg === leg)) {
    stretches.push([from, crossing.from]);
    from = crossing.to;
  }
  if (from < leg.end) stretches.push([from, leg.end]);
  return stretches;
}

/** 모서리가 둥근 십자 모양. a = 세로 도로의 절반 너비, b = 가로 도로의 절반 너비 */
function crossingShape(a, b) {
  const r = ROAD.cornerRadius - SHOULDER;
  const shape = new THREE.Shape();
  shape.moveTo(a, b + r);
  shape.absarc(a + r, b + r, r, Math.PI, Math.PI * 1.5, false);
  shape.absarc(a + r, -b - r, r, Math.PI / 2, Math.PI, false);
  shape.absarc(-a - r, -b - r, r, 0, Math.PI / 2, false);
  shape.absarc(-a - r, b + r, r, -Math.PI / 2, 0, false);
  return shape;
}

function createPosts(course, leg) {
  const spots = openStretches(course, leg).flatMap(([from, to]) => {
    const count = Math.floor((to - from) / ROAD.postSpacing);
    return Array.from({ length: count }, (_, i) => from + (i + 0.5) * ROAD.postSpacing);
  });
  const posts = new THREE.InstancedMesh(
    new THREE.CylinderGeometry(0.08, 0.08, 1),
    lambert(0xff8a3d),
    spots.length * 2,
  );
  const matrix = new THREE.Matrix4();
  const x = halfWidth(leg.lanes) + 1;
  spots.forEach((along, i) => {
    posts.setMatrixAt(i * 2, matrix.makeTranslation(-x, 0.5, -along));
    posts.setMatrixAt(i * 2 + 1, matrix.makeTranslation(x, 0.5, -along));
  });
  return posts;
}
