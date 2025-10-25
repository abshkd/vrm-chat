import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { VRM, VRMLoaderPlugin, VRMUtils } from '@pixiv/three-vrm';
import { VRMCharacter } from './vrmCharacter.js';
import { ChatManager } from './chatManager.js';
import { EmotionController } from './emotionController.js';

class App {
    constructor() {
        this.scene = null;
        this.camera = null;
        this.renderer = null;
        this.character = null;
        this.chatManager = null;
        this.emotionController = null;
        this.clock = new THREE.Clock();

        this.init();
    }

    init() {
        this.setupScene();
        this.setupEventListeners();
        this.animate();

        // Initialize managers
        this.emotionController = new EmotionController();
        this.chatManager = new ChatManager(this.emotionController, this);
    }

    setupScene() {
        const container = document.getElementById('canvas-container');

        // Scene
        this.scene = new THREE.Scene();
        this.scene.background = new THREE.Color(0x212121);

        // Camera
        this.camera = new THREE.PerspectiveCamera(
            30,
            container.clientWidth / container.clientHeight,
            0.1,
            20
        );
        this.camera.position.set(0, 1.3, 2.5);
        this.camera.lookAt(0, 1.3, 0);

        // Renderer
        this.renderer = new THREE.WebGLRenderer({ antialias: true });
        this.renderer.setSize(container.clientWidth, container.clientHeight);
        this.renderer.setPixelRatio(window.devicePixelRatio);
        this.renderer.outputEncoding = THREE.sRGBEncoding;
        container.appendChild(this.renderer.domElement);

        // Lights
        const light = new THREE.DirectionalLight(0xffffff, 1);
        light.position.set(1, 1, 1);
        this.scene.add(light);

        const ambientLight = new THREE.AmbientLight(0xffffff, 0.5);
        this.scene.add(ambientLight);

        // Handle window resize
        window.addEventListener('resize', () => this.onResize());
    }

    setupEventListeners() {
        const uploadInput = document.getElementById('vrm-upload');
        uploadInput.addEventListener('change', (e) => this.loadVRM(e.target.files[0]));
    }

    async loadVRM(file) {
        if (!file) return;

        const blob = URL.createObjectURL(file);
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
            
            // Hide upload overlay
            document.getElementById('upload-overlay').classList.add('hidden');

            console.log('VRM loaded successfully', vrm);
        } catch (error) {
            console.error('Error loading VRM:', error);
            alert('Failed to load VRM file. Please try another file.');
        }

        URL.revokeObjectURL(blob);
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

    // Called by ChatManager when assistant responds
    onAssistantResponse(emotion) {
        if (this.character) {
            this.character.setEmotion(emotion);
        }
    }
}

// Start the app
const app = new App();

// Expose sendMessage to global scope for HTML onclick
window.sendMessage = () => app.chatManager.sendMessage();
