"use client";
// @ts-nocheck
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import "./game.css";

type Controls = "up" | "down" | "left" | "right";

export default function PlayPage() {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const held = useRef(new Set<Controls>());
  const actions = useRef({ pass: 0, shoot: 0 });
  const [score, setScore] = useState({ blue: 0, red: 0 });
  const [clock, setClock] = useState(0);
  const [ready, setReady] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let disposed = false;
    let renderer: any;
    let frame = 0;
    let cleanup: (() => void) | undefined;

    const start = async () => {
      try {
        const THREE = await import("three");
        if (disposed || !mountRef.current) return;

        const scene = new THREE.Scene();
        scene.background = new THREE.Color("#07111d");
        scene.fog = new THREE.Fog("#07111d", 42, 105);

        const camera = new THREE.PerspectiveCamera(48, 1, 0.1, 180);
        camera.position.set(0, 28, 38);
        camera.lookAt(0, 0, -1);

        renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false });
        renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.6));
        renderer.shadowMap.enabled = true;
        renderer.shadowMap.type = THREE.PCFSoftShadowMap;
        renderer.outputColorSpace = THREE.SRGBColorSpace;
        renderer.toneMapping = THREE.ACESFilmicToneMapping;
        renderer.toneMappingExposure = 1.15;
        mountRef.current.appendChild(renderer.domElement);

        scene.add(new THREE.HemisphereLight(0xd8e8ff, 0x17251b, 2.1));
        const keyLight = new THREE.DirectionalLight(0xffffff, 3.1);
        keyLight.position.set(-18, 34, 16);
        keyLight.castShadow = true;
        keyLight.shadow.mapSize.set(1024, 1024);
        scene.add(keyLight);
        const blueLight = new THREE.PointLight(0x2d8dff, 95, 65);
        blueLight.position.set(-25, 12, -8);
        scene.add(blueLight);
        const goldLight = new THREE.PointLight(0xffbd55, 75, 65);
        goldLight.position.set(25, 12, 8);
        scene.add(goldLight);

        const grass = new THREE.Mesh(
          new THREE.PlaneGeometry(62, 40),
          new THREE.MeshStandardMaterial({ color: "#17633c", roughness: 0.94 })
        );
        grass.rotation.x = -Math.PI / 2;
        grass.receiveShadow = true;
        scene.add(grass);

        const stripeMat = new THREE.MeshStandardMaterial({ color: "#ffffff", roughness: 1 });
        for (let i = 0; i < 10; i++) {
          const stripe = new THREE.Mesh(new THREE.PlaneGeometry(6.2, 40), new THREE.MeshStandardMaterial({ color: i % 2 ? "#17633c" : "#1a7043", roughness: 1 }));
          stripe.rotation.x = -Math.PI / 2;
          stripe.position.set(-27.9 + i * 6.2, 0.008, 0);
          scene.add(stripe);
        }

        const lineMat = new THREE.LineBasicMaterial({ color: "#e7f1e8", transparent: true, opacity: 0.92 });
        const drawLine = (points: number[][], closed = false) => {
          const geometry = new THREE.BufferGeometry().setFromPoints(points.map(p => new THREE.Vector3(p[0], 0.035, p[1])));
          const line = closed ? new THREE.LineLoop(geometry, lineMat) : new THREE.Line(geometry, lineMat);
          scene.add(line);
          return line;
        };
        drawLine([[-29, -18], [29, -18], [29, 18], [-29, 18]], true);
        drawLine([[0, -18], [0, 18]]);
        drawLine([[0, 0], [0, 0]], true);
        const centerCircle = new THREE.Mesh(new THREE.RingGeometry(5.95, 6.08, 64), new THREE.MeshBasicMaterial({ color: "#e7f1e8", side: THREE.DoubleSide }));
        centerCircle.rotation.x = -Math.PI / 2;
        centerCircle.position.y = 0.04;
        scene.add(centerCircle);
        drawLine([[-29, -9], [-20, -9], [-20, 9], [-29, 9]], true);
        drawLine([[29, -9], [20, -9], [20, 9], [29, 9]], true);
        drawLine([[-29, -4], [-25, -4], [-25, 4], [-29, 4]], true);
        drawLine([[29, -4], [25, -4], [25, 4], [29, 4]], true);

        const standMat = new THREE.MeshStandardMaterial({ color: "#111d2a", roughness: 0.88 });
        const standGlow = new THREE.MeshStandardMaterial({ color: "#26394d", roughness: 0.8 });
        for (const side of [-1, 1]) {
          for (let tier = 0; tier < 4; tier++) {
            const stand = new THREE.Mesh(new THREE.BoxGeometry(66, 1.1, 3.1), tier % 2 ? standMat : standGlow);
            stand.position.set(0, 1.2 + tier * 1.05, side * (21 + tier * 1.15));
            stand.castShadow = true;
            scene.add(stand);
          }
        }
        for (const side of [-1, 1]) {
          const stand = new THREE.Mesh(new THREE.BoxGeometry(3.2, 5.5, 45), standMat);
          stand.position.set(side * 33, 2.8, 0);
          scene.add(stand);
        }

        const makeGoal = (z: number) => {
          const goal = new THREE.Group();
          const postMat = new THREE.MeshStandardMaterial({ color: "#f3f6f8", metalness: 0.28, roughness: 0.3 });
          const postGeo = new THREE.CylinderGeometry(0.12, 0.12, 3.2, 10);
          for (const x of [-3.7, 3.7]) {
            const post = new THREE.Mesh(postGeo, postMat);
            post.position.set(x, 1.6, z);
            goal.add(post);
          }
          const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 7.4, 10), postMat);
          bar.rotation.z = Math.PI / 2;
          bar.position.set(0, 3.2, z);
          goal.add(bar);
          const net = new THREE.Mesh(new THREE.BoxGeometry(7.3, 3.1, 1.4), new THREE.MeshBasicMaterial({ color: "#dbe7ee", wireframe: true, transparent: true, opacity: 0.18 }));
          net.position.set(0, 1.55, z + (z < 0 ? -0.65 : 0.65));
          goal.add(net);
          scene.add(goal);
        };
        makeGoal(-19.5);
        makeGoal(19.5);

        const makePlayer = (color: string, trim: string, x: number, z: number, number: number) => {
          const group = new THREE.Group();
          const body = new THREE.Mesh(
            new THREE.CapsuleGeometry(0.48, 0.72, 4, 8),
            new THREE.MeshStandardMaterial({ color, roughness: 0.55, metalness: 0.05 })
          );
          body.position.y = 1.05;
          body.castShadow = true;
          group.add(body);
          const head = new THREE.Mesh(new THREE.SphereGeometry(0.31, 16, 12), new THREE.MeshStandardMaterial({ color: "#c98d67", roughness: 0.8 }));
          head.position.y = 1.85;
          head.castShadow = true;
          group.add(head);
          const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.72, 0.06), new THREE.MeshStandardMaterial({ color: trim, metalness: 0.3, roughness: 0.4 }));
          stripe.position.set(0, 1.05, -0.47);
          group.add(stripe);
          const shorts = new THREE.Mesh(new THREE.BoxGeometry(0.78, 0.34, 0.52), new THREE.MeshStandardMaterial({ color: "#101722" }));
          shorts.position.y = 0.52;
          group.add(shorts);
          const marker = new THREE.Mesh(new THREE.RingGeometry(0.68, 0.82, 32), new THREE.MeshBasicMaterial({ color: trim, side: THREE.DoubleSide }));
          marker.rotation.x = -Math.PI / 2;
          marker.position.y = 0.05;
          group.add(marker);
          group.position.set(x, 0, z);
          group.userData.number = number;
          scene.add(group);
          return group;
        };

        const blue = [
          makePlayer("#176de0", "#7bc5ff", 0, 10, 9),
          makePlayer("#176de0", "#7bc5ff", -12, 7, 3),
          makePlayer("#176de0", "#7bc5ff", 12, 7, 7),
          makePlayer("#176de0", "#7bc5ff", -6, 15, 11),
          makePlayer("#176de0", "#7bc5ff", 6, 15, 10)
        ];
        const red = [
          makePlayer("#c43b4b", "#ffb7a9", 0, -10, 1),
          makePlayer("#c43b4b", "#ffb7a9", -12, -7, 4),
          makePlayer("#c43b4b", "#ffb7a9", 12, -7, 6),
          makePlayer("#c43b4b", "#ffb7a9", -6, -15, 8),
          makePlayer("#c43b4b", "#ffb7a9", 6, -15, 5)
        ];
        const controlled = blue[0];

        const ball = new THREE.Mesh(
          new THREE.SphereGeometry(0.42, 24, 18),
          new THREE.MeshStandardMaterial({ color: "#f4f5ee", roughness: 0.34, metalness: 0.08 })
        );
        ball.position.set(0, 0.45, 0);
        ball.castShadow = true;
        scene.add(ball);
        const ballMark = new THREE.Mesh(new THREE.SphereGeometry(0.425, 12, 10), new THREE.MeshBasicMaterial({ color: "#18212a", wireframe: true, transparent: true, opacity: 0.38 }));
        ball.add(ballMark);

        const velocity = new THREE.Vector3();
        let possession: any = null;
        let lastPass = 0;
        let lastShoot = 0;
        let elapsed = 0;
        let lastClock = -1;
        let lastTime = performance.now();
        const clamp = (v: number, min: number, max: number) => Math.max(min, Math.min(max, v));

        const onKeyDown = (event: KeyboardEvent) => {
          const key = event.key.toLowerCase();
          if (["arrowup", "arrowdown", "arrowleft", "arrowright", " "].includes(key)) event.preventDefault();
          if (key === "w" || key === "arrowup") held.current.add("up");
          if (key === "s" || key === "arrowdown") held.current.add("down");
          if (key === "a" || key === "arrowleft") held.current.add("left");
          if (key === "d" || key === "arrowright") held.current.add("right");
          if (key === " " || key === "x") actions.current.pass++;
          if (key === "enter" || key === "j") actions.current.shoot++;
        };
        const onKeyUp = (event: KeyboardEvent) => {
          const key = event.key.toLowerCase();
          if (key === "w" || key === "arrowup") held.current.delete("up");
          if (key === "s" || key === "arrowdown") held.current.delete("down");
          if (key === "a" || key === "arrowleft") held.current.delete("left");
          if (key === "d" || key === "arrowright") held.current.delete("right");
        };
        window.addEventListener("keydown", onKeyDown);
        window.addEventListener("keyup", onKeyUp);

        const resize = () => {
          if (!mountRef.current || !renderer) return;
          const width = mountRef.current.clientWidth;
          const height = mountRef.current.clientHeight;
          camera.aspect = width / Math.max(height, 1);
          camera.updateProjectionMatrix();
          renderer.setSize(width, height, false);
        };
        const observer = new ResizeObserver(resize);
        observer.observe(mountRef.current);
        resize();

        const resetAfterGoal = (team: "blue" | "red") => {
          setScore(current => ({ ...current, [team]: current[team] + 1 }));
          ball.position.set(0, 0.45, 0);
          velocity.set(0, 0, 0);
          possession = null;
          blue.forEach((p, i) => p.position.set([0, -12, 12, -6, 6][i], 0, [10, 7, 7, 15, 15][i]));
          red.forEach((p, i) => p.position.set([0, -12, 12, -6, 6][i], 0, [-10, -7, -7, -15, -15][i]));
        };

        const animate = () => {
          if (disposed) return;
          frame = requestAnimationFrame(animate);
          const now = performance.now();
          const dt = Math.min((now - lastTime) / 1000, 0.035);
          lastTime = now;
          elapsed += dt;
          const shownClock = Math.floor(elapsed);
          if (shownClock !== lastClock) {
            lastClock = shownClock;
            setClock(shownClock);
          }

          const move = new THREE.Vector3(
            (held.current.has("right") ? 1 : 0) - (held.current.has("left") ? 1 : 0),
            0,
            (held.current.has("down") ? 1 : 0) - (held.current.has("up") ? 1 : 0)
          );
          if (move.lengthSq() > 0) {
            move.normalize();
            controlled.position.addScaledVector(move, 8.5 * dt);
            controlled.position.x = clamp(controlled.position.x, -27, 27);
            controlled.position.z = clamp(controlled.position.z, -16.5, 16.5);
            controlled.rotation.y = Math.atan2(move.x, move.z);
          }

          // Simple formation movement for the supporting team.
          blue.slice(1).forEach((p, i) => {
            const targetX = [-11, 11, -6, 6][i] + controlled.position.x * 0.12;
            const targetZ = [7, 7, 14, 14][i] + controlled.position.z * 0.08;
            p.position.x += (targetX - p.position.x) * Math.min(1, dt * 0.65);
            p.position.z += (targetZ - p.position.z) * Math.min(1, dt * 0.65);
          });

          const nearestRed = red.reduce((best, p) => p.position.distanceTo(ball.position) < best.position.distanceTo(ball.position) ? p : best, red[0]);
          const chase = new THREE.Vector3(ball.position.x, 0, ball.position.z).sub(nearestRed.position);
          if (chase.length() > 1.25) {
            chase.normalize();
            nearestRed.position.addScaledVector(chase, 4.2 * dt);
            nearestRed.rotation.y = Math.atan2(chase.x, chase.z);
          } else if (possession !== nearestRed && velocity.length() < 5) {
            possession = nearestRed;
            velocity.set(0, 0, 0);
          }
          red.slice(1).forEach((p, i) => {
            const targetX = [-12, 12, -6, 6][i] - ball.position.x * 0.08;
            const targetZ = [-7, -7, -14, -14][i];
            p.position.x += (targetX - p.position.x) * Math.min(1, dt * 0.45);
            p.position.z += (targetZ - p.position.z) * Math.min(1, dt * 0.45);
          });

          if (possession === controlled) {
            ball.position.set(controlled.position.x, 0.45, controlled.position.z - 0.95);
          } else if (possession === nearestRed) {
            ball.position.set(nearestRed.position.x, 0.45, nearestRed.position.z + 0.95);
          } else {
            ball.position.addScaledVector(velocity, dt);
            velocity.multiplyScalar(Math.pow(0.985, dt * 60));
            if (ball.position.y > 0.45) velocity.y -= 9.8 * dt;
            ball.position.y += velocity.y * dt;
            if (ball.position.y < 0.45) {
              ball.position.y = 0.45;
              velocity.y = Math.abs(velocity.y) > 1.2 ? Math.abs(velocity.y) * 0.38 : 0;
            }
            if (ball.position.x < -29 || ball.position.x > 29) velocity.x *= -0.65;
            if (ball.position.z < -18.6 || ball.position.z > 18.6) {
              if (Math.abs(ball.position.x) > 4.1) velocity.z *= -0.65;
            }
            ball.position.x = clamp(ball.position.x, -29, 29);
            ball.position.z = clamp(ball.position.z, -19, 19);
            if (ball.position.distanceTo(controlled.position) < 1.35 && velocity.length() < 7) possession = controlled;
          }

          if (actions.current.pass !== lastPass) {
            lastPass = actions.current.pass;
            possession = null;
            velocity.set(controlled.position.x * -0.12, 0.4, -14);
          }
          if (actions.current.shoot !== lastShoot) {
            lastShoot = actions.current.shoot;
            possession = null;
            const aim = new THREE.Vector3(-ball.position.x * 0.16, 0.7, -1).normalize();
            velocity.copy(aim.multiplyScalar(23));
          }

          // The keeper guards the goal and reacts to shots.
          const keeper = red[0];
          keeper.position.x += (clamp(ball.position.x, -3.1, 3.1) - keeper.position.x) * Math.min(1, dt * 2.2);
          keeper.position.z = -17.1;
          const blueKeeper = blue[4];
          blueKeeper.position.x += (clamp(ball.position.x, -3.1, 3.1) - blueKeeper.position.x) * Math.min(1, dt * 1.6);
          blueKeeper.position.z = 17.1;

          if (ball.position.z < -19.1 && Math.abs(ball.position.x) < 3.8) resetAfterGoal("blue");
          if (ball.position.z > 19.1 && Math.abs(ball.position.x) < 3.8) resetAfterGoal("red");

          ball.rotation.x += velocity.z * dt * 0.45;
          ball.rotation.z -= velocity.x * dt * 0.45;
          camera.position.x += (controlled.position.x * 0.22 - camera.position.x) * Math.min(1, dt * 1.2);
          camera.lookAt(controlled.position.x * 0.12, 0, -1);
          renderer.render(scene, camera);
        };

        setReady(true);
        animate();
        cleanup = () => {
          cancelAnimationFrame(frame);
          observer.disconnect();
          window.removeEventListener("keydown", onKeyDown);
          window.removeEventListener("keyup", onKeyUp);
          scene.traverse((object: any) => {
            object.geometry?.dispose?.();
            if (Array.isArray(object.material)) object.material.forEach((m: any) => m.dispose?.());
            else object.material?.dispose?.();
          });
          renderer?.dispose();
          renderer?.domElement?.remove();
        };
      } catch (err) {
        console.error(err);
        setError("تعذر تشغيل الرسوميات ثلاثية الأبعاد على هذا الجهاز أو المتصفح.");
      }
    };

    start();
    return () => {
      disposed = true;
      cleanup?.();
      if (renderer) renderer.dispose();
    };
  }, []);

  const press = (control: Controls) => held.current.add(control);
  const release = (control: Controls) => held.current.delete(control);

  return (
    <main className="cr7-game" dir="rtl">
      <div className="game-canvas" ref={mountRef} />
      <div className="game-vignette" />
      <header className="game-topbar">
        <Link className="game-exit" href="/hub"> <span>‹</span> الخروج للمركز </Link>
        <div className="game-scoreboard">
          <div className="score-team"><i className="team-dot blue-dot"/> CR7 BLUE</div>
          <strong>{score.blue} <small>—</small> {score.red}</strong>
          <div className="score-team"><i className="team-dot red-dot"/> CR7 RED</div>
        </div>
        <div className="game-clock"><span>مباراة تجريبية</span><b>{String(Math.floor(clock / 60)).padStart(2, "0")}:{String(clock % 60).padStart(2, "0")}</b></div>
      </header>

      <div className="game-hud-left">
        <span className="live-dot"/> <b>CR7 MATCH ENGINE</b>
        <small>{ready ? "المباراة تعمل" : error || "جاري تجهيز الملعب"}</small>
      </div>

      <section className="game-instructions">
        <span>تحكم الكمبيوتر</span>
        <b>W A S D</b>
        <small>Space تمرير · Enter تسديد</small>
      </section>

      <div className="mobile-controls">
        <div className="move-pad">
          <button onPointerDown={() => press("up")} onPointerUp={() => release("up")} onPointerLeave={() => release("up")} aria-label="للأمام">▲</button>
          <div>
            <button onPointerDown={() => press("left")} onPointerUp={() => release("left")} onPointerLeave={() => release("left")} aria-label="يسار">◀</button>
            <button onPointerDown={() => press("down")} onPointerUp={() => release("down")} onPointerLeave={() => release("down")} aria-label="للخلف">▼</button>
            <button onPointerDown={() => press("right")} onPointerUp={() => release("right")} onPointerLeave={() => release("right")} aria-label="يمين">▶</button>
          </div>
        </div>
        <div className="action-pad">
          <button className="pass-action" onPointerDown={() => { actions.current.pass++; }}>تمرير</button>
          <button className="shoot-action" onPointerDown={() => { actions.current.shoot++; }}>تسديد</button>
        </div>
      </div>
      <footer className="game-footer">
        <span>PROTOTYPE 0.1</span>
        <span>5 ضد 5 · تحكم مباشر · خصم تجريبي</span>
      </footer>
    </main>
  );
}
