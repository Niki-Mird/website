import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { OrbitControls, Text } from '@react-three/drei';
import * as THREE from 'three';

const FT_TO_M = 0.3048;
const M_TO_FT = 1 / FT_TO_M;
const ftToM = (ft) => ft * FT_TO_M;
const mToFt = (m) => m * M_TO_FT;

const COLOR_FLOOR = '#FF9E4D';
const COLOR_WALLS = '#EBDFDD';
const COLOR_DOORS_DESK = '#C77B44';
const COLOR_DOOR_FRAME = '#bcaea7';
const COLOR_CHAIR_CUSHION = '#D60008';
const COLOR_CHAIR_FRAME = '#332C2C';
const COLOR_WINDOW_EMISSION = 0xfff8d6;
const COLOR_WINDOW = '#fff5b1';
const COLOR_PROJECTOR = '#111111';

const WALL_T_M = 0.06;
const BOX_FT = 2.0;

/* ---------------- Chair ---------------- */
function Chair({ position = [0, 0, 0], rotation = [0, 0, 0] }) {
  const seatH = ftToM(1.0);
  const backH = ftToM(1.2);
  const L_m = ftToM(1.0);
  const chairW = ftToM(1.3);
  const deskW = ftToM(0.7);
  const cushionT = ftToM(0.18);
  const frameT = ftToM(0.06);
  const legH = seatH;
  const chairHalfW = chairW / 2;
  const halfL = L_m / 2;
  const DESK_BACKWARD_OFFSET = -L_m * 0.15;

  return (
    <group position={position} rotation={rotation}>
      {[
        [chairHalfW - frameT / 2, legH / 2, halfL - frameT / 2],
        [-chairHalfW + frameT / 2, legH / 2, halfL - frameT / 2],
        [chairHalfW - frameT / 2, legH / 2, -halfL + frameT / 2],
        [-chairHalfW + frameT / 2, legH / 2, -halfL + frameT / 2]
      ].map((p, i) => (
        <mesh key={i} position={p} castShadow>
          <boxGeometry args={[frameT, legH, frameT]} />
          <meshStandardMaterial color={COLOR_CHAIR_FRAME} />
        </mesh>
      ))}

      <mesh position={[0, legH + cushionT / 2, 0]} castShadow>
        <boxGeometry args={[chairW, cushionT, L_m]} />
        <meshStandardMaterial color={COLOR_CHAIR_CUSHION} />
      </mesh>

      <mesh
        position={[0, legH + cushionT + backH / 2, -L_m * 0.45]}
        rotation={[-Math.PI / 14, 0, 0]}
        castShadow
      >
        <boxGeometry args={[chairW, backH, cushionT]} />
        <meshStandardMaterial color={COLOR_CHAIR_CUSHION} />
      </mesh>

      {[-chairW * 0.32, chairW * 0.32].map((x, i) => (
        <mesh
          key={`stile-${i}`}
          position={[x, legH + cushionT + backH * 0.15, -L_m * 0.25]}
          castShadow
        >
          <boxGeometry args={[ftToM(0.06), backH * 0.7, ftToM(0.06)]} />
          <meshStandardMaterial color={COLOR_CHAIR_FRAME} />
        </mesh>
      ))}

      {[
        [chairHalfW + frameT / 2, legH * 0.65, 0],
        [-chairHalfW - frameT / 2, legH * 0.65, 0]
      ].map((p, i) => (
        <mesh key={`arm-${i}`} position={p} castShadow>
          <boxGeometry args={[frameT, frameT, L_m]} />
          <meshStandardMaterial color={COLOR_CHAIR_FRAME} />
        </mesh>
      ))}

      <mesh
        position={[chairHalfW + deskW / 2, legH + cushionT + backH * 0.25, DESK_BACKWARD_OFFSET]}
        castShadow
      >
        <boxGeometry args={[deskW, frameT, L_m]} />
        <meshStandardMaterial color={COLOR_DOORS_DESK} />
      </mesh>
    </group>
  );
}

/* ---------------- Door ---------------- */
function DoorMesh({ width, height, thickness = 0.06 }) {
  const frameT = Math.min(width, height) * 0.06;
  const frameDepth = thickness * 1.4;
  const slabDepth = thickness * 0.7;

  return (
    <group>
      <mesh position={[0, 0, 0]}>
        <boxGeometry args={[width + frameT * 2, height + frameT * 2, frameDepth]} />
        <meshStandardMaterial color={COLOR_DOOR_FRAME} />
      </mesh>

      <mesh position={[0, 0, frameDepth * 0.05]}>
        <boxGeometry args={[width, height, slabDepth]} />
        <meshStandardMaterial color={COLOR_DOORS_DESK} />
      </mesh>

      <mesh position={[width / 2 - frameT * 1.2, 0, frameDepth / 2 + 0.01]}>
        <sphereGeometry args={[0.035, 16, 16]} />
        <meshStandardMaterial color="#222" metalness={0.4} roughness={0.4} />
      </mesh>
    </group>
  );
}

/* --------------- Projector Beam --------------- */
function ProjectorBeam({ lensPos, screenCenter, screenW, screenH, enabled }) {
  const ref = useRef();

  const geom = useMemo(() => {
    const diag = Math.hypot(screenW, screenH);
    const radius = diag / 2;
    return new THREE.ConeGeometry(radius, 1, 6, 1, true);
  }, [screenW, screenH]);

  useFrame(() => {
    if (!ref.current) return;
    if (!enabled) {
      ref.current.visible = false;
      return;
    }
    ref.current.visible = true;

    const a = new THREE.Vector3(...lensPos);
    const b = new THREE.Vector3(...screenCenter);
    const dist = a.distanceTo(b);
    if (dist < 0.001) return;

    ref.current.position.set(a.x, a.y, a.z);
    ref.current.scale.set(1, dist, 1);
    ref.current.lookAt(b);
    ref.current.rotation.x += Math.PI / 2;
  });

  return (
    <mesh ref={ref} geometry={geom} renderOrder={10}>
      <meshStandardMaterial
        color="#ffff99"
        emissive="#ffff99"
        emissiveIntensity={1.0}
        transparent
        opacity={0.22}
        side={THREE.DoubleSide}
        depthWrite={false}
      />
    </mesh>
  );
}

/* ---------------- Walls with doors/windows ---------------- */
function WallWithOpenings({
  name,
  position,
  rotation,
  wallLength,
  wallHeight,
  openings,
  doorSize,
  windowSize,
  wallThickness,
  windowBottomFromFloor,
  hidden,
  screenSize,
  showProjectorScreen
}) {
  const isFrontWall = name === 'front';

  if (hidden) return null;

  const placed = useMemo(() => {
    const list = (openings || []).map((t) => ({
      type: t,
      w: t === 'door' ? doorSize[0] : windowSize[0],
      h: t === 'door' ? doorSize[1] : windowSize[1]
    }));

    const totalW = list.reduce((s, it) => s + it.w, 0);
    const n = list.length;
    const spacing = n > 0 ? (wallLength - totalW) / (n + 1) : 0;

    let cursor = -wallLength / 2 + Math.max(0, spacing);
    return list.map((it, i) => {
      const xStart = cursor;
      const xEnd = cursor + it.w;
      const xCenter = (xStart + xEnd) / 2;
      cursor = xEnd + Math.max(0, spacing);
      return { ...it, i, xStart, xEnd, xCenter };
    });
  }, [openings, doorSize, windowSize, wallLength]);

  const windows = useMemo(() => placed.filter((p) => p.type === 'window'), [placed]);
  const doors = useMemo(() => placed.filter((p) => p.type === 'door'), [placed]);

  const wallMaterial = useMemo(
    () => new THREE.MeshStandardMaterial({ color: COLOR_WALLS }),
    []
  );

  const winH = windowSize[1];
  const bottomH = Math.max(0, windowBottomFromFloor);
  const topH = Math.max(0, wallHeight - (bottomH + winH));

  const middleSegments = useMemo(() => {
    if (windows.length === 0) return [{ cx: 0, w: wallLength, key: 'mid-all' }];

    const cuts = windows
      .map((w) => ({ a: w.xStart, b: w.xEnd }))
      .sort((a, b) => a.a - b.a);

    const segs = [];
    const addSeg = (a, b, key) => {
      const width = b - a;
      if (width <= 0.01) return;
      segs.push({ cx: (a + b) / 2, w: width, key });
    };

    let cursor = -wallLength / 2;
    cuts.forEach((c, i) => {
      addSeg(cursor, c.a, `mid-${i}-a`);
      cursor = c.b;
    });
    addSeg(cursor, wallLength / 2, 'mid-end');

    return segs;
  }, [windows, wallLength]);

  const windowPieces = useMemo(() => {
    const winT = Math.max(wallThickness * 2.4, 0.12);
    const frameGrow = Math.max(winT * 0.18, 0.02);

    return windows.map((w) => {
      const y = -wallHeight / 2 + bottomH + winH / 2;
      const z = 0;
      return {
        key: `win-${w.i}`,
        x: w.xCenter,
        y,
        z,
        w: w.w,
        h: winH,
        winT,
        frameGrow
      };
    });
  }, [windows, wallHeight, bottomH, winH, wallThickness]);

  const doorMeshes = useMemo(() => {
    return doors.map((d) => {
      const y = -wallHeight / 2 + d.h / 2;
      const z = wallThickness / 2 + 0.004;
      return { key: `door-${d.i}`, x: d.xCenter, y, z, w: d.w, h: d.h };
    });
  }, [doors, wallHeight, wallThickness]);

  const screenLocalPos = useMemo(() => {
    const y = wallHeight / 2 - screenSize[1] / 2 - 0.02;
    const z = wallThickness / 2 + 0.002;
    return [0, y, z];
  }, [wallHeight, screenSize, wallThickness]);

  return (
    <group position={position} rotation={rotation}>
      {bottomH > 0 && (
        <mesh
          position={[0, -wallHeight / 2 + bottomH / 2, 0]}
          castShadow
          receiveShadow
        >
          <boxGeometry args={[wallLength, bottomH, wallThickness]} />
          <primitive object={wallMaterial} attach="material" />
        </mesh>
      )}

      {winH > 0 && (
        <group position={[0, -wallHeight / 2 + bottomH + winH / 2, 0]}>
          {middleSegments.map((s) => (
            <mesh key={s.key} position={[s.cx, 0, 0]} castShadow receiveShadow>
              <boxGeometry args={[s.w, winH, wallThickness]} />
              <primitive object={wallMaterial} attach="material" />
            </mesh>
          ))}
        </group>
      )}

      {topH > 0 && (
        <mesh
          position={[0, -wallHeight / 2 + bottomH + winH + topH / 2, 0]}
          castShadow
          receiveShadow
        >
          <boxGeometry args={[wallLength, topH, wallThickness]} />
          <primitive object={wallMaterial} attach="material" />
        </mesh>
      )}

      {windowPieces.map((w) => {
        const frameDepth = w.winT;
        const border = Math.max(w.frameGrow * 0.6, 0.035);
        const glassInset = Math.min(border * 0.55, 0.03);
        const mullion = Math.max(border * 0.55, 0.02);

        return (
          <group key={w.key} position={[w.x, w.y, w.z]}>
            <mesh castShadow position={[0, w.h / 2 + border / 2, 0]}>
              <boxGeometry args={[w.w + border * 2, border, frameDepth]} />
              <meshStandardMaterial
                color="#c9c0be"
                roughness={0.75}
                metalness={0.05}
              />
            </mesh>
            <mesh castShadow position={[0, -(w.h / 2 + border / 2), 0]}>
              <boxGeometry args={[w.w + border * 2, border, frameDepth]} />
              <meshStandardMaterial
                color="#c9c0be"
                roughness={0.75}
                metalness={0.05}
              />
            </mesh>
            <mesh castShadow position={[-(w.w / 2 + border / 2), 0, 0]}>
              <boxGeometry args={[border, w.h + border * 2, frameDepth]} />
              <meshStandardMaterial
                color="#c9c0be"
                roughness={0.75}
                metalness={0.05}
              />
            </mesh>
            <mesh castShadow position={[(w.w / 2 + border / 2), 0, 0]}>
              <boxGeometry args={[border, w.h + border * 2, frameDepth]} />
              <meshStandardMaterial
                color="#c9c0be"
                roughness={0.75}
                metalness={0.05}
              />
            </mesh>

            <mesh
              castShadow
              position={[0, -(w.h / 2 + border * 0.15), frameDepth * 0.25]}
            >
              <boxGeometry
                args={[w.w + border * 1.6, border * 0.35, frameDepth * 0.55]}
              />
              <meshStandardMaterial
                color="#bdb3b1"
                roughness={0.8}
                metalness={0.04}
              />
            </mesh>

            <mesh castShadow>
              <boxGeometry
                args={[mullion, w.h - border * 0.6, frameDepth * 0.95]}
              />
              <meshStandardMaterial
                color="#bfb6b4"
                roughness={0.75}
                metalness={0.05}
              />
            </mesh>
            <mesh castShadow>
              <boxGeometry
                args={[w.w - border * 0.6, mullion, frameDepth * 0.95]}
              />
              <meshStandardMaterial
                color="#bfb6b4"
                roughness={0.75}
                metalness={0.05}
              />
            </mesh>

            <mesh position={[0, 0, -glassInset]}>
              <boxGeometry
                args={[
                  w.w - border * 0.35,
                  w.h - border * 0.35,
                  frameDepth * 0.18
                ]}
              />
              <meshPhysicalMaterial
                color="#ffffff"
                transmission={0.95}
                transparent
                opacity={0.55}
                roughness={0.08}
                metalness={0.0}
                ior={1.45}
                thickness={0.6}
                clearcoat={1}
                clearcoatRoughness={0.08}
              />
            </mesh>

            <mesh position={[0, 0, -frameDepth * 0.35]}>
              <planeGeometry args={[w.w - border * 0.6, w.h - border * 0.6]} />
              <meshStandardMaterial
                color={COLOR_WINDOW}
                emissive={COLOR_WINDOW_EMISSION}
                emissiveIntensity={2.2}
                transparent
                opacity={0.65}
                side={THREE.DoubleSide}
              />
            </mesh>

            <pointLight
              position={[0, 0, frameDepth * 0.55]}
              intensity={1.4}
              distance={Math.max(wallLength, wallHeight) * 2.2}
              decay={2}
              color={COLOR_WINDOW_EMISSION}
            />
          </group>
        );
      })}

      {doorMeshes.map((d) => (
        <group key={d.key} position={[d.x, d.y, d.z]}>
          <DoorMesh width={d.w} height={d.h} thickness={wallThickness} />
        </group>
      ))}

      {isFrontWall && showProjectorScreen && (
        <mesh position={screenLocalPos} castShadow>
          <planeGeometry args={[screenSize[0], screenSize[1]]} />
          <meshStandardMaterial color="#ffffff" side={THREE.DoubleSide} />
        </mesh>
      )}

      <Text
        position={[0, wallHeight / 2 + 0.22, 0]}
        fontSize={0.22}
        color="#111"
        anchorX="center"
        anchorY="bottom"
      >
        {name.toUpperCase()}
      </Text>
    </group>
  );
}

/* ---------------- Grid generation ---------------- */
function generateRectangles(L_ft, W_ft) {
  const fullRowCount = Math.floor(L_ft / BOX_FT);
  const fullColCount = Math.floor(W_ft / BOX_FT);

  const leftoverRow = L_ft - fullRowCount * BOX_FT;
  const leftoverCol = W_ft - fullColCount * BOX_FT;

  const rects = [];

  for (let r = 0; r < fullRowCount; r++) {
    for (let c = 0; c < fullColCount; c++) {
      const xMin = -L_ft / 2 + r * BOX_FT;
      const zMin = -W_ft / 2 + c * BOX_FT;
      rects.push({
        rIndex: r,
        cIndex: c,
        xMin_ft: xMin,
        xMax_ft: xMin + BOX_FT,
        zMin_ft: zMin,
        zMax_ft: zMin + BOX_FT,
        l: BOX_FT,
        w: BOX_FT,
        isUneven: false,
        type: 'unassigned'
      });
    }
  }

  if (leftoverCol >= 1.0) {
    for (let r = 0; r < fullRowCount; r++) {
      const xMin = -L_ft / 2 + r * BOX_FT;
      rects.push({
        rIndex: r,
        cIndex: fullColCount,
        xMin_ft: xMin,
        xMax_ft: xMin + BOX_FT,
        zMin_ft: -W_ft / 2 + fullColCount * BOX_FT,
        zMax_ft: -W_ft / 2 + fullColCount * BOX_FT + leftoverCol,
        l: BOX_FT,
        w: leftoverCol,
        isUneven: true,
        type: 'unassigned'
      });
    }
  }

  if (leftoverRow >= 1.0) {
    const rowPosition = Math.floor(fullRowCount / 2) * BOX_FT - L_ft / 2;
    for (let c = 0; c < fullColCount; c++) {
      const zMin = -W_ft / 2 + c * BOX_FT;
      rects.push({
        rIndex: fullRowCount,
        cIndex: c,
        xMin_ft: rowPosition,
        xMax_ft: rowPosition + leftoverRow,
        zMin_ft: zMin,
        zMax_ft: zMin + BOX_FT,
        l: leftoverRow,
        w: BOX_FT,
        isUneven: true,
        type: 'unassigned'
      });
    }
  }

  if (leftoverRow >= 1.0 && leftoverCol >= 1.0) {
    const rowPosition = Math.floor(fullRowCount / 2) * BOX_FT - L_ft / 2;
    const colPosition = -W_ft / 2 + fullColCount * BOX_FT;
    rects.push({
      rIndex: fullRowCount,
      cIndex: fullColCount,
      xMin_ft: rowPosition,
      xMax_ft: rowPosition + leftoverRow,
      zMin_ft: colPosition,
      zMax_ft: colPosition + leftoverCol,
      l: leftoverRow,
      w: leftoverCol,
      isUneven: true,
      type: 'unassigned'
    });
  }

  return rects;
}

/* helper: compute door spans along W_ft using same logic as WallWithOpenings */
function computeDoorSpansFt(openings, wallLen_ft, doorWidth_ft, windowWidth_ft) {
  if (!openings || openings.length === 0) return [];

  const list = openings.map((t) => ({
    type: t,
    w_ft: t === 'door' ? doorWidth_ft : windowWidth_ft
  }));

  const totalW = list.reduce((s, it) => s + it.w_ft, 0);
  const spacing = (wallLen_ft - totalW) / (list.length + 1);
  const safeSpacing = Math.max(0, spacing);

  let cursor = -wallLen_ft / 2 + safeSpacing;
  const doors = [];
  list.forEach((it) => {
    const start = cursor;
    const end = cursor + it.w_ft;
    if (it.type === 'door') {
      doors.push({ zStart_ft: start, zEnd_ft: end });
    }
    cursor = end + safeSpacing;
  });
  return doors;
}

/* ---------------- Grouping / box types ---------------- */
function applyGrouping(
  rectangles,
  L_ft,
  W_ft,
  wallConfigs,
  scheduleType,
  doorSizeM,
  windowSizeM
) {
  const rects = rectangles.map((r) => ({ ...r }));
  const fullRowCount = Math.floor(L_ft / BOX_FT);
  const fullColCount = Math.floor(W_ft / BOX_FT);

  // default: all full boxes are seating, others path
  rects.forEach((r) => {
    if (r.l === BOX_FT && r.w === BOX_FT) r.type = 'seating';
    else r.type = 'path';
  });

  if (scheduleType === 'lecture') {
    // front few columns = presentation
    rects.forEach((r) => {
      if (r.l === BOX_FT && r.w === BOX_FT && r.cIndex >= 0 && r.cIndex <= 2) {
        r.type = 'presentation';
      }
    });

    // central path
    let pathRowIndex = -1;
    if (fullRowCount > 0) {
      pathRowIndex =
        fullRowCount % 2 === 0
          ? fullRowCount / 2 - 1
          : (fullRowCount + 1) / 2 - 1;
    }
    rects.forEach((r) => {
      if (r.rIndex === pathRowIndex && r.l === BOX_FT && r.w === BOX_FT) {
        r.type = 'path';
      }
    });

    // last column = path
    rects.forEach((r) => {
      if (r.cIndex === fullColCount - 1 && r.l === BOX_FT && r.w === BOX_FT) {
        r.type = 'path';
      }
    });

    const hasLeftDoor = (wallConfigs.left || []).some((t) => t === 'door');
    const hasRightDoor = (wallConfigs.right || []).some((t) => t === 'door');

    if (hasLeftDoor) {
      rects.forEach((r) => {
        if (r.rIndex === 0 && r.l === BOX_FT && r.w === BOX_FT) {
          r.type = 'path';
        }
      });
    }

    if (hasRightDoor) {
      rects.forEach((r) => {
        if (
          r.rIndex === fullRowCount - 1 &&
          r.l === BOX_FT &&
          r.w === BOX_FT
        ) {
          r.type = 'path';
        }
      });
    }
  } else if (scheduleType === 'exam') {
    // base exam pattern: checkerboard seating / path
    rects.forEach((r) => {
      if (r.l === BOX_FT && r.w === BOX_FT) {
        const r1 = r.rIndex + 1;
        const c1 = r.cIndex + 1;
        r.type = r1 % 2 === 1 && c1 % 2 === 1 ? 'seating' : 'path';
      } else {
        r.type = 'path';
      }
    });

    // extra rule: pathGroup only on boxes directly in front of side doors
    const hasLeftDoor = (wallConfigs.left || []).some((t) => t === 'door');
    const hasRightDoor = (wallConfigs.right || []).some((t) => t === 'door');

    if ((hasLeftDoor || hasRightDoor) && doorSizeM && windowSizeM) {
      const doorW_ft = mToFt(doorSizeM[0]);
      const windowW_ft = mToFt(windowSizeM[0]);

      let leftDoorSpans = [];
      let rightDoorSpans = [];

      if (hasLeftDoor) {
        leftDoorSpans = computeDoorSpansFt(
          wallConfigs.left || [],
          W_ft,
          doorW_ft,
          windowW_ft
        );
      }
      if (hasRightDoor) {
        rightDoorSpans = computeDoorSpansFt(
          wallConfigs.right || [],
          W_ft,
          doorW_ft,
          windowW_ft
        );
      }

      // mark only boxes in left-most row that overlap left door spans
      if (leftDoorSpans.length > 0) {
        rects.forEach((r) => {
          if (r.rIndex !== 0 || r.l !== BOX_FT || r.w !== BOX_FT) return;
          const zMin = r.zMin_ft;
          const zMax = r.zMax_ft;
          const touchesDoor = leftDoorSpans.some(
            (seg) => zMax > seg.zStart_ft && zMin < seg.zEnd_ft
          );
          if (touchesDoor) {
            r.type = 'pathGroup';
          }
        });
      }

      // mark only boxes in right-most row that overlap right door spans
      if (rightDoorSpans.length > 0) {
        rects.forEach((r) => {
          if (
            r.rIndex !== fullRowCount - 1 ||
            r.l !== BOX_FT ||
            r.w !== BOX_FT
          )
            return;
          const zMin = r.zMin_ft;
          const zMax = r.zMax_ft;
          const touchesDoor = rightDoorSpans.some(
            (seg) => zMax > seg.zStart_ft && zMin < seg.zEnd_ft
          );
          if (touchesDoor) {
            r.type = 'pathGroup';
          }
        });
      }
    }
  } else if (scheduleType === 'group-activity') {
    // Group activity: same PATH layout as lecture, but mark them as pathGroup.
    // All other full boxes are seating (aka seatingGroup).
    rects.forEach((r) => {
      if (r.l === BOX_FT && r.w === BOX_FT) r.type = 'seating';
      else r.type = 'path';
    });

    // central path row (lecture-style)
    let pathRowIndex = -1;
    if (fullRowCount > 0) {
      pathRowIndex =
        fullRowCount % 2 === 0
          ? fullRowCount / 2 - 1
          : (fullRowCount + 1) / 2 - 1;
    }
    rects.forEach((r) => {
      if (r.rIndex === pathRowIndex && r.l === BOX_FT && r.w === BOX_FT) {
        r.type = 'pathGroup';
      }
    });

    // last column = pathGroup
    rects.forEach((r) => {
      if (r.cIndex === fullColCount - 1 && r.l === BOX_FT && r.w === BOX_FT) {
        r.type = 'pathGroup';
      }
    });

    const hasLeftDoor = (wallConfigs.left || []).some((t) => t === 'door');
    const hasRightDoor = (wallConfigs.right || []).some((t) => t === 'door');

    if (hasLeftDoor) {
      rects.forEach((r) => {
        if (r.rIndex === 0 && r.l === BOX_FT && r.w === BOX_FT) {
          r.type = 'pathGroup';
        }
      });
    }

    if (hasRightDoor) {
      rects.forEach((r) => {
        if (r.rIndex === fullRowCount - 1 && r.l === BOX_FT && r.w === BOX_FT) {
          r.type = 'pathGroup';
        }
      });
    }
  } else {
    // other types: default seating / path
    rects.forEach((r) => {
      if (r.l === BOX_FT && r.w === BOX_FT) r.type = 'seating';
      else r.type = 'path';
    });
  }

  let counter = 1;
  rects.forEach((r) => (r.boxId = `b${counter++}`));
  return rects;
}

/* -------------- Chair arrangement (lecture + exam) -------------- */
function arrangeLectureExamChairs(seatingRects, numChairs, scheduleType) {
  const chairs = [];
  const chairW_ft = 2.0;
  const chairD_ft = 1.0;
  const margin = 0.05;

  if (!seatingRects || seatingRects.length === 0) return chairs;

  // seat + desk extension towards LEFT wall
  const SEAT_W_FT = 1.3;
  const DESK_W_FT = 0.7;
  const LEFT_EXTENT_FT = SEAT_W_FT * 0.5 + DESK_W_FT;
  const WALL_GAP_FT = 0.1;

  const leftBoundaryFt = seatingRects.reduce(
    (min, r) => Math.min(min, r.xMin_ft),
    seatingRects[0].xMin_ft
  );

  const sorted = [...seatingRects].sort(
    (a, b) => a.cIndex - b.cIndex || a.rIndex - b.rIndex
  );
  let remaining = Math.min(numChairs, sorted.length);

  for (const rect of sorted) {
    if (remaining <= 0) break;

    const xMin = rect.xMin_ft;
    const xMax = rect.xMax_ft;
    const zMin = rect.zMin_ft;
    const zMax = rect.zMax_ft;

    let x;
    let z;

    if (scheduleType === 'lecture') {
      x = xMax - chairW_ft / 2 - margin;
      z = zMin + chairD_ft / 2 + margin;
    } else if (scheduleType === 'exam') {
      x = (xMin + xMax) / 2;
      z = zMax - chairD_ft / 2 - margin;
    } else {
      x = xMax - chairW_ft / 2 - margin;
      z = zMin + chairD_ft / 2 + margin;
    }

    // push chair right if desk would go into left wall
    const minXWithDesk = x - LEFT_EXTENT_FT;
    const minAllowed = leftBoundaryFt + WALL_GAP_FT;

    if (minXWithDesk < minAllowed) {
      const delta = minAllowed - minXWithDesk;
      x += delta;
    }

    chairs.push({
      position: [ftToM(x), 0, ftToM(z)],
      rotation: [0, Math.PI, 0]
    });
    remaining--;
  }

  return chairs;
}

/* ------------ Group activity helpers ------------ */
function hashSeed(...nums) {
  // FNV-1a-ish integer hash (fast + stable)
  let h = 2166136261;
  for (const n of nums) {
    const x = (Number.isFinite(n) ? Math.floor(n) : 0) | 0;
    h ^= x;
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function mulberry32(seed) {
  let t = seed >>> 0;
  return function rng() {
    t += 0x6d2b79f5;
    let x = t;
    x = Math.imul(x ^ (x >>> 15), x | 1);
    x ^= x + Math.imul(x ^ (x >>> 7), x | 61);
    return ((x ^ (x >>> 14)) >>> 0) / 4294967296;
  };
}

function perimeterBoxes(squareSide) {
  const k = Math.max(1, Math.floor(squareSide));
  return k <= 1 ? 1 : 4 * (k - 1);
}

// Rule 9: choose a square side so that the EDGE boxes can hold the group members.
function squareSideForMembers(memberCount) {
  const m = Math.max(1, Math.floor(memberCount));
  // minimum usable "square set" is 2x2
  let k = 2;
  while (perimeterBoxes(k) < m) k++;
  return k;
}

// Rules 1-6: compute the final group sizes (each student is in exactly one group).
// - membersPerGroup: the "target" members per group
// - totalStudents: total students (== total chairs in group activity)
// - If balance > members/2 => new group for balance (if we have space for a new group)
// - Else distribute balance students into random groups (at most +1 per group for stability)
function buildGroupSizes(totalStudents, membersPerGroup, seed = 1, maxGroups = Infinity) {
  const members = Math.max(2, Math.floor(membersPerGroup));
  const total = Math.max(0, Math.floor(totalStudents));

  let baseGroups = Math.floor(total / members);
  let balance = total % members;

  // If total < members, it's a single smaller group.
  if (baseGroups === 0) {
    return balance > 0 ? [balance] : [];
  }

  const sizes = Array(baseGroups).fill(members);
  if (balance === 0) return sizes;

  const rng = mulberry32((seed >>> 0) || 1);

  // Rule 4: make balance students as a new group (only if we can)
  if (balance > members / 2 && sizes.length + 1 <= maxGroups) {
    sizes.push(balance);
    return sizes;
  }

  // Rule 5: randomly put balance members into random groups.
  // Make it "no more than +1 per group" first (more realistic + avoids exploding one group).
  const idxs = [...sizes.keys()];
  // Fisher–Yates shuffle using seeded RNG
  for (let i = idxs.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [idxs[i], idxs[j]] = [idxs[j], idxs[i]];
  }

  let remaining = balance;
  for (let i = 0; i < idxs.length && remaining > 0; i++) {
    sizes[idxs[i]] += 1;
    remaining -= 1;
  }

  // If we still have remaining (can happen when there are fewer groups than balance),
  // we prefer to create a new group for the rest (keeps groups reasonable).
  if (remaining > 0 && sizes.length + 1 <= maxGroups) {
    sizes.push(remaining);
    remaining = 0;
  }

  // Hard fallback: distribute any leftover (rare) without exceeding members+1 if possible.
  while (remaining > 0) {
    const candidates = sizes
      .map((sz, i) => ({ sz, i }))
      .filter((x) => x.sz < members + 1);
    if (candidates.length === 0) break;
    const pick = candidates[Math.floor(rng() * candidates.length)].i;
    sizes[pick] += 1;
    remaining -= 1;
  }

  return sizes;
}

// Rules 10.x: Partition seating boxes into non-overlapping square sets (k x k).
function partitionSeatingSquares(seatingRects, fullRowCount, fullColCount, k) {
  const side = Math.max(2, Math.floor(k));
  const seat = new Set(seatingRects.map((r) => `${r.rIndex},${r.cIndex}`));
  const used = new Set();
  const sets = [];

  const canPlace = (r0, c0) => {
    for (let r = r0; r < r0 + side; r++) {
      for (let c = c0; c < c0 + side; c++) {
        if (r < 0 || r >= fullRowCount || c < 0 || c >= fullColCount) return false;
        const key = `${r},${c}`;
        if (!seat.has(key) || used.has(key)) return false;
      }
    }
    return true;
  };

  const mark = (r0, c0) => {
    for (let r = r0; r < r0 + side; r++) {
      for (let c = c0; c < c0 + side; c++) {
        used.add(`${r},${c}`);
      }
    }
  };

  for (let r0 = 0; r0 <= fullRowCount - side; r0++) {
    for (let c0 = 0; c0 <= fullColCount - side; c0++) {
      const key0 = `${r0},${c0}`;
      if (!seat.has(key0) || used.has(key0)) continue;
      if (canPlace(r0, c0)) {
        mark(r0, c0);
        sets.push({ r0, c0, side });
      }
    }
  }

  return sets;
}

function perimeterCellsOfSquareSet({ r0, c0, side }) {
  const cells = [];

  // top edge (front)
  for (let r = r0; r < r0 + side; r++) cells.push({ r, c: c0 });
  // right edge (exclude corners)
  for (let c = c0 + 1; c < c0 + side - 1; c++) cells.push({ r: r0 + side - 1, c });
  // bottom edge
  for (let r = r0 + side - 1; r >= r0; r--) cells.push({ r, c: c0 + side - 1 });
  // left edge (exclude corners)
  for (let c = c0 + side - 2; c >= c0 + 1; c--) cells.push({ r: r0, c });

  return cells;
}

// Rules 11-13: chairs go on EDGE boxes and face the center point of their OWN square set.
function arrangeGroupActivityChairs({ L_ft, W_ft, squareSets, squareSide, groupSizes }) {
  const chairs = [];
  const side = Math.max(2, Math.floor(squareSide));

  const groupCount = Math.min(groupSizes.length, squareSets.length);

  for (let gi = 0; gi < groupCount; gi++) {
    const set = squareSets[gi];
    const size = Math.max(0, Math.floor(groupSizes[gi] || 0));

    const r0 = set.r0;
    const c0 = set.c0;

    // Set center in feet
    const cx = -L_ft / 2 + (r0 + side / 2) * BOX_FT;
    const cz = -W_ft / 2 + (c0 + side / 2) * BOX_FT;

    const cells = perimeterCellsOfSquareSet({ r0, c0, side });

    const count = Math.min(size, cells.length);
    for (let i = 0; i < count; i++) {
      const { r, c } = cells[i];

      // Box center in feet
      const x = -L_ft / 2 + (r + 0.5) * BOX_FT;
      const z = -W_ft / 2 + (c + 0.5) * BOX_FT;

      // Face the center of this square set
      const dx = cx - x;
      const dz = cz - z;
      const rotY = Math.atan2(dx, dz);

      // Slight shift opposite to the desk direction to reduce overlap.
      // desk is local +X => world (cos(rotY), -sin(rotY))
      const deskDirX = Math.cos(rotY);
      const deskDirZ = -Math.sin(rotY);

      const xMin = -L_ft / 2 + r * BOX_FT;
      const xMax = xMin + BOX_FT;
      const zMin = -W_ft / 2 + c * BOX_FT;
      const zMax = zMin + BOX_FT;

      const shiftFt = 0.18;
      let px = x - deskDirX * shiftFt;
      let pz = z - deskDirZ * shiftFt;

      // keep the chair center comfortably inside its box
      const clampMargin = 0.18;
      px = Math.max(xMin + clampMargin, Math.min(xMax - clampMargin, px));
      pz = Math.max(zMin + clampMargin, Math.min(zMax - clampMargin, pz));

      // recompute rotation after shifting (still face set center)
      const rdx = cx - px;
      const rdz = cz - pz;
      const rotY2 = Math.atan2(rdx, rdz);

      chairs.push({
        position: [ftToM(px), 0, ftToM(pz)],
        rotation: [0, rotY2, 0]
      });
    }
  }

  return chairs;
}


/* -------------- Camera watcher for auto-hide walls -------------- */
function CameraWatcher({ enabled, L, W, setHiddenWalls }) {
  const { camera } = useThree();

  useFrame(() => {
    if (!enabled) {
      setHiddenWalls({ front: false, back: false, left: false, right: false });
      return;
    }

    const cam = camera.position;
    const corners = {
      frontLeft: { x: -L / 2, z: -W / 2 },
      frontRight: { x: L / 2, z: -W / 2 },
      backLeft: { x: -L / 2, z: W / 2 },
      backRight: { x: L / 2, z: W / 2 }
    };

    const d = Object.entries(corners).map(([k, p]) => ({
      k,
      dist: Math.hypot(cam.x - p.x, cam.z - p.z)
    }));
    d.sort((a, b) => a.dist - b.dist);
    const nearest = d[0].k;

    const hide = { front: false, back: false, left: false, right: false };
    if (nearest === 'frontLeft') {
      hide.front = true;
      hide.left = true;
    }
    if (nearest === 'frontRight') {
      hide.front = true;
      hide.right = true;
    }
    if (nearest === 'backLeft') {
      hide.back = true;
      hide.left = true;
    }
    if (nearest === 'backRight') {
      hide.back = true;
      hide.right = true;
    }

    setHiddenWalls(hide);
  });

  return null;
}

/* -------------- Boxes + labels -------------- */
function RoomBoxesAndLabels({
  L_ft,
  W_ft,
  allRectangles,
  showBoxes,
  showLabels,
  showGroups,
  scheduleType
}) {
  if (!showBoxes && !showLabels && !showGroups) return null;

  const rowMap = new Map();
  const colMap = new Map();

  allRectangles.forEach((r) => {
    const rowKey = `${r.xMin_ft.toFixed(4)}_${r.xMax_ft.toFixed(4)}`;
    if (!rowMap.has(rowKey))
      rowMap.set(rowKey, {
        xMin_ft: r.xMin_ft,
        xMax_ft: r.xMax_ft,
        rowLabel: ''
      });

    const colKey = `${r.zMin_ft.toFixed(4)}_${r.zMax_ft.toFixed(4)}`;
    if (!colMap.has(colKey))
      colMap.set(colKey, {
        zMin_ft: r.zMin_ft,
        zMax_ft: r.zMax_ft,
        colLabel: ''
      });
  });

  const rowSegments = Array.from(rowMap.values()).sort(
    (a, b) => b.xMax_ft - a.xMax_ft
  );
  rowSegments.forEach((seg, i) => (seg.rowLabel = `r${i + 1}`));

  const colSegments = Array.from(colMap.values()).sort(
    (a, b) => a.zMin_ft - b.zMin_ft
  );
  colSegments.forEach((seg, i) => (seg.colLabel = `c${i + 1}`));

  const rectColor = (rect) => {
    if (!showGroups) return '#ffffff';

    if (scheduleType === 'lecture') {
      if (rect.type === 'presentation') return '#b0b0b0';
      if (rect.type === 'path') return '#ffdfe5';
      if (rect.type === 'seating') return '#e6f3ff';
    } else if (scheduleType === 'exam') {
      if (rect.type === 'seating') return '#e6f3ff';
      if (rect.type === 'path' || rect.type === 'pathGroup') return '#ffdfe5';
    } else {
      if (rect.type === 'seating') return '#dff7e6';
      if (rect.type === 'path' || rect.type === 'pathGroup') return '#ffdfe5';
    }
    return '#ffffff';
  };

  return (
    <group>
      {showBoxes &&
        allRectangles.map((rect, idx) => {
          const xCenterFt = (rect.xMin_ft + rect.xMax_ft) / 2;
          const zCenterFt = (rect.zMin_ft + rect.zMax_ft) / 2;
          return (
            <mesh
              key={`box-${idx}`}
              position={[ftToM(xCenterFt), 0.005, ftToM(zCenterFt)]}
              rotation={[-Math.PI / 2, 0, 0]}
              receiveShadow
            >
              <planeGeometry args={[ftToM(rect.l), ftToM(rect.w)]} />
              <meshStandardMaterial
                color={rectColor(rect)}
                transparent
                opacity={showGroups ? 0.45 : 0.06}
              />
            </mesh>
          );
        })}

      {showLabels && (
        <>
          {rowSegments.map((seg, i) => {
            const xCenterFt = (seg.xMin_ft + seg.xMax_ft) / 2;
            return (
              <Text
                key={`row-${i}`}
                position={[ftToM(xCenterFt), 0.02, ftToM(-W_ft / 2 - 0.5)]}
                rotation={[-Math.PI / 2, 0, 0]}
                fontSize={0.16}
                color="#111"
                anchorX="center"
                anchorY="middle"
              >
                {seg.rowLabel}
              </Text>
            );
          })}

          {colSegments.map((seg, i) => {
            const zCenterFt = (seg.zMin_ft + seg.zMax_ft) / 2;
            return (
              <Text
                key={`col-${i}`}
                position={[ftToM(L_ft / 2 + 0.5), 0.02, ftToM(zCenterFt)]}
                rotation={[-Math.PI / 2, 0, -Math.PI / 2]}
                fontSize={0.16}
                color="#111"
                anchorX="center"
                anchorY="middle"
              >
                {seg.colLabel}
              </Text>
            );
          })}
        </>
      )}
    </group>
  );
}

/* -------------- Whiteboard -------------- */
function Whiteboard({ position, rotation }) {
  return (
    <group position={position} rotation={rotation}>
      <mesh castShadow>
        <boxGeometry args={[ftToM(6), ftToM(4), 0.08]} />
        <meshStandardMaterial color="#ffffff" />
      </mesh>

      {[-ftToM(2.5), ftToM(2.5)].map((x, i) => (
        <mesh key={i} position={[x, -ftToM(2.2), 0]} castShadow>
          <boxGeometry args={[0.06, ftToM(4.4), 0.06]} />
          <meshStandardMaterial color="#666" />
        </mesh>
      ))}

      <mesh position={[0, -ftToM(4.4), 0]} castShadow>
        <boxGeometry args={[ftToM(6.4), 0.08, ftToM(1.2)]} />
        <meshStandardMaterial color="#555" />
      </mesh>
    </group>
  );
}

/* -------------- Lecturer Table -------------- */
function LecturerTable({ center }) {
  const tableH = ftToM(3);
  const topL = ftToM(6);
  const topW = ftToM(4);
  const topT = ftToM(0.15);
  const legT = ftToM(0.18);
  const legH = tableH - topT;

  const legX = topL / 2 - legT / 2;
  const legZ = topW / 2 - legT / 2;

  const topY = legH + topT / 2;
  const legY = legH / 2;

  const pcBaseY = topY + topT / 2;
  const monitorH = ftToM(1.4);
  const monitorW = ftToM(1.8);
  const monitorT = 0.06;

  return (
    <group position={[center[0], 0, center[2]]}>
      <mesh position={[0, topY, 0]} castShadow>
        <boxGeometry args={[topL, topT, topW]} />
        <meshStandardMaterial color={COLOR_DOORS_DESK} roughness={0.45} metalness={0.05} />
      </mesh>

      {[
        [legX, legY, legZ],
        [-legX, legY, legZ],
        [legX, legY, -legZ],
        [-legX, legY, -legZ]
      ].map((p, i) => (
        <mesh key={i} position={p} castShadow>
          <boxGeometry args={[legT, legH, legT]} />
          <meshStandardMaterial color="#5c3b20" roughness={0.6} metalness={0.05} />
        </mesh>
      ))}

      <mesh position={[0, legH / 2, -topW / 2 + legT]} castShadow>
        <boxGeometry args={[topL - legT * 2, ftToM(0.4), legT]} />
        <meshStandardMaterial color="#6f4626" roughness={0.6} metalness={0.04} />
      </mesh>

      <mesh position={[topL * 0.15, pcBaseY + monitorH / 2, 0]} castShadow>
        <boxGeometry args={[monitorW, monitorH, monitorT]} />
        <meshStandardMaterial color="#111" />
      </mesh>

      <mesh position={[topL * 0.15, pcBaseY + monitorH - 0.05, monitorW * 0.1]}>
        <boxGeometry args={[monitorW * 0.7, 0.04, monitorW * 0.25]} />
        <meshStandardMaterial color="#222" />
      </mesh>

      <mesh position={[topL * 0.35, pcBaseY + ftToM(0.5), 0]}>
        <boxGeometry args={[ftToM(0.4), ftToM(0.9), ftToM(0.8)]} />
        <meshStandardMaterial color="#202020" />
      </mesh>
    </group>
  );
}

/* -------------- Main component -------------- */
export default function LectureHall3D({
  L,
  W,
  H,
  wallConfigs,
  doorSize,
  windowSize,
  windowBottomFromFloor,
  numChairs,
  setMaxChairs,
  showBoxes,
  showLabels,
  showGroups,
  autoHideWalls,
  scheduleType,
  groupMembers,
  showWhiteboard,
  whiteboardXOffset,
  showPresentationTable,
  showProjector,
  projectorOn,
  screenSize
}) {
  const [hiddenWalls, setHiddenWalls] = useState({
    front: false,
    back: false,
    left: false,
    right: false
  });
  const [chairPositions, setChairPositions] = useState([]);

  const L_ft = mToFt(L);
  const W_ft = mToFt(W);

  const fullRowCount = Math.floor(L_ft / BOX_FT);
  const fullColCount = Math.floor(W_ft / BOX_FT);

  const rawRects = useMemo(() => generateRectangles(L_ft, W_ft), [L_ft, W_ft]);
  const groupedRects = useMemo(
    () =>
      applyGrouping(
        rawRects,
        L_ft,
        W_ft,
        wallConfigs,
        scheduleType,
        doorSize,
        windowSize
      ),
    [rawRects, L_ft, W_ft, wallConfigs, scheduleType, doorSize, windowSize]
  );

  const seatingRects = useMemo(
    () => groupedRects.filter((r) => r.type === 'seating' && r.l === BOX_FT && r.w === BOX_FT),
    [groupedRects]
  );

  const screenCenterWorld = useMemo(() => {
    const y = H - screenSize[1] / 2 - 0.02;
    const z = -W / 2 + WALL_T_M / 2 + 0.002;
    return [0, y, z];
  }, [H, W, screenSize]);

  // projector at C6 (6th column) row middle
  const projectorPos = useMemo(() => {
    const rMid = Math.max(0, Math.floor(fullRowCount / 2));
    const targetColIndex = 5;
    const cIndex = Math.max(0, Math.min(targetColIndex, fullColCount - 1));
    const xFt = -L_ft / 2 + rMid * BOX_FT + BOX_FT / 2;
    const zFt = -W_ft / 2 + cIndex * BOX_FT + BOX_FT / 2;
    return [ftToM(xFt), H - ftToM(1), ftToM(zFt)];
  }, [L_ft, W_ft, H, fullRowCount, fullColCount]);

  const projectorLensPos = useMemo(
    () => [projectorPos[0], projectorPos[1], projectorPos[2] - ftToM(0.6)],
    [projectorPos]
  );

  const whiteboardPR = useMemo(() => {
    const rMid = Math.max(0, Math.floor(fullRowCount / 2));
    const c1 = 0;
    const baseXFt = -L_ft / 2 + rMid * BOX_FT + BOX_FT / 2;
    const baseZFt = -W_ft / 2 + c1 * BOX_FT + BOX_FT / 2;

    let x = ftToM(baseXFt + whiteboardXOffset);
    const z = ftToM(baseZFt);
    x = Math.max(-L / 2 + ftToM(3.5), Math.min(L / 2 - ftToM(3.5), x));

    return { pos: [x, ftToM(4.2), z], rot: [0, 0, 0] };
  }, [L_ft, W_ft, L, fullRowCount, whiteboardXOffset]);

  const tableCenter = useMemo(() => {
    const tableL_ft = 6;
    const tableW_ft = 4;
    const gapFt = 1;
    const xFt = -L_ft / 2 + gapFt + tableL_ft / 2;
    const zFt = -W_ft / 2 + gapFt + tableW_ft / 2;
    return [ftToM(xFt), 0, ftToM(zFt)];
  }, [L_ft, W_ft]);

  useEffect(() => {    if (scheduleType === 'group-activity') {
      const members = Math.max(2, Math.floor(groupMembers || 2));
      const seed = hashSeed(numChairs, members, fullRowCount, fullColCount);

      // Rule 9: pick the square side based on members (and +1 to cover balance distribution).
      const squareSide = squareSideForMembers(members + 1);

      // Rules 10.x: partition seating boxes into k x k square sets.
      const squareSets = partitionSeatingSquares(
        seatingRects,
        fullRowCount,
        fullColCount,
        squareSide
      );

      // Each square set hosts ONE group.
      const maxTotal = Math.max(0, squareSets.length * members);
      setMaxChairs(maxTotal);

      const total = Math.min(Math.max(0, numChairs), maxTotal);
      const sizes = buildGroupSizes(total, members, seed, squareSets.length);

      const chairs = arrangeGroupActivityChairs({
        L_ft,
        W_ft,
        squareSets,
        squareSide,
        groupSizes: sizes
      });

      setChairPositions(chairs);
      return;
    }

    setMaxChairs(seatingRects.length);
    const chairs = arrangeLectureExamChairs(seatingRects, numChairs, scheduleType);
    setChairPositions(chairs);
  }, [
    scheduleType,
    seatingRects,
    numChairs,
    setMaxChairs,
    L_ft,
    W_ft,
    fullRowCount,
    fullColCount,
    groupMembers
  ]);

  return (
    <Canvas camera={{ position: [L * 1.1, H * 1.1, W * 1.1], fov: 55 }} shadows>
      <ambientLight intensity={0.45} />
      <directionalLight
        position={[0, H * 2.5, 0]}
        intensity={1.2}
        castShadow
        shadow-mapSize-width={2048}
        shadow-mapSize-height={2048}
      />
      <pointLight position={[L * 0.6, H * 1.2, W * 0.6]} intensity={0.25} />
      <pointLight position={[-L * 0.6, H * 1.2, -W * 0.6]} intensity={0.25} />

      <CameraWatcher enabled={autoHideWalls} L={L} W={W} setHiddenWalls={setHiddenWalls} />

      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[L, W]} />
        <meshStandardMaterial color={COLOR_FLOOR} />
      </mesh>

      <RoomBoxesAndLabels
        L_ft={L_ft}
        W_ft={W_ft}
        allRectangles={groupedRects}
        showBoxes={showBoxes}
        showLabels={showLabels}
        showGroups={showGroups}
        scheduleType={scheduleType}
      />

      {chairPositions.map((c, i) => (
        <Chair key={`chair-${i}`} position={c.position} rotation={c.rotation} />
      ))}

      {showPresentationTable && scheduleType === 'lecture' && (
        <LecturerTable center={tableCenter} />
      )}

      {/* Whiteboard hidden automatically in exam type */}
      {showWhiteboard && scheduleType !== 'exam' && (
        <Whiteboard position={whiteboardPR.pos} rotation={whiteboardPR.rot} />
      )}

      {showProjector && (
        <>
          <group position={projectorPos}>
            <mesh castShadow>
              <boxGeometry args={[ftToM(1), ftToM(0.8), ftToM(1.2)]} />
              <meshStandardMaterial color={COLOR_PROJECTOR} />
            </mesh>
            <mesh position={[0, 0, -ftToM(0.6)]}>
              <cylinderGeometry args={[0.08, 0.08, 0.05, 16]} />
              <meshStandardMaterial color="#333" />
            </mesh>
          </group>

          <ProjectorBeam
            lensPos={projectorLensPos}
            screenCenter={screenCenterWorld}
            screenW={screenSize[0]}
            screenH={screenSize[1]}
            enabled={projectorOn}
          />
        </>
      )}

      <WallWithOpenings
        name="front"
        position={[0, H / 2, -W / 2]}
        rotation={[0, 0, 0]}
        wallLength={L}
        wallHeight={H}
        openings={[]}
        doorSize={doorSize}
        windowSize={windowSize}
        wallThickness={WALL_T_M}
        windowBottomFromFloor={windowBottomFromFloor}
        hidden={hiddenWalls.front}
        screenSize={screenSize}
        showProjectorScreen={true}
      />

      <WallWithOpenings
        name="back"
        position={[0, H / 2, W / 2]}
        rotation={[0, Math.PI, 0]}
        wallLength={L}
        wallHeight={H}
        openings={wallConfigs.back}
        doorSize={doorSize}
        windowSize={windowSize}
        wallThickness={WALL_T_M}
        windowBottomFromFloor={windowBottomFromFloor}
        hidden={hiddenWalls.back}
        screenSize={screenSize}
        showProjectorScreen={false}
      />

      <WallWithOpenings
        name="left"
        position={[-L / 2, H / 2, 0]}
        rotation={[0, Math.PI / 2, 0]}
        wallLength={W}
        wallHeight={H}
        openings={wallConfigs.left}
        doorSize={doorSize}
        windowSize={windowSize}
        wallThickness={WALL_T_M}
        windowBottomFromFloor={windowBottomFromFloor}
        hidden={hiddenWalls.left}
        screenSize={screenSize}
        showProjectorScreen={false}
      />

      <WallWithOpenings
        name="right"
        position={[L / 2, H / 2, 0]}
        rotation={[0, -Math.PI / 2, 0]}
        wallLength={W}
        wallHeight={H}
        openings={wallConfigs.right}
        doorSize={doorSize}
        windowSize={windowSize}
        wallThickness={WALL_T_M}
        windowBottomFromFloor={windowBottomFromFloor}
        hidden={hiddenWalls.right}
        screenSize={screenSize}
        showProjectorScreen={false}
      />

      <OrbitControls makeDefault />
    </Canvas>
  );
}
