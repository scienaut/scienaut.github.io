const $ = (id) => document.getElementById(id);
const G = 9.80665;
const STANDARD_RATIOS = [5, 7.5, 10, 15, 20, 25, 30, 40, 50, 60, 75, 100];
const STANDARD_MOTOR_KW = [0.12,0.18,0.25,0.37,0.55,0.75,1.1,1.5,2.2,3,4,5.5,7.5,11,15,18.5,22,30,37,45,55,75];

function n(id, fallback=0) {
  const raw = $(id).value.trim();
  if (raw === "") return fallback;
  const value = Number(raw);
  return Number.isFinite(value) ? value : NaN;
}
function finitePositive(value, label, errors, allowZero=false) {
  if (!Number.isFinite(value) || (allowZero ? value < 0 : value <= 0)) errors.push(label + (allowZero ? " must be zero or greater." : " must be greater than zero."));
}
function hollowCylinderMoi(mass, outerDiameterM, innerDiameterM) {
  const ro=outerDiameterM/2, ri=innerDiameterM/2;
  return 0.5*mass*(ro*ro+ri*ri);
}
function nearestRatio(target) {
  return STANDARD_RATIOS.reduce((best,r)=>Math.abs(r-target)<Math.abs(best-target)?r:best,STANDARD_RATIOS[0]);
}
function nextMotorRating(requiredKw) {
  return STANDARD_MOTOR_KW.find(x=>x>=requiredKw) ?? null;
}
function componentMoi(mass, diameterM, innerDiameterM, directMoi) {
  if (Number.isFinite(directMoi) && directMoi >= 0) return directMoi;
  return hollowCylinderMoi(mass, diameterM, innerDiameterM);
}
function readInputs() {
  const x = {
    centreM:n("centreDistance")/1000, angleDeg:n("angle"), direction:$("direction").value,
    payloadKg:n("payloadMass"), speed:n("beltSpeed"), accelTime:n("accelTime"),
    duty:n("dutyCycle",100), starts:n("startsPerHour",0), hours:n("hoursPerDay",0),
    beltMassPerM:n("beltMassPerM"), loopOverrideMm:n("beltLoopLength",0),
    driveD:n("driveDiameter")/1000, driveMass:n("driveMass"), driveInner:n("driveInner")/1000, driveMoi:n("driveMoi",NaN),
    tailD:n("tailDiameter")/1000, tailMass:n("tailMass"), tailInner:n("tailInner")/1000, tailMoi:n("tailMoi",NaN),
    extraCount:n("extraCount"), extraD:n("extraDiameter")/1000, extraMass:n("extraMass"), extraMoi:n("extraMoi",NaN),
    idlerArrangement:$("idlerArrangement").value, carryingCount:n("carryingCount"), returnCount:n("returnCount"),
    idlerD:n("idlerDiameter")/1000, idlerMass:n("idlerMass"), idlerMoi:n("idlerMoi",NaN),
    resistanceMethod:$("resistanceMethod").value, friction:n("frictionCoefficient"), directForce:n("directForce"),
    bearing:n("bearingResistance"), other:n("otherResistance"), sf:n("serviceFactor"),
    couplingEff:n("couplingEfficiency")/100, gearboxEff:n("gearboxEfficiency")/100, motorEff:n("motorEfficiency")/100,
    motorSpeed:n("motorSpeed"), motorInertia:n("motorInertia",NaN), gearRatio:n("gearRatio",NaN),
    gearboxInputInertia:n("gearboxInputInertia",NaN), gearboxOutputInertia:n("gearboxOutputInertia",NaN)
  };
  return x;
}
function validate(x) {
  const e=[];
  for (const [v,l,z] of [
    [x.centreM,"Conveyor centre distance",false],[x.payloadKg,"Payload mass",true],[x.speed,"Belt speed",false],
    [x.accelTime,"Acceleration time",false],[x.driveD,"Drive pulley diameter",false],[x.tailD,"Tail pulley diameter",false],
    [x.motorSpeed,"Motor rated speed",false],[x.sf,"Service factor",false]
  ]) finitePositive(v,l,e,z);
  for (const [v,l] of [[x.beltMassPerM,"Belt mass per unit length"],[x.driveMass,"Drive pulley mass"],[x.tailMass,"Tail pulley mass"],[x.bearing,"Bearing resistance"],[x.other,"Additional resistance"],[x.friction,"Friction coefficient"],[x.extraCount,"Additional component count"],[x.extraD,"Additional component diameter"],[x.extraMass,"Additional component mass"],[x.carryingCount,"Carrying idler count"],[x.returnCount,"Return idler count"],[x.idlerD,"Idler diameter"],[x.idlerMass,"Idler mass"]]) finitePositive(v,l,e,true);
  for (const [v,l] of [[x.couplingEff,"Coupling efficiency"],[x.gearboxEff,"Gearbox efficiency"],[x.motorEff,"Motor efficiency"]]) if (!(v>0 && v<=1)) e.push(l+" must be greater than 0% and no more than 100%.");
  if (!(x.angleDeg>=0 && x.angleDeg<=75)) e.push("Inclination angle must be between 0° and 75°.");
  if (x.duty<0 || x.duty>100) e.push("Duty cycle must be between 0% and 100%.");
  if (x.driveInner<0 || x.driveInner>=x.driveD) e.push("Drive pulley inner diameter must be smaller than its outer diameter.");
  if (x.tailInner<0 || x.tailInner>=x.tailD) e.push("Tail pulley inner diameter must be smaller than its outer diameter.");
  if (x.idlerArrangement!=="none" && ((x.carryingCount+x.returnCount)>0) && x.idlerD<=0) e.push("Enter a valid idler diameter when idlers are enabled.");
  if (x.extraCount>0 && x.extraD<=0 && !(Number.isFinite(x.extraMoi)&&x.extraMoi>=0)) e.push("Enter the additional component diameter or direct MOI.");
  for (const [v,l] of [[x.loopOverrideMm,"Belt loop length"],[x.motorInertia,"Motor rotor inertia"],[x.gearboxInputInertia,"Gearbox input inertia"],[x.gearboxOutputInertia,"Gearbox output inertia"],[x.driveMoi,"Drive pulley MOI"],[x.tailMoi,"Tail pulley MOI"],[x.extraMoi,"Additional component MOI"],[x.idlerMoi,"Idler MOI"]]) {
    if (Number.isFinite(v) && v < 0) e.push(l+" cannot be negative.");
  }
  if (!Number.isInteger(x.extraCount) || !Number.isInteger(x.carryingCount) || !Number.isInteger(x.returnCount) || !Number.isInteger(x.starts)) e.push("Component counts and starts per hour must be whole numbers.");
  if (x.loopOverrideMm < 0) e.push("Belt loop length override cannot be negative.");
  if (x.resistanceMethod==="direct" && x.directForce<0) e.push("Measured resistance force cannot be negative.");
  if (Number.isFinite(x.gearRatio) && x.gearRatio<1) e.push("Gearbox reduction ratio must be at least 1:1.");
  return e;
}
function calculate(x) {
  const angle=x.angleDeg*Math.PI/180;
  const beltLoopM=x.loopOverrideMm>0?x.loopOverrideMm/1000:(2*x.centreM+Math.PI*(x.driveD+x.tailD)/2);
  const beltMass=x.beltMassPerM*beltLoopM;
  const movingMass=x.payloadKg+beltMass;
  const normalLoad=movingMass*G*Math.cos(angle);
  const coefficientForce=x.friction*normalLoad;
  const selectedResistance=x.resistanceMethod==="direct"?x.directForce:coefficientForce;
  const gravityForce=x.payloadKg*G*Math.sin(angle)*(x.direction==="downhill"?-1:1);
  const resistanceForce=selectedResistance+x.bearing+x.other+gravityForce;
  const driveR=x.driveD/2;
  const targetPulleyRpm=(x.speed/(Math.PI*x.driveD))*60;
  const targetOmega=x.speed/driveR;
  const linearAcceleration=x.speed/x.accelTime;
  const angularAcceleration=linearAcceleration/driveR;

  const jDrive=componentMoi(x.driveMass,x.driveD,x.driveInner,x.driveMoi);
  const jTail=componentMoi(x.tailMass,x.tailD,x.tailInner,x.tailMoi);
  const jExtraPer=Number.isFinite(x.extraMoi)&&x.extraMoi>=0?x.extraMoi:(x.extraD>0?hollowCylinderMoi(x.extraMass,x.extraD,0):0);
  const jExtra=x.extraCount*jExtraPer;
  const carrying=(x.idlerArrangement==="carrying"||x.idlerArrangement==="both")?x.carryingCount:0;
  const returning=(x.idlerArrangement==="return"||x.idlerArrangement==="both")?x.returnCount:0;
  const idlerCount=carrying+returning;
  const jIdlerPer=Number.isFinite(x.idlerMoi)&&x.idlerMoi>=0?x.idlerMoi:hollowCylinderMoi(x.idlerMass,x.idlerD,0);
  const jIdlers=idlerCount*jIdlerPer;

  const jLoad=movingMass*driveR*driveR;
  const jTailRef=jTail*Math.pow(driveR/(x.tailD/2),2);
  const jExtraRef=jExtra*Math.pow(driveR/(x.extraD>0?x.extraD/2:driveR),2);
  const jIdlerRef=jIdlers*Math.pow(driveR/(x.idlerD>0?x.idlerD/2:driveR),2);
  const ratioTarget=x.motorSpeed/targetPulleyRpm;
  const ratio=Number.isFinite(x.gearRatio)&&x.gearRatio>0?x.gearRatio:nearestRatio(ratioTarget);
  const jMotorRef=Number.isFinite(x.motorInertia)&&x.motorInertia>=0?x.motorInertia*ratio*ratio:0;
  const jGearInputRef=Number.isFinite(x.gearboxInputInertia)&&x.gearboxInputInertia>=0?x.gearboxInputInertia*ratio*ratio:0;
  const jGearOutput=Number.isFinite(x.gearboxOutputInertia)&&x.gearboxOutputInertia>=0?x.gearboxOutputInertia:0;
  const jTotal=jLoad+jDrive+jTailRef+jExtraRef+jIdlerRef+jMotorRef+jGearInputRef+jGearOutput;

  const resistanceTorque=resistanceForce*driveR;
  const accelerationTorque=jTotal*angularAcceleration;
  const peakDriveTorque=resistanceTorque+accelerationTorque;
  const designDriveTorque=Math.abs(peakDriveTorque)*x.sf;
  const driveContinuousPowerKw=Math.abs(resistanceTorque*targetOmega)/1000;
  const totalTransmissionEff=x.gearboxEff*x.couplingEff;
  const motorShaftPowerKw=driveContinuousPowerKw/totalTransmissionEff;
  const motorElectricalPowerKw=motorShaftPowerKw/x.motorEff;
  const motorRequiredTorque=motorShaftPowerKw*9550/x.motorSpeed;
  const motorPeakTorque=Math.abs(peakDriveTorque)/(ratio*totalTransmissionEff);
  const motorDesignTorque=designDriveTorque/(ratio*totalTransmissionEff);
  const motorPowerByTorqueKw=motorDesignTorque*x.motorSpeed/9550;
  const motorSizingBasisKw=Math.max(motorShaftPowerKw*x.sf,motorPowerByTorqueKw);
  const motorRating=nextMotorRating(motorSizingBasisKw);
  const selectedMotorTorque=motorRating?motorRating*9550/x.motorSpeed:NaN;
  const availableGearboxTorque=Number.isFinite(selectedMotorTorque)?selectedMotorTorque*ratio*x.gearboxEff*x.couplingEff:NaN;
  const actualOutputRpm=x.motorSpeed/ratio;
  const actualBeltSpeed=Math.PI*x.driveD*actualOutputRpm/60;
  const speedErrorPct=(actualBeltSpeed-x.speed)/x.speed*100;
  const electricalEnergyKwhDay=motorElectricalPowerKw*(x.hours*x.duty/100);
  const missing=[];
  if (!Number.isFinite(x.motorInertia)) missing.push("Motor rotor inertia was not supplied; motor inertia is excluded from acceleration torque.");
  if (!Number.isFinite(x.gearboxInputInertia)&&!Number.isFinite(x.gearboxOutputInertia)) missing.push("Gearbox inertia was not supplied; gearbox inertia is excluded from acceleration torque.");
  if (x.resistanceMethod==="coefficient") missing.push("The friction coefficient method is a simplified estimate and does not model each belt, idler, seal or bearing loss separately.");
  if (x.idlerArrangement==="none") missing.push("Slider-bed friction coefficient is used; idler rolling resistance is not included.");
  if (x.extraCount>0 && x.extraD===0 && Number.isFinite(x.extraMoi)) missing.push("Additional component MOI is reflected using the drive shaft reference because component diameter was not supplied.");
  if (x.direction==="downhill" && resistanceForce<0) missing.push("Net steady force is overhauling downhill; assess braking, regenerative operation and overhauling-load control.");
  if (Number.isFinite(availableGearboxTorque) && availableGearboxTorque < designDriveTorque) missing.push("Available gearbox output torque at the recommended motor rating is below the design torque requirement.");
  missing.push("Motor starting / peak torque capability is not verified from a manufacturer torque-speed curve; confirm it for the selected motor and drive.");
  missing.push("Gearbox thermal rating, motor thermal duty, starts-per-hour limit and belt traction / slip are not validated by this preliminary model.");
  if (Math.abs(speedErrorPct)>5) missing.push("Selected gearbox ratio produces a belt speed more than 5% away from target; choose a different ratio or motor speed.");
  if (!motorRating) missing.push("Required motor rating exceeds the built-in standard motor rating list; obtain a manufacturer-specific selection.");
  const rows=[
    ["Approximate belt loop length",beltLoopM*1000,"mm"],["Total belt mass",beltMass,"kg"],["Total translating mass",movingMass,"kg"],
    ["Normal load used for resistance",normalLoad,"N"],["Coefficient / measured resistance",selectedResistance,"N"],["Payload gravity component",gravityForce,"N"],
    ["Total steady resistance force",resistanceForce,"N"],["Linear acceleration",linearAcceleration,"m/s²"],["Drive pulley target speed",targetPulleyRpm,"RPM"],
    ["Drive pulley angular velocity",targetOmega,"rad/s"],["Angular acceleration",angularAcceleration,"rad/s²"],
    ["Drive pulley MOI",jDrive,"kg·m²"],["Tail pulley MOI reflected to drive shaft",jTailRef,"kg·m²"],["Additional components MOI reflected",jExtraRef,"kg·m²"],
    ["Idler MOI reflected to drive shaft",jIdlerRef,"kg·m²"],["Translating load and belt equivalent MOI",jLoad,"kg·m²"],
    ["Motor inertia reflected to drive shaft",jMotorRef,"kg·m²"],["Gearbox input inertia reflected",jGearInputRef,"kg·m²"],["Gearbox output inertia",jGearOutput,"kg·m²"],
    ["Total system MOI at drive shaft",jTotal,"kg·m²"],["Steady resistance torque",resistanceTorque,"N·m"],["Acceleration torque",accelerationTorque,"N·m"],
    ["Peak drive torque",peakDriveTorque,"N·m"],["Drive design torque (service factor applied)",designDriveTorque,"N·m"],
    ["Required drive mechanical power",driveContinuousPowerKw,"kW"],["Required motor shaft power",motorShaftPowerKw,"kW"],
    ["Motor power basis from service-factor power",motorShaftPowerKw*x.sf,"kW"],["Motor power basis from design torque",motorPowerByTorqueKw,"kW"],["Recommended standard motor rating",motorRating??"Above list","kW"],["Required continuous motor torque",motorRequiredTorque,"N·m"],
    ["Required peak motor torque",motorPeakTorque,"N·m"],["Motor design torque requirement",motorDesignTorque,"N·m"],
    ["Gearbox ratio used",ratio,"—"],["Gearbox output speed",actualOutputRpm,"RPM"],["Actual belt speed at selected ratio",actualBeltSpeed,"m/s"],
    ["Belt speed deviation",speedErrorPct,"%"],["Available gearbox output torque at recommended motor rating",availableGearboxTorque,"N·m"],
    ["Estimated motor electrical input power",motorElectricalPowerKw,"kW"],["Estimated electrical energy per day",electricalEnergyKwhDay,"kWh/day"]
  ];
  return {beltLoopM,beltMass,movingMass,normalLoad,selectedResistance,gravityForce,resistanceForce,linearAcceleration,targetPulleyRpm,targetOmega,angularAcceleration,jTotal,resistanceTorque,accelerationTorque,peakDriveTorque,designDriveTorque,driveContinuousPowerKw,motorShaftPowerKw,motorElectricalPowerKw,motorRequiredTorque,motorPeakTorque,motorDesignTorque,motorPowerByTorqueKw,motorSizingBasisKw,motorRating,selectedMotorTorque,availableGearboxTorque,ratio,actualOutputRpm,actualBeltSpeed,speedErrorPct,electricalEnergyKwhDay,rows,missing,totalTransmissionEff};
}
function fmt(v, digits=3) {
  if (typeof v==="string") return v;
  if (!Number.isFinite(v)) return "—";
  return new Intl.NumberFormat("en-US",{maximumFractionDigits:digits,minimumFractionDigits:0}).format(v);
}
function showError(errors) {
  $("status").textContent="INPUT ERROR";
  $("status").className="status fail";
  $("warnings").innerHTML=errors.map(x=>'<div class="warning error">'+x+'</div>').join("");
}
if (typeof document !== "undefined") {\nlet last=null;
function render(result) {
  last=result;
  $("status").textContent=result.missing.length?"CHECK ASSUMPTIONS":"CALCULATED";
  $("status").className="status "+(result.missing.length?"warn":"pass");
  $("kpis").innerHTML=[
    ["Required motor power",fmt(result.motorShaftPowerKw),"kW"],
    ["Drive design torque",fmt(result.designDriveTorque),"N·m"],
    ["Drive pulley speed",fmt(result.targetPulleyRpm),"RPM"],
    ["Recommended ratio",fmt(result.ratio)+":1","ratio"]
  ].map(x=>'<article><small>'+x[0]+'</small><strong>'+x[1]+'</strong><span>'+x[2]+'</span></article>').join("");
  $("warnings").innerHTML=result.missing.map(x=>'<div class="warning">'+x+'</div>').join("");
  $("resultRows").innerHTML=result.rows.map(([label,value,unit])=>'<tr><td>'+label+'</td><td>'+fmt(value,5)+'</td><td>'+unit+'</td></tr>').join("");
  $("methodNotes").innerHTML=[
    "SI unit conversions are applied before calculations: millimetres to metres, degrees to radians, RPM to rad/s, and percentages to decimal efficiencies.",
    "Steady resistance force = selected resistance + bearing resistance + additional resistance + signed payload gravity component.",
    "Acceleration force is not added again to belt pull. Translating mass is converted to equivalent rotational inertia (mass × drive radius²), then acceleration torque is calculated from total reflected inertia × angular acceleration. This avoids double counting.",
    "Pulley and roller inertias are reflected to the drive pulley shaft using the square of their angular-speed ratio. Motor and gearbox input inertias are reflected using gearbox ratio². Gearbox output inertia is added directly.",
    "Motor shaft power is based on steady operating power divided by gearbox and coupling efficiency. Service factor is applied to design torque and preliminary motor rating, not to electrical efficiency.",
    "The recommended gearbox ratio is the nearest candidate to the target ratio when the user leaves the ratio blank. A user-entered ratio is retained and its resulting belt speed is shown."
  ].map(x=>'<p>'+x+'</p>').join("");
  $("downloadCsv").disabled=false;$("printReport").disabled=false;
}
$("idlerArrangement").addEventListener("change",()=>{
  const enabled=$("idlerArrangement").value!=="none";
  $("idlerFields").classList.toggle("disabled",!enabled);
  $("idlerFields").querySelectorAll("input").forEach(el=>el.disabled=!enabled);
});
$("resistanceMethod").addEventListener("change",()=>{
 const direct=$("resistanceMethod").value==="direct";
 $("directForceLabel").classList.toggle("hidden",!direct);
 $("coefficientLabel").classList.toggle("hidden",direct);
});
$("idlerArrangement").dispatchEvent(new Event("change"));
function refreshResistanceLabel(){
 const label=$("coefficientLabel").querySelector("span");
 if($("idlerArrangement").value==="none") label.textContent="slider-bed friction coefficient · dimensionless";
 else label.textContent="idler rolling resistance coefficient · dimensionless";
}
$("idlerArrangement").addEventListener("change",refreshResistanceLabel);
refreshResistanceLabel();
$("calc-form").addEventListener("submit",event=>{
 event.preventDefault();
 const x=readInputs(), errors=validate(x);
 if(errors.length){showError(errors);return;}
 try {render(calculate(x));} catch(err){showError(["Calculation failed: "+err.message]);}
});
$("calc-form").addEventListener("reset",()=>{setTimeout(()=>{last=null;$("status").textContent="Awaiting inputs";$("status").className="status";$("warnings").innerHTML="";$("resultRows").innerHTML='<tr><td colspan="3">Enter inputs and calculate to view the detailed results.</td></tr>';$("kpis").innerHTML='<article><small>Required motor power</small><strong>—</strong><span>kW</span></article><article><small>Drive design torque</small><strong>—</strong><span>N·m</span></article><article><small>Drive pulley speed</small><strong>—</strong><span>RPM</span></article><article><small>Recommended ratio</small><strong>—</strong><span>ratio</span></article>';},0);});
$("downloadCsv").addEventListener("click",()=>{
 if(!last)return;
 const csv=[["Calculated parameter","Result","Unit"],...last.rows].map(row=>row.map(v=>'"'+String(v).replaceAll('"','""')+'"').join(",")).join("\r\n");
 const a=document.createElement("a");a.href=URL.createObjectURL(new Blob([csv],{type:"text/csv;charset=utf-8"}));a.download="conveyor-calculation-v1-1.csv";a.click();URL.revokeObjectURL(a.href);
});
$("printReport").addEventListener("click",()=>window.print());
\n}\n\nexport { calculate, validate, readInputs, hollowCylinderMoi, componentMoi, nearestRatio, nextMotorRating };\n