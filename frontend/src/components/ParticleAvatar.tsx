
import { useEffect, useRef } from "react";
import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { MeshSurfaceSampler } from "three/addons/math/MeshSurfaceSampler.js";

const MODEL_URL =
  "https://d8j0ntlcm91z4.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/hf_20261115_071021_742152ba-5554-4270-9dc5-286bcff36a1a.glb";

export default function ParticleAvatar() {
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const scene = new THREE.Scene();

    const camera = new THREE.PerspectiveCamera(
      30,
      container.clientWidth / container.clientHeight,
      0.1,
      100
    );

    camera.position.set(0, -0.15, 6.5);
    camera.lookAt(0, -0.15, 0);

    const renderer = new THREE.WebGLRenderer({
      alpha: true,
      antialias: true,
      powerPreference: "high-performance",
    });

    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(container.clientWidth, container.clientHeight);
    renderer.setClearColor(0x000000, 0);

    container.appendChild(renderer.domElement);

    let points: THREE.Points | null = null;
    let animationId = 0;
    let targetX = 0;
    let targetY = 0;

    const pointerMove = (event: PointerEvent) => {
      targetX = (event.clientX / window.innerWidth - 0.5) * 0.25;
      targetY = (event.clientY / window.innerHeight - 0.5) * 0.12;
    };

    window.addEventListener("pointermove", pointerMove);

    const loader = new GLTFLoader();

    loader.load(
      MODEL_URL,
      (gltf) => {
        let mesh: THREE.Mesh | null = null;

        gltf.scene.traverse((object) => {
          if (!mesh && object instanceof THREE.Mesh) {
            mesh = object;
          }
        });

        if (!mesh) return;

        const geometry = (mesh as THREE.Mesh).geometry.clone();
        geometry.applyMatrix4((mesh as THREE.Mesh).matrixWorld);

        const sampler = new MeshSurfaceSampler(
          new THREE.Mesh(geometry)
        ).build();

        const count = 66000;
        const positions = new Float32Array(count * 3);
        const tempPosition = new THREE.Vector3();

        for (let i = 0; i < count; i++) {
          sampler.sample(tempPosition);

          positions[i * 3] = tempPosition.x * 2.8;
          positions[i * 3 + 1] = tempPosition.y * 2.8 - 0.68;
          positions[i * 3 + 2] = tempPosition.z * 2.8;
        }

        const particleGeometry = new THREE.BufferGeometry();
        particleGeometry.setAttribute(
          "position",
          new THREE.BufferAttribute(positions, 3)
        );

        const material = new THREE.PointsMaterial({
          color: 0xc9d4b8,
          size: 0.012,
          transparent: true,
          opacity: 0.85,
          sizeAttenuation: true,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        });

        points = new THREE.Points(particleGeometry, material);
        points.frustumCulled = false;
        scene.add(points);
      },
      undefined,
      (error) => {
        console.error("Could not load VoxMind particle model:", error);
      }
    );

    const animate = () => {
      animationId = requestAnimationFrame(animate);

      if (points) {
        points.rotation.y +=
          (targetX - points.rotation.y) * 0.025;

        points.rotation.x +=
          (-targetY - points.rotation.x) * 0.025;
      }

      renderer.render(scene, camera);
    };

    animate();

    const resize = () => {
      if (!container) return;

      camera.aspect =
        container.clientWidth / container.clientHeight;

      camera.updateProjectionMatrix();

      renderer.setSize(
        container.clientWidth,
        container.clientHeight
      );
    };

    window.addEventListener("resize", resize);

    return () => {
      cancelAnimationFrame(animationId);
      window.removeEventListener("resize", resize);
      window.removeEventListener("pointermove", pointerMove);

      if (points) {
        points.geometry.dispose();
        (points.material as THREE.Material).dispose();
      }

      renderer.dispose();
      renderer.domElement.remove();
    };
  }, []);

  return <div ref={containerRef} className="particle-avatar" />;
}
