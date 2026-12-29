// 키보드 입력. 지금 눌려 있는 키를 { accelerate, brake, left, right } 형태로 알려 준다.
const HELD_KEYS = {
  ArrowUp: 'accelerate',
  ArrowDown: 'brake',
  ArrowLeft: 'left',
  ArrowRight: 'right',
};

export function createInput({ onToggleGear, onSelectCourse }) {
  const held = { accelerate: false, brake: false, left: false, right: false };

  window.addEventListener('keydown', (event) => {
    const action = HELD_KEYS[event.code];
    if (action) {
      held[action] = true;
      event.preventDefault();
    } else if (event.code === 'KeyR' && !event.repeat && !event.ctrlKey && !event.metaKey) {
      onToggleGear();
    } else if (/^[1-5]$/.test(event.key) && !event.repeat && !event.ctrlKey && !event.metaKey && !event.altKey) {
      onSelectCourse(Number(event.key) - 1);
    }
  });

  window.addEventListener('keyup', (event) => {
    const action = HELD_KEYS[event.code];
    if (action) held[action] = false;
  });

  // 다른 창으로 넘어가면 키를 뗀 것으로 본다. 그러지 않으면 계속 눌린 상태로 남는다.
  window.addEventListener('blur', () => {
    for (const action of Object.keys(held)) held[action] = false;
  });

  return held;
}
