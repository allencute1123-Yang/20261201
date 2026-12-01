// 宣告半透明 2D 資訊疊加層元素，用於顯示分數、吃金幣註記、集章進度與操作提示
let hudDiv;
// 宣告錯誤訊息旗標，若初始化失敗時顯示於畫面提示列
let initErrorMsg = '';

// p5.js 初始化函式，程式啟動時執行一次
function setup() {
  // 不建立預設的 2D p5 畫布，避免遮擋 Three.js 的 3D WebGL 畫布
  noCanvas();
  // 建立畫面上方的狀態提示列
  createHudOverlay();

  // 以 try...catch 呼叫 initThreeScene()，避免單一錯誤造成整頁黑畫面無提示
  try {
    initThreeScene();
  } catch (err) {
    initErrorMsg = err && err.message ? err.message : String(err);
    console.error(err);
  }
}

// 建立畫面上方狀態提示列
function createHudOverlay() {
  // 建立 div 元素
  hudDiv = createDiv('');
  // 設定固定定位與半透明卡片樣式
  hudDiv.style('position', 'fixed');
  hudDiv.style('top', '12px');
  hudDiv.style('left', '12px');
  hudDiv.style('padding', '10px 14px');
  hudDiv.style('border-radius', '10px');
  hudDiv.style('background', 'rgba(15, 23, 42, 0.75)');
  hudDiv.style('color', '#f8fafc');
  hudDiv.style('font-family', 'sans-serif');
  hudDiv.style('font-size', '13px');
  hudDiv.style('line-height', '1.65');
  hudDiv.style('pointer-events', 'none');
  hudDiv.style('z-index', '10');
}

// p5.js 動畫主迴圈，每秒約執行 60 次
function draw() {
  // 若初始化發生錯誤則顯示錯誤原因
  if (initErrorMsg) {
    if (hudDiv) {
      hudDiv.html(`<b>場景初始化錯誤：</b>${initErrorMsg}`);
    }
    return;
  }

  // 呼叫 scene.js 更新 3D 場景、玩家移動、碰撞偵測與物件動畫
  updateThreeScene();

  // 依據目前主題組合平台清單文字
  const platformLabels = platforms.map(p => {
    const label = isCampusTheme ? p.campusName : p.name;
    const stampMark = stampedPlatforms.has(p.name) ? '★' : '☆';
    return `${stampMark}${label}`;
  });

  // 組合吃金幣註記明細（最多顯示最近 3 筆）
  const notesText = coinNotesLog.length > 0 ? coinNotesLog.join(' ｜ ') : lastCoinNote;

  // 更新畫面提示文字內容
  if (hudDiv) {
    hudDiv.html(
      `<b>分數：${score}</b> ｜ 集章：${stampedPlatforms.size}/${platforms.length} ｜ 會車碰撞避讓：${collisionCount} 次 ｜ 模式：${isNightMode ? '晚上 (N)' : '白天 (N)'} ｜ 主題：${isCampusTheme ? '校園 (T)' : '小鎮 (T)'}<br>` +
      `<b>金幣註記：</b>${notesText}<br>` +
      `控制：WASD/方向鍵移動玩家(頭頂亮橘球)｜Space跳躍｜Shift加速｜拖曳轉視角｜滾輪縮放（人與玩家不可走在水上）`
    );
  }
}

// p5.js 滑鼠點擊事件：支援點擊金幣加分並註記，或點擊平台集章點
function mousePressed() {
  // 呼叫 scene.js 的點擊偵測函式
  handleSceneClick(mouseX, mouseY);
}

// p5.js 滑鼠拖曳事件：按住滑鼠並移動可調整攝影機視角
function mouseDragged() {
  // 水平旋轉角度
  camYaw -= (mouseX - pmouseX) * 0.008;
  // 垂直俯仰角度
  camPitch += (mouseY - pmouseY) * 0.008;
  // 限制俯仰角避免穿過水面
  camPitch = constrain(camPitch, 0.15, 1.45);
  // 更新攝影機位置
  updateCameraPosition();
  // 防止預設拖曳行為
  return false;
}

// p5.js 滑鼠滾輪事件：滾動滾輪改變 viewSize 進行縮放
function mouseWheel(event) {
  // 依滾輪增量調整 viewSize
  viewSize += event.delta * 0.015;
  // 限制 viewSize 範圍
  viewSize = constrain(viewSize, 8, 48);
  // 更新攝影機位置
  updateCameraPosition();
  // 防止預設捲動行為
  return false;
}

// p5.js 鍵盤按下事件：按 N 切換晚上模式，按 T 切換校園主題
function keyPressed() {
  // 判斷是否按下 N 或 n
  if (key === 'n' || key === 'N') {
    toggleNightMode();
  }
  // 判斷是否按下 T 或 t
  if (key === 't' || key === 'T') {
    toggleCampusTheme();
  }
}

// p5.js 視窗尺寸變更事件：保持全螢幕比例
function windowResized() {
  // 呼叫 scene.js 更新視窗大小
  resizeThreeScene();
}