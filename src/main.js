import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { VRM, VRMLoaderPlugin, VRMUtils } from '@pixiv/three-vrm';
import { VRMCharacter } from './vrmCharacter.js';
import { ChatManager } from './chatManager.js';
import { EmotionController } from './emotionController.js';
import { GestureController } from './gestureController.js';

class App {
    constructor() {
        this.scene = null;
        this.camera = null;
        this.renderer = null;
        this.character = null;
        this.chatManager = null;
        this.emotionController = null;
        this.gestureController = null;
        this.clock = new THREE.Clock();

        this.init();
    }

    init() {
        this.setupScene();
        this.setupEventListeners();
        this.animate();

        // Initialize managers
        this.emotionController = new EmotionController();
        this.gestureController = new GestureController();
        this.chatManager = new ChatManager(this.emotionController, this.gestureController, this);

        // Auto-load default.vrm if it exists
        this.autoLoadDefaultVRM();
    }

    async autoLoadDefaultVRM() {
        const defaultVRM = import.meta.env.VITE_DEFAULT_VRM || 'default.vrm';
        try {
            const response = await fetch(`/${defaultVRM}`);
            if (response.ok) {
                const blob = await response.blob();
                const file = new File([blob], defaultVRM, { type: 'application/octet-stream' });
                await this.loadVRM(file);
                console.log(`Auto-loaded ${defaultVRM}`);
            }
        } catch (error) {
            console.log(`No ${defaultVRM} found, waiting for user upload`);
        }
    }

    setupScene() {
        const container = document.getElementById('canvas-container');

        // Scene
        this.scene = new THREE.Scene();
        this.scene.background = new THREE.Color(0x212121);

        // Camera - adjusted for better full-body view
        this.camera = new THREE.PerspectiveCamera(
            35,
            container.clientWidth / container.clientHeight,
            0.1,
            20
        );
        this.camera.position.set(-0.5, 2.0, 3.0); // Pulled back and lowered
        this.camera.lookAt(0, 0.9, 0); // Look at center of character

        // Renderer
        this.renderer = new THREE.WebGLRenderer({ antialias: true });
        this.renderer.setSize(container.clientWidth, container.clientHeight);
        this.renderer.setPixelRatio(window.devicePixelRatio);
        this.renderer.outputEncoding = THREE.sRGBEncoding;
        container.appendChild(this.renderer.domElement);

        // Lights - improved lighting setup
        const light = new THREE.DirectionalLight(0xffffff, 1);
        light.position.set(1, 1, 1);
        this.scene.add(light);

        const ambientLight = new THREE.AmbientLight(0xffffff, 0.6);
        this.scene.add(ambientLight);

        // Add a rim light for better depth
        const rimLight = new THREE.DirectionalLight(0x6677ff, 0.4);
        rimLight.position.set(-1, 0.5, -1);
        this.scene.add(rimLight);

        // Handle window resize
        window.addEventListener('resize', () => this.onResize());
    }

    setupEventListeners() {
        const uploadInput = document.getElementById('vrm-upload');
        uploadInput.addEventListener('change', (e) => this.loadVRM(e.target.files[0]));

        const animInput = document.getElementById('anim-upload');
        animInput.addEventListener('change', (e) => this.loadAnimations(e.target.files));
    }

    async loadAnimations(files) {
        if (!this.character) {
            alert('Load a VRM character first!');
            return;
        }

        const animList = document.getElementById('anim-list');
        animList.innerHTML = '<div style="color: #4CAF50;">Loading...</div>';

        for (const file of files) {
            const name = file.name.replace('.fbx', '').toLowerCase();
            await this.character.animationManager.loadAnimationFromFile(name, file);
        }

        this.updateAnimationList();
        console.log('Manual FBX animations loaded');
    }

    updateAnimationList() {
        const animList = document.getElementById('anim-list');
        const loadedAnims = Object.keys(this.character.animationManager.animations);

        if (loadedAnims.length === 0) {
            animList.innerHTML = '<div style="color: #888;">No animations loaded</div>';
            return;
        }

        // Display loaded animations as clickable buttons
        animList.innerHTML = '';
        loadedAnims.forEach(name => {
            const btn = document.createElement('button');
            btn.textContent = name;
            btn.style.cssText = 'width: 100%; padding: 5px; margin: 2px 0; font-size: 10px; cursor: pointer; background: #4CAF50; color: white; border: none; border-radius: 4px;';
            btn.onclick = () => {
                console.log(`Playing animation: ${name}`);
                this.character.setGesture(name, 5);
            };
            animList.appendChild(btn);
        });
    }

    async loadVRM(file) {
        if (!file) return;

        let blob;
        if (file instanceof Blob) {
            blob = URL.createObjectURL(file);
        } else {
            blob = file; // Already a URL
        }

        const loader = new GLTFLoader();
        loader.register((parser) => new VRMLoaderPlugin(parser));

        try {
            const gltf = await loader.loadAsync(blob);
            const vrm = gltf.userData.vrm;

            // Remove old character if exists
            if (this.character) {
                this.scene.remove(this.character.vrm.scene);
                VRMUtils.deepDispose(this.character.vrm.scene);
            }

            // Add new character
            VRMUtils.rotateVRM0(vrm);
            this.scene.add(vrm.scene);

            this.character = new VRMCharacter(vrm, this.emotionController);
            
            // Connect gesture controller to animation manager
            this.gestureController.setAnimationManager(this.character.animationManager);
            
            // Auto-load animations from /animations/ folder
            await this.character.animationManager.autoLoadAnimations();
            
            // Update UI with loaded animations
            this.updateAnimationList();
            
            // Hide upload overlay
            document.getElementById('upload-overlay').classList.add('hidden');

            console.log('VRM loaded successfully', vrm);
        } catch (error) {
            console.error('Error loading VRM:', error);
            alert('Failed to load VRM file. Please try another file.');
        }

        if (file instanceof Blob) {
            URL.revokeObjectURL(blob);
        }
    }

    onResize() {
        const container = document.getElementById('canvas-container');
        this.camera.aspect = container.clientWidth / container.clientHeight;
        this.camera.updateProjectionMatrix();
        this.renderer.setSize(container.clientWidth, container.clientHeight);
    }

    animate() {
        requestAnimationFrame(() => this.animate());

        const deltaTime = this.clock.getDelta();

        // Update character
        if (this.character) {
            this.character.update(deltaTime);
        }

        // Render
        this.renderer.render(this.scene, this.camera);
    }

    onAssistantResponse(emotion, gesture) {
        console.log('onAssistantResponse called:', { emotion, gesture });
        if (this.character) {
            this.character.setEmotion(emotion);
            if (gesture) {
                console.log('Setting gesture on character:', gesture);
                this.character.setGesture(gesture, 3);
            }
        } else {
            console.warn('Character not loaded yet');
        }
    }
}

// Start the app
const app = new App();

// Expose sendMessage to global scope for HTML onclick
window.sendMessage = () => app.chatManager.sendMessage();

// Expose test gesture function for debugging
window.testGesture = (gestureName) => {
    console.log('Testing gesture:', gestureName);
    if (app.character) {
        app.character.setGesture(gestureName, 3);
    } else {
        console.error('Character not loaded yet!');
    }
};
