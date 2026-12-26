import * as THREE from
"https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js";

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x87b8d5);
scene.fog = new THREE.Fog(0x87b8d5, 60, 180);

const camera = new THREE.PerspectiveCamera(
    70, innerWidth / innerHeight, 0.1, 300
);

const renderer = new THREE.WebGLRenderer({
    antialias: true
});

renderer.setSize(innerWidth, innerHeight);
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
document.body.appendChild(renderer.domElement);

scene.add(new THREE.HemisphereLight(0xffffff, 0x394b36, 2));

const sun = new THREE.DirectionalLight(0xffffff, 3);
sun.position.set(40, 70, 30);
sun.castShadow = true;
scene.add(sun);

function material(color) {
    return new THREE.MeshStandardMaterial({ color });
}

const groundMat = material(0x4b7650);
const roadMat = material(0x292e35);
const buildingMat = material(0x929da8);
const glassMat = material(0x24516b);
const whiteMat = material(0xffffff);

function box(x, y, z, sx, sy, sz, mat) {
    const mesh = new THREE.Mesh(
        new THREE.BoxGeometry(sx, sy, sz), mat
    );
    mesh.position.set(x, y, z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    scene.add(mesh);
    return mesh;
}

// Земля
box(0, -0.6, 0, 220, 1, 220, groundMat);

// Дороги
box(0, -0.05, 0, 15, 0.2, 210, roadMat);
box(0, -0.04, 0, 210, 0.2, 15, roadMat);

// Разметка
for (let i = -90; i <= 90; i += 12) {
    box(0, 0.07, i, 0.2, 0.03, 5, whiteMat);
}

// Город
for (let x = -3; x <= 3; x++) {
    for (let z = -3; z <= 3; z++) {

        if (Math.abs(x) <= 1 && Math.abs(z) <= 1)
            continue;

        const px = x * 27;
        const pz = z * 27;
        const height = 8 + Math.random() * 20;

        box(
            px, height / 2, pz,
            13, height, 13,
            buildingMat
        );

        for (let y = 2; y < height; y += 3) {
            box(px + 6.6, y, pz, 0.1, 1.3, 2, glassMat);
            box(px - 6.6, y, pz, 0.1, 1.3, 2, glassMat);
            box(px, y, pz + 6.6, 2, 1.3, 0.1, glassMat);
            box(px, y, pz - 6.6, 2, 1.3, 0.1, glassMat);
        }
    }
}

// Больница
const hospital = box(
    28, 5, 0, 22, 10, 24, whiteMat
);

box(28, 10.2, 0, 7, 0.4, 1.5, material(0xe33434));
box(28, 10.2, 0, 1.5, 0.4, 7, material(0xe33434));

// Персонаж
const player = new THREE.Group();
scene.add(player);

const bodyMat = material(0x1766bb);
const skinMat = material(0xe1ae83);

const torso = new THREE.Mesh(
    new THREE.BoxGeometry(0.8, 1.1, 0.4), bodyMat
);
torso.position.y = 1.45;
player.add(torso);

const head = new THREE.Mesh(
    new THREE.SphereGeometry(0.28, 20, 20), skinMat
);
head.position.y = 2.2;
player.add(head);

const limbs = [];

function limb(x, y, length, radius) {
    const mesh = new THREE.Mesh(
        new THREE.CylinderGeometry(radius, radius, length, 12),
        skinMat
    );

    mesh.position.set(x, y, 0);
    player.add(mesh);
    limbs.push(mesh);
    return mesh;
}

const leftArm = limb(-0.55, 1.4, 0.9, 0.12);
const rightArm = limb(0.55, 1.4, 0.9, 0.12);
const leftLeg = limb(-0.23, 0.45, 0.9, 0.15);
const rightLeg = limb(0.23, 0.45, 0.9, 0.15);

player.position.set(0, 0, 0);

// Пострадавший
const victim = new THREE.Mesh(
    new THREE.CapsuleGeometry(0.35, 0.8, 4, 8),
    material(0xb52d2d)
);

victim.position.set(0, 0.8, 28);
scene.add(victim);

// Аптечка
const medkit = box(
    -4, 0.5, 24, 0.8, 0.6, 0.8,
    material(0xffffff)
);

let medkits = 0;
let rescues = 0;
let ragdoll = false;
let ragdollVelocity = 0;

let moveX = 0;
let moveZ = 0;

const joystick = document.getElementById("joystick");

let touchStart = null;

joystick.addEventListener("pointerdown", e => {
    touchStart = { x: e.clientX, y: e.clientY };
    joystick.setPointerCapture(e.pointerId);
});

joystick.addEventListener("pointermove", e => {
    if (!touchStart) return;

    moveX = THREE.MathUtils.clamp(
        (e.clientX - touchStart.x) / 45, -1, 1
    );

    moveZ = THREE.MathUtils.clamp(
        (touchStart.y - e.clientY) / 45, -1, 1
    );
});

function stopMove() {
    touchStart = null;
    moveX = 0;
    moveZ = 0;
}

joystick.addEventListener("pointerup", stopMove);
joystick.addEventListener("pointercancel", stopMove);

// Клавиатура
const keys = {};

addEventListener("keydown", e => {
    keys[e.key.toLowerCase()] = true;

    if (e.key.toLowerCase() === "r")
        toggleRagdoll();

    if (e.key.toLowerCase() === "e")
        interact();
});

addEventListener("keyup", e => {
    keys[e.key.toLowerCase()] = false;
});

document.getElementById("ragdoll")
    .onclick = toggleRagdoll;

document.getElementById("interact")
    .onclick = interact;

function toggleRagdoll() {
    ragdoll = !ragdoll;
    ragdollVelocity = ragdoll ? 5 : 0;

    document.getElementById("message").textContent =
        ragdoll ? "RAGDOLL: включён" : "Вы поднялись";
}

function interact() {
    const distance = player.position.distanceTo(victim.position);

    if (distance < 3 && medkits > 0) {
        rescues++;
        medkits--;
        scene.remove(victim);

        document.getElementById("message").textContent =
            "Пострадавший спасён!";

    } else if (player.position.distanceTo(medkit.position) < 3) {
        medkits++;
        scene.remove(medkit);

        document.getElementById("message").textContent =
            "Аптечка подобрана!";
    } else {
        document.getElementById("message").textContent =
            "Подойди ближе к объекту";
    }
}

const clock = new THREE.Clock();

function animate() {
    requestAnimationFrame(animate);

    const dt = Math.min(clock.getDelta(), 0.04);

    if (!ragdoll) {
        let x = moveX;
        let z = moveZ;

        if (keys["w"]) z += 1;
        if (keys["s"]) z -= 1;
        if (keys["a"]) x -= 1;
        if (keys["d"]) x += 1;

        const direction = new THREE.Vector3(x, 0, -z);

        if (direction.length() > 0.1) {
            direction.normalize();

            player.position.addScaledVector(
                direction, 6 * dt
            );

            player.rotation.y = Math.atan2(
                direction.x, direction.z
            );
        }

        limbs.forEach((arm, i) => {
            if (i < 2)
                arm.rotation.z = Math.sin(clock.elapsedTime * 8) * 0.2;
        });

    } else {
        ragdollVelocity -= 12 * dt;
        player.position.y += ragdollVelocity * dt;

        if (player.position.y < -0.8)
            player.position.y = -0.8;

        player.rotation.z = THREE.MathUtils.lerp(
            player.rotation.z, 1.3, 3 * dt
        );

        limbs.forEach((arm, i) => {
            arm.rotation.z = Math.sin(clock.elapsedTime * 5 + i) * 1.1;
        });
    }

    const cameraTarget = new THREE.Vector3(
        player.position.x,
        player.position.y + 3,
        player.position.z + 7
    );

    camera.position.lerp(cameraTarget, 5 * dt);
    camera.lookAt(
        player.position.x,
        player.position.y + 1,
        player.position.z
    );

    document.getElementById("stats").textContent =
        `Спасено: ${rescues} | Аптечки: ${medkits}`;

    renderer.render(scene, camera);
}

addEventListener("resize", () => {
    camera.aspect = innerWidth / innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(innerWidth, innerHeight);
});

document.getElementById("loading").style.display = "none";

animate();
