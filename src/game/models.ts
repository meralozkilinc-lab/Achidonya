import * as THREE from 'three';
import type { BikeSpec } from './types';

export interface BikeRig {
  root: THREE.Group;
  bodyPivot: THREE.Group;
  chassisGroup: THREE.Group;
  steerGroup: THREE.Group;
  frontWheel: THREE.Group;
  rearWheel: THREE.Group;
  swingarmGroup: THREE.Group;
  riderTorso: THREE.Group;
  riderHead: THREE.Group;
  riderLeftArm: THREE.Group;
  riderRightArm: THREE.Group;
  leftArmRestQuat: THREE.Quaternion;
  rightArmRestQuat: THREE.Quaternion;
  riderLeftLeg: THREE.Group;
  riderRightLeg: THREE.Group;
  helmetCameraAnchor: THREE.Object3D;
  exhaustTip: THREE.Object3D;
  contactShadow: THREE.Mesh;
}

function createWheel(
  radius: number,
  tireThickness: number,
  isMx: boolean,
  rimColor: number,
): THREE.Group {
  const wheel = new THREE.Group();

  const rubberMat = new THREE.MeshStandardMaterial({
    color: 0x1a1a1c,
    roughness: 0.92,
    metalness: 0.04,
  });
  const rimMat = new THREE.MeshStandardMaterial({
    color: rimColor,
    roughness: 0.28,
    metalness: 0.85,
  });
  const spokeMat = new THREE.MeshStandardMaterial({
    color: 0xd4d4d8,
    roughness: 0.22,
    metalness: 0.92,
  });
  const rotorMat = new THREE.MeshStandardMaterial({
    color: 0xa1a1aa,
    roughness: 0.25,
    metalness: 0.9,
  });

  // Main tire torus (aligned in YZ plane, axle along X)
  const tireGeo = new THREE.TorusGeometry(radius - tireThickness, tireThickness, 12, 28);
  tireGeo.rotateY(Math.PI / 2);
  const tire = new THREE.Mesh(tireGeo, rubberMat);
  tire.castShadow = true;
  wheel.add(tire);

  // Knobby tread lugs around circumference
  const lugCount = isMx ? 18 : 20;
  const lugGeo = new THREE.BoxGeometry(tireThickness * 1.45, 0.032, 0.055);
  for (let i = 0; i < lugCount; i++) {
    const angle = (i / lugCount) * Math.PI * 2;
    const lug = new THREE.Mesh(lugGeo, rubberMat);
    const rOuter = radius - 0.01;
    lug.position.set(
      (i % 2 === 0 ? 1 : -1) * tireThickness * 0.22,
      Math.cos(angle) * rOuter,
      Math.sin(angle) * rOuter,
    );
    lug.rotation.x = -angle;
    wheel.add(lug);
  }

  // Rim ring
  const rimGeo = new THREE.TorusGeometry(radius - tireThickness * 1.9, tireThickness * 0.38, 10, 28);
  rimGeo.rotateY(Math.PI / 2);
  const rim = new THREE.Mesh(rimGeo, rimMat);
  wheel.add(rim);

  // Hub
  const hubGeo = new THREE.CylinderGeometry(0.055, 0.055, 0.14, 12);
  hubGeo.rotateZ(Math.PI / 2);
  const hub = new THREE.Mesh(hubGeo, rimMat);
  wheel.add(hub);

  // Spokes
  const spokeCount = 12;
  const spokeLen = (radius - tireThickness * 1.95) * 2;
  const spokeGeo = new THREE.CylinderGeometry(0.007, 0.007, spokeLen, 5);
  for (let i = 0; i < spokeCount / 2; i++) {
    const spoke = new THREE.Mesh(spokeGeo, spokeMat);
    spoke.rotation.x = (i / (spokeCount / 2)) * Math.PI;
    wheel.add(spoke);
  }

  // Brake disc rotor
  const rotorGeo = new THREE.CylinderGeometry(radius * 0.42, radius * 0.42, 0.014, 16);
  rotorGeo.rotateZ(Math.PI / 2);
  const rotor = new THREE.Mesh(rotorGeo, rotorMat);
  rotor.position.x = -0.065;
  wheel.add(rotor);

  return wheel;
}

export function buildBikeAndRider(
  spec: BikeSpec,
  contactShadowTex: THREE.Texture,
  isPlayer = true,
): BikeRig {
  const isMx = spec.discipline === 'mx';
  const isSnowboard = spec.discipline === 'snowboard';
  const root = new THREE.Group();
  const bodyPivot = new THREE.Group();
  root.add(bodyPivot);

  // Contact shadow disc grounded at y = 0.02
  const shadowGeo = new THREE.PlaneGeometry(isSnowboard ? 1.35 : 1.7, isSnowboard ? 2.2 : 2.9);
  shadowGeo.rotateX(-Math.PI / 2);
  const shadowMat = new THREE.MeshBasicMaterial({
    map: contactShadowTex,
    transparent: true,
    opacity: 0.55,
    depthWrite: false,
  });
  const contactShadow = new THREE.Mesh(shadowGeo, shadowMat);
  contactShadow.position.y = 0.03;
  root.add(contactShadow);

  // Materials with calibrated PBR contrast
  const primaryMat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(spec.primaryColor),
    roughness: 0.22,
    metalness: 0.12,
    clearcoat: 0.9,
    clearcoatRoughness: 0.12,
  });
  const accentMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(spec.accentColor),
    roughness: 0.35,
    metalness: 0.3,
  });
  const frameMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(spec.frameColor),
    roughness: 0.28,
    metalness: 0.85,
  });
  const darkMetalMat = new THREE.MeshStandardMaterial({
    color: 0x27272a,
    roughness: 0.4,
    metalness: 0.8,
  });
  const goldAnodizedMat = new THREE.MeshStandardMaterial({
    color: isMx ? 0xd99b26 : 0xb45309,
    roughness: 0.2,
    metalness: 0.92,
  });
  const chromeMat = new THREE.MeshStandardMaterial({
    color: 0xe4e4e7,
    roughness: 0.12,
    metalness: 0.96,
  });
  const seatMat = new THREE.MeshStandardMaterial({
    color: 0x18181b,
    roughness: 0.88,
    metalness: 0.05,
  });

  if (isSnowboard) {
    const chassisGroup = new THREE.Group();
    bodyPivot.add(chassisGroup);

    const steerGroup = new THREE.Group();
    const frontWheel = new THREE.Group();
    const rearWheel = new THREE.Group();
    const swingarmGroup = new THREE.Group();
    chassisGroup.add(steerGroup);

    // Sculpted Twin-Tip Snowboard Deck (center + upturned nose/tail rockers)
    const deckBase = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.032, 1.32), primaryMat);
    deckBase.position.set(0, 0.042, 0);
    deckBase.castShadow = true;
    chassisGroup.add(deckBase);

    const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.036, 1.3), accentMat);
    stripe.position.set(0, 0.043, 0);
    chassisGroup.add(stripe);

    const nose = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 0.03, 14), primaryMat);
    nose.position.set(0, 0.078, 0.72);
    nose.rotation.x = -0.26;
    nose.scale.set(1, 1, 1.25);
    nose.castShadow = true;
    chassisGroup.add(nose);

    const tail = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 0.03, 14), primaryMat);
    tail.position.set(0, 0.078, -0.72);
    tail.rotation.x = 0.26;
    tail.scale.set(1, 1, 1.25);
    tail.castShadow = true;
    chassisGroup.add(tail);

    // Bindings (duck stance along +Z forward)
    const bindGeo = new THREE.BoxGeometry(0.24, 0.045, 0.16);
    const highbackGeo = new THREE.BoxGeometry(0.035, 0.18, 0.15);
    for (const [bz, yawOff] of [[0.28, 0.25], [-0.28, -0.18]] as const) {
      const bind = new THREE.Group();
      bind.position.set(0, 0.068, bz);
      bind.rotation.y = yawOff;
      const tray = new THREE.Mesh(bindGeo, darkMetalMat);
      bind.add(tray);
      const hb = new THREE.Mesh(highbackGeo, accentMat);
      hb.position.set(-0.11, 0.09, 0);
      hb.rotation.z = 0.18;
      bind.add(hb);
      chassisGroup.add(bind);
    }

    const exhaustTip = new THREE.Object3D();
    exhaustTip.position.set(0, 0.1, -0.78);
    chassisGroup.add(exhaustTip);

    // Sideways Snowboarder Stance
    const jacketMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color(isPlayer ? spec.primaryColor : spec.accentColor),
      roughness: 0.7,
      metalness: 0.05,
    });
    const snowPantsMat = new THREE.MeshStandardMaterial({
      color: 0x1e293b,
      roughness: 0.8,
      metalness: 0.04,
    });
    const helmetMat = new THREE.MeshPhysicalMaterial({
      color: isPlayer ? 0xf8fafc : new THREE.Color(spec.primaryColor),
      roughness: 0.18,
      metalness: 0.15,
      clearcoat: 1.0,
    });
    const visorMat = new THREE.MeshStandardMaterial({
      color: 0x09090b,
      roughness: 0.1,
      metalness: 0.85,
    });

    const riderTorso = new THREE.Group();
    riderTorso.position.set(0, 0.78, 0);
    chassisGroup.add(riderTorso);

    // Sideways torso facing mostly +X with head turned toward +Z travel direction
    const torsoBody = new THREE.Mesh(new THREE.CapsuleGeometry(0.145, 0.34, 6, 12), jacketMat);
    torsoBody.position.set(0, 0.25, 0);
    torsoBody.rotation.y = Math.PI * 0.42;
    torsoBody.rotation.z = -0.14;
    torsoBody.castShadow = true;
    riderTorso.add(torsoBody);

    const riderHead = new THREE.Group();
    riderHead.position.set(0.03, 0.58, 0.04);
    riderTorso.add(riderHead);

    const helmetShell = new THREE.Mesh(new THREE.SphereGeometry(0.135, 16, 14), helmetMat);
    helmetShell.scale.set(0.95, 1.04, 1.08);
    helmetShell.castShadow = true;
    riderHead.add(helmetShell);

    const goggle = new THREE.Mesh(new THREE.BoxGeometry(0.17, 0.068, 0.07), visorMat);
    goggle.position.set(0, 0.015, 0.12);
    riderHead.add(goggle);

    const helmetCameraAnchor = new THREE.Object3D();
    helmetCameraAnchor.position.set(0, 0.12, 0.2);
    riderHead.add(helmetCameraAnchor);

    // Balance arms held wide along Z (lead arm forward +Z, trail arm back -Z)
    const armGeo = new THREE.CapsuleGeometry(0.046, 0.36, 4, 8);
    const gloveGeo = new THREE.SphereGeometry(0.054, 8, 8);
    const downAxis = new THREE.Vector3(0, -1, 0);

    const riderLeftArm = new THREE.Group();
    riderLeftArm.position.set(0.04, 0.42, 0.18);
    const leftArmRestQuat = new THREE.Quaternion().setFromUnitVectors(
      downAxis,
      new THREE.Vector3(0.45, -0.55, 0.7).normalize(),
    );
    riderLeftArm.quaternion.copy(leftArmRestQuat);
    riderTorso.add(riderLeftArm);
    const lArmMesh = new THREE.Mesh(armGeo, jacketMat);
    lArmMesh.position.set(0, -0.22, 0);
    lArmMesh.castShadow = true;
    riderLeftArm.add(lArmMesh);
    const lGlove = new THREE.Mesh(gloveGeo, darkMetalMat);
    lGlove.position.set(0, -0.44, 0);
    riderLeftArm.add(lGlove);

    const riderRightArm = new THREE.Group();
    riderRightArm.position.set(-0.04, 0.42, -0.18);
    const rightArmRestQuat = new THREE.Quaternion().setFromUnitVectors(
      downAxis,
      new THREE.Vector3(-0.35, -0.55, -0.75).normalize(),
    );
    riderRightArm.quaternion.copy(rightArmRestQuat);
    riderTorso.add(riderRightArm);
    const rArmMesh = new THREE.Mesh(armGeo, jacketMat);
    rArmMesh.position.set(0, -0.22, 0);
    rArmMesh.castShadow = true;
    riderRightArm.add(rArmMesh);
    const rGlove = new THREE.Mesh(gloveGeo, darkMetalMat);
    rGlove.position.set(0, -0.44, 0);
    riderRightArm.add(rGlove);

    // Bent knees planted onto front & rear bindings
    const legGeo = new THREE.CapsuleGeometry(0.072, 0.42, 4, 8);
    const bootGeo = new THREE.BoxGeometry(0.22, 0.15, 0.11);

    const riderLeftLeg = new THREE.Group();
    riderLeftLeg.position.set(0, 0.02, 0.14);
    riderTorso.add(riderLeftLeg);
    const lLeg = new THREE.Mesh(legGeo, snowPantsMat);
    lLeg.position.set(0.06, -0.32, 0.08);
    lLeg.rotation.x = -0.25;
    lLeg.rotation.z = 0.18;
    lLeg.castShadow = true;
    riderLeftLeg.add(lLeg);
    const lBoot = new THREE.Mesh(bootGeo, darkMetalMat);
    lBoot.position.set(0, -0.62, 0.14);
    lBoot.rotation.y = 0.25;
    riderLeftLeg.add(lBoot);

    const riderRightLeg = new THREE.Group();
    riderRightLeg.position.set(0, 0.02, -0.14);
    riderTorso.add(riderRightLeg);
    const rLeg = new THREE.Mesh(legGeo, snowPantsMat);
    rLeg.position.set(0.06, -0.32, -0.08);
    rLeg.rotation.x = 0.25;
    rLeg.rotation.z = 0.18;
    rLeg.castShadow = true;
    riderRightLeg.add(rLeg);
    const rBoot = new THREE.Mesh(bootGeo, darkMetalMat);
    rBoot.position.set(0, -0.62, -0.14);
    rBoot.rotation.y = -0.18;
    riderRightLeg.add(rBoot);

    return {
      root,
      bodyPivot,
      chassisGroup,
      steerGroup,
      frontWheel,
      rearWheel,
      swingarmGroup,
      riderTorso,
      riderHead,
      riderLeftArm,
      riderRightArm,
      leftArmRestQuat,
      rightArmRestQuat,
      riderLeftLeg,
      riderRightLeg,
      helmetCameraAnchor,
      exhaustTip,
      contactShadow,
    };
  }

  const wheelRadius = isMx ? 0.36 : 0.35;
  const tireThick = isMx ? 0.072 : 0.044;
  const wheelbase = isMx ? 1.46 : 1.28;
  const frontAxleZ = wheelbase * 0.52; // +Z is forward!
  const rearAxleZ = -wheelbase * 0.48;

  // Chassis group (moves with suspension compression)
  const chassisGroup = new THREE.Group();
  bodyPivot.add(chassisGroup);

  // Swingarm + Rear wheel
  const swingarmGroup = new THREE.Group();
  swingarmGroup.position.set(0, wheelRadius, rearAxleZ);
  bodyPivot.add(swingarmGroup);

  const rearWheel = createWheel(wheelRadius, tireThick, isMx, isMx ? 0x27272a : 0x3f3f46);
  swingarmGroup.add(rearWheel);

  // Swingarm forks
  const swingLen = Math.abs(rearAxleZ) + 0.08;
  const swingTubeGeo = new THREE.BoxGeometry(0.04, 0.065, swingLen);
  for (const side of [-1, 1]) {
    const arm = new THREE.Mesh(swingTubeGeo, frameMat);
    arm.position.set(side * 0.11, 0.04, swingLen * 0.42);
    arm.rotation.x = -0.14;
    arm.castShadow = true;
    swingarmGroup.add(arm);
  }

  // Rear shock spring
  const shockGeo = new THREE.CylinderGeometry(0.038, 0.038, 0.34, 10);
  const shock = new THREE.Mesh(shockGeo, accentMat);
  shock.position.set(0, 0.42, rearAxleZ + 0.42);
  shock.rotation.x = 0.48;
  chassisGroup.add(shock);

  if (isMx) {
    // MX Frame Cradle & Engine Block
    const engineGeo = new THREE.BoxGeometry(0.24, 0.32, 0.34);
    const engine = new THREE.Mesh(engineGeo, darkMetalMat);
    engine.position.set(0, 0.48, 0.04);
    engine.castShadow = true;
    chassisGroup.add(engine);

    // Cylinder head fins
    const headGeo = new THREE.CylinderGeometry(0.09, 0.1, 0.2, 10);
    const head = new THREE.Mesh(headGeo, chromeMat);
    head.position.set(0, 0.68, 0.08);
    head.rotation.x = 0.25;
    chassisGroup.add(head);

    // Perimeter Frame Spars (TubeGeometry)
    for (const side of [-1, 1]) {
      const sparCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(side * 0.09, 0.96, 0.42),
        new THREE.Vector3(side * 0.13, 0.72, 0.12),
        new THREE.Vector3(side * 0.11, 0.42, -0.08),
      ]);
      const sparGeo = new THREE.TubeGeometry(sparCurve, 10, 0.026, 8, false);
      const spar = new THREE.Mesh(sparGeo, frameMat);
      spar.castShadow = true;
      chassisGroup.add(spar);
    }

    // Sculpted MX Fuel Tank + Shrouds
    const tankShape = new THREE.Shape();
    tankShape.moveTo(-0.22, 0);
    tankShape.lineTo(0.26, 0.16);
    tankShape.lineTo(0.32, 0.3);
    tankShape.lineTo(-0.08, 0.26);
    tankShape.closePath();
    const tankGeo = new THREE.ExtrudeGeometry(tankShape, {
      depth: 0.24,
      bevelEnabled: true,
      bevelSize: 0.03,
      bevelThickness: 0.03,
      bevelSegments: 2,
    });
    tankGeo.center();
    tankGeo.rotateY(Math.PI / 2);
    const tank = new THREE.Mesh(tankGeo, primaryMat);
    tank.position.set(0, 0.88, 0.22);
    tank.castShadow = true;
    chassisGroup.add(tank);

    // MX Gripper Seat
    const seatCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0.94, 0.14),
      new THREE.Vector3(0, 0.86, -0.14),
      new THREE.Vector3(0, 0.89, -0.45),
    ]);
    const seatGeo = new THREE.TubeGeometry(seatCurve, 10, 0.085, 8, false);
    const seat = new THREE.Mesh(seatGeo, seatMat);
    seat.scale.set(1.15, 0.65, 1);
    seat.castShadow = true;
    chassisGroup.add(seat);

    // Rear Fender
    const fenderGeo = new THREE.BoxGeometry(0.18, 0.035, 0.46);
    const rearFender = new THREE.Mesh(fenderGeo, primaryMat);
    rearFender.position.set(0, 0.88, -0.66);
    rearFender.rotation.x = -0.22;
    rearFender.castShadow = true;
    chassisGroup.add(rearFender);

    // Exhaust Header + Muffler Canister
    const headerCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.05, 0.64, 0.18),
      new THREE.Vector3(0.14, 0.56, 0.26),
      new THREE.Vector3(0.14, 0.66, -0.22),
      new THREE.Vector3(0.13, 0.78, -0.58),
    ]);
    const headerGeo = new THREE.TubeGeometry(headerCurve, 16, 0.024, 8, false);
    const headerPipe = new THREE.Mesh(headerGeo, chromeMat);
    chassisGroup.add(headerPipe);

    const mufflerGeo = new THREE.CylinderGeometry(0.048, 0.042, 0.34, 12);
    mufflerGeo.rotateX(Math.PI / 2 - 0.22);
    const muffler = new THREE.Mesh(mufflerGeo, darkMetalMat);
    muffler.position.set(0.13, 0.8, -0.66);
    chassisGroup.add(muffler);
  } else {
    // MTB Diamond Frame (Top tube, Down tube, Seat tube)
    const topCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0.94, 0.36),
      new THREE.Vector3(0, 0.82, 0.06),
      new THREE.Vector3(0, 0.72, -0.18),
    ]);
    const topTube = new THREE.Mesh(new THREE.TubeGeometry(topCurve, 10, 0.025, 8, false), primaryMat);
    topTube.castShadow = true;
    chassisGroup.add(topTube);

    const downCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0.86, 0.38),
      new THREE.Vector3(0, 0.46, 0.0),
    ]);
    const downTube = new THREE.Mesh(new THREE.TubeGeometry(downCurve, 8, 0.032, 8, false), primaryMat);
    downTube.castShadow = true;
    chassisGroup.add(downTube);

    const seatTubeGeo = new THREE.CylinderGeometry(0.024, 0.026, 0.52, 8);
    const seatTube = new THREE.Mesh(seatTubeGeo, frameMat);
    seatTube.position.set(0, 0.66, -0.12);
    seatTube.rotation.x = 0.28;
    seatTube.castShadow = true;
    chassisGroup.add(seatTube);

    // Bottom bracket & chainring + pedals
    const crankGeo = new THREE.CylinderGeometry(0.085, 0.085, 0.025, 14);
    crankGeo.rotateZ(Math.PI / 2);
    const crank = new THREE.Mesh(crankGeo, darkMetalMat);
    crank.position.set(0, 0.41, -0.02);
    chassisGroup.add(crank);

    // MTB Saddle
    const saddleGeo = new THREE.BoxGeometry(0.11, 0.04, 0.24);
    const saddle = new THREE.Mesh(saddleGeo, seatMat);
    saddle.position.set(0, 0.94, -0.22);
    saddle.rotation.x = -0.15;
    chassisGroup.add(saddle);
  }

  const exhaustTip = new THREE.Object3D();
  exhaustTip.position.set(0, 0.35, rearAxleZ);
  chassisGroup.add(exhaustTip);

  // Steering assembly (Head tube -> Fork -> Handlebars -> Front Wheel)
  const steerGroup = new THREE.Group();
  steerGroup.position.set(0, 0.94, frontAxleZ - 0.26);
  // Fork rake angle (~24 deg)
  steerGroup.rotation.x = -0.4;
  chassisGroup.add(steerGroup);

  const frontWheel = createWheel(wheelRadius, tireThick, isMx, isMx ? 0x27272a : 0x3f3f46);
  // Position wheel at bottom of fork relative to steer pivot
  frontWheel.position.set(0, -0.64, 0.05);
  frontWheel.rotation.x = 0.4;
  steerGroup.add(frontWheel);

  // Twin USD / Dual-crown fork legs
  const forkUpperGeo = new THREE.CylinderGeometry(0.028, 0.026, 0.56, 10);
  const forkLowerGeo = new THREE.CylinderGeometry(0.021, 0.019, 0.36, 10);
  for (const side of [-1, 1]) {
    const upper = new THREE.Mesh(forkUpperGeo, isMx ? goldAnodizedMat : darkMetalMat);
    upper.position.set(side * 0.1, -0.18, 0.02);
    upper.castShadow = true;
    steerGroup.add(upper);

    const lower = new THREE.Mesh(forkLowerGeo, isMx ? chromeMat : goldAnodizedMat);
    lower.position.set(side * 0.1, -0.48, 0.04);
    steerGroup.add(lower);
  }

  // Triple clamp / crown
  const crownGeo = new THREE.BoxGeometry(0.26, 0.04, 0.09);
  const crown = new THREE.Mesh(crownGeo, darkMetalMat);
  crown.position.set(0, 0.02, 0.01);
  steerGroup.add(crown);

  // Wide Handlebars + Grips
  const barCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.36, 0.13, -0.02),
    new THREE.Vector3(-0.18, 0.11, 0.01),
    new THREE.Vector3(0, 0.09, 0.02),
    new THREE.Vector3(0.18, 0.11, 0.01),
    new THREE.Vector3(0.36, 0.13, -0.02),
  ]);
  const bar = new THREE.Mesh(new THREE.TubeGeometry(barCurve, 12, 0.014, 8, false), darkMetalMat);
  bar.castShadow = true;
  steerGroup.add(bar);

  for (const side of [-1, 1]) {
    const gripGeo = new THREE.CylinderGeometry(0.02, 0.02, 0.13, 8);
    gripGeo.rotateZ(Math.PI / 2);
    const grip = new THREE.Mesh(gripGeo, accentMat);
    grip.position.set(side * 0.32, 0.125, -0.01);
    steerGroup.add(grip);
  }

  if (isMx) {
    // MX Front Fender & Number Plate
    const fFenderGeo = new THREE.BoxGeometry(0.15, 0.028, 0.42);
    const fFender = new THREE.Mesh(fFenderGeo, primaryMat);
    fFender.position.set(0, -0.15, 0.2);
    fFender.rotation.x = 0.36;
    fFender.castShadow = true;
    steerGroup.add(fFender);

    const plateGeo = new THREE.BoxGeometry(0.2, 0.22, 0.03);
    const plateMat = new THREE.MeshStandardMaterial({
      color: 0xfafaf9,
      roughness: 0.3,
      metalness: 0.05,
    });
    const plate = new THREE.Mesh(plateGeo, plateMat);
    plate.position.set(0, -0.02, 0.07);
    steerGroup.add(plate);
  } else {
    // MTB Mini Mudguard
    const guardGeo = new THREE.BoxGeometry(0.11, 0.018, 0.2);
    const guard = new THREE.Mesh(guardGeo, accentMat);
    guard.position.set(0, -0.28, 0.09);
    guard.rotation.x = 0.25;
    steerGroup.add(guard);
  }

  // Articulated Rider
  const jerseyMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(isPlayer ? spec.primaryColor : spec.accentColor),
    roughness: 0.72,
    metalness: 0.05,
  });
  const pantsMat = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    roughness: 0.8,
    metalness: 0.04,
  });
  const helmetMat = new THREE.MeshPhysicalMaterial({
    color: isPlayer ? 0xf8fafc : new THREE.Color(spec.primaryColor),
    roughness: 0.18,
    metalness: 0.15,
    clearcoat: 1.0,
  });
  const visorMat = new THREE.MeshStandardMaterial({
    color: 0x09090b,
    roughness: 0.1,
    metalness: 0.85,
  });

  const riderTorso = new THREE.Group();
  riderTorso.position.set(0, 1.06, -0.06);
  chassisGroup.add(riderTorso);

  const chestGeo = new THREE.CapsuleGeometry(0.145, 0.32, 6, 12);
  const chest = new THREE.Mesh(chestGeo, jerseyMat);
  chest.position.set(0, 0.24, 0.04);
  chest.rotation.x = 0.42;
  chest.castShadow = true;
  riderTorso.add(chest);

  // Rider Backpack / Chest Protector
  const packGeo = new THREE.BoxGeometry(0.22, 0.28, 0.1);
  const pack = new THREE.Mesh(packGeo, darkMetalMat);
  pack.position.set(0, 0.27, -0.07);
  pack.rotation.x = 0.42;
  riderTorso.add(pack);

  // Rider Head + MX/Trail Helmet
  const riderHead = new THREE.Group();
  riderHead.position.set(0, 0.56, 0.18);
  riderTorso.add(riderHead);

  const helmetShell = new THREE.Mesh(new THREE.SphereGeometry(0.135, 16, 14), helmetMat);
  helmetShell.scale.set(0.92, 1.04, 1.15);
  helmetShell.castShadow = true;
  riderHead.add(helmetShell);

  // Helmet Peak / Visor
  const peakGeo = new THREE.BoxGeometry(0.16, 0.022, 0.13);
  const peak = new THREE.Mesh(peakGeo, accentMat);
  peak.position.set(0, 0.08, 0.14);
  peak.rotation.x = 0.25;
  riderHead.add(peak);

  // Goggles
  const goggleGeo = new THREE.BoxGeometry(0.17, 0.065, 0.07);
  const goggle = new THREE.Mesh(goggleGeo, visorMat);
  goggle.position.set(0, 0.015, 0.12);
  riderHead.add(goggle);

  // Helmet Camera Anchor (1st-person POV!)
  const helmetCameraAnchor = new THREE.Object3D();
  helmetCameraAnchor.position.set(0, 0.12, 0.18);
  riderHead.add(helmetCameraAnchor);

  // Arms: aligned directly from each shoulder pivot to the matching handlebar grip
  const steerGripLocalL = new THREE.Vector3(-0.32, 0.125, -0.01).applyAxisAngle(
    new THREE.Vector3(1, 0, 0),
    -0.4,
  );
  const gripWorldL = steerGripLocalL.clone().add(steerGroup.position);
  const shoulderWorldL = new THREE.Vector3(-0.2, 0.42, 0.12).add(riderTorso.position);
  const armDeltaL = gripWorldL.clone().sub(shoulderWorldL);
  const armLen = armDeltaL.length();
  const armDirL = armDeltaL.clone().normalize();
  const armDirR = new THREE.Vector3(-armDirL.x, armDirL.y, armDirL.z);

  const armGeo = new THREE.CapsuleGeometry(0.044, Math.max(0.18, armLen - 0.09), 4, 8);
  const gloveGeo = new THREE.SphereGeometry(0.052, 8, 8);
  const downAxis = new THREE.Vector3(0, -1, 0);

  const riderLeftArm = new THREE.Group();
  riderLeftArm.position.set(-0.2, 0.42, 0.12);
  const leftArmRestQuat = new THREE.Quaternion().setFromUnitVectors(downAxis, armDirL);
  riderLeftArm.quaternion.copy(leftArmRestQuat);
  riderTorso.add(riderLeftArm);

  const leftArmMesh = new THREE.Mesh(armGeo, jerseyMat);
  leftArmMesh.position.set(0, -armLen * 0.5, 0);
  leftArmMesh.castShadow = true;
  riderLeftArm.add(leftArmMesh);
  const leftGlove = new THREE.Mesh(gloveGeo, darkMetalMat);
  leftGlove.position.set(0, -armLen, 0);
  riderLeftArm.add(leftGlove);

  const riderRightArm = new THREE.Group();
  riderRightArm.position.set(0.2, 0.42, 0.12);
  const rightArmRestQuat = new THREE.Quaternion().setFromUnitVectors(downAxis, armDirR);
  riderRightArm.quaternion.copy(rightArmRestQuat);
  riderTorso.add(riderRightArm);

  const rightArmMesh = new THREE.Mesh(armGeo, jerseyMat);
  rightArmMesh.position.set(0, -armLen * 0.5, 0);
  rightArmMesh.castShadow = true;
  riderRightArm.add(rightArmMesh);
  const rightGlove = new THREE.Mesh(gloveGeo, darkMetalMat);
  rightGlove.position.set(0, -armLen, 0);
  riderRightArm.add(rightGlove);

  // Legs + Boots
  const legGeo = new THREE.CapsuleGeometry(0.065, 0.42, 4, 8);
  const bootGeo = new THREE.BoxGeometry(0.09, 0.14, 0.2);

  const riderLeftLeg = new THREE.Group();
  riderLeftLeg.position.set(-0.14, -0.02, 0.0);
  riderTorso.add(riderLeftLeg);
  const leftLegMesh = new THREE.Mesh(legGeo, pantsMat);
  leftLegMesh.position.set(-0.03, -0.26, 0.06);
  leftLegMesh.rotation.x = -0.35;
  leftLegMesh.castShadow = true;
  riderLeftLeg.add(leftLegMesh);
  const leftBoot = new THREE.Mesh(bootGeo, darkMetalMat);
  leftBoot.position.set(-0.03, -0.52, 0.04);
  riderLeftLeg.add(leftBoot);

  const riderRightLeg = new THREE.Group();
  riderRightLeg.position.set(0.14, -0.02, 0.0);
  riderTorso.add(riderRightLeg);
  const rightLegMesh = new THREE.Mesh(legGeo, pantsMat);
  rightLegMesh.position.set(0.03, -0.26, 0.06);
  rightLegMesh.rotation.x = -0.35;
  rightLegMesh.castShadow = true;
  riderRightLeg.add(rightLegMesh);
  const rightBoot = new THREE.Mesh(bootGeo, darkMetalMat);
  rightBoot.position.set(0.03, -0.52, 0.04);
  riderRightLeg.add(rightBoot);

  return {
    root,
    bodyPivot,
    chassisGroup,
    steerGroup,
    frontWheel,
    rearWheel,
    swingarmGroup,
    riderTorso,
    riderHead,
    riderLeftArm,
    riderRightArm,
    leftArmRestQuat,
    rightArmRestQuat,
    riderLeftLeg,
    riderRightLeg,
    helmetCameraAnchor,
    exhaustTip,
    contactShadow,
  };
}

export function buildStartGantry(
  trackWidth: number,
  bannerTexture: THREE.Texture,
): THREE.Group {
  const gantry = new THREE.Group();
  const span = trackWidth + 2.8;
  const height = 5.4;

  const trussMat = new THREE.MeshStandardMaterial({
    color: 0x27272a,
    roughness: 0.35,
    metalness: 0.85,
  });
  const accentMat = new THREE.MeshStandardMaterial({
    color: 0xf59e0b,
    roughness: 0.3,
    metalness: 0.5,
  });
  const bannerMat = new THREE.MeshStandardMaterial({
    map: bannerTexture,
    roughness: 0.5,
    metalness: 0.05,
  });

  // Left & Right Pillars + Base Pads
  const pillarGeo = new THREE.CylinderGeometry(0.18, 0.22, height, 8);
  const padGeo = new THREE.BoxGeometry(0.9, 0.45, 0.9);
  for (const side of [-1, 1]) {
    const pillar = new THREE.Mesh(pillarGeo, trussMat);
    pillar.position.set(side * (span * 0.5), height * 0.5, 0);
    pillar.castShadow = true;
    gantry.add(pillar);

    const pad = new THREE.Mesh(padGeo, accentMat);
    pad.position.set(side * (span * 0.5), 0.22, 0);
    pad.castShadow = true;
    gantry.add(pad);
  }

  // Top Truss Beam
  const beamGeo = new THREE.BoxGeometry(span + 0.8, 0.35, 0.45);
  const beam = new THREE.Mesh(beamGeo, trussMat);
  beam.position.set(0, height, 0);
  beam.castShadow = true;
  gantry.add(beam);

  // Banner Board
  const boardGeo = new THREE.BoxGeometry(span - 0.6, 1.35, 0.14);
  const board = new THREE.Mesh(boardGeo, bannerMat);
  board.position.set(0, height - 0.85, 0);
  board.castShadow = true;
  gantry.add(board);

  return gantry;
}
