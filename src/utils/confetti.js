export function launchConfetti(count = 46) {
  if (typeof document === 'undefined') return;
  const colors = ['#FF4D6D', '#FFD166', '#2EC4B6', '#6C3BFF', '#FF8C42', '#06D6A0', '#4CC9F0'];
  const container = document.createElement('div');
  container.className = 'confetti-layer';
  document.body.appendChild(container);
  for (let i = 0; i < count; i++) {
    const piece = document.createElement('span');
    piece.className = 'confetti-piece';
    const left = Math.random() * 100;
    const size = 7 + Math.random() * 8;
    const delay = Math.random() * 0.35;
    const dur = 1.6 + Math.random() * 1.1;
    piece.style.left = `${left}%`;
    piece.style.width = `${size}px`;
    piece.style.height = `${size * (Math.random() > 0.5 ? 1 : 0.55)}px`;
    piece.style.background = colors[i % colors.length];
    piece.style.animationDelay = `${delay}s`;
    piece.style.animationDuration = `${dur}s`;
    piece.style.borderRadius = Math.random() > 0.5 ? '50%' : '3px';
    container.appendChild(piece);
  }
  setTimeout(() => container.remove(), 3100);
}
