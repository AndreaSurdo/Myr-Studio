const container = document.getElementById('viewer-container-3d');
const modalOverlay = document.getElementById('modal-overlay-3d');
const closeBtn = document.getElementById('close-3d-btn');
const view3dBtn = document.getElementById('view-3d-btn');
const loadingBar = document.getElementById('loader-3d');
const progressBar = document.getElementById('progress-3d');
const errorBox = document.getElementById('viewer-error-3d');

let THREE = null;
let scene = null;
let camera = null;
let renderer = null;
let controls = null;
let bagModel = null;
let animationId = null;
let isInitializing = false;
let isOpen = false;
let openTimer = null;

function getModelPath() {
    const params = new URLSearchParams(window.location.search);
    const id = params.get('id') || '1';
    const product = window.MYR_PRODUCTS && window.MYR_PRODUCTS[id];
    return (product && product.model) || 'womens_flap_satchel_bag_satchel_style.glb';
}

function showError(message) {
    if (loadingBar) {
        loadingBar.style.display = 'none';
        loadingBar.classList.remove('indeterminate');
    }
    if (errorBox) {
        errorBox.textContent = message;
        errorBox.hidden = false;
    }
}

function clearError() {
    if (errorBox) {
        errorBox.hidden = true;
        errorBox.textContent = '';
    }
}

function setBackgroundScrollLocked(locked) {
    if (locked) {
        if (window.myrLenis && typeof window.myrLenis.stop === 'function') {
            window.myrLenis.stop();
        }
        document.body.style.overflow = 'hidden';
    } else {
        document.body.style.overflow = '';
        if (window.myrLenis && typeof window.myrLenis.start === 'function') {
            window.myrLenis.start();
        }
    }
}

function openViewer() {
    if (!modalOverlay) return;
    isOpen = true;
    clearError();
    modalOverlay.classList.add('active');
    modalOverlay.setAttribute('aria-hidden', 'false');
    setBackgroundScrollLocked(true);
    if (closeBtn) closeBtn.focus();

    if (!scene && !isInitializing) {
        setTimeout(() => {
            if (isOpen) init3D();
        }, 80);
    } else if (scene) {
        onWindowResize();
        if (renderer && renderer.domElement) {
            renderer.domElement.style.display = 'block';
        }
        startAnimate();
    }
}

function closeViewer() {
    if (!modalOverlay || !isOpen) return;
    isOpen = false;
    if (openTimer) {
        clearTimeout(openTimer);
        openTimer = null;
    }
    modalOverlay.classList.remove('active');
    modalOverlay.setAttribute('aria-hidden', 'true');
    setBackgroundScrollLocked(false);
    stopAnimate();
    if (view3dBtn) view3dBtn.focus();
}

function startAnimate() {
    if (animationId !== null || !isOpen || document.hidden) return;
    const tick = () => {
        if (!isOpen || document.hidden) {
            animationId = null;
            return;
        }
        animationId = requestAnimationFrame(tick);
        if (controls) controls.update();
        if (renderer && scene && camera) renderer.render(scene, camera);
    };
    animationId = requestAnimationFrame(tick);
}

function stopAnimate() {
    if (animationId !== null) {
        cancelAnimationFrame(animationId);
        animationId = null;
    }
}

function onWindowResize() {
    if (!camera || !renderer || !container) return;
    const width = container.clientWidth;
    const height = container.clientHeight;
    if (width === 0 || height === 0) return;
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    renderer.setSize(width, height);
}

async function init3D() {
    if (scene || isInitializing || !container) return;
    isInitializing = true;

    if (loadingBar) {
        loadingBar.style.display = 'block';
        loadingBar.classList.add('indeterminate');
    }

    try {
        const [threeMod, orbitMod, gltfMod] = await Promise.all([
            import('three'),
            import('three/addons/controls/OrbitControls.js'),
            import('three/addons/loaders/GLTFLoader.js')
        ]);

        THREE = threeMod;
        const { OrbitControls } = orbitMod;
        const { GLTFLoader } = gltfMod;

        const width = container.clientWidth || 900;
        const height = container.clientHeight || 600;

        scene = new THREE.Scene();
        scene.background = new THREE.Color(0xffffff);
        scene.fog = new THREE.Fog(0xffffff, 10, 50);

        camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 1000);
        camera.position.set(0, 2, 8);

        renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
        renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
        renderer.setSize(width, height);
        renderer.toneMapping = THREE.ACESFilmicToneMapping;
        renderer.toneMappingExposure = 1.25;
        renderer.shadowMap.enabled = true;
        renderer.shadowMap.type = THREE.PCFSoftShadowMap;
        container.appendChild(renderer.domElement);

        // Lighting
        scene.add(new THREE.AmbientLight(0xffffff, 0.8));

        const keyLight = new THREE.DirectionalLight(0xffffff, 1.5);
        keyLight.position.set(5, 10, 7.5);
        keyLight.castShadow = true;
        keyLight.shadow.mapSize.width = 2048;
        keyLight.shadow.mapSize.height = 2048;
        scene.add(keyLight);

        const fillLight = new THREE.DirectionalLight(0xffffff, 0.6);
        fillLight.position.set(-5, 5, 5);
        scene.add(fillLight);

        const backLight = new THREE.PointLight(0xffffff, 1, 100, 0);
        backLight.position.set(0, 5, -10);
        scene.add(backLight);

        // Controls
        controls = new OrbitControls(camera, renderer.domElement);
        controls.enableDamping = true;
        controls.dampingFactor = 0.05;
        controls.minDistance = 1;
        controls.maxDistance = 6;
        controls.target.set(0, 1, 0);

        // Floor
        const floorMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1, metalness: 0 });
        const floor = new THREE.Mesh(new THREE.PlaneGeometry(500, 500), floorMat);
        floor.rotation.x = -Math.PI / 2;
        floor.receiveShadow = true;
        scene.add(floor);

        // Environment
        const pmremGenerator = new THREE.PMREMGenerator(renderer);
        const envScene = new THREE.Scene();
        envScene.add(new THREE.HemisphereLight(0xffffff, 0x222222, 1));
        scene.environment = pmremGenerator.fromScene(envScene).texture;
        pmremGenerator.dispose();

        window.addEventListener('resize', onWindowResize, { passive: true });
        document.addEventListener('visibilitychange', () => {
            if (document.hidden) {
                stopAnimate();
            } else if (isOpen) {
                startAnimate();
            }
        });

        loadBag(GLTFLoader);
        startAnimate();
    } catch (err) {
        scene = null;
        showError('Unable to load the 3D viewer right now. Please check your connection and try again.');
    } finally {
        isInitializing = false;
    }
}

function loadBag(GLTFLoader) {
    const loader = new GLTFLoader();
    if (loadingBar) {
        loadingBar.style.display = 'block';
        loadingBar.classList.add('indeterminate');
    }
    if (progressBar) {
        progressBar.style.width = '0%';
    }

    loader.load(
        getModelPath(),
        (gltf) => {
            bagModel = gltf.scene;

            const box = new THREE.Box3().setFromObject(bagModel);
            const size = box.getSize(new THREE.Vector3());
            const center = box.getCenter(new THREE.Vector3());

            const maxDim = Math.max(size.x, size.y, size.z) || 1;
            const scale = 2.5 / maxDim;
            bagModel.scale.setScalar(scale);

            box.setFromObject(bagModel);
            box.getCenter(center);
            box.getSize(size);

            bagModel.position.set(-center.x, -box.min.y, -center.z);

            const fov = camera.fov * (Math.PI / 180);
            const cameraZ = ((Math.max(size.x, size.y) / 2) / Math.tan(fov / 2)) * 1.5;
            camera.position.set(0, size.y / 2 + 0.5, cameraZ);
            controls.target.set(0, size.y / 2, 0);
            controls.update();

            bagModel.traverse((node) => {
                if (node.isMesh) {
                    node.castShadow = true;
                    node.receiveShadow = true;
                    if (node.material) node.material.envMapIntensity = 1.0;
                }
            });

            scene.add(bagModel);
            if (loadingBar) {
                loadingBar.style.display = 'none';
                loadingBar.classList.remove('indeterminate');
            }
        },
        (xhr) => {
            if (!loadingBar || !progressBar) return;
            if (xhr.lengthComputable && xhr.total > 0) {
                loadingBar.classList.remove('indeterminate');
                progressBar.style.width = `${Math.min(100, (xhr.loaded / xhr.total) * 100)}%`;
            } else {
                loadingBar.classList.add('indeterminate');
            }
        },
        () => {
            showError('Could not load the 3D model. Please try again later.');
        }
    );
}

if (view3dBtn) {
    view3dBtn.addEventListener('click', () => {
        if (openTimer) clearTimeout(openTimer);
        openTimer = setTimeout(() => {
            openTimer = null;
            openViewer();
        }, 600);
    });
}

if (closeBtn) {
    closeBtn.addEventListener('click', closeViewer);
}

if (modalOverlay) {
    modalOverlay.addEventListener('click', (e) => {
        if (e.target === modalOverlay) closeViewer();
    });
}

document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && isOpen) {
        closeViewer();
    }
});
