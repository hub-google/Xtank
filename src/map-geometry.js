// A real chessboard has 8×8 equal squares, even if the arena is panoramic.
export function chessBoardTiles(width,depth){
 if(!Number.isFinite(width)||!Number.isFinite(depth)||width<=0||depth<=0)throw Error('INVALID_CHESS_BOARD');
 const boardSize=Math.min(width,depth),size=boardSize/8;
 const originX=(width-boardSize)/2,originZ=(depth-boardSize)/2;
 const tiles=[];
 for(let col=0;col<8;col++)for(let row=0;row<8;row++)
  tiles.push({col,row,x:originX+(col+.5)*size,z:originZ+(row+.5)*size,size,dark:(col+row)%2===1});
 return tiles;
}
