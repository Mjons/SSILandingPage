import { useEffect, useRef } from "react";

// The horizon between one lap of the strip and the next. Three lines lie flat
// across a cream sky, and as the reader scrolls through they stretch upward
// and open, like a curtain, onto the dark and its stars. The geometry is the
// old sunrise's. The inks are the strip's: flat cream and red, nothing soft.
const LINES = [0.3, 0.5, 0.7]; // where each line rests, as a share of the height
const SKY = "243, 231, 207";
const LINE = "#c22a2a";

function draw(ctx, width, height, progress) {
  ctx.clearRect(0, 0, width, height);
  if (progress <= 0) return;

  const middle = width / 2;
  const bend = height * 0.8 * Math.min(1, progress * 2);
  // The lines thin out and go between 70% and 95% of the way through.
  const fade = progress > 0.7 ? Math.max(0, 1 - (progress - 0.7) / 0.25) : 1;
  if (fade <= 0) return;
  // The sky goes sooner, between 60% and 80%.
  const skyFade = progress < 0.6 ? 1 : Math.max(0, 1 - (progress - 0.6) / 0.2);

  LINES.forEach((at, index) => {
    const rest = height * at;
    // The middle line lifts the furthest.
    const peak = rest - bend * (1 - Math.abs(0.5 - at) * 2);

    if (skyFade > 0) {
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(width, 0);
      ctx.lineTo(width, rest);
      ctx.quadraticCurveTo(middle * 1.3, peak, middle, peak);
      ctx.quadraticCurveTo(middle * 0.7, peak, 0, rest);
      ctx.closePath();
      ctx.fillStyle = `rgba(${SKY}, ${(0.7 - index * 0.2) * skyFade * fade})`;
      ctx.fill();
    }

    ctx.beginPath();
    ctx.moveTo(0, rest);
    ctx.quadraticCurveTo(middle * 0.7, peak, middle, peak);
    ctx.quadraticCurveTo(middle * 1.3, peak, width, rest);
    ctx.globalAlpha = fade;
    ctx.strokeStyle = LINE;
    ctx.lineWidth = Math.max(2, 6 - progress * 4);
    ctx.lineCap = "round";
    ctx.stroke();
    ctx.globalAlpha = 1;
  });
}

const Horizon = () => {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    let frame = 0;

    const paint = () => {
      frame = 0;
      const box = canvas.getBoundingClientRect();
      // Nothing to draw while the whole of it is off the screen.
      if (box.bottom < 0 || box.top > window.innerHeight) return;
      const width = Math.round(box.width);
      const height = Math.round(box.height);
      if (canvas.width !== width || canvas.height !== height) {
        canvas.width = width;
        canvas.height = height;
      }
      // 0 as its top comes in at the foot of the screen, 1 once it has
      // scrolled its own height. Eased, so it starts and ends gently.
      const raw = Math.max(
        0,
        Math.min(1, (window.innerHeight - box.top) / box.height),
      );
      draw(ctx, width, height, raw * raw * (3 - 2 * raw));
    };

    const ask = () => {
      if (!frame) frame = requestAnimationFrame(paint);
    };

    ask();
    window.addEventListener("scroll", ask, { passive: true });
    window.addEventListener("resize", ask);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", ask);
      window.removeEventListener("resize", ask);
    };
  }, []);

  return <canvas ref={canvasRef} className="horizon-canvas" />;
};

export default Horizon;
