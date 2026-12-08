import assert from 'node:assert/strict';
import vm from 'node:vm';
import fs from 'node:fs';
const script = fs.readFileSync('os-builder/config/plasma-vesper-layout.js','utf8');
let removed=0; const panels=[]; const wallpapers=[];
const desktop={screen:0,widgets:()=>[],addWidget:()=>({}),writeConfig:(key,value)=>wallpapers.push([key,value])};
class Panel {
  constructor(){ panels.push(this);this.widgets=[]; }
  addWidget(id){const widget={id,config:{},writeConfig(key,value){this.config[key]=value;}};this.widgets.push(widget);return widget;}
}
let output='';
vm.runInNewContext(script, {panels:()=>[{remove(){removed++;}}],desktops:()=>[desktop],Panel,knownWidgetTypes:['org.vesper.island','org.vesper.dock','org.vesper.clock'],QRectF:function(x,y,w,h){return {x,y,w,h}},screenGeometry:()=>({width:1024,height:768}),print:value=>output=value});
assert.equal(panels.length,2);
assert.equal(panels[0].location,'top');assert.equal(panels[1].location,'bottom');
assert.equal(panels[1].floating,false);assert.equal(panels[1].length,760);
assert.equal(panels[1].widgets[0].id,'org.vesper.dock');
assert.equal(panels[0].widgets[0].id,'org.vesper.island');
assert.ok(wallpapers.some(([k,v])=>k==='Image'&&v.endsWith('obsidian-bloom.jpg')));
assert.equal(removed,1);assert.equal(output,'VESPER_LAYOUT_APPLIED');
assert.throws(()=>vm.runInNewContext(script,{panels:()=>[],desktops:()=>[],Panel}),/No Plasma desktop/);
const setup=fs.readFileSync('os-builder/config/vesper-macos-theme.sh','utf8');
assert.ok(setup.includes('OnlyShowIn=KDE;'));
assert.ok(setup.includes('org.kde.PlasmaShell.evaluateScript'));
assert.ok(setup.indexOf('[[ "$result" == *VESPER_LAYOUT_APPLIED* ]]') < setup.indexOf('touch "$STATE/$VERSION"'));
assert.ok(!setup.includes('git clone'));
console.log('Native layout structure, wallpaper, launcher, backup/success contract checks passed (mock Plasma API).');
