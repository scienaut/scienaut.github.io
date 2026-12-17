import test from "node:test";
import assert from "node:assert/strict";
import { calculate, hollowCylinderMoi, nearestRatio, nextMotorRating } from "../app.js";

const base = {
  centreM:1.5, angleDeg:0, direction:"uphill", payloadKg:100, speed:0.25, accelTime:2,
  duty:100, starts:6, hours:8, beltMassPerM:2, loopOverrideMm:0,
  driveD:0.1, driveMass:3, driveInner:0.04, driveMoi:NaN,
  tailD:0.1, tailMass:2, tailInner:0.03, tailMoi:NaN,
  extraCount:0, extraD:0, extraMass:0, extraMoi:NaN,
  idlerArrangement:"none", carryingCount:0, returnCount:0, idlerD:0, idlerMass:0, idlerMoi:NaN,
  resistanceMethod:"coefficient", friction:0.03, directForce:0, bearing:0, other:0, sf:1.5,
  couplingEff:0.98, gearboxEff:0.9, motorEff:0.88,
  motorSpeed:1440, motorInertia:NaN, gearRatio:NaN,
  gearboxInputInertia:NaN, gearboxOutputInertia:NaN
};

test("hollow cylinder MOI uses inner and outer radii",()=>{
  assert.ok(Math.abs(hollowCylinderMoi(3,0.1,0.04)-0.00435)<1e-12);
});

test("reference conveyor case matches independent checkpoints",()=>{
  const r=calculate({...base});
  assert.ok(Math.abs(r.beltLoopM-3.3141592653589793)<1e-10);
  assert.ok(Math.abs(r.beltMass-6.628318530717959)<1e-10);
  assert.ok(Math.abs(r.normalLoad-1045.6666)<0.01);
  assert.ok(Math.abs(r.resistanceForce-31.369998)<0.01);
  assert.ok(Math.abs(r.resistanceTorque-1.5685)<1e-6);
  assert.ok(Math.abs(r.accelerationTorque-0.6841)<0.002);
  assert.ok(Math.abs(r.designDriveTorque-3.3789)<0.01);
});

test("translating mass inertia is included once in acceleration torque",()=>{
  const r=calculate({...base});
  const expected=(r.movingMass*Math.pow(base.driveD/2,2)+
    hollowCylinderMoi(base.driveMass,base.driveD,base.driveInner)+
    hollowCylinderMoi(base.tailMass,base.tailD,base.tailInner))*r.angularAcceleration;
  assert.ok(Math.abs(r.accelerationTorque-expected)<1e-9);
});

test("idler inertia is optional and added only when idlers are selected",()=>{
  const none=calculate({...base});
  const withIdlers=calculate({...base,idlerArrangement:"both",carryingCount:2,returnCount:2,idlerD:0.05,idlerMass:0.5});
  assert.ok(withIdlers.jTotal>none.jTotal);
  assert.equal(none.rows.find(x=>x[0]==="Idler MOI reflected to drive shaft")[1],0);
});

test("motor and gearbox input inertia are reflected by ratio squared",()=>{
  const r=calculate({...base,gearRatio:30,motorInertia:0.001,gearboxInputInertia:0.0002});
  const motorRef=0.001*Math.pow(30,2);
  const gearboxRef=0.0002*Math.pow(30,2);
  assert.ok(Math.abs(r.rows.find(x=>x[0]==="Motor inertia reflected to drive shaft")[1]-motorRef)<1e-12);
  assert.ok(Math.abs(r.rows.find(x=>x[0]==="Gearbox input inertia reflected")[1]-gearboxRef)<1e-12);
});

test("direct resistance replaces coefficient resistance rather than adding to it",()=>{
  const r=calculate({...base,resistanceMethod:"direct",directForce:50});
  assert.ok(Math.abs(r.resistanceForce-50)<1e-12);
});

test("standard ratio and motor rating recommendations choose available next values",()=>{
  assert.equal(nearestRatio(31),30);
  assert.equal(nextMotorRating(0.4),0.55);
});
