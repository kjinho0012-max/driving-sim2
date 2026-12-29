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
  cornerRadius: 5, // 교차로 모서리의 둥근 정도
  behindStart: 20, // 출발 위치 뒤쪽으로 이어지는 도로 길이
  afterGoal: 40, // 도착 구역을 지난 뒤 이어지는 도로 길이
  sideRoadLength: 40, // 교차로에서 코스가 아닌 쪽으로 뻗은 도로 길이
  postSpacing: 20, // 길가 기둥 간격 (속도감을 느끼기 위한 기준점)
};

export const SIGNAL = {
  redDistance: 100, // 정지선까지 이 거리 안으로 들어오면 빨간불로 바뀐다
  stopZone: 10, // 정지선 앞 이 거리 안에 멈춰야 정지로 인정한다
  backUpDistance: 4, // 빨간불에 정지선을 이만큼까지 넘었으면 후진하라고 안내한다
  waitSeconds: 5, // 멈춘 뒤 초록불로 바뀔 때까지의 시간
};

export const GOAL_LENGTH = 12; // 도착 구역 길이

export const GUIDE = {
  previewDistance: 120, // 다음 행동을 이 거리 앞에서부터 알려 준다
  laneTolerance: 0.6, // 차로 가운데에서 이 거리 안이면 차선 변경 완료로 본다
  offRoadMargin: 6, // 도로 밖으로 이만큼 벗어나면 코스 이탈로 안내한다
};

export const CAMERA = {
  // 운전석에 앉은 사람의 눈 위치
  fov: 60, // 위아래로 보이는 각도
  seatX: -0.38, // 차 가운데에서 왼쪽으로 떨어진 거리
  eyeHeight: 1.25,
  eyeZ: -1.2, // 뒷바퀴 축에서 앞으로 떨어진 거리
  tiltDownDegrees: 5, // 시선을 아래로 숙인 각도
};

// 미러와 후방 화면. fov는 위아래로 보이는 각도, yaw는 바깥쪽으로 튼 각도,
// width는 화면 너비에 대한 비율, aspect는 가로÷세로 비율이다.
// x, y, z는 차에 달린 위치(뒷바퀴 축 기준, 앞쪽이 -z)다.
export const MIRRORS = {
  rear: { fov: 16, yaw: 0, tiltDown: 2, x: 0, y: 1.4, z: 0.9, width: 0.24, aspect: 4 },
  left: { fov: 24, yaw: 10, tiltDown: 4, x: -1.05, y: 1.05, z: -1.7, width: 0.15, aspect: 1.5 },
  right: { fov: 24, yaw: 10, tiltDown: 4, x: 1.05, y: 1.05, z: -1.7, width: 0.15, aspect: 1.5 },
  reverse: { fov: 70, yaw: 0, tiltDown: 25, x: 0, y: 1, z: 0.9, width: 0.26, aspect: 1.6 },
};

export const REAR_MIRROR_MAX_HEIGHT = 0.107; // 백미러 최대 높이 (화면 높이에 대한 비율). index.html의 #guide 위치와 맞춘다
export const SIDE_MIRROR_TOP = 0.4; // 사이드 미러 윗변의 높이 (화면 높이에 대한 비율)

export const GROUND_SIZE = 4000;
export const VIEW_DISTANCE = 400; // 이 거리보다 먼 곳은 안개에 가려진다
export const MAX_FRAME_SECONDS = 0.1; // 화면이 잠깐 멈춰도 차가 순간이동하지 않게 하는 한도
