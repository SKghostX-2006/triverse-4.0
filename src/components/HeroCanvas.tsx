import { useEffect, useRef } from 'react';

export default function HeroCanvas() {
    const canvasRef = useRef<HTMLCanvasElement | null>(null);

    useEffect(() => {
        const canvas = canvasRef.current;
        if (!canvas) return;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;

        let animationFrameId: number;
        let width = (canvas.width = canvas.offsetWidth);
        let height = (canvas.height = canvas.offsetHeight);

        const handleResize = () => {
            if (!canvas) return;
            width = canvas.width = canvas.offsetWidth;
            height = canvas.height = canvas.offsetHeight;
        };
        window.addEventListener('resize', handleResize);

        const phi = (1 + Math.sqrt(5)) / 2;
        const rawVertices = [
            [-1, phi, 0], [1, phi, 0], [-1, -phi, 0], [1, -phi, 0],
            [0, -1, phi], [0, 1, phi], [0, -1, -phi], [0, 1, -phi],
            [phi, 0, -1], [phi, 0, 1], [-phi, 0, -1], [-phi, 0, 1],
        ];

        const edges: [number, number][] = [];
        for (let i = 0; i < rawVertices.length; i++) {
            for (let j = i + 1; j < rawVertices.length; j++) {
                const dx = rawVertices[i][0] - rawVertices[j][0];
                const dy = rawVertices[i][1] - rawVertices[j][1];
                const dz = rawVertices[i][2] - rawVertices[j][2];
                const dist = Math.hypot(dx, dy, dz);
                if (Math.abs(dist - 2) < 0.05) edges.push([i, j]);
            }
        }

        const particles = Array.from({ length: 65 }, () => ({
            x: (Math.random() - 0.5) * 600,
            y: (Math.random() - 0.5) * 600,
            z: (Math.random() - 0.5) * 600,
            size: Math.random() * 1.8 + 0.5,
        }));

        let angleX = 0.4;
        let angleY = 0.6;
        let targetMouseX = 0;
        let targetMouseY = 0;

        const handleMouseMove = (e: MouseEvent) => {
            const rect = canvas.getBoundingClientRect();
            targetMouseX = ((e.clientX - rect.left) / width - 0.5) * 1.2;
            targetMouseY = ((e.clientY - rect.top) / height - 0.5) * 1.2;
        };
        window.addEventListener('mousemove', handleMouseMove);

        const project = (x: number, y: number, z: number, scale: number) => {
            const cosY = Math.cos(angleY);
            const sinY = Math.sin(angleY);
            const x1 = x * cosY - z * sinY;
            const z1 = z * cosY + x * sinY;

            const cosX = Math.cos(angleX);
            const sinX = Math.sin(angleX);
            const y2 = y * cosX - z1 * sinX;
            const z2 = z1 * cosX + y * sinX;

            const fov = 500;
            const factor = fov / (fov + z2 + 250);
            return {
                px: width / 2 + x1 * scale * factor,
                py: height / 2 + y2 * scale * factor,
                depth: z2,
            };
        };

        const render = () => {
            ctx.clearRect(0, 0, width, height);

            angleY += 0.004 + (targetMouseX - angleY) * 0.02;
            angleX += 0.002 + (targetMouseY - angleX) * 0.02;

            const coreRadius = Math.min(width, height) * 0.19;

            particles.forEach((p) => {
                const { px, py } = project(p.x, p.y, p.z, 1);
                ctx.beginPath();
                ctx.arc(px, py, p.size, 0, Math.PI * 2);
                ctx.fillStyle = 'rgba(168, 85, 247, 0.45)';
                ctx.fill();
            });

            const projected = rawVertices.map(([vx, vy, vz]) =>
                project(vx, vy, vz, coreRadius)
            );

            edges.forEach(([a, b]) => {
                const p1 = projected[a];
                const p2 = projected[b];
                const grad = ctx.createLinearGradient(p1.px, p1.py, p2.px, p2.py);
                grad.addColorStop(0, 'rgba(56, 189, 248, 0.75)');
                grad.addColorStop(1, 'rgba(168, 85, 247, 0.55)');

                ctx.beginPath();
                ctx.moveTo(p1.px, p1.py);
                ctx.lineTo(p2.px, p2.py);
                ctx.strokeStyle = grad;
                ctx.lineWidth = 1.5;
                ctx.stroke();
            });

            projected.forEach((p) => {
                ctx.beginPath();
                ctx.arc(p.px, p.py, 3.2, 0, Math.PI * 2);
                ctx.fillStyle = '#38bdf8';
                ctx.shadowColor = '#38bdf8';
                ctx.shadowBlur = 10;
                ctx.fill();
                ctx.shadowBlur = 0;
            });

            animationFrameId = requestAnimationFrame(render);
        };

        render();

        return () => {
            cancelAnimationFrame(animationFrameId);
            window.removeEventListener('resize', handleResize);
            window.removeEventListener('mousemove', handleMouseMove);
        };
    }, []);

    return (
        <canvas
            ref={canvasRef}
            className="h-full w-full opacity-85"
            aria-hidden="true"
        />
    );
}