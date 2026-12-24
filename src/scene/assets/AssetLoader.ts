import { GLTFLoader, type GLTF } from 'three/examples/jsm/loaders/GLTFLoader.js';

/**
 * Registry for Blender-compatible GLTF/GLB assets placed under /public/models/*.glb.
 * The village ships with procedural PBR geometry out-of-the-box and automatically
 * swaps/augments any slot when an exported GLB model is registered and available.
 */
class AssetLoaderRegistry {
  private loader = new GLTFLoader();
  private cache = new Map<string, Promise<GLTF>>();

  public loadGLB(url: string): Promise<GLTF> {
    if (!this.cache.has(url)) {
      this.cache.set(
        url,
        new Promise<GLTF>((resolve, reject) => {
          this.loader.load(url, resolve, undefined, reject);
        })
      );
    }
    return this.cache.get(url)!;
  }

  public clearCache() {
    this.cache.clear();
  }
}

export const assetLoader = new AssetLoaderRegistry();

/**
 * Drop Blender-exported GLB files into /public/models/ matching these keys
 * to override the built-in procedural meshes cleanly.
 */
export const OPTIONAL_MODEL_PATHS = {
  heroTree: '/models/hero_tree.glb',
  cabinWarm: '/models/cabin_warm.glb',
  santaSleigh: '/models/santa_sleigh.glb',
  cafe: '/models/cafe.glb',
  workshop: '/models/santa_workshop.glb',
} as const;
