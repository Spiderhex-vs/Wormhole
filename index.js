import * as THREE from "three";
import {OrbitControls} from "jsm/controls/OrbitControls.js";

import spline from "./src/spline.js";
import getStarfield from "./src/getStarfield.js";

import { EffectComposer } from "jsm/postprocessing/EffectComposer.js";
import { RenderPass } from "jsm/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "jsm/postprocessing/UnrealBloomPass.js";

const w = window.innerWidth;
const h = window.innerHeight;

const fov = 75;
const aspect = w / h;
const near = 0.1;
const far = 1000;
const camera = new THREE.PerspectiveCamera(fov, aspect, near, far);
camera.position.z = 20;

const scene = new THREE.Scene();
scene.fog = new THREE.FogExp2(0x000000, 0.35);

const renderer = new THREE.WebGLRenderer({antialias: true});
renderer.setSize(w, h);
document.body.appendChild(renderer.domElement);

renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.outputColorSpace = THREE.SRGBColorSpace;

const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.dampingFactor = 0.03;

// post-processing
const renderScene = new RenderPass(scene, camera);
const bloomPass = new UnrealBloomPass(new THREE.Vector2(w, h), 1.5, 0.4, 100);
bloomPass.threshold = 0.002;
bloomPass.strength = 3.5;
bloomPass.radius = 0;
const composer = new EffectComposer(renderer);
composer.addPass(renderScene);
composer.addPass(bloomPass);

// create a line geometry from the spline
const points = spline.getPoints(100);
const geometry = new THREE.BufferGeometry().setFromPoints(points);
const material = new THREE.LineBasicMaterial();
const line = new THREE.Line(geometry, material);
// scene.add(line);

//create a tube geometry from the spline
const tubeGeometry = new THREE.TubeGeometry(spline, 222, 0.65, 16, true);
const tubeMaterial = new THREE.MeshBasicMaterial({
    color: 0xff0000,
    transparent: true,
    opacity: 0.05, 
    side: THREE.DoubleSide

});
const tube = new THREE.Mesh(tubeGeometry, tubeMaterial);
scene.add(tube);

//create edges geometry from the spline
const edgesGeometry = new THREE.EdgesGeometry(tubeGeometry, 0.2);
const edgesMaterial = new THREE.LineBasicMaterial({
    color: 0xff0000
});
const edges = new THREE.LineSegments(edgesGeometry, edgesMaterial);
scene.add(edges);

const numBoxes = 55;
const size = 0.075;
const boxGeomerties = [
    new THREE.TorusGeometry( size, size * 0.4, 8, 16), 
    new THREE.BoxGeometry(size, size, size), 
    new THREE.DodecahedronGeometry(size),
    new THREE.TetrahedronGeometry(size)
];

for (let i = 0; i < numBoxes; i++) {
    const boxGeometry = boxGeomerties[i % boxGeomerties.length];
    const boxMaterial = new THREE.MeshBasicMaterial({
    color: 0xffffff,
    wireframe: true
    });
    const box = new THREE.Mesh(boxGeometry, boxMaterial);   
    const p = (i / numBoxes + Math.random() * 0.1) % 1;
    const pos = tubeGeometry.parameters.path.getPointAt(p);
    pos.x += Math.random() -0.4;
    pos.z += Math.random() -0.4;
    box.position.copy(pos);
    const rote = new THREE.Vector3(
        Math.random() * Math.PI, 
        Math.random() * Math.PI, 
        Math.random() * Math.PI
    )
    box.rotation.set(rote.x, rote.y, rote.z);
    const edges = new THREE.EdgesGeometry(boxGeometry, 0.2);
    const color = new THREE.Color().setHSL(1.0-p, 1, 0.5);
    const lineMat = new THREE.LineBasicMaterial({ color });
    const boxLines = new THREE.LineSegments(edges, lineMat);
    boxLines.position.copy(pos);
    boxLines.rotation.set(rote.x, rote.y, rote.z);
    scene.add(boxLines);
}

const stars = getStarfield({numStars: 5000});
scene.add(stars);

function updateCamera (t) {
    const time = t * 0.1; 
    const looptime = 4 * 1000;
    const progress = (time % looptime) / looptime;
    const pos = tubeGeometry.parameters.path.getPointAt(progress);
    const lookAtPos = tubeGeometry.parameters.path.getPointAt((progress + 0.03) % 1);

    camera.position.copy(pos);
    camera.lookAt(lookAtPos);
}

function animate(t = 0) {
    requestAnimationFrame(animate);
    const hue = (t * 0.00005) % 1;
    edgesMaterial.color.setHSL(hue, 1.0, 0.5);
    tubeMaterial.color.setHSL(hue, 1.0, 0.5);
    updateCamera(t);
    composer.render(scene, camera);
    controls.update();
}

animate();

function handleWindowResize () {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
}
window.addEventListener('resize', handleWindowResize, false);