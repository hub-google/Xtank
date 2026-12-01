// Desk artwork and visible obstacle proportions, independent of gameplay.
export function ceramicDimensions(radius,height){
 if(!Number.isFinite(radius)||radius<=0||!Number.isFinite(height)||height<=0)throw new RangeError('Invalid ceramic obstacle');
 const baseRadius=radius*.98,thickness=Math.min(radius*.045,height*.14);
 const slant=Math.hypot(height,radius-baseRadius);
 const ratio=2*Math.PI*(radius+baseRadius)/2/slant;
 const textureHeight=256,textureWidth=Math.min(8192,Math.max(256,Math.ceil(ratio*textureHeight/64)*64));
 return {baseRadius,thickness,slant,ratio,textureWidth,textureHeight,inkScale:textureWidth/(textureHeight*ratio)};
}
export function notebookDimensions(width,height,depth){
 if(![width,height,depth].every(v=>Number.isFinite(v)&&v>0))throw new RangeError('Invalid notebook obstacle');
 const cover=Math.min(.16,height*.08),inset=Math.min(.075,width*.02,depth*.02);
 return {cover,inset,pagesHeight:height-2*cover,pagesWidth:width-2*inset,pagesDepth:depth-2*inset};
}
