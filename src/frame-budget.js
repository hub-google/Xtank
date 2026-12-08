// Bounded fixed-timestep budget for foreground rendering. Never process an
// entire browser suspension in one frame.
export function frameBudget(elapsed,remainder,{frequency=60,maxSteps=6}={}){
 if(!Number.isFinite(frequency)||frequency<=0||!Number.isInteger(maxSteps)||maxSteps<1)throw Error('invalid frame budget');
 const frame=Math.max(0,Number.isFinite(elapsed)?elapsed:0);
 const carry=Math.max(0,Number.isFinite(remainder)?remainder:0);
 const quantum=1/frequency;
 const available=Math.min(maxSteps*quantum,frame+Math.min(carry,quantum));
 const steps=Math.min(maxSteps,Math.floor(available/quantum+1e-8));
 return {steps,remainder:Math.max(0,available-steps*quantum),skipped:Math.max(0,frame+carry-available)};
}

// Preserve 20 Hz input/physics on severely slow software GPU systems by
// dynamically skipping only some WebGL redraws. Normal hardware stays uncapped.
export function renderCadenceMs({softwareGPU=false,qualityReduced=false,renderFrameLagMs=16}={}){
 if(!softwareGPU&&!qualityReduced)return 0;
 const lag=Number.isFinite(renderFrameLagMs)?Math.max(0,renderFrameLagMs):16;
 // A real GPU that recovered after reducing resolution must not be
 // artificially capped at ~20 FPS. Only severely stalled GPUs need skipping.
 if(!softwareGPU&&lag<=40)return 0;
 // Never add hundreds of milliseconds of artificial delay after a slow frame.
 // A software GPU is capped near 30 FPS; already-slow frames are drawn as soon as possible.
 return softwareGPU&&lag<33?33:0;
}
