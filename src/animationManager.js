import * as THREE from 'three';
import { FBXLoader } from 'three/examples/jsm/loaders/FBXLoader.js';
import { retargetAnimation } from 'vrm-mixamo-retarget';

export class AnimationManager {
    constructor(vrm) {
        this.vrm = vrm;
        this.mixer = new THREE.AnimationMixer(vrm.scene);
        this.currentAction = null;
        this.animations = {};
        this.autoLoadFolder = '/animations/';
    }

    // Auto-load all FBX files from animations folder
    async autoLoadAnimations() {
        console.log('🎬 Attempting to auto-load animations from /animations/ folder...');
        
        // List of animation files to try loading
        const animationFiles = [
            'idle.fbx',
            'wave.fbx',
            'dance.fbx',
            'point.fbx',
            'celebrate.fbx',
            'think.fbx',
            'explain.fbx'
        ];
        
        let loadedCount = 0;
        
        for (const filename of animationFiles) {
            try {
                const name = filename.replace('.fbx', '').toLowerCase();
                const url = `/animations/${filename}`;
                
                console.log(`Trying to load: ${url}`);
                
                await this.loadAnimationFromUrl(name, url);
                loadedCount++;
            } catch (error) {
                console.log(`Skipping ${filename} (not found or error)`);
            }
        }
        
        console.log(`✅ Auto-loaded ${loadedCount} animations:`, Object.keys(this.animations));
        
        // Start with idle if available
        if (this.animations['idle']) {
            console.log('🎭 Starting idle animation...');
            this.playAnimation('idle', true);
        } else {
            console.warn('⚠️ No idle.fbx found! Please add idle.fbx to public/animations/');
        }
        
        return Object.keys(this.animations);
    }

    // Load FBX from URL
    async loadAnimationFromUrl(name, url) {
        if (this.animations[name]) {
            return this.animations[name];
        }

        try {
            console.log(`  Loading ${name} from ${url}...`);
            const loader = new FBXLoader();
            const fbx = await loader.loadAsync(url);
            
            console.log(`  ✓ FBX loaded, retargeting to VRM...`);
            const clip = retargetAnimation(fbx, this.vrm);
            
            if (clip) {
                this.animations[name] = clip;
                console.log(`  ✅ Animation "${name}" ready!`);
                return clip;
            } else {
                console.error(`  ❌ Failed to retarget: ${name}`);
                return null;
            }
        } catch (error) {
            console.log(`  ⚠️ Could not load ${name}: ${error.message}`);
            throw error;
        }
    }

    // Load FBX from file upload
    async loadAnimationFromFile(name, file) {
        if (this.animations[name]) {
            return this.animations[name];
        }

        try {
            const loader = new FBXLoader();
            const url = URL.createObjectURL(file);
            const fbx = await loader.loadAsync(url);
            URL.revokeObjectURL(url);

            const clip = retargetAnimation(fbx, this.vrm);
            
            if (clip) {
                this.animations[name] = clip;
                console.log(`FBX animation ${name} retargeted to VRM:`, clip);
                return clip;
            } else {
                console.error(`Failed to retarget FBX: ${name}`);
                return null;
            }
        } catch (error) {
            console.error(`Error loading FBX ${name}:`, error);
            return null;
        }
    }

    async playAnimation(name, loop = false, fadeTime = 0.3) {
        const clip = this.animations[name];
        
        if (!clip) {
            console.warn(`Animation not loaded: ${name}`);
            return;
        }

        const action = this.mixer.clipAction(clip);
        action.setLoop(loop ? THREE.LoopRepeat : THREE.LoopOnce, loop ? Infinity : 1);
        action.clampWhenFinished = true;

        if (this.currentAction && this.currentAction !== action) {
            action.reset();
            action.fadeIn(fadeTime);
            this.currentAction.fadeOut(fadeTime);
        }

        action.play();
        this.currentAction = action;

        console.log(`Playing animation: ${name}, loop: ${loop}`);

        // If not looping, return to idle when done
        if (!loop && clip.duration) {
            const duration = clip.duration;
            setTimeout(() => {
                if (this.animations['idle'] && this.currentAction === action) {
                    console.log('Animation finished, returning to idle');
                    this.playAnimation('idle', true);
                }
            }, duration * 1000);
        }
    }

    update(deltaTime) {
        this.mixer.update(deltaTime);
    }

    stopAll() {
        if (this.currentAction) {
            this.currentAction.stop();
            this.currentAction = null;
        }
    }
}
