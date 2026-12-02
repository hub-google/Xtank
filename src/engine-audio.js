export const ENGINE_PROFILES=Object.freeze({X:[58,2.01,'sine',.10],D:[34,2.05,'triangle',.13],M:[43,1.51,'sawtooth',.085],R:[90,2.2,'triangle',.075],H:[75,1.77,'triangle',.085],A:[64,2.7,'sine',.095],O:[50,3.01,'sine',.11],S:[83,1.52,'sine',.07]});
export function engineMix(kind,speed,maxSpeed,enabled=true){
 const [base,ratio,wave,gain]=ENGINE_PROFILES[kind]||ENGINE_PROFILES.X;
 const moving=Number.isFinite(speed)?Math.max(0,speed):0;
 const throttle=Math.min(1,moving/Math.max(1,Number(maxSpeed)||1));
 const frequency=base*(1+throttle*1.35);
 return {frequency,secondary:frequency*ratio,wave,gain:enabled&&moving>.06?gain*(.19+.81*throttle):0};
}
export function eventAudibility(event,player,source,own=false){
 if(own)return 1;
 const x=Number.isFinite(event?.x)?event.x:source?.x,z=Number.isFinite(event?.z)?event.z:source?.z;
 if(!Number.isFinite(x)||!Number.isFinite(z)||!Number.isFinite(player?.x)||!Number.isFinite(player?.z))return .4;
 return .75/(1+(Math.hypot(x-player.x,z-player.z)/23)**2);
}
