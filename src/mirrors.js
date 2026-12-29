// 백미러, 좌우 사이드 미러, 후방 화면.
// 뒤를 보는 카메라로 찍은 그림을 좌우로 뒤집어 화면 위에 작게 겹쳐 그린다.
import * as THREE from 'three';
import { MIRRORS, REAR_MIRROR_MAX_HEIGHT, SIDE_MIRROR_TOP, VIEW_DISTANCE } from './config.js';

const MARGIN = 16; // 화면 가장자리와의 간격(픽셀)
const FRAME = 4; // 테두리 두께(픽셀)
const FRAME_COLOR = 0x15171a;

// 운전석 부품과 차 옆면은 레이어(보이는 대상을 나누는 번호)로 구분한다.
export const COCKPIT_LAYER = 1; // 운전자 눈에만 보임
export const BODY_LAYER = 2; // 사이드 미러에만 보임

/** 화면 크기에 맞춘 각 미러의 위치와 크기(픽셀, 왼쪽 위가 0) */
export function mirrorLayout(name, screenWidth, screenHeight) {
  const { width: ratio, aspect } = MIRRORS[name];
  const sideTop = Math.round(screenHeight * SIDE_MIRROR_TOP);
  let width = Math.round(screenWidth * ratio);
  if (name === 'rear') {
    // 납작한 창에서 백미러와 그 아래 안내 문구가 신호등을 가리지 않게 줄인다
    width = Math.min(width, Math.round(screenHeight * REAR_MIRROR_MAX_HEIGHT * aspect));
  }
  if (name === 'reverse') {
    // 납작한 창에서도 오른쪽 사이드 미러와 겹치지 않게 줄인다
    const side = mirrorLayout('right', screenWidth, screenHeight);
    const room = screenHeight - (side.y + side.height) - MARGIN * 2;
    width = Math.max(1, Math.min(width, Math.round(room * aspect)));
  }
  const height = Math.round(width / aspect);
  const right = screenWidth - width - MARGIN;
  switch (name) {
    case 'rear':
      return { x: Math.round((screenWidth - width) / 2), y: MARGIN, width, height };
    case 'left':
      return { x: MARGIN, y: sideTop, width, height };
    case 'right':
      return { x: right, y: sideTop, width, height };
    default:
      return { x: right, y: screenHeight - height - MARGIN, width, height };
  }
}

function createMirror(name, carGroup) {
  const settings = MIRRORS[name];
  const camera = new THREE.PerspectiveCamera(settings.fov, settings.aspect, 0.1, VIEW_DISTANCE);
  // 180도 돌면 뒤를 본다. 왼쪽 미러는 왼쪽 바깥, 오른쪽 미러는 오른쪽 바깥으로 조금 더 튼다.
  const outward = name === 'left' ? -settings.yaw : settings.yaw;
  camera.rotation.order = 'YXZ';
  camera.rotation.y = Math.PI + THREE.MathUtils.degToRad(outward);
  camera.rotation.x = -THREE.MathUtils.degToRad(settings.tiltDown);
  camera.position.set(settings.x, settings.y, settings.z);
  if (name === 'left' || name === 'right') camera.layers.enable(BODY_LAYER);
  carGroup.add(camera);

  const target = new THREE.WebGLRenderTarget(1, 1, { samples: 4, type: THREE.HalfFloatType });
  const picture = new THREE.Mesh(new THREE.PlaneGeometry(), new THREE.MeshBasicMaterial({ map: target.texture }));
  const uv = picture.geometry.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setX(i, 1 - uv.getX(i)); // 거울처럼 좌우를 뒤집는다
  const frame = new THREE.Mesh(new THREE.PlaneGeometry(), new THREE.MeshBasicMaterial({ color: FRAME_COLOR }));
  picture.position.z = 1;

  const panel = new THREE.Group();
  panel.add(frame, picture);
  return { name, camera, target, picture, frame, panel };
}

export function createMirrors(renderer, carGroup) {
  const mirrors = Object.keys(MIRRORS).map((name) => createMirror(name, carGroup));
  const overlay = new THREE.Scene();
  const overlayCamera = new THREE.OrthographicCamera(0, 1, 0, -1, -10, 10);
  for (const mirror of mirrors) overlay.add(mirror.panel);

  function resize(screenWidth, screenHeight) {
    const ratio = renderer.getPixelRatio();
    overlayCamera.right = screenWidth;
    overlayCamera.bottom = -screenHeight;
    overlayCamera.updateProjectionMatrix();
    for (const { name, target, picture, frame, panel } of mirrors) {
      const { x, y, width, height } = mirrorLayout(name, screenWidth, screenHeight);
      target.setSize(Math.max(1, Math.round(width * ratio)), Math.max(1, Math.round(height * ratio)));
      picture.scale.set(width, height, 1);
      frame.scale.set(width + FRAME * 2, height + FRAME * 2, 1);
      panel.position.set(x + width / 2, -(y + height / 2), 0);
    }
  }

  /** 기본 화면을 그린 다음에 부른다. */
  function render(scene, car) {
    for (const { name, camera, target, panel } of mirrors) {
      panel.visible = name !== 'reverse' || car.gear === -1; // 후방 화면은 후진할 때만
      if (!panel.visible) continue;
      renderer.setRenderTarget(target);
      renderer.render(scene, camera);
    }
    renderer.setRenderTarget(null);
    renderer.autoClear = false;
    renderer.clearDepth();
    renderer.render(overlay, overlayCamera);
    renderer.autoClear = true;
  }

  return { resize, render };
}
