import { useEffect, useRef } from "react";

const STAR_COUNT = 500;
const BASE_SPEED = 2;
const WARP_SPEED = 20;
const WARP_MS = 3000;
const GROUND = "#0c0c0c"; // the black of the strip

// Stars flying toward the viewer. Each change of `warpSignal` stretches them
// into streaks for three seconds.
const StarfieldBackground = ({ warpSignal = 0 }) => {
  const canvasRef = useRef(null);
  const targetSpeedRef = useRef(BASE_SPEED);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext("2d");
    let stars = [];
    let speed = BASE_SPEED;
    let frame = 0;
    let running = false;

    const placeStar = (star) => {
      star.x = Math.random() * canvas.width - canvas.width / 2;
      star.y = Math.random() * canvas.height - canvas.height / 2;
      return star;
    };

    const resize = () => {
      canvas.width = canvas.offsetWidth;
      canvas.height = canvas.offsetHeight;
      stars = Array.from({ length: STAR_COUNT }, () =>
        placeStar({ z: Math.random() * canvas.width }),
      );
    };

    const draw = () => {
      // Ease toward the target so the warp winds up and down.
      speed += (targetSpeedRef.current - speed) * 0.08;

      ctx.fillStyle = GROUND;
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      const centerX = canvas.width / 2;
      const centerY = canvas.height / 2;

      // Cream at rest, turning the red of the cord as the speed climbs.
      const heat = Math.min(
        1,
        Math.max(0, (speed - BASE_SPEED) / (WARP_SPEED - BASE_SPEED)),
      );
      const color = `${Math.round(243 - 39 * heat)}, ${Math.round(231 - 177 * heat)}, ${Math.round(207 - 157 * heat)}`;
      const stretching = speed > BASE_SPEED + 0.5;

      for (const star of stars) {
        star.z -= speed;
        if (star.z <= 0) {
          star.z = canvas.width;
          placeStar(star);
        }

        const k = 128 / star.z;
        const x = star.x * k + centerX;
        const y = star.y * k + centerY;
        const size = (1 - star.z / canvas.width) * 3;

        ctx.fillStyle = `rgb(${color})`;
        ctx.beginPath();
        ctx.arc(x, y, size, 0, Math.PI * 2);
        ctx.fill();

        if (stretching) {
          const prevK = 128 / (star.z + speed * 2);
          ctx.strokeStyle = `rgba(${color}, 0.35)`;
          ctx.lineWidth = size * 0.5;
          ctx.beginPath();
          ctx.moveTo(star.x * prevK + centerX, star.y * prevK + centerY);
          ctx.lineTo(x, y);
          ctx.stroke();
        }
      }

      frame = requestAnimationFrame(draw);
    };

    const start = () => {
      if (running) return;
      running = true;
      frame = requestAnimationFrame(draw);
    };

    const stop = () => {
      running = false;
      cancelAnimationFrame(frame);
    };

    resize();
    window.addEventListener("resize", resize);

    // Only animate while the canvas is on screen.
    const observer = new IntersectionObserver(([entry]) =>
      entry.isIntersecting ? start() : stop(),
    );
    observer.observe(canvas);

    return () => {
      stop();
      observer.disconnect();
      window.removeEventListener("resize", resize);
    };
  }, []);

  useEffect(() => {
    if (warpSignal === 0) return;
    targetSpeedRef.current = WARP_SPEED;
    const timeout = setTimeout(() => {
      targetSpeedRef.current = BASE_SPEED;
    }, WARP_MS);
    return () => clearTimeout(timeout);
  }, [warpSignal]);

  return <canvas ref={canvasRef} className="absolute inset-0 w-full h-full" />;
};

export default StarfieldBackground;
