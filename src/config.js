// 게임에서 쓰는 수치를 모아 둔 파일. 난이도를 바꾸고 싶으면 여기만 고치면 된다.
// 길이는 미터(m), 시간은 초(s), 각도는 도(°)를 쓴다.

export const CAR = {
  // GAME_DESIGN.md의 차량 수치
  maxForwardKmh: 80, // 전진 최고 속도
  maxReverseKmh: 10, // 후진 최고 속도
  zeroTo50Seconds: 6, // 0→50km/h 가속 시간
  brake50To0Seconds: 3, // 50→0km/h 제동 시간

  // 아래는 문서에 없어서 정한 시작값
  coast50To0Seconds: 14, // 키에서 손을 뗐을 때 50→0km/h까지 걸리는 시간
  maxSteerDegrees: 35, // 느릴 때 앞바퀴가 꺾이는 최대 각도
  corneringGrip: 3.5, // 클수록 빠른 속도에서도 핸들이 많이 꺾인다 (m/s²)
  steerInSeconds: 0.5, // 핸들을 끝까지 돌리는 데 걸리는 시간
  steerOutSeconds: 0.3, // 손을 뗐을 때 핸들이 가운데로 돌아오는 시간

  wheelBase: 2.7, // 앞바퀴와 뒷바퀴 사이 거리
  length: 4.4,
  width: 1.8,
};

export const ROAD = {
  laneWidth: 3.5,
  startZ: 30, // 도로가 시작되는 위치. 차는 z = 0에서 출발해 -z 방향으로 달린다
  endZ: -1500,
  postSpacing: 20, // 길가 기둥 간격 (속도감을 느끼기 위한 기준점)
};

export const CAMERA = {
  // 운전석에 앉은 사람의 눈 위치
  fov: 60, // 위아래로 보이는 각도
  seatX: -0.38, // 차 가운데에서 왼쪽으로 떨어진 거리
  eyeHeight: 1.25,
  eyeZ: -1.2, // 뒷바퀴 축에서 앞으로 떨어진 거리
  tiltDownDegrees: 5, // 시선을 아래로 숙인 각도
};

export const GROUND_SIZE = 4000;
export const VIEW_DISTANCE = 400; // 이 거리보다 먼 곳은 안개에 가려진다
export const MAX_FRAME_SECONDS = 0.1; // 화면이 잠깐 멈춰도 차가 순간이동하지 않게 하는 한도
