// 바닥과 직선 도로(편도 1차로, 왕복 2차로). 도로 가운데가 x = 0이다.
import * as THREE from 'three';
import { GROUND_SIZE, ROAD } from './config.js';

const LINE_WIDTH = 0.15;

function flatStrip(width, length, color, x, y, z) {
  const mesh = new THREE.Mesh(
    new THREE.PlaneGeometry(width, length),
    new THREE.MeshLambertMaterial({ color }),
  );
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.set(x, y, z);
  return mesh;
}

function createPosts() {
  const count = Math.floor((ROAD.startZ - ROAD.endZ) / ROAD.postSpacing) + 1;
  const posts = new THREE.InstancedMesh(
    new THREE.CylinderGeometry(0.08, 0.08, 1),
    new THREE.MeshLambertMaterial({ color: 0xff8a3d }),
    count * 2,
  );
  const matrix = new THREE.Matrix4();
  for (let i = 0; i < count; i++) {
    const z = ROAD.startZ - i * ROAD.postSpacing;
    const x = ROAD.laneWidth + 1;
    posts.setMatrixAt(i * 2, matrix.makeTranslation(-x, 0.5, z));
    posts.setMatrixAt(i * 2 + 1, matrix.makeTranslation(x, 0.5, z));
  }
  return posts;
}

export function createRoad() {
  const group = new THREE.Group();
  const length = ROAD.startZ - ROAD.endZ;
  const centerZ = (ROAD.startZ + ROAD.endZ) / 2;
  const edgeX = ROAD.laneWidth - LINE_WIDTH;

  group.add(flatStrip(GROUND_SIZE, GROUND_SIZE, 0x6fa35a, 0, 0, centerZ));
  group.add(flatStrip(ROAD.laneWidth * 2 + 0.6, length, 0x4a4d52, 0, 0.02, centerZ));
  group.add(flatStrip(LINE_WIDTH, length, 0xf2c230, 0, 0.04, centerZ)); // 중앙선
  group.add(flatStrip(LINE_WIDTH, length, 0xffffff, -edgeX, 0.04, centerZ));
  group.add(flatStrip(LINE_WIDTH, length, 0xffffff, edgeX, 0.04, centerZ));
  group.add(createPosts());
  return group;
}
