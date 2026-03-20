/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
*/


import React, { useRef, useEffect, useState, useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { Text3D, Center, Float } from '@react-three/drei';
import { v4 as uuidv4 } from 'uuid';
import { useStore } from '../../store';
import { GameObject, ObjectType, LANE_WIDTH, SPAWN_DISTANCE, REMOVE_DISTANCE, GameStatus, GEMINI_COLORS } from '../../types';
import { audio } from '../System/Audio';

// Geometry Constants
const OBSTACLE_HEIGHT = 1.6;
const OBSTACLE_GEOMETRY = new THREE.ConeGeometry(0.9, OBSTACLE_HEIGHT, 6);
const OBSTACLE_GLOW_GEO = new THREE.ConeGeometry(0.9, OBSTACLE_HEIGHT, 6);
const OBSTACLE_RING_GEO = new THREE.RingGeometry(0.6, 0.9, 6);

const GEM_TEXTURE = (() => {
    const svg = `
        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1134 1167" fill="none">
            <path fill-rule="evenodd" clip-rule="evenodd"
                d="M8.43204 261.522C8.43204 261.522 7.36994 909.535 8.57629 908.154C12.7822 951.268 24.6085 981.004 69.7652 981.004H156.634C243.503 981.004 243.503 981.004 243.503 1066.02V1073.99C243.503 1120.94 282.396 1159 330.372 1159H417.242C465.218 1159 504.111 1120.94 504.111 1073.99V977.019C504.111 930.068 465.218 892.005 417.242 892.005L285.236 888.021C260.123 888.021 244.093 870.09 244.093 845.514C244.093 820.938 260.123 803.007 285.236 803.007L461.296 806.991C634.397 806.991 631.924 806.991 634.397 892.005V899.974C634.397 946.926 673.29 984.988 721.266 984.988H808.135C856.112 984.988 895.005 946.926 895.005 899.974V803.007C895.005 756.055 856.112 717.993 808.135 717.993H412.018C386.906 717.993 366.548 698.07 366.548 673.494C366.548 648.918 386.906 628.995 412.018 628.995H1038.42C1086.39 628.995 1125.29 590.933 1125.29 543.981V447.015C1125.29 400.063 1086.39 362.001 1038.42 362.001H951.547C903.57 362.001 864.678 400.063 864.678 447.015V454.983C864.678 539.997 864.678 539.997 777.809 539.997H412.018C386.906 539.997 366.548 520.074 366.548 495.498C366.548 470.922 386.906 450.999 412.018 450.999H709.216C757.193 450.999 796.085 412.937 796.085 365.985V269.018C796.085 222.066 757.193 184.004 709.216 184.004H622.347C574.37 184.004 535.478 222.066 535.478 269.018V276.987C535.478 362 535.478 362.001 461.296 362.001L200.689 365.985C175.576 365.985 155.219 346.062 155.219 321.486C155.219 296.91 175.576 276.987 200.689 276.987L374.426 274.995C422.403 274.995 461.296 236.932 461.296 189.98V93.0139C461.296 46.062 422.403 8 374.426 8H287.558C239.581 8 200.689 46.062 200.689 93.0139V100.982C200.689 184.004 200.689 184.004 95.0484 184.004C8.43204 184.004 8.43204 261.522 8.43204 261.522Z"
                fill="#025159" fill-opacity="0.72" stroke="#2ef2e1" stroke-width="16" />
            <path
                d="M332.552 77.0598C344.125 77.0598 354.185 78.6654 362.732 81.8766C371.279 85.2162 378.401 89.8403 384.099 95.7489C389.796 101.657 394.07 108.594 396.919 116.557C399.59 124.521 400.925 133.256 400.925 142.761C400.925 156.633 398.165 168.579 392.645 178.597C387.126 188.616 379.202 196.259 368.875 201.525C358.37 206.792 345.906 209.425 331.483 209.425C316.705 209.425 304.241 206.663 294.091 201.14C283.942 195.745 276.286 188.103 271.122 178.212C265.781 168.322 263.11 156.697 263.11 143.339C263.11 133.834 264.534 125.035 267.383 116.943C270.232 108.851 274.594 101.786 280.47 95.7489C286.168 89.8403 293.379 85.2162 302.104 81.8766C310.829 78.6654 320.978 77.0598 332.552 77.0598ZM332.017 92.4735C324.895 92.4735 318.663 93.5653 313.322 95.7489C307.98 97.9325 303.439 101.144 299.7 105.382C295.961 109.75 293.201 115.016 291.421 121.181C289.462 127.475 288.483 134.604 288.483 142.568C288.483 153.229 290.085 162.413 293.29 170.12C296.495 177.827 301.392 183.735 307.98 187.846C314.39 191.956 322.402 194.011 332.017 194.011C341.454 194.011 349.467 192.02 356.055 188.038C362.465 184.056 367.361 178.276 370.744 170.698C374.128 163.12 375.819 153.871 375.819 142.953C375.819 134.861 374.929 127.668 373.148 121.374C371.19 115.209 368.341 109.942 364.602 105.575C360.862 101.336 356.322 98.061 350.98 95.7489C345.461 93.5653 339.14 92.4735 332.017 92.4735Z"
                fill="#2ef2e1" />
            <path
                d="M665.862 255.464C677.436 255.464 687.496 257.047 696.043 260.211C704.59 263.503 711.712 268.06 717.41 273.883C723.107 279.706 727.381 286.541 730.23 294.39C732.901 302.238 734.236 310.846 734.236 320.213C734.236 333.884 731.476 345.657 725.956 355.531C720.437 365.404 712.513 372.936 702.186 378.126C691.681 383.316 679.217 385.911 664.794 385.911C650.016 385.911 637.552 383.19 627.402 377.746C617.253 372.43 609.597 364.898 604.433 355.151C599.092 345.404 596.421 333.948 596.421 320.783C596.421 311.415 597.845 302.744 600.694 294.769C603.543 286.794 607.905 279.832 613.781 273.883C619.479 268.06 626.69 263.503 635.415 260.211C644.14 257.047 654.289 255.464 665.862 255.464ZM665.328 270.655C658.206 270.655 651.974 271.731 646.633 273.883C641.291 276.035 636.75 279.199 633.011 283.377C629.272 287.681 626.512 292.871 624.732 298.947C622.773 305.149 621.794 312.175 621.794 320.023C621.794 330.53 623.396 339.581 626.601 347.176C629.806 354.771 634.703 360.594 641.291 364.645C647.701 368.695 655.713 370.721 665.328 370.721C674.765 370.721 682.778 368.759 689.366 364.835C695.776 360.91 700.672 355.214 704.055 347.746C707.439 340.277 709.13 331.163 709.13 320.403C709.13 312.428 708.24 305.339 706.459 299.137C704.501 293.06 701.652 287.87 697.913 283.567C694.173 279.389 689.633 276.161 684.291 273.883C678.772 271.731 672.451 270.655 665.328 270.655Z"
                fill="#2ef2e1" />
            <path
                d="M993.596 431.952C1005.17 431.952 1015.23 433.558 1023.78 436.769C1032.32 440.109 1039.45 444.733 1045.14 450.641C1050.84 456.55 1055.11 463.486 1057.96 471.45C1060.63 479.414 1061.97 488.148 1061.97 497.653C1061.97 511.526 1059.21 523.471 1053.69 533.49C1048.17 543.509 1040.25 551.152 1029.92 556.418C1019.41 561.684 1006.95 564.317 992.528 564.317C977.749 564.317 965.285 561.556 955.136 556.033C944.987 550.638 937.33 542.995 932.167 533.105C926.825 523.214 924.154 511.59 924.154 498.231C924.154 488.726 925.579 479.927 928.428 471.835C931.277 463.743 935.639 456.678 941.515 450.641C947.212 444.733 954.424 440.109 963.148 436.769C971.873 433.558 982.022 431.952 993.596 431.952ZM993.062 447.366C985.94 447.366 979.708 448.458 974.366 450.641C969.024 452.825 964.484 456.036 960.745 460.275C957.006 464.642 954.246 469.909 952.465 476.074C950.507 482.368 949.527 489.497 949.527 497.461C949.527 508.122 951.13 517.306 954.335 525.012C957.54 532.719 962.436 538.628 969.024 542.738C975.434 546.849 983.447 548.904 993.062 548.904C1002.5 548.904 1010.51 546.913 1017.1 542.931C1023.51 538.949 1028.41 533.169 1031.79 525.591C1035.17 518.012 1036.86 508.764 1036.86 497.846C1036.86 489.754 1035.97 482.561 1034.19 476.267C1032.23 470.101 1029.39 464.835 1025.65 460.468C1021.91 456.229 1017.37 452.954 1012.02 450.641C1006.51 448.458 1000.18 447.366 993.062 447.366Z"
                fill="#2ef2e1" />
            <path
                d="M762.695 786.844C774.268 786.844 784.328 788.45 792.875 791.661C801.422 795 808.544 799.625 814.242 805.533C819.94 811.442 824.213 818.378 827.062 826.342C829.733 834.305 831.068 843.04 831.068 852.545C831.068 866.417 828.308 878.363 822.788 888.382C817.269 898.4 809.345 906.043 799.018 911.309C788.513 916.576 776.049 919.209 761.626 919.209C746.848 919.209 734.384 916.447 724.235 910.924C714.085 905.529 706.429 897.887 701.265 887.996C695.924 878.106 693.253 866.481 693.253 853.123C693.253 843.618 694.677 834.819 697.526 826.727C700.375 818.635 704.737 811.57 710.613 805.533C716.311 799.625 723.522 795 732.247 791.661C740.972 788.45 751.121 786.844 762.695 786.844ZM762.16 802.258C755.038 802.258 748.806 803.349 743.465 805.533C738.123 807.717 733.582 810.928 729.843 815.167C726.104 819.534 723.344 824.8 721.564 830.966C719.605 837.26 718.626 844.388 718.626 852.352C718.626 863.013 720.228 872.197 723.433 879.904C726.638 887.611 731.535 893.52 738.123 897.63C744.533 901.74 752.545 903.795 762.16 903.795C771.597 903.795 779.61 901.804 786.198 897.823C792.608 893.841 797.505 888.061 800.888 880.482C804.271 872.904 805.962 863.656 805.962 852.737C805.962 844.645 805.072 837.452 803.291 831.158C801.333 824.993 798.484 819.727 794.745 815.359C791.005 811.121 786.465 807.845 781.123 805.533C775.604 803.349 769.283 802.258 762.16 802.258Z"
                fill="#2ef2e1" />
            <path
                d="M373.523 961.411C385.097 961.411 395.157 963.017 403.703 966.228C412.25 969.568 419.372 974.192 425.07 980.1C430.768 986.009 435.041 992.945 437.89 1000.91C440.561 1008.87 441.896 1017.61 441.896 1027.11C441.896 1040.98 439.137 1052.93 433.617 1062.95C428.097 1072.97 420.174 1080.61 409.846 1085.88C399.341 1091.14 386.877 1093.78 372.455 1093.78C357.676 1093.78 345.212 1091.01 335.063 1085.49C324.914 1080.1 317.257 1072.45 312.094 1062.56C306.752 1052.67 304.081 1041.05 304.081 1027.69C304.081 1018.19 305.506 1009.39 308.355 1001.29C311.204 993.202 315.566 986.137 321.442 980.1C327.139 974.192 334.351 969.568 343.076 966.228C351.8 963.017 361.949 961.411 373.523 961.411ZM372.989 976.825C365.867 976.825 359.635 977.917 354.293 980.1C348.951 982.284 344.411 985.495 340.672 989.734C336.933 994.101 334.173 999.368 332.392 1005.53C330.434 1011.83 329.454 1018.96 329.454 1026.92C329.454 1037.58 331.057 1046.76 334.262 1054.47C337.467 1062.18 342.363 1068.09 348.951 1072.2C355.361 1076.31 363.374 1078.36 372.989 1078.36C382.426 1078.36 390.438 1076.37 397.026 1072.39C403.436 1068.41 408.333 1062.63 411.716 1055.05C415.099 1047.47 416.791 1038.22 416.791 1027.3C416.791 1019.21 415.9 1012.02 414.12 1005.73C412.161 999.56 409.312 994.294 405.573 989.927C401.834 985.688 397.293 982.413 391.952 980.1C386.432 977.917 380.111 976.825 372.989 976.825Z"
                fill="#2ef2e1" />
        </svg>
    `;
    const blob = new Blob([svg], { type: 'image/svg+xml' });
    const url = URL.createObjectURL(blob);
    const loader = new THREE.TextureLoader();
    return loader.load(url);
})();

const GEM_MATERIAL = new THREE.SpriteMaterial({ map: GEM_TEXTURE, transparent: true });

// Alien Geometries
const ALIEN_BODY_GEO = new THREE.CylinderGeometry(0.6, 0.3, 0.3, 8);
const ALIEN_DOME_GEO = new THREE.SphereGeometry(0.4, 16, 16, 0, Math.PI * 2, 0, Math.PI/2);
const ALIEN_EYE_GEO = new THREE.SphereGeometry(0.1);

// Missile Geometries
const MISSILE_CORE_GEO = new THREE.CylinderGeometry(0.08, 0.08, 3.0, 8);
const MISSILE_RING_GEO = new THREE.TorusGeometry(0.15, 0.02, 16, 32);

// Shadow Geometries
const SHADOW_LETTER_GEO = new THREE.PlaneGeometry(2, 0.6);
const SHADOW_GEM_GEO = new THREE.CircleGeometry(0.6, 32);
const SHADOW_ALIEN_GEO = new THREE.CircleGeometry(0.8, 32);
const SHADOW_MISSILE_GEO = new THREE.PlaneGeometry(0.15, 3);
const SHADOW_DEFAULT_GEO = new THREE.CircleGeometry(0.8, 6);

// Shop Geometries
const SHOP_FRAME_GEO = new THREE.BoxGeometry(1, 7, 1); // Will be scaled
const SHOP_BACK_GEO = new THREE.BoxGeometry(1, 5, 1.2); // Will be scaled
const SHOP_OUTLINE_GEO = new THREE.BoxGeometry(1, 7.2, 0.8); // Will be scaled
const SHOP_FLOOR_GEO = new THREE.PlaneGeometry(1, 4); // Will be scaled

const PARTICLE_COUNT = 600;
const BASE_LETTER_INTERVAL = 150; 

const getLetterInterval = (level: number) => {
    // Level 1: 150
    // Level 2: 225 (150 * 1.5)
    // Level 3: 337.5 (225 * 1.5)
    return BASE_LETTER_INTERVAL * Math.pow(1.5, Math.max(0, level - 1));
};

const MISSILE_SPEED = 30; // Extra speed added to world speed

// Font for 3D Text
const FONT_URL = "https://cdn.jsdelivr.net/npm/three/examples/fonts/helvetiker_bold.typeface.json";

// --- Particle System ---
const ParticleSystem: React.FC = () => {
    const mesh = useRef<THREE.InstancedMesh>(null);
    const dummy = useMemo(() => new THREE.Object3D(), []);
    
    const particles = useMemo(() => new Array(PARTICLE_COUNT).fill(0).map(() => ({
        life: 0,
        pos: new THREE.Vector3(),
        vel: new THREE.Vector3(),
        rot: new THREE.Vector3(),
        rotVel: new THREE.Vector3(),
        color: new THREE.Color()
    })), []);

    useEffect(() => {
        const handleExplosion = (e: CustomEvent) => {
            const { position, color } = e.detail;
            let spawned = 0;
            const burstAmount = 40; 

            for(let i = 0; i < PARTICLE_COUNT; i++) {
                const p = particles[i];
                if (p.life <= 0) {
                    p.life = 1.0 + Math.random() * 0.5; 
                    p.pos.set(position[0], position[1], position[2]);
                    
                    const theta = Math.random() * Math.PI * 2;
                    const phi = Math.acos(2 * Math.random() - 1);
                    const speed = 2 + Math.random() * 10;
                    
                    p.vel.set(
                        Math.sin(phi) * Math.cos(theta),
                        Math.sin(phi) * Math.sin(theta),
                        Math.cos(phi)
                    ).multiplyScalar(speed);

                    p.rot.set(Math.random() * Math.PI, Math.random() * Math.PI, Math.random() * Math.PI);
                    p.rotVel.set(Math.random()-0.5, Math.random()-0.5, Math.random()-0.5).multiplyScalar(5);
                    
                    p.color.set(color);
                    
                    spawned++;
                    if (spawned >= burstAmount) break;
                }
            }
        };
        
        window.addEventListener('particle-burst', handleExplosion as any);
        return () => window.removeEventListener('particle-burst', handleExplosion as any);
    }, [particles]);

    useFrame((state, delta) => {
        if (!mesh.current) return;
        const safeDelta = Math.min(delta, 0.1);

        particles.forEach((p, i) => {
            if (p.life > 0) {
                p.life -= safeDelta * 1.5;
                p.pos.addScaledVector(p.vel, safeDelta);
                p.vel.y -= safeDelta * 5; 
                p.vel.multiplyScalar(0.98);

                p.rot.x += p.rotVel.x * safeDelta;
                p.rot.y += p.rotVel.y * safeDelta;
                
                dummy.position.copy(p.pos);
                const scale = Math.max(0, p.life * 0.25);
                dummy.scale.set(scale, scale, scale);
                
                dummy.rotation.set(p.rot.x, p.rot.y, p.rot.z);
                dummy.updateMatrix();
                
                mesh.current!.setMatrixAt(i, dummy.matrix);
                mesh.current!.setColorAt(i, p.color);
            } else {
                dummy.scale.set(0,0,0);
                dummy.updateMatrix();
                mesh.current!.setMatrixAt(i, dummy.matrix);
            }
        });
        
        mesh.current.instanceMatrix.needsUpdate = true;
        if (mesh.current.instanceColor) mesh.current.instanceColor.needsUpdate = true;
    });

    return (
        <instancedMesh ref={mesh} args={[undefined, undefined, PARTICLE_COUNT]}>
            <octahedronGeometry args={[0.5, 0]} />
            <meshBasicMaterial toneMapped={false} transparent opacity={0.9} />
        </instancedMesh>
    );
};


const getRandomLane = (laneCount: number) => {
    const max = Math.floor(laneCount / 2);
    return Math.floor(Math.random() * (max * 2 + 1)) - max;
};

export const LevelManager: React.FC = () => {
  const { 
    status, 
    speed, 
    collectGem, 
    collectLetter, 
    collectedLetters,
    laneCount,
    setDistance,
    openShop,
    level
  } = useStore();
  
  const objectsRef = useRef<GameObject[]>([]);
  const [renderTrigger, setRenderTrigger] = useState(0);
  const prevStatus = useRef(status);
  const prevLevel = useRef(level);

  const playerObjRef = useRef<THREE.Object3D | null>(null);
  const distanceTraveled = useRef(0);
  const nextLetterDistance = useRef(BASE_LETTER_INTERVAL);

  // Handle resets and transitions
  useEffect(() => {
    const isRestart = status === GameStatus.PLAYING && prevStatus.current === GameStatus.GAME_OVER;
    const isMenuReset = status === GameStatus.MENU;
    const isLevelUp = level !== prevLevel.current && status === GameStatus.PLAYING;
    const isVictoryReset = status === GameStatus.PLAYING && prevStatus.current === GameStatus.VICTORY;

    if (isMenuReset || isRestart || isVictoryReset) {
        // Hard Reset of objects
        objectsRef.current = [];
        setRenderTrigger(t => t + 1);
        
        // Reset trackers
        distanceTraveled.current = 0;
        nextLetterDistance.current = getLetterInterval(1);

    } else if (isLevelUp && level > 1) {
        // Soft Reset for Level Up (Keep visible objects)
        // Clear objects deep in the fog (> -80) to make room for portal, but keep visible ones
        objectsRef.current = objectsRef.current.filter(obj => obj.position[2] > -80);

        // Spawn Shop Portal further out (Twice previous distance)
        objectsRef.current.push({
            id: uuidv4(),
            type: ObjectType.SHOP_PORTAL,
            position: [0, 0, -100], 
            active: true,
        });
        
        // Adjust next letter spawn for the new level's difficulty (50% increase).
        // We calculate this relative to where the last letter was (which was approx at player position + 0, so SPAWN_DISTANCE ago).
        // This ensures the gap between the last letter of Level X and the first letter of Level X+1 is the new interval.
        nextLetterDistance.current = distanceTraveled.current - SPAWN_DISTANCE + getLetterInterval(level);
        
        setRenderTrigger(t => t + 1);
        
    } else if (status === GameStatus.GAME_OVER || status === GameStatus.VICTORY) {
        setDistance(Math.floor(distanceTraveled.current));
    }
    
    prevStatus.current = status;
    prevLevel.current = level;
  }, [status, level, setDistance]);

  useFrame((state) => {
      if (!playerObjRef.current) {
          const group = state.scene.getObjectByName('PlayerGroup');
          if (group && group.children.length > 0) {
              playerObjRef.current = group.children[0];
          }
      }
  });

  useFrame((state, delta) => {
    if (status !== GameStatus.PLAYING) return;

    const safeDelta = Math.min(delta, 0.05); 
    const dist = speed * safeDelta;
    
    distanceTraveled.current += dist;

    let hasChanges = false;
    let playerPos = new THREE.Vector3(0, 0, 0);
    
    if (playerObjRef.current) {
        playerObjRef.current.getWorldPosition(playerPos);
    }

    // 1. Move & Update
    const currentObjects = objectsRef.current;
    const keptObjects: GameObject[] = [];
    const newSpawns: GameObject[] = [];

    for (const obj of currentObjects) {
        // Standard Movement
        let moveAmount = dist;
        
        // Missile Movement (Moves faster than world)
        if (obj.type === ObjectType.MISSILE) {
            moveAmount += MISSILE_SPEED * safeDelta;
        }

        // Store previous Z for swept collision check (prevents tunneling)
        const prevZ = obj.position[2];
        obj.position[2] += moveAmount;
        
        // Alien AI Logic
        if (obj.type === ObjectType.ALIEN && obj.active && !obj.hasFired) {
             // Fire when within range (e.g., -90 units away)
             if (obj.position[2] > -90) {
                 obj.hasFired = true;
                 
                 // Spawn Missile
                 newSpawns.push({
                     id: uuidv4(),
                     type: ObjectType.MISSILE,
                     position: [obj.position[0], 1.0, obj.position[2] + 2], // Spawn slightly in front
                     active: true,
                     color: '#2ef2e1'
                 });
                 hasChanges = true;
                 
                 // Visual flare event
                 window.dispatchEvent(new CustomEvent('particle-burst', { 
                    detail: { position: obj.position, color: '#2ef2e1' } 
                 }));
             }
        }

        let keep = true;
        if (obj.active) {
            // Swept Collision: Check if object's path [prevZ, currentZ] overlaps with player collision zone
            // INCREASED THRESHOLD from 1.0 to 2.0 to prevent missile tunneling at low FPS/High Speed
            const zThreshold = 2.0; 
            const inZZone = (prevZ < playerPos.z + zThreshold) && (obj.position[2] > playerPos.z - zThreshold);
            
            // SHOP PORTAL COLLISION
            if (obj.type === ObjectType.SHOP_PORTAL) {
                // Strict proximity check for portal since it's large
                const dz = Math.abs(obj.position[2] - playerPos.z);
                if (dz < 2) { 
                     openShop();
                     obj.active = false;
                     hasChanges = true;
                     keep = false; 
                }
            } else if (inZZone) {
                // STANDARD COLLISION
                const dx = Math.abs(obj.position[0] - playerPos.x);
                if (dx < 0.9) { // Slightly increased horizontal forgiveness
                     
                     // Obstacles, Aliens, and Missiles damage player
                     const isDamageSource = obj.type === ObjectType.OBSTACLE || obj.type === ObjectType.ALIEN || obj.type === ObjectType.MISSILE;
                     
                     if (isDamageSource) {
                         // VERTICAL COLLISION WITH BOUNDS CHECK
                         // More robust than simple distance check for jumping/running
                         const playerBottom = playerPos.y;
                         const playerTop = playerPos.y + 1.8; // Approx height of player

                         let objBottom = obj.position[1] - 0.5;
                         let objTop = obj.position[1] + 0.5;

                         if (obj.type === ObjectType.OBSTACLE) {
                             objBottom = 0;
                             objTop = OBSTACLE_HEIGHT;
                         } else if (obj.type === ObjectType.MISSILE) {
                             // Missile at Y=1.0
                             objBottom = 0.5;
                             objTop = 1.5;
                         }

                         const isHit = (playerBottom < objTop) && (playerTop > objBottom);

                         if (isHit) { 
                             window.dispatchEvent(new Event('player-hit'));
                             obj.active = false; 
                             hasChanges = true;
                             
                             // Visual burst for missile impact
                             if (obj.type === ObjectType.MISSILE) {
                                window.dispatchEvent(new CustomEvent('particle-burst', { 
                                    detail: { position: obj.position, color: '#2ef2e1' } 
                                }));
                             }
                         }
                     } else {
                         // Item Collection
                         const dy = Math.abs(obj.position[1] - playerPos.y);
                         if (dy < 2.5) { // Generous vertical pickup range
                            if (obj.type === ObjectType.GEM) {
                                collectGem(obj.points || 50);
                                audio.playGemCollect();
                            }
                            if (obj.type === ObjectType.LETTER && obj.targetIndex !== undefined) {
                                collectLetter(obj.targetIndex);
                                audio.playLetterCollect();
                            }
                            
                            window.dispatchEvent(new CustomEvent('particle-burst', { 
                                detail: { 
                                    position: obj.position, 
                                    color: obj.color || '#ffffff' 
                                } 
                            }));

                            obj.active = false;
                            hasChanges = true;
                         }
                     }
                }
            }
        }

        if (obj.position[2] > REMOVE_DISTANCE) {
            keep = false;
            hasChanges = true;
        }

        if (keep) {
            keptObjects.push(obj);
        }
    }

    // Add any newly spawned entities (Missiles)
    if (newSpawns.length > 0) {
        keptObjects.push(...newSpawns);
    }

    // 2. Spawning Logic
    let furthestZ = 0;
    // Only consider static obstacles/gems for gap calculation, not missiles or moving aliens
    const staticObjects = keptObjects.filter(o => o.type !== ObjectType.MISSILE);
    
    if (staticObjects.length > 0) {
        furthestZ = Math.min(...staticObjects.map(o => o.position[2]));
    } else {
        furthestZ = -20;
    }

    if (furthestZ > -SPAWN_DISTANCE) {
         // Reduced gap formula to increase obstacle frequency
         const minGap = 12 + (speed * 0.4); 
         const spawnZ = Math.min(furthestZ - minGap, -SPAWN_DISTANCE);
         
         const isLetterDue = distanceTraveled.current >= nextLetterDistance.current;

         if (isLetterDue) {
             const lane = getRandomLane(laneCount);
             const target = ['V','1','T','R','0'];
             
             const availableIndices = target.map((_, i) => i).filter(i => !collectedLetters.includes(i));

             if (availableIndices.length > 0) {
                 const chosenIndex = availableIndices[Math.floor(Math.random() * availableIndices.length)];
                 const val = target[chosenIndex];
                 const color = GEMINI_COLORS[chosenIndex];

                 keptObjects.push({
                    id: uuidv4(),
                    type: ObjectType.LETTER,
                    position: [lane * LANE_WIDTH, 1.0, spawnZ], 
                    active: true,
                    color: color,
                    value: val,
                    targetIndex: chosenIndex
                 });
                 
                 // Schedule next letter based on current level difficulty
                 nextLetterDistance.current += getLetterInterval(level);
                 hasChanges = true;
             } else {
                // Fallback to gem if all letters collected for this level
                keptObjects.push({
                    id: uuidv4(),
                    type: ObjectType.GEM,
                    position: [lane * LANE_WIDTH, 1.2, spawnZ],
                    active: true,
                    color: '#2ef2e1',
                    points: 50
                });
                hasChanges = true;
             }

         } else if (Math.random() > 0.1) { // 90% chance to attempt spawn if gap exists
            
            // Increased obstacle probability from 0.35 to 0.20 (80% Obstacle/Alien, 20% Gem)
            const isObstacle = Math.random() > 0.20;

            if (isObstacle) {
                // Decide between Alien (Level 2+) or Spikes
                const spawnAlien = level >= 2 && Math.random() < 0.2; // 20% chance of obstacle being alien

                if (spawnAlien) {
                    // Multi-Lane Alien Logic
                    const availableLanes = [];
                    const maxLane = Math.floor(laneCount / 2);
                    for (let i = -maxLane; i <= maxLane; i++) availableLanes.push(i);
                    availableLanes.sort(() => Math.random() - 0.5);

                    // Determine how many aliens to spawn (1 to 3, based on probability)
                    let alienCount = 1;
                    const pAlien = Math.random();
                    
                    if (pAlien > 0.7) {
                        // 30% chance for 2 aliens
                        alienCount = Math.min(2, availableLanes.length);
                    }
                    // 10% chance for 3 aliens if there's enough space (and random allows)
                    if (pAlien > 0.9 && availableLanes.length >= 3) {
                        alienCount = 3;
                    }

                    for (let k = 0; k < alienCount; k++) {
                        const lane = availableLanes[k];
                        keptObjects.push({
                            id: uuidv4(),
                            type: ObjectType.ALIEN,
                            position: [lane * LANE_WIDTH, 1.5, spawnZ],
                            active: true,
                            color: '#2ef2e1',
                            hasFired: false
                        });
                    }
                } else {
                    // Standard Obstacle Spawning
                    const availableLanes = [];
                    const maxLane = Math.floor(laneCount / 2);
                    for (let i = -maxLane; i <= maxLane; i++) availableLanes.push(i);
                    availableLanes.sort(() => Math.random() - 0.5);
                    
                    let countToSpawn = 1;
                    const p = Math.random();

                    // Increased difficulty probabilities
                    if (p > 0.80) {
                        // Triple Spike (Was > 0.92)
                        countToSpawn = Math.min(3, availableLanes.length);
                    } else if (p > 0.50) {
                        // Double Spike (Was > 0.75)
                        countToSpawn = Math.min(2, availableLanes.length);
                    } else {
                        // Single Spike
                        countToSpawn = 1;
                    }

                    for (let i = 0; i < countToSpawn; i++) {
                        const lane = availableLanes[i];
                        const laneX = lane * LANE_WIDTH;
                        
                        keptObjects.push({
                            id: uuidv4(),
                            type: ObjectType.OBSTACLE,
                            position: [laneX, OBSTACLE_HEIGHT / 2, spawnZ],
                            active: true,
                            color: '#2ef2e1'
                        });

                        // Chance for gem on top of obstacle
                        if (Math.random() < 0.3) {
                             keptObjects.push({
                                id: uuidv4(),
                                type: ObjectType.GEM,
                                position: [laneX, OBSTACLE_HEIGHT + 1.0, spawnZ],
                                active: true,
                                color: '#2ef2e1',
                                points: 100
                            });
                        }
                    }
                }

            } else {
                // GROUND GEM SPAWNING
                const lane = getRandomLane(laneCount);
                keptObjects.push({
                    id: uuidv4(),
                    type: ObjectType.GEM,
                    position: [lane * LANE_WIDTH, 1.2, spawnZ],
                    active: true,
                    color: '#2ef2e1',
                    points: 50
                });
            }
            hasChanges = true;
         }
    }

    if (hasChanges) {
        objectsRef.current = keptObjects;
        setRenderTrigger(t => t + 1);
    }
  });

  return (
    <group>
      <ParticleSystem />
      {objectsRef.current.map(obj => {
        if (!obj.active) return null;
        return <GameEntity key={obj.id} data={obj} />;
      })}
    </group>
  );
};

const GameEntity: React.FC<{ data: GameObject }> = React.memo(({ data }) => {
    const groupRef = useRef<THREE.Group>(null);
    const visualRef = useRef<THREE.Group>(null);
    const shadowRef = useRef<THREE.Mesh>(null);
    const { laneCount } = useStore();
    
    useFrame((state, delta) => {
        // 1. Move Main Container
        if (groupRef.current) {
            groupRef.current.position.set(data.position[0], 0, data.position[2]);
        }

        // 2. Animate Visuals
        if (visualRef.current) {
            const baseHeight = data.position[1];
            
            if (data.type === ObjectType.SHOP_PORTAL) {
                 visualRef.current.scale.setScalar(1 + Math.sin(state.clock.elapsedTime * 2) * 0.02);
            } else if (data.type === ObjectType.MISSILE) {
                 // Missile rotation
                 visualRef.current.rotation.z += delta * 20; // Fast spin
                 visualRef.current.position.y = baseHeight;
            } else if (data.type === ObjectType.ALIEN) {
                 // Alien Hover
                 visualRef.current.position.y = baseHeight + Math.sin(state.clock.elapsedTime * 3) * 0.2;
                 visualRef.current.rotation.y += delta;
            } else if (data.type !== ObjectType.OBSTACLE) {
                // Gem/Letter Bobbing
                visualRef.current.rotation.y += delta * 3;
                const bobOffset = Math.sin(state.clock.elapsedTime * 4 + data.position[0]) * 0.1;
                visualRef.current.position.y = baseHeight + bobOffset;
                
                if (shadowRef.current) {
                    const shadowScale = 1 - bobOffset; 
                    shadowRef.current.scale.setScalar(shadowScale);
                }
            } else {
                visualRef.current.position.y = baseHeight;
            }
        }
    });

    // Select Shadow Geometry based on type (using shared geometries)
    const shadowGeo = useMemo(() => {
        if (data.type === ObjectType.LETTER) return SHADOW_LETTER_GEO;
        if (data.type === ObjectType.GEM) return SHADOW_GEM_GEO;
        if (data.type === ObjectType.SHOP_PORTAL) return null; // No shadow needed or custom handled
        if (data.type === ObjectType.ALIEN) return SHADOW_ALIEN_GEO;
        if (data.type === ObjectType.MISSILE) return SHADOW_MISSILE_GEO;
        return SHADOW_DEFAULT_GEO; 
    }, [data.type]);

    return (
        <group ref={groupRef} position={[data.position[0], 0, data.position[2]]}>
            {data.type !== ObjectType.SHOP_PORTAL && shadowGeo && (
                <mesh ref={shadowRef} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.03, 0]} geometry={shadowGeo}>
                    <meshBasicMaterial color="#000000" opacity={0.3} transparent />
                </mesh>
            )}

            <group ref={visualRef} position={[0, data.position[1], 0]}>
                {/* --- SHOP PORTAL --- */}
                {data.type === ObjectType.SHOP_PORTAL && (
                    <group>
                         <mesh position={[0, 3, 0]} geometry={SHOP_FRAME_GEO} scale={[laneCount * LANE_WIDTH + 2, 1, 1]}>
                             <meshStandardMaterial color="#111111" metalness={0.8} roughness={0.2} />
                         </mesh>
                         <mesh position={[0, 2, 0]} geometry={SHOP_BACK_GEO} scale={[laneCount * LANE_WIDTH, 1, 1]}>
                              <meshBasicMaterial color="#000000" />
                         </mesh>
                         <mesh position={[0, 3, 0]} geometry={SHOP_OUTLINE_GEO} scale={[laneCount * LANE_WIDTH + 2.2, 1, 1]}>
                             <meshBasicMaterial color="#2ef2e1" wireframe transparent opacity={0.3} />
                         </mesh>
                         <Center position={[0, 5, 0.6]}>
                             <Text3D font={FONT_URL} size={1.2} height={0.2}>
                                 CYBER SHOP
                                 <meshBasicMaterial color="#2ef2e1" />
                             </Text3D>
                         </Center>
                         <mesh position={[0, 0.1, 0]} rotation={[-Math.PI/2, 0, 0]} geometry={SHOP_FLOOR_GEO} scale={[laneCount * LANE_WIDTH, 1, 1]}>
                             <meshBasicMaterial color="#2ef2e1" transparent opacity={0.3} />
                         </mesh>
                    </group>
                )}

                {/* --- OBSTACLE --- */}
                {data.type === ObjectType.OBSTACLE && (
                    <group>
                         <mesh geometry={OBSTACLE_GEOMETRY} castShadow receiveShadow>
                             <meshStandardMaterial 
                                 color="#012a2e"
                                 roughness={0.3} 
                                 metalness={0.8} 
                                 flatShading={true}
                             />
                        </mesh>
                        <mesh scale={[1.02, 1.02, 1.02]} geometry={OBSTACLE_GLOW_GEO}>
                             <meshBasicMaterial 
                                 color="#2ef2e1" 
                                 wireframe 
                                 transparent 
                                 opacity={0.4} 
                             />
                        </mesh>
                         <mesh position={[0, -OBSTACLE_HEIGHT/2 + 0.05, 0]} rotation={[-Math.PI/2,0,0]} geometry={OBSTACLE_RING_GEO}>
                             <meshBasicMaterial color="#2ef2e1" transparent opacity={0.4} side={THREE.DoubleSide} />
                         </mesh>
                    </group>
                )}

                {/* --- ALIEN (LEVEL 2+) --- */}
                {data.type === ObjectType.ALIEN && (
                    <group>
                        {/* Saucer Body */}
                        <mesh castShadow geometry={ALIEN_BODY_GEO}>
                            <meshStandardMaterial color="#025159" metalness={0.8} roughness={0.2} />
                        </mesh>
                        {/* Dome */}
                        <mesh position={[0, 0.2, 0]} geometry={ALIEN_DOME_GEO}>
                            <meshStandardMaterial color="#2ef2e1" emissive="#2ef2e1" emissiveIntensity={0.5} transparent opacity={0.8} />
                        </mesh>
                        {/* Glowing Eyes/Lights */}
                        <mesh position={[0.3, 0, 0.3]} geometry={ALIEN_EYE_GEO}>
                             <meshBasicMaterial color="#2ef2e1" />
                        </mesh>
                        <mesh position={[-0.3, 0, 0.3]} geometry={ALIEN_EYE_GEO}>
                             <meshBasicMaterial color="#2ef2e1" />
                        </mesh>
                    </group>
                )}

                {/* --- MISSILE (Long Laser) --- */}
                {data.type === ObjectType.MISSILE && (
                    <group rotation={[Math.PI / 2, 0, 0]}>
                        {/* Long glowing core: Oriented along Y (which is Z after rotation) */}
                        <mesh geometry={MISSILE_CORE_GEO}>
                            <meshStandardMaterial color="#2ef2e1" emissive="#2ef2e1" emissiveIntensity={4} />
                        </mesh>
                        {/* Energy Rings */}
                        <mesh position={[0, 1.0, 0]} geometry={MISSILE_RING_GEO}>
                            <meshBasicMaterial color="#025159" />
                        </mesh>
                        <mesh position={[0, 0, 0]} geometry={MISSILE_RING_GEO}>
                            <meshBasicMaterial color="#025159" />
                        </mesh>
                        <mesh position={[0, -1.0, 0]} geometry={MISSILE_RING_GEO}>
                            <meshBasicMaterial color="#025159" />
                        </mesh>
                    </group>
                )}

                {/* --- GEM --- */}
                {data.type === ObjectType.GEM && (
                    <sprite material={GEM_MATERIAL} scale={[1.5, 1.5, 1]} />
                )}

                {/* --- LETTER --- */}
                {data.type === ObjectType.LETTER && (
                    <group scale={[1.5, 1.5, 1.5]}>
                         <Center>
                             <Text3D 
                                font={FONT_URL} 
                                size={0.8} 
                                height={0.5} 
                                bevelEnabled
                                bevelThickness={0.02}
                                bevelSize={0.02}
                                bevelSegments={5}
                             >
                                {data.value}
                                <meshStandardMaterial color={data.color} emissive={data.color} emissiveIntensity={1.5} />
                             </Text3D>
                         </Center>
                    </group>
                )}
            </group>
        </group>
    );
});
