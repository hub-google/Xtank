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
