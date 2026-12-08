export const DEFAULT_BINDINGS=Object.freeze({forward:'KeyW',backward:'KeyS',left:'KeyA',right:'KeyD',fire:'Space',useItem:'KeyQ',menu:'Escape',ability:'KeyE',pause:'KeyP',camera:'KeyC',zoomIn:'WheelUp',zoomOut:'WheelDown',weapon1:'Digit1',weapon2:'Digit2',weapon3:'Digit3',weapon4:'Digit4',weapon5:'Digit5',weapon6:'Digit6',weapon7:'Digit7',item1:'F1',item2:'F2',item3:'F3',item4:'F4',item5:'F5',item6:'F6',item7:'F7'});
export const ACTION_LABELS=Object.freeze({forward:'前進',backward:'後退',left:'向左',right:'向右',fire:'發射武器',useItem:'使用選取道具',menu:'遊戲選單',ability:'特殊技能',pause:'暫停',camera:'切換視角',zoomIn:'鏡頭拉近',zoomOut:'鏡頭拉遠',weapon1:'武器 1',weapon2:'武器 2',weapon3:'武器 3',weapon4:'武器 4',weapon5:'武器 5',weapon6:'武器 6',weapon7:'武器 7',item1:'道具 1',item2:'道具 2',item3:'道具 3',item4:'道具 4',item5:'道具 5',item6:'道具 6',item7:'道具 7'});
const STORAGE_KEY='xtankKeyboardBindingsV1';
const bindingKey=playerId=>playerId?STORAGE_KEY+':'+playerId:STORAGE_KEY;
const wheelCode=code=>code==='WheelUp'||code==='WheelDown';
const zoomAction=action=>action==='zoomIn'||action==='zoomOut';
export function isAllowedCode(code){return typeof code==='string'&&/^(?:Key[A-Z]|Digit[0-9]|F(?:[1-9]|1[0-2])|Arrow(?:Up|Down|Left|Right)|Space|ControlLeft|ControlRight|ShiftLeft|ShiftRight|AltLeft|AltRight)$/.test(code)}
export function assignBinding(previous,action,code){
 if(!Object.hasOwn(DEFAULT_BINDINGS,action))throw Error('UNKNOWN_BINDING');
 if(!isAllowedCode(code)&&!(action==='menu'&&code==='Escape')&&!(zoomAction(action)&&wheelCode(code)))throw Error('UNSUPPORTED_KEY');
 const next={...previous},existing=Object.keys(DEFAULT_BINDINGS).find(name=>name!==action&&next[name]===code);
 if(existing){if(wheelCode(next[action])&&!zoomAction(existing))throw Error('WHEEL_RESERVED_FOR_ZOOM');if(next[action]==='Escape'){const spare=Array.from({length:26},(_,i)=>'Key'+String.fromCharCode(65+i)).find(k=>!Object.values(next).includes(k));if(!spare)throw Error('RESERVED_ESCAPE');next[existing]=spare;}else next[existing]=next[action];}
 next[action]=code;return next;
}
export function normalizeBindings(raw){
 let bindings={...DEFAULT_BINDINGS};
 if(!raw||typeof raw!=='object'||Array.isArray(raw))return bindings;
 if(Object.keys(raw).length===21&&raw.fire==='ControlLeft'&&raw.useItem==='Space'){raw={...raw,fire:'Space',useItem:Object.values(raw).includes('KeyQ')?'ControlLeft':'KeyQ'};}
 const keys=Object.keys(DEFAULT_BINDINGS);
 if(keys.every(a=>isAllowedCode(raw[a])||(a==='menu'&&raw[a]==='Escape')||(zoomAction(a)&&wheelCode(raw[a])))&&new Set(keys.map(a=>raw[a])).size===keys.length)return Object.fromEntries(keys.map(a=>[a,raw[a]]));

 for(const action of Object.keys(DEFAULT_BINDINGS)){const code=raw[action];if(isAllowedCode(code)||(action==='menu'&&code==='Escape')||(zoomAction(action)&&wheelCode(code)))try{bindings=assignBinding(bindings,action,code)}catch{}}

 return bindings;
}
export function loadBindings(storage,playerId=null){try{return normalizeBindings(JSON.parse(storage.getItem(bindingKey(playerId))||'null'))}catch{return {...DEFAULT_BINDINGS}}}
export function saveBindings(storage,bindings,playerId=null){storage.setItem(bindingKey(playerId),JSON.stringify(normalizeBindings(bindings)))}
export function displayCode(code){if(code==='WheelUp')return '滑鼠滾輪上';if(code==='WheelDown')return '滑鼠滾輪下';if(code==='Space')return '空白鍵';if(code==='ControlLeft')return 'Ctrl（左）';if(code==='ControlRight')return 'Ctrl（右）';if(code==='Escape')return 'Esc';if(code.startsWith('Key'))return code.slice(3);if(code.startsWith('Digit'))return code.slice(5);return {ArrowUp:'↑',ArrowDown:'↓',ArrowLeft:'←',ArrowRight:'→'}[code]||code}
