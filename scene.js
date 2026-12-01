// 宣告 Three.js 核心全域變數：場景、透視攝影機、渲染器、光源與水面網格
let scene, camera, renderer, hemiLight, dirLight, waterMesh;
// 宣告視角縮放基準值 viewSize，預設為 20，滾輪可改變此數值
let viewSize = 20;
// 宣告攝影機水平環繞角度（預設 45 度，位於右上方）
let camYaw = Math.PI / 4;
// 宣告攝影機垂直俯仰角度（預設約 38 度斜俯視）
let camPitch = 0.66;
// 宣告儲存所有移動角色（包含行人 walkers 與各類載具角色）的陣列
let travelers = [];
// 宣告專門儲存步行路人的陣列
let walkers = [];
// 宣告儲存所有平台資料（含名稱、座標、尺寸、集章點與網格）的陣列
let platforms = [];
// 宣告儲存所有可行走橋樑線段資料的陣列，供水域限制判斷使用
let walkableBridges = [];
// 宣告儲存所有路燈燈頭與台北 101 夜景發光材質的陣列，供晚上模式切換發光使用
let lampHeads = [];
// 宣告儲存所有會旋轉金幣物件的陣列
let coins = [];
// 宣告儲存所有靜態障礙物（樹木、長椅、路燈、垃圾桶、台北 101、湖泊等）碰撞圈的陣列
let obstacles = [];
// 宣告可操控玩家物件與跳躍物理狀態
let player = null;
let playerVy = 0;
let playerJumping = false;
// 宣告儲存空中飛行飛機群組與螺旋槳的變數
let airplaneGroup, airplanePropeller;
// 宣告飛機盤旋飛行的角度計時器
let flightAngle = 0;
// 宣告是否為晚上模式的布林旗標（按 N 鍵切換）
let isNightMode = false;
// 宣告是否切換為校園主題的布林旗標（按 T 鍵切換，預設為小鎮主題）
let isCampusTheme = false;
// 宣告玩家目前收集金幣的得分
let score = 0;
// 宣告路人之間發生會車碰撞避讓的累計次數
let collisionCount = 0;
// 宣告最新吃金幣註記文字與歷史紀錄陣列
let lastCoinNote = '尚未吃到金幣';
let coinNotesLog = [];
// 宣告已觸發集章的平台名稱集合
let stampedPlatforms = new Set();
// 宣告用於點擊收集金幣或觸發集章的光線投射器與滑鼠向量
let raycaster, pointerNDC;
// 宣告初始化是否成功的旗標，避免渲染器未就緒時報錯黑畫面
let sceneReady = false;

// 宣告小鎮調色盤物件 C（修改 C.orange 即可連動整座小鎮的橘色系物件）
const C = {
  // 主要橘色：影響橋面、長椅木料、單車騎士上衣、外送箱、飛機機翼尾翼、金幣與集章標記
  orange: 0xd97706,
  // 亮橘色：用於旋轉金幣、玩家帽子與強調色
  brightOrange: 0xf97316,
  // 淡藍色水面色
  water: 0x7ec8e3,
  // 新建湖泊的深碧藍水色
  lakeWater: 0x0284c7,
  // 白天與夜晚的天空/霧效色
  daySky: 0xdbeeff,
  nightSky: 0x0f172a,
  // 平台草皮色
  grass: 0x86efac,
  // 黃色欄杆與警示色
  yellow: 0xfacc15,
  // 深灰/黑金屬色
  darkMetal: 0x1e293b,
  // 白色材質色
  white: 0xf8fafc,
  // 紅色安全帽與載具色
  redHelmet: 0xef4444,
  // 台北 101 玻璃帷幕藍綠色
  towerGlass: 0x38bdf8,
  // 台北 101 結構銀灰色
  towerTrim: 0xe2e8f0
};

// 輔助函式：快速建立 Three.js 方塊網格並設定陰影（命名為 makeBox 以避免與 p5.js 內建 box() 衝突）
function makeBox(w, h, d, color, castShadow = true, receiveShadow = true) {
  // 建立 BoxGeometry 方塊幾何體
  const geo = new THREE.BoxGeometry(w, h, d);
  // 建立標準材質並指定顏色
  const mat = new THREE.MeshStandardMaterial({ color, roughness: 0.65 });
  // 建立網格物件
  const mesh = new THREE.Mesh(geo, mat);
  // 設定投射與接收陰影
  mesh.castShadow = castShadow;
  mesh.receiveShadow = receiveShadow;
  // 回傳方塊網格
  return mesh;
}

// 輔助函式：快速建立 Three.js 圓柱網格並設定陰影
function makeCyl(rTop, rBot, h, segs, color, castShadow = true, receiveShadow = true) {
  // 建立 CylinderGeometry 圓柱幾何體
  const geo = new THREE.CylinderGeometry(rTop, rBot, h, segs);
  // 建立標準材質並指定顏色
  const mat = new THREE.MeshStandardMaterial({ color, roughness: 0.65 });
  // 建立網格物件
  const mesh = new THREE.Mesh(geo, mat);
  // 設定投射與接收陰影
  mesh.castShadow = castShadow;
  mesh.receiveShadow = receiveShadow;
  // 回傳圓柱網格
  return mesh;
}

// 輔助函式：快速建立 Three.js 球體網格並設定陰影
function makeBall(r, wSegs, hSegs, color, castShadow = true, receiveShadow = true) {
  // 建立 SphereGeometry 球體幾何體
  const geo = new THREE.SphereGeometry(r, wSegs, hSegs);
  // 建立標準材質並指定顏色
  const mat = new THREE.MeshStandardMaterial({ color, roughness: 0.55 });
  // 建立網格物件
  const mesh = new THREE.Mesh(geo, mat);
  // 設定投射與接收陰影
  mesh.castShadow = castShadow;
  mesh.receiveShadow = receiveShadow;
  // 回傳球體網格
  return mesh;
}

// 輔助函式：登錄靜態障礙物碰撞圈，讓路人與玩家靠近時自動推開繞行
function registerObstacle(x, z, radius, label = '障礙物') {
  // 將障礙物中心點與碰撞半徑加入 obstacles 陣列
  obstacles.push({ x, z, radius, label });
}

// 初始化 Three.js 3D 場景的主函式
function initThreeScene() {
  // 檢查 Three.js 是否已正確載入
  if (typeof THREE === 'undefined') {
    throw new Error('Three.js 未載入，請檢查網路或 index.html 中的 three.min.js 路徑');
  }

  // 重置各陣列與狀態
  obstacles = [];
  lampHeads = [];
  coins = [];
  walkableBridges = [];
  score = 0;
  collisionCount = 0;
  lastCoinNote = '尚未吃到金幣';
  coinNotesLog = [];
  stampedPlatforms.clear();

  // 建立 Three.js 場景物件
  scene = new THREE.Scene();
  // 設定初始背景為白天淡天藍色
  scene.background = new THREE.Color(C.daySky);
  // 加入指數霧效增加空間層次
  scene.fog = new THREE.FogExp2(C.daySky, 0.01);

  // 取得安全的視窗寬高（避免為 0）
  const w = Math.max(1, window.innerWidth);
  const h = Math.max(1, window.innerHeight);
  // 計算當前視窗的寬高比
  const aspect = w / h;
  // 建立透視攝影機（視野角 45 度、視窗寬高比、近裁面 0.1、遠裁面 1000）
  camera = new THREE.PerspectiveCamera(45, aspect, 0.1, 1000);
  // 根據初始 viewSize 與角度更新攝影機位置
  updateCameraPosition();

  // 建立 WebGL 渲染器並開啟反鋸齒
  renderer = new THREE.WebGLRenderer({ antialias: true });
  // 設定渲染器輸出尺寸為全螢幕
  renderer.setSize(w, h);
  // 設定裝置像素比以保持高解析度
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  // 啟用渲染器陰影貼圖
  renderer.shadowMap.enabled = true;
  // 設定陰影類型為 PCFSoftShadowMap 產生柔和陰影
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  // 將 Three.js 畫布加入網頁 body
  document.body.appendChild(renderer.domElement);

  // 初始化光線投射器與滑鼠向量，用於點擊收集金幣與集章
  raycaster = new THREE.Raycaster();
  pointerNDC = new THREE.Vector2();

  // 呼叫函式設定環境光與平行光
  setupLights();
  // 呼叫函式建立淡藍色水面
  createWater();
  // 呼叫函式建立包含「06 市場」與集章點的各平台
  createPlatforms();
  // 呼叫函式建立一座深碧藍湖泊與湖畔圍欄
  createLake();
  // 呼叫函式使用 bridge() 連接各平台
  createBridges();
  // 呼叫函式在平台上放置低多邊形樹、長椅、路燈、垃圾桶與金幣
  populateProps();
  // 呼叫函式建立低多邊形台北 101 地標建築
  createTaipei101();
  // 呼叫函式建立水岸區戴紅色安全帽穿白衣服的 makeChibi() 角色
  createWaterfrontChibi();
  // 呼叫函式建立可操控玩家角色
  createPlayer();
  // 呼叫函式建立多種造型、服裝、載具與寵物的路人
  createTravelers();
  // 呼叫函式建立空中盤旋的低多邊形飛機
  createAirplane();

  // 標記場景已完整初始化
  sceneReady = true;
}

// 根據 viewSize、水平角度 camYaw 與垂直俯仰角 camPitch 更新攝影機位置
function updateCameraPosition() {
  // 若攝影機尚未建立則直接返回
  if (!camera) return;
  // 計算攝影機距離場景中心點的半徑
  const radius = viewSize * 1.85;
  // 計算攝影機 X 軸座標
  const camX = radius * Math.cos(camPitch) * Math.sin(camYaw);
  // 計算攝影機 Y 軸高度
  const camY = radius * Math.sin(camPitch);
  // 計算攝影機 Z 軸座標
  const camZ = radius * Math.cos(camPitch) * Math.cos(camYaw);
  // 更新攝影機三維位置
  camera.position.set(camX, camY, camZ);
  // 讓攝影機始終朝向場景中心點 (0, 0, 0)
  camera.lookAt(0, 0, 0);
}

// 設定場景照明與柔和陰影
function setupLights() {
  // 建立半球光，模擬天空光與水面反射光
  hemiLight = new THREE.HemisphereLight(0xffffff, 0x88ccee, 0.65);
  // 設定半球光位置
  hemiLight.position.set(0, 50, 0);
  // 將半球光加入場景
  scene.add(hemiLight);

  // 建立平行光模擬太陽光，負責投射柔和陰影
  dirLight = new THREE.DirectionalLight(0xfff6e5, 0.85);
  // 設定平行光從右上方照射
  dirLight.position.set(25, 42, 22);
  // 啟用平行光陰影投射
  dirLight.castShadow = true;
  // 設定高解析度陰影貼圖
  dirLight.shadow.mapSize.width = 2048;
  dirLight.shadow.mapSize.height = 2048;
  // 設定陰影相機涵蓋範圍
  const d = 38;
  dirLight.shadow.camera.left = -d;
  dirLight.shadow.camera.right = d;
  dirLight.shadow.camera.top = d;
  dirLight.shadow.camera.bottom = -d;
  // 設定陰影相機遠近裁面
  dirLight.shadow.camera.near = 1;
  dirLight.shadow.camera.far = 120;
  // 微調陰影偏移避免陰影條紋
  dirLight.shadow.bias = -0.0005;
  // 將平行光加入場景
  scene.add(dirLight);
}

// 建立淡藍色水面
function createWater() {
  // 建立大型水面平面幾何體
  const waterGeo = new THREE.PlaneGeometry(240, 240, 40, 40);
  // 建立水面材質並使用調色盤 C.water
  const waterMat = new THREE.MeshStandardMaterial({
    color: C.water,
    roughness: 0.25,
    metalness: 0.1,
    transparent: true,
    opacity: 0.92
  });
  // 建立水面網格
  waterMesh = new THREE.Mesh(waterGeo, waterMat);
  // 水平旋轉水面平面
  waterMesh.rotation.x = -Math.PI / 2;
  // 設定水面高度在 Y = -0.6
  waterMesh.position.y = -0.6;
  // 允許水面接收陰影
  waterMesh.receiveShadow = true;
  // 將水面加入場景
  scene.add(waterMesh);
}

// 新增一座湖：在湖泊區 (10.5, 9.5) 建立深碧藍湖面、湖岸護欄與湖畔樹木
function createLake() {
  // 定義湖泊中心座標與半徑
  const lx = 10.5;
  const lz = 9.5;
  const lakeRadius = 4.6;

  // 建立圓形湖泊水面幾何體與深碧藍材質
  const lakeGeo = new THREE.CircleGeometry(lakeRadius, 28);
  const lakeMat = new THREE.MeshStandardMaterial({
    color: C.lakeWater,
    roughness: 0.18,
    metalness: 0.15,
    transparent: true,
    opacity: 0.95
  });
  const lakeMesh = new THREE.Mesh(lakeGeo, lakeMat);
  // 水平攤平湖面並放在略低於主水面的位置 Y = -0.58
  lakeMesh.rotation.x = -Math.PI / 2;
  lakeMesh.position.set(lx, -0.58, lz);
  lakeMesh.receiveShadow = true;
  scene.add(lakeMesh);

  // 沿著湖畔放置黃色護欄柱，提醒人與車不要走入湖中
  const postTotal = 12;
  for (let i = 0; i < postTotal; i++) {
    const ang = (i / postTotal) * Math.PI * 2;
    const px = lx + Math.cos(ang) * (lakeRadius + 0.2);
    const pz = lz + Math.sin(ang) * (lakeRadius + 0.2);
    const post = makeCyl(0.08, 0.1, 0.75, 8, C.yellow, true, false);
    post.position.set(px, -0.1, pz);
    scene.add(post);
  }

  // 在湖畔放一棵低多邊形樹增添湖景層次
  createLowPolyTree(lx + 4.8, lz - 2.2, 0.9, false);

  // 登錄整座湖泊為不可行走的水域障礙圈
  registerObstacle(lx, lz, lakeRadius + 0.35, '湖泊');
}

// 使用 HTML5 Canvas 動態繪製黃黑相間斜條紋材質
function createHazardStripeTexture() {
  // 建立離屏畫布
  const canvas = document.createElement('canvas');
  // 設定畫布尺寸
  canvas.width = 256;
  canvas.height = 64;
  // 取得 2D 繪圖環境
  const ctx = canvas.getContext('2d');

  // 填滿亮黃色底色
  ctx.fillStyle = '#facc15';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // 設定深炭黑色斜條紋
  ctx.fillStyle = '#1e293b';
  // 設定條紋寬度間距
  const stripeWidth = 32;
  // 繪製傾斜平行四邊形條紋
  for (let x = -64; x < canvas.width + 64; x += stripeWidth * 2) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x + stripeWidth, 0);
    ctx.lineTo(x + stripeWidth - 40, canvas.height);
    ctx.lineTo(x - 40, canvas.height);
    ctx.closePath();
    ctx.fill();
  }

  // 轉換為 Three.js 紋理貼圖
  const texture = new THREE.CanvasTexture(canvas);
  // 設定水平重複平鋪
  texture.wrapS = THREE.RepeatWrapping;
  // 設定垂直邊緣夾取
  texture.wrapT = THREE.ClampToEdgeWrapping;
  // 設定水平重複次數
  texture.repeat.set(6, 1);
  // 回傳紋理貼圖
  return texture;
}

// 在平台上建立集章點標記（圓柱基座 + 發光集章球體）
function createStampPoint(platformObj, localX = 0, localZ = 0) {
  // 建立集章點群組
  const stampGroup = new THREE.Group();
  // 建立集章柱圓柱
  const ped = makeCyl(0.22, 0.28, 0.65, 10, C.darkMetal);
  ped.position.y = 0.25 + 0.325;
  stampGroup.add(ped);

  // 建立集章感應球體並使用 C.orange 顏色
  const orb = makeBall(0.32, 12, 12, C.orange);
  orb.position.y = 0.25 + 0.95;
  // 標記此球體所屬的平台名稱，方便點擊或靠近時辨識集章
  orb.userData = { stampPlatformName: platformObj.name };
  stampGroup.add(orb);

  // 設定集章點在平台上的位置
  const sx = platformObj.x + localX;
  const sz = platformObj.z + localZ;
  stampGroup.position.set(sx, 0, sz);
  // 將集章點加入場景
  scene.add(stampGroup);
  // 登錄集章柱為碰撞障礙物
  registerObstacle(sx, sz, 0.45, '集章柱');
  // 記錄集章球體參考
  platformObj.stampOrb = orb;
}

// 建立各平台（包含水岸區、交通區、公園區與新增的「06 市場」平台）
function createPlatforms() {
  // 建立黃黑斜條紋貼圖
  const stripeTexture = createHazardStripeTexture();
  // 建立平台頂部草地材質
  const topMat = new THREE.MeshStandardMaterial({ color: C.grass, roughness: 0.85 });
  // 建立平台底部深灰材質
  const bottomMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.9 });
  // 建立平台側面黃黑斜條紋材質
  const sideMat = new THREE.MeshStandardMaterial({ map: stripeTexture, roughness: 0.6 });
  // 定義方塊六面材質陣列
  const platformMaterials = [sideMat, sideMat, topMat, bottomMat, sideMat, sideMat];

  // 定義平台陣列，包含水岸區、交通區、公園區，以及新增的「06 市場」平台
  const platformConfigs = [
    { name: '水岸區', campusName: '圖書館', x: -9, z: -7, w: 11, d: 11, stampOffset: { x: -2.2, z: -2.2 } },
    { name: '交通區', campusName: '系館', x: 9, z: -7, w: 11, d: 11, stampOffset: { x: 2.2, z: -2.2 } },
    { name: '公園區', campusName: '操場', x: 0, z: 8, w: 12, d: 11, stampOffset: { x: 0, z: 2.4 } },
    { name: '06 市場', campusName: '學生活動中心', x: 19.5, z: 2.5, w: 10, d: 10, stampOffset: { x: -2.5, z: 2.5 } }
  ];

  // 清空 platforms 陣列後依設定建立平台與集章點
  platforms = [];
  platformConfigs.forEach(cfg => {
    // 建立平台方塊幾何體
    const geo = new THREE.BoxGeometry(cfg.w, 1.2, cfg.d);
    // 建立平台網格並套用六面材質
    const mesh = new THREE.Mesh(geo, platformMaterials);
    // 設定平台位置使其浮在水面
    mesh.position.set(cfg.x, -0.35, cfg.z);
    // 開啟陰影投射與接收
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    // 將平台加入場景
    scene.add(mesh);

    // 組成平台物件並存入 platforms 陣列
    const platObj = {
      name: cfg.name,
      campusName: cfg.campusName,
      x: cfg.x,
      z: cfg.z,
      w: cfg.w,
      d: cfg.d,
      mesh,
      stampOrb: null
    };
    platforms.push(platObj);

    // 為每個平台加上集章點（包含「06 市場」）
    createStampPoint(platObj, cfg.stampOffset.x, cfg.stampOffset.z);
  });
}

// 橋樑建構函式 bridge()：根據起點 (x1, z1) 與終點 (x2, z2) 建立帶黃色欄杆的橋樑，並記錄為可行走通道
function bridge(x1, z1, x2, z2, width = 2.6) {
  // 建立橋樑群組
  const bridgeGroup = new THREE.Group();
  // 計算起終點差值
  const dx = x2 - x1;
  const dz = z2 - z1;
  // 計算橋樑長度
  const length = Math.hypot(dx, dz);
  // 計算橋樑中心點
  const midX = (x1 + x2) / 2;
  const midZ = (z1 + z2) / 2;
  // 計算橋樑水平旋轉角度
  const angle = Math.atan2(dx, dz);

  // 建立橋面方塊並使用調色盤 C.orange
  const deck = makeBox(width, 0.25, length + 0.6, C.orange, true, true);
  // 對齊平台頂面高度 Y = 0.25
  deck.position.y = 0.25;
  bridgeGroup.add(deck);

  // 計算欄杆立柱數量
  const postCount = Math.max(3, Math.floor(length / 1.5) + 1);

  // 建立左右兩側黃色欄杆
  [-1, 1].forEach(side => {
    // 計算欄杆橫向偏移
    const offsetX = side * (width / 2 - 0.15);

    // 建立上方橫向扶手方塊
    const topRail = makeBox(0.14, 0.14, length + 0.4, C.yellow, true, false);
    topRail.position.set(offsetX, 1.05, 0);
    bridgeGroup.add(topRail);

    // 建立中層橫向護欄方塊
    const midRail = makeBox(0.1, 0.1, length + 0.4, C.yellow, true, false);
    midRail.position.set(offsetX, 0.68, 0);
    bridgeGroup.add(midRail);

    // 沿橋長建立垂直圓柱欄杆立柱
    for (let i = 0; i < postCount; i++) {
      const t = i / (postCount - 1) - 0.5;
      const post = makeCyl(0.08, 0.08, 0.85, 8, C.yellow, true, false);
      post.position.set(offsetX, 0.68, t * length);
      bridgeGroup.add(post);
    }
  });

  // 設定橋樑位置與旋轉角
  bridgeGroup.position.set(midX, 0, midZ);
  bridgeGroup.rotation.y = angle;
  // 將橋樑加入場景
  scene.add(bridgeGroup);

  // 記錄可行走橋樑線段資料，讓玩家與路人可在橋面上安全通過而不掉入水中
  walkableBridges.push({
    x1,
    z1,
    x2,
    z2,
    halfWidth: width * 0.45
  });
}

// 建立連接各平台的橋樑（包含將「06 市場」連到「交通區」）
function createBridges() {
  // 連接水岸區 (-9, -7) 與交通區 (9, -7)
  bridge(-3.5, -7, 3.5, -7, 2.6);
  // 連接水岸區 (-9, -7) 與公園區 (0, 8)
  bridge(-5.8, -1.5, -2.6, 2.8, 2.6);
  // 連接交通區 (9, -7) 與公園區 (0, 8)
  bridge(5.8, -1.5, 2.6, 2.8, 2.6);
  // 將「06 市場」平台 (19.5, 2.5) 用 bridge() 連接到「交通區」平台 (9, -7)
  bridge(13.8, -3.1, 15.2, -1.8, 2.6);
}

// 判斷點 (x, z) 是否在任意一座橋樑的可行走範圍內
function isOnWalkableBridge(x, z) {
  for (const b of walkableBridges) {
    const vx = b.x2 - b.x1;
    const vz = b.z2 - b.z1;
    const lenSq = vx * vx + vz * vz;
    if (lenSq < 0.0001) continue;
    // 計算投影參數 t（稍微延伸 0.45 銜接平台邊緣）
    const t = Math.max(-0.15, Math.min(1.15, ((x - b.x1) * vx + (z - b.z1) * vz) / lenSq));
    const projX = b.x1 + t * vx;
    const projZ = b.z1 + t * vz;
    const dist = Math.hypot(x - projX, z - projZ);
    if (dist <= b.halfWidth) {
      return true;
    }
  }
  return false;
}

// 尋找距離 (x, z) 最近的合法陸地或橋面安全點
function findNearestSafeLandPoint(x, z) {
  let bestX = x;
  let bestZ = z;
  let bestDist = Infinity;

  // 1. 檢查各方形平台內部安全邊界
  for (const p of platforms) {
    const minX = p.x - p.w * 0.5 + 0.55;
    const maxX = p.x + p.w * 0.5 - 0.55;
    const minZ = p.z - p.d * 0.5 + 0.55;
    const maxZ = p.z + p.d * 0.5 - 0.55;

    const cx = Math.max(minX, Math.min(maxX, x));
    const cz = Math.max(minZ, Math.min(maxZ, z));
    const d = Math.hypot(x - cx, z - cz);
    if (d < bestDist) {
      bestDist = d;
      bestX = cx;
      bestZ = cz;
    }
  }

  // 2. 檢查各橋樑中心線上的最近點
  for (const b of walkableBridges) {
    const vx = b.x2 - b.x1;
    const vz = b.z2 - b.z1;
    const lenSq = vx * vx + vz * vz;
    if (lenSq < 0.0001) continue;
    const t = Math.max(0, Math.min(1, ((x - b.x1) * vx + (z - b.z1) * vz) / lenSq));
    const bx = b.x1 + t * vx;
    const bz = b.z1 + t * vz;
    const d = Math.hypot(x - bx, z - bz);
    if (d < bestDist) {
      bestDist = d;
      bestX = bx;
      bestZ = bz;
    }
  }

  return { x: bestX, z: bestZ };
}

// 核心限制函式：確保路人與玩家都不能走在水上（只能停留在平台或橋樑上）
function clampToWalkableLand(pos) {
  // 檢查是否位於任一平台頂面範圍內
  for (const p of platforms) {
    const insideX = Math.abs(pos.x - p.x) <= p.w * 0.5 - 0.35;
    const insideZ = Math.abs(pos.z - p.z) <= p.d * 0.5 - 0.35;
    if (insideX && insideZ) {
      return;
    }
  }

  // 檢查是否位於可行走橋樑上
  if (isOnWalkableBridge(pos.x, pos.z)) {
    return;
  }

  // 若踏入水上，立即拉回最近的合法平台或橋面位置，絕不走在水上
  const safePt = findNearestSafeLandPoint(pos.x, pos.z);
  pos.x = safePt.x;
  pos.z = safePt.z;
}

// 建立低多邊形樹木（圓柱樹幹 + 3 顆大小不同的綠色或紫色多面體球）
function createLowPolyTree(x, z, scale = 1, isPurple = false) {
  // 建立樹木群組
  const treeGroup = new THREE.Group();

  // 建立圓柱樹幹
  const trunk = makeCyl(0.18 * scale, 0.28 * scale, 1.4 * scale, 7, 0x78350f, true, true);
  // 放置於平台表面 Y = 0.25
  trunk.position.y = 0.25 + 0.7 * scale;
  treeGroup.add(trunk);

  // 選擇綠色或紫色多面體樹冠色系
  const leafColors = isPurple
    ? [0x9333ea, 0xa855f7, 0xc084fc]
    : [0x15803d, 0x22c55e, 0x4ade80];

  // 定義 3 顆大小與位置不同的二十面體樹冠
  const foliageConfigs = [
    { r: 0.95 * scale, px: 0, py: 0.25 + 1.65 * scale, pz: 0, color: leafColors[0] },
    { r: 0.72 * scale, px: 0.48 * scale, py: 0.25 + 1.35 * scale, pz: 0.32 * scale, color: leafColors[1] },
    { r: 0.62 * scale, px: -0.45 * scale, py: 0.25 + 1.45 * scale, pz: -0.28 * scale, color: leafColors[2] }
  ];

  // 建立 3 顆低多邊形樹冠球體
  foliageConfigs.forEach(f => {
    const leafGeo = new THREE.IcosahedronGeometry(f.r, 0);
    const leafMat = new THREE.MeshStandardMaterial({
      color: f.color,
      roughness: 0.75,
      flatShading: true
    });
    const leafMesh = new THREE.Mesh(leafGeo, leafMat);
    leafMesh.position.set(f.px, f.py, f.pz);
    leafMesh.rotation.set(Math.random() * 2, Math.random() * 2, 0);
    leafMesh.castShadow = true;
    leafMesh.receiveShadow = true;
    treeGroup.add(leafMesh);
  });

  // 設定樹木座標並加入場景
  treeGroup.position.set(x, 0, z);
  scene.add(treeGroup);
  // 登錄樹木為碰撞障礙物
  registerObstacle(x, z, 0.55 * scale, '樹木');
}

// 使用方塊與圓柱拼出公園長椅（椅面與椅背使用 C.orange）
function createBench(x, z, rotY = 0) {
  // 建立長椅群組
  const benchGroup = new THREE.Group();

  // 建立椅面方塊
  const seat = makeBox(1.6, 0.1, 0.55, C.orange, true, true);
  seat.position.set(0, 0.25 + 0.42, 0);
  benchGroup.add(seat);

  // 建立微傾斜椅背方塊
  const back = makeBox(1.6, 0.45, 0.08, C.orange, true, false);
  back.position.set(0, 0.25 + 0.72, -0.24);
  back.rotation.x = -0.18;
  benchGroup.add(back);

  // 建立左右兩側椅腳方塊
  [-0.65, 0.65].forEach(offsetX => {
    const leg = makeBox(0.1, 0.42, 0.5, C.darkMetal, true, false);
    leg.position.set(offsetX, 0.25 + 0.21, 0);
    benchGroup.add(leg);
  });

  // 設定長椅位置與旋轉角並加入場景
  benchGroup.position.set(x, 0, z);
  benchGroup.rotation.y = rotY;
  scene.add(benchGroup);
  // 登錄長椅為碰撞障礙物
  registerObstacle(x, z, 0.85, '長椅');
}

// 使用圓柱與球體拼出路燈，並將燈頭材質存入 lampHeads 陣列
function createStreetLamp(x, z) {
  // 建立路燈群組
  const lampGroup = new THREE.Group();

  // 建立底座圓柱
  const base = makeCyl(0.22, 0.3, 0.3, 8, 0x334155, true, false);
  base.position.y = 0.25 + 0.15;
  lampGroup.add(base);

  // 建立主燈柱圓柱
  const pole = makeCyl(0.07, 0.1, 2.8, 8, 0x334155, true, false);
  pole.position.y = 0.25 + 1.55;
  lampGroup.add(pole);

  // 建立燈泡球體並將其材質加入 lampHeads 陣列以便晚上模式發光
  const bulb = makeBall(0.28, 12, 12, 0xfef08a, true, false);
  bulb.material.emissive = new THREE.Color(0xfacc15);
  bulb.material.emissiveIntensity = 0.2;
  bulb.position.y = 0.25 + 3.05;
  lampGroup.add(bulb);
  lampHeads.push(bulb.material);

  // 建立燈頂帽蓋圓柱
  const cap = makeCyl(0.05, 0.32, 0.18, 8, 0x334155, true, false);
  cap.position.y = 0.25 + 3.32;
  lampGroup.add(cap);

  // 設定路燈座標並加入場景
  lampGroup.position.set(x, 0, z);
  scene.add(lampGroup);
  // 登錄路燈為碰撞障礙物
  registerObstacle(x, z, 0.45, '路燈');
}

// 道具函式 trashCan()：使用 makeBox、makeCyl、makeBall 拼出垃圾桶
function trashCan(x, z) {
  // 建立垃圾桶群組
  const canGroup = new THREE.Group();

  // 使用 makeCyl 建立垃圾桶桶身圓柱
  const body = makeCyl(0.36, 0.3, 0.78, 12, 0x2563eb, true, true);
  body.position.y = 0.25 + 0.39;
  canGroup.add(body);

  // 使用 makeCyl 建立垃圾桶上蓋圓柱
  const lid = makeCyl(0.4, 0.4, 0.12, 12, C.yellow, true, false);
  lid.position.y = 0.25 + 0.82;
  canGroup.add(lid);

  // 使用 makeBall 建立上蓋頂部圓球把手
  const knob = makeBall(0.09, 10, 10, C.redHelmet, true, false);
  knob.position.y = 0.25 + 0.94;
  canGroup.add(knob);

  // 使用 makeBox 建立垃圾桶前方的投口裝飾方塊
  const slot = makeBox(0.26, 0.14, 0.08, C.darkMetal, true, false);
  slot.position.set(0, 0.25 + 0.56, 0.32);
  canGroup.add(slot);

  // 設定垃圾桶位置並加入場景
  canGroup.position.set(x, 0, z);
  scene.add(canGroup);
  // 登錄垃圾桶為碰撞障礙物
  registerObstacle(x, z, 0.5, '垃圾桶');
}

// 建立低多邊形台北 101 地標（包含基座、8 節竹節斗狀結構、如意裝飾、觀景台與避雷針尖塔）
function createTaipei101() {
  // 設定台北 101 所在座標（位於 06 市場旁的水上獨立基座平台）
  const tx = 20.5;
  const tz = -8.5;

  // 建立黃黑斜條紋獨立基座方塊，讓台北 101 穩固佇立於水面上
  const stripeTexture = createHazardStripeTexture();
  const topMat = new THREE.MeshStandardMaterial({ color: C.grass, roughness: 0.85 });
  const bottomMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.9 });
  const sideMat = new THREE.MeshStandardMaterial({ map: stripeTexture, roughness: 0.6 });
  const baseIslandGeo = new THREE.BoxGeometry(6.5, 1.2, 6.5);
  const baseIsland = new THREE.Mesh(baseIslandGeo, [sideMat, sideMat, topMat, bottomMat, sideMat, sideMat]);
  baseIsland.position.set(tx, -0.35, tz);
  baseIsland.castShadow = true;
  baseIsland.receiveShadow = true;
  scene.add(baseIsland);

  // 建立連接「交通區」與「台北 101 基座」的短橋樑
  bridge(14.5, -7.8, 17.3, -8.2, 2.2);

  // 建立台北 101 建築群組
  const towerGroup = new THREE.Group();

  // 建立玻璃帷幕主體材質（支援夜晚發光）
  const glassMat = new THREE.MeshStandardMaterial({
    color: C.towerGlass,
    roughness: 0.25,
    metalness: 0.35,
    emissive: new THREE.Color(0xfef08a),
    emissiveIntensity: 0.1
  });
  lampHeads.push(glassMat);

  // 建立建築外框銀灰結構材質
  const trimMat = new THREE.MeshStandardMaterial({
    color: C.towerTrim,
    roughness: 0.45,
    metalness: 0.5
  });

  // 1. 建立下層梯形基座
  const podium1 = new THREE.Mesh(new THREE.CylinderGeometry(2.1, 2.5, 2.2, 4), glassMat);
  podium1.rotation.y = Math.PI / 4;
  podium1.position.y = 0.25 + 1.1;
  podium1.castShadow = true;
  podium1.receiveShadow = true;
  towerGroup.add(podium1);

  const podium2 = new THREE.Mesh(new THREE.CylinderGeometry(1.75, 2.1, 1.8, 4), glassMat);
  podium2.rotation.y = Math.PI / 4;
  podium2.position.y = 0.25 + 3.1;
  podium2.castShadow = true;
  towerGroup.add(podium2);

  // 2. 建立經典 8 節倒梯形「竹節」斗狀結構
  let currentY = 0.25 + 4.0;
  const segHeight = 1.45;
  for (let i = 0; i < 8; i++) {
    const scaleFactor = 1 - i * 0.025;
    const rBottom = 1.25 * scaleFactor;
    const rTop = 1.52 * scaleFactor;

    const segGeo = new THREE.CylinderGeometry(rTop, rBottom, segHeight, 4);
    segGeo.rotateY(Math.PI / 4);
    const segMesh = new THREE.Mesh(segGeo, glassMat);
    segMesh.position.y = currentY + segHeight / 2;
    segMesh.castShadow = true;
    segMesh.receiveShadow = true;
    towerGroup.add(segMesh);

    const beltGeo = new THREE.CylinderGeometry(rTop + 0.05, rTop + 0.05, 0.14, 4);
    beltGeo.rotateY(Math.PI / 4);
    const beltMesh = new THREE.Mesh(beltGeo, trimMat);
    beltMesh.position.y = currentY + segHeight;
    towerGroup.add(beltMesh);

    const ruyi = makeBox(rTop * 0.65, 0.35, rTop * 1.48, C.orange, true, false);
    ruyi.position.y = currentY + segHeight * 0.72;
    towerGroup.add(ruyi);

    const ruyiCross = makeBox(rTop * 1.48, 0.35, rTop * 0.65, C.orange, true, false);
    ruyiCross.position.y = currentY + segHeight * 0.72;
    towerGroup.add(ruyiCross);

    currentY += segHeight;
  }

  // 3. 建立觀景台與塔頂層
  const obsDeck = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 1.35, 1.1, 4), trimMat);
  obsDeck.rotation.y = Math.PI / 4;
  obsDeck.position.y = currentY + 0.55;
  obsDeck.castShadow = true;
  towerGroup.add(obsDeck);
  currentY += 1.1;

  // 4. 建立塔尖基座與避雷針細長圓柱
  const spireBase = makeCyl(0.32, 0.58, 1.4, 8, C.towerTrim, true, false);
  spireBase.position.y = currentY + 0.7;
  towerGroup.add(spireBase);

  const spireNeedle = makeCyl(0.04, 0.14, 2.8, 8, C.redHelmet, true, false);
  spireNeedle.position.y = currentY + 2.7;
  towerGroup.add(spireNeedle);

  // 5. 建立塔尖航空警示燈球體
  const beacon = makeBall(0.16, 10, 10, C.redHelmet, false, false);
  beacon.material.emissive = new THREE.Color(0xef4444);
  beacon.material.emissiveIntensity = 0.6;
  beacon.position.y = currentY + 4.15;
  towerGroup.add(beacon);
  lampHeads.push(beacon.material);

  // 設定台北 101 位置並加入場景
  towerGroup.position.set(tx, 0, tz);
  scene.add(towerGroup);
  // 登錄台北 101 底座為大型碰撞障礙物
  registerObstacle(tx, tz, 2.35, '台北 101');
}

// 建立會旋轉的金幣收集物，並附上金幣名稱供吃金幣時註記是哪一個
function createCoin(x, z, coinLabel) {
  // 建立金幣群組
  const coinGroup = new THREE.Group();
  // 建立扁平圓柱金幣本體並橫放使其立起旋轉
  const coinMesh = makeCyl(0.34, 0.34, 0.08, 16, C.orange, true, false);
  coinMesh.rotation.z = Math.PI / 2;
  coinGroup.add(coinMesh);

  // 在金幣中央加上小方塊增加辨識度
  const centerBar = makeBox(0.1, 0.28, 0.14, C.yellow, false, false);
  coinGroup.add(centerBar);

  // 設定金幣浮空高度與位置
  coinGroup.position.set(x, 0.25 + 0.85, z);
  // 標記此群組為可收集金幣並儲存金幣名稱
  coinGroup.userData = { isCoin: true, collected: false, label: coinLabel };
  // 讓子網格也帶有金幣參考，方便點擊收集
  coinMesh.userData = { coinGroup };
  centerBar.userData = { coinGroup };

  // 加入場景與 coins 陣列
  scene.add(coinGroup);
  coins.push(coinGroup);
}

// 在各平台配置低多邊形樹、長椅、路燈、垃圾桶與具名金幣
function populateProps() {
  // --- 水岸區平台 (-9, -7) 物件 ---
  createLowPolyTree(-12.5, -10.5, 1.15, false);
  createLowPolyTree(-10.5, -11.0, 0.85, true);
  createLowPolyTree(-12.8, -4.0, 1.0, false);
  createBench(-9.0, -10.2, 0);
  createStreetLamp(-5.2, -9.2);
  trashCan(-11.8, -6.2);
  createCoin(-7.5, -8.5, '水岸金幣 #1');

  // --- 交通區平台 (9, -7) 物件 ---
  createLowPolyTree(12.5, -10.5, 1.2, true);
  createLowPolyTree(10.2, -11.2, 0.9, false);
  createLowPolyTree(12.8, -3.8, 1.05, false);
  createBench(9.0, -10.2, 0);
  createStreetLamp(5.2, -9.2);
  trashCan(11.6, -5.8);
  createCoin(7.5, -5.5, '交通區金幣 #2');

  // --- 公園區平台 (0, 8) 物件 ---
  createLowPolyTree(-4.2, 11.2, 1.1, false);
  createLowPolyTree(4.3, 11.0, 1.15, true);
  createLowPolyTree(2.2, 11.8, 0.8, false);
  createBench(0, 11.2, Math.PI);
  createStreetLamp(-3.8, 4.8);
  createStreetLamp(3.8, 4.8);
  trashCan(-2.2, 9.8);
  createCoin(-1.5, 7.8, '公園左金幣 #3');
  createCoin(1.5, 7.8, '公園右金幣 #4');

  // --- 「06 市場」平台 (19.5, 2.5) 物件 ---
  createLowPolyTree(22.8, -0.5, 1.0, true);
  createLowPolyTree(22.5, 5.5, 0.95, false);
  // 市場攤位遮陽棚方塊（使用 C.orange）
  const stallRoof = makeBox(2.8, 0.16, 2.2, C.orange, true, true);
  stallRoof.position.set(17.5, 0.25 + 2.1, 4.5);
  scene.add(stallRoof);
  // 攤位四根圓柱支架
  [[-1.2, -0.9], [1.2, -0.9], [-1.2, 0.9], [1.2, 0.9]].forEach(([ox, oz]) => {
    const pillar = makeCyl(0.08, 0.08, 2.1, 8, C.darkMetal, true, false);
    pillar.position.set(17.5 + ox, 0.25 + 1.05, 4.5 + oz);
    scene.add(pillar);
  });
  registerObstacle(17.5, 4.5, 1.45, '市場攤位');
  trashCan(16.5, 1.0);
  createCoin(19.5, 4.5, '市場金幣 #5');
}

// 新角色函式 makeChibi()：建立戴紅色安全帽、穿白衣服的 Q 版角色
function makeChibi(helmetColor = C.redHelmet, shirtColor = C.white) {
  // 建立 Chibi 角色群組
  const chibiGroup = new THREE.Group();

  // 使用球體建立 Q 版圓潤頭部
  const head = makeBall(0.28, 14, 14, 0xfde68a, true, false);
  head.position.y = 0.25 + 0.82;
  chibiGroup.add(head);

  // 使用半球上方建立安全帽
  const helmetGeo = new THREE.SphereGeometry(0.31, 14, 12, 0, Math.PI * 2, 0, Math.PI * 0.62);
  const helmetMat = new THREE.MeshStandardMaterial({ color: helmetColor, roughness: 0.35 });
  const helmet = new THREE.Mesh(helmetGeo, helmetMat);
  helmet.position.y = 0.25 + 0.86;
  helmet.castShadow = true;
  chibiGroup.add(helmet);

  // 建立安全帽前方帽舌方塊
  const visor = makeBox(0.26, 0.05, 0.14, helmetColor, true, false);
  visor.position.set(0, 0.25 + 0.88, 0.28);
  chibiGroup.add(visor);

  // 使用圓柱建立白色上衣軀幹
  const shirt = makeCyl(0.22, 0.26, 0.44, 12, shirtColor, true, false);
  shirt.position.y = 0.25 + 0.42;
  chibiGroup.add(shirt);

  // 使用短圓柱建立左右小腿
  const leftLeg = makeCyl(0.07, 0.06, 0.22, 8, C.darkMetal, true, false);
  leftLeg.position.set(-0.1, 0.25 + 0.11, 0);
  chibiGroup.add(leftLeg);

  const rightLeg = makeCyl(0.07, 0.06, 0.22, 8, C.darkMetal, true, false);
  rightLeg.position.set(0.1, 0.25 + 0.11, 0);
  chibiGroup.add(rightLeg);

  // 回傳角色群組
  return chibiGroup;
}

// 將戴紅色安全帽、穿白衣服的 makeChibi() 角色放在水岸區
function createWaterfrontChibi() {
  // 呼叫 makeChibi() 建立角色
  const waterfrontWorker = makeChibi(C.redHelmet, C.white);
  // 放置在水岸區平台 (-9, -7) 靠近水邊的位置
  waterfrontWorker.position.set(-6.2, 0, -4.2);
  // 面向右前方水面與橋樑方向
  waterfrontWorker.rotation.y = Math.PI * 0.35;
  // 加入場景
  scene.add(waterfrontWorker);
  // 登錄水岸工人為碰撞障礙物
  registerObstacle(-6.2, -4.2, 0.55, '水岸工人');
}

// 建立可操控玩家角色（戴亮橘色帽與頭頂玩家指示球，方便辨識是「玩家」）
function createPlayer() {
  // 建立玩家總群組
  const playerGroup = new THREE.Group();

  // 建立玩家頭頂專屬亮橘色指示球體（辨識此角色為可操控玩家）
  const markerBall = makeBall(0.14, 10, 10, C.brightOrange, false, false);
  markerBall.position.y = 0.25 + 1.55;
  playerGroup.add(markerBall);

  // 身體群組
  const bodyGroup = new THREE.Group();
  const torso = makeBox(0.38, 0.48, 0.24, 0x0ea5e9, true, false);
  torso.position.y = 0.65;
  bodyGroup.add(torso);

  const head = makeBall(0.16, 12, 12, 0xfde68a, true, false);
  head.position.y = 1.06;
  bodyGroup.add(head);

  const cap = makeBox(0.3, 0.08, 0.34, C.brightOrange, true, false);
  cap.position.set(0, 1.22, 0.04);
  bodyGroup.add(cap);

  const leftLeg = makeCyl(0.06, 0.05, 0.42, 8, C.darkMetal, true, false);
  leftLeg.position.set(-0.1, 0.22, 0);
  bodyGroup.add(leftLeg);

  const rightLeg = makeCyl(0.06, 0.05, 0.42, 8, C.darkMetal, true, false);
  rightLeg.position.set(0.1, 0.22, 0);
  bodyGroup.add(rightLeg);

  playerGroup.add(bodyGroup);

  // 初始放置在公園區安全陸地中心偏左位置
  playerGroup.position.set(-2.5, 0.25, 7.2);
  scene.add(playerGroup);

  player = {
    name: '玩家',
    mesh: playerGroup,
    markerBall,
    leftLeg,
    rightLeg,
    radius: 0.45,
    walkPhase: 0
  };
}

// 建立一隻會搖尾巴與小跑步的寵物小黃狗（搭配溜狗路人）
function createPetDog() {
  // 建立小狗群組
  const dogGroup = new THREE.Group();
  const furColor = 0xf59e0b;

  const body = makeBox(0.22, 0.2, 0.42, furColor, true, false);
  body.position.set(0, 0.24, 0);
  dogGroup.add(body);

  const head = makeBall(0.14, 10, 10, furColor, true, false);
  head.position.set(0, 0.36, 0.22);
  dogGroup.add(head);

  const nose = makeBall(0.04, 8, 8, C.darkMetal, false, false);
  nose.position.set(0, 0.35, 0.35);
  dogGroup.add(nose);

  [-0.12, 0.12].forEach(ex => {
    const ear = makeBox(0.05, 0.12, 0.08, 0x78350f, true, false);
    ear.position.set(ex, 0.38, 0.2);
    dogGroup.add(ear);
  });

  const tail = makeCyl(0.025, 0.035, 0.18, 6, furColor, true, false);
  tail.position.set(0, 0.34, -0.22);
  tail.rotation.x = -0.5;
  dogGroup.add(tail);

  const legs = [];
  [[-0.07, 0.14], [0.07, 0.14], [-0.07, -0.14], [0.07, -0.14]].forEach(([lx, lz]) => {
    const leg = makeCyl(0.03, 0.03, 0.16, 6, furColor, true, false);
    leg.position.set(lx, 0.08, lz);
    dogGroup.add(leg);
    legs.push(leg);
  });

  return { dogGroup, tail, legs };
}

// 建立多種類型路人（支援：單車 cyclist、外送速克達 scooter、滑板 skateboard、溜狗 pet、西裝上班族 suit）
function createCustomTraveler(type, shirtColor) {
  // 建立角色總群組
  const rootGroup = new THREE.Group();

  let frontWheel = null;
  let rearWheel = null;
  let petObj = null;

  if (type === 'cyclist') {
    const wheelGeo = new THREE.CylinderGeometry(0.28, 0.28, 0.08, 12);
    wheelGeo.rotateZ(Math.PI / 2);
    const tireMat = new THREE.MeshStandardMaterial({ color: C.darkMetal, roughness: 0.8 });

    rearWheel = new THREE.Mesh(wheelGeo, tireMat);
    rearWheel.position.set(0, 0.28, -0.45);
    rearWheel.castShadow = true;
    rootGroup.add(rearWheel);

    frontWheel = new THREE.Mesh(wheelGeo, tireMat);
    frontWheel.position.set(0, 0.28, 0.45);
    frontWheel.castShadow = true;
    rootGroup.add(frontWheel);

    const bodyBar = makeBox(0.08, 0.1, 0.9, C.redHelmet, true, false);
    bodyBar.position.set(0, 0.45, 0);
    rootGroup.add(bodyBar);

    const stem = makeCyl(0.04, 0.04, 0.55, 8, C.redHelmet, true, false);
    stem.position.set(0, 0.62, 0.38);
    stem.rotation.x = -0.25;
    rootGroup.add(stem);

    const handleGeo = new THREE.CylinderGeometry(0.03, 0.03, 0.46, 8);
    handleGeo.rotateZ(Math.PI / 2);
    const handle = new THREE.Mesh(handleGeo, tireMat);
    handle.position.set(0, 0.86, 0.32);
    rootGroup.add(handle);
  }

  if (type === 'scooter') {
    const wheelGeo = new THREE.CylinderGeometry(0.22, 0.22, 0.14, 12);
    wheelGeo.rotateZ(Math.PI / 2);
    const tireMat = new THREE.MeshStandardMaterial({ color: C.darkMetal, roughness: 0.8 });

    rearWheel = new THREE.Mesh(wheelGeo, tireMat);
    rearWheel.position.set(0, 0.22, -0.45);
    rearWheel.castShadow = true;
    rootGroup.add(rearWheel);

    frontWheel = new THREE.Mesh(wheelGeo, tireMat);
    frontWheel.position.set(0, 0.22, 0.45);
    frontWheel.castShadow = true;
    rootGroup.add(frontWheel);

    const deck = makeBox(0.38, 0.16, 0.95, C.white, true, false);
    deck.position.set(0, 0.32, 0);
    rootGroup.add(deck);

    const frontShield = makeBox(0.36, 0.55, 0.18, 0x0ea5e9, true, false);
    frontShield.position.set(0, 0.58, 0.38);
    frontShield.rotation.x = -0.18;
    rootGroup.add(frontShield);

    const headlight = makeBall(0.08, 8, 8, C.yellow, false, false);
    headlight.position.set(0, 0.72, 0.46);
    rootGroup.add(headlight);

    const deliveryBox = makeBox(0.42, 0.36, 0.38, C.orange, true, false);
    deliveryBox.position.set(0, 0.58, -0.44);
    rootGroup.add(deliveryBox);
  }

  if (type === 'skateboard') {
    const board = makeBox(0.32, 0.06, 0.85, 0x6366f1, true, false);
    board.position.set(0, 0.12, 0);
    rootGroup.add(board);

    [[-0.14, 0.28], [0.14, 0.28], [-0.14, -0.28], [0.14, -0.28]].forEach(([wx, wz]) => {
      const w = makeCyl(0.06, 0.06, 0.05, 8, C.yellow, false, false);
      w.rotation.z = Math.PI / 2;
      w.position.set(wx, 0.06, wz);
      rootGroup.add(w);
    });
  }

  if (type === 'pet') {
    petObj = createPetDog();
    petObj.dogGroup.position.set(0.55, 0, 0.25);
    rootGroup.add(petObj.dogGroup);
  }

  const personGroup = new THREE.Group();
  if (type === 'cyclist') personGroup.position.y = 0.42;
  else if (type === 'scooter') personGroup.position.y = 0.36;
  else if (type === 'skateboard') personGroup.position.y = 0.15;
  else personGroup.position.y = 0;

  const actualShirtColor = type === 'suit' ? 0x1e3a8a : shirtColor;
  const torso = makeBox(0.36, 0.48, 0.22, actualShirtColor, true, false);
  torso.position.y = 0.65;
  personGroup.add(torso);

  if (type === 'suit') {
    const tie = makeBox(0.06, 0.32, 0.04, C.redHelmet, false, false);
    tie.position.set(0, 0.68, 0.12);
    personGroup.add(tie);

    const briefcase = makeBox(0.1, 0.26, 0.34, 0x78350f, true, false);
    briefcase.position.set(0.24, 0.36, 0.05);
    personGroup.add(briefcase);
  }

  const head = makeBall(0.16, 12, 12, 0xfde68a, true, false);
  head.position.y = 1.06;
  personGroup.add(head);

  if (type === 'scooter') {
    const helmetGeo = new THREE.SphereGeometry(0.18, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.6);
    const helmet = new THREE.Mesh(helmetGeo, new THREE.MeshStandardMaterial({ color: C.white, roughness: 0.3 }));
    helmet.position.y = 1.09;
    personGroup.add(helmet);
  } else if (type === 'pet') {
    const hatBrim = makeCyl(0.28, 0.28, 0.03, 12, C.yellow, true, false);
    hatBrim.position.y = 1.18;
    personGroup.add(hatBrim);
    const hatTop = makeCyl(0.14, 0.16, 0.12, 12, C.orange, true, false);
    hatTop.position.y = 1.24;
    personGroup.add(hatTop);
  } else if (type === 'skateboard') {
    [-0.17, 0.17].forEach(hx => {
      const earCup = makeBall(0.06, 8, 8, C.redHelmet, false, false);
      earCup.position.set(hx, 1.06, 0);
      personGroup.add(earCup);
    });
  }

  const legColor = type === 'suit' ? 0x1e293b : 0x1d4ed8;
  const leftLeg = makeCyl(0.06, 0.05, 0.42, 8, legColor, true, false);
  leftLeg.position.set(-0.1, 0.22, 0);
  personGroup.add(leftLeg);

  const rightLeg = makeCyl(0.06, 0.05, 0.42, 8, legColor, true, false);
  rightLeg.position.set(0.1, 0.22, 0);
  personGroup.add(rightLeg);

  rootGroup.add(personGroup);

  return {
    mesh: rootGroup,
    leftLeg,
    rightLeg,
    frontWheel,
    rearWheel,
    petObj,
    type,
    radius: type === 'pet' ? 0.72 : (type === 'scooter' || type === 'cyclist' ? 0.62 : 0.45)
  };
}

// 建立包含多種造型、服裝、載具與寵物的路人陣列，並加上清楚名稱供吃金幣註記
function createTravelers() {
  const routeAcrossAllIslands = [
    new THREE.Vector3(-9, 0.25, -7),
    new THREE.Vector3(-3.5, 0.25, -7),
    new THREE.Vector3(3.5, 0.25, -7),
    new THREE.Vector3(9, 0.25, -7),
    new THREE.Vector3(5.8, 0.25, -1.5),
    new THREE.Vector3(2.6, 0.25, 2.8),
    new THREE.Vector3(0, 0.25, 8),
    new THREE.Vector3(-2.6, 0.25, 2.8),
    new THREE.Vector3(-5.8, 0.25, -1.5)
  ];

  const bikeRouteTop = [
    new THREE.Vector3(-10.5, 0.25, -7),
    new THREE.Vector3(10.5, 0.25, -7)
  ];

  const parkLoopRoute = [
    new THREE.Vector3(-3.8, 0.25, 6.2),
    new THREE.Vector3(3.8, 0.25, 6.2),
    new THREE.Vector3(3.8, 0.25, 9.8),
    new THREE.Vector3(-3.8, 0.25, 9.8)
  ];

  const marketScooterRoute = [
    new THREE.Vector3(8.5, 0.25, -6.5),
    new THREE.Vector3(13.8, 0.25, -3.1),
    new THREE.Vector3(15.2, 0.25, -1.8),
    new THREE.Vector3(19.2, 0.25, 2.2)
  ];

  const skateRouteLeft = [
    new THREE.Vector3(-8.2, 0.25, -5.2),
    new THREE.Vector3(-5.8, 0.25, -1.5),
    new THREE.Vector3(-2.6, 0.25, 2.8),
    new THREE.Vector3(-1.2, 0.25, 7.2)
  ];

  const configs = [
    { name: '單車騎士', type: 'cyclist', color: C.brightOrange, waypoints: bikeRouteTop, speed: 0.055, pingPong: true },
    { name: '外送速克達', type: 'scooter', color: C.yellow, waypoints: marketScooterRoute, speed: 0.062, pingPong: true },
    { name: '溜狗路人', type: 'pet', color: 0xec4899, waypoints: parkLoopRoute, speed: 0.025, pingPong: false },
    { name: '滑板少年', type: 'skateboard', color: 0x06b6d4, waypoints: skateRouteLeft, speed: 0.048, pingPong: true },
    { name: '西裝上班族', type: 'suit', color: 0x1e3a8a, waypoints: routeAcrossAllIslands, speed: 0.032, pingPong: false }
  ];

  walkers = [];
  travelers = [];

  configs.forEach(cfg => {
    const actor = createCustomTraveler(cfg.type, cfg.color);
    actor.mesh.position.copy(cfg.waypoints[0]);
    scene.add(actor.mesh);

    const travelerObj = {
      ...actor,
      name: cfg.name,
      waypoints: cfg.waypoints,
      currentIndex: 0,
      direction: 1,
      speed: cfg.speed,
      pingPong: cfg.pingPong,
      animPhase: Math.random() * Math.PI * 2,
      collideCooldown: 0
    };

    travelers.push(travelerObj);
    if (cfg.type === 'pet' || cfg.type === 'suit') {
      walkers.push(travelerObj);
    }
  });
}

// 建立低多邊形螺旋槳飛機（機翼與尾翼使用 C.orange）
function createAirplane() {
  airplaneGroup = new THREE.Group();

  const fuselageGeo = new THREE.CylinderGeometry(0.38, 0.22, 2.6, 10);
  fuselageGeo.rotateX(Math.PI / 2);
  const fuselageMat = new THREE.MeshStandardMaterial({ color: C.white, roughness: 0.4 });
  const fuselage = new THREE.Mesh(fuselageGeo, fuselageMat);
  fuselage.castShadow = true;
  airplaneGroup.add(fuselage);

  const noseGeo = new THREE.CylinderGeometry(0.14, 0.38, 0.45, 10);
  noseGeo.rotateX(Math.PI / 2);
  const noseMat = new THREE.MeshStandardMaterial({ color: C.orange, roughness: 0.4 });
  const nose = new THREE.Mesh(noseGeo, noseMat);
  nose.position.z = 1.52;
  nose.castShadow = true;
  airplaneGroup.add(nose);

  const cockpit = makeBall(0.32, 10, 8, 0x0284c7, true, false);
  cockpit.position.set(0, 0.32, 0.25);
  cockpit.scale.set(0.85, 0.8, 1.4);
  airplaneGroup.add(cockpit);

  const mainWing = makeBox(3.8, 0.1, 0.75, C.orange, true, false);
  mainWing.position.set(0, 0.05, 0.35);
  airplaneGroup.add(mainWing);

  const tailWing = makeBox(1.3, 0.08, 0.42, C.orange, true, false);
  tailWing.position.set(0, 0.08, -1.15);
  airplaneGroup.add(tailWing);

  const fin = makeBox(0.08, 0.65, 0.48, C.orange, true, false);
  fin.position.set(0, 0.38, -1.12);
  airplaneGroup.add(fin);

  airplanePropeller = makeBox(1.25, 0.14, 0.05, C.darkMetal, false, false);
  airplanePropeller.position.set(0, 0, 1.78);
  airplaneGroup.add(airplanePropeller);

  airplaneGroup.position.set(14, 14.5, 0);
  scene.add(airplaneGroup);
}

// 記錄吃金幣事件，明確註記是哪一個角色吃掉了哪一顆金幣
function recordCoinCollected(coinGroup, eaterName, methodText) {
  if (!coinGroup || coinGroup.userData.collected) return;
  coinGroup.userData.collected = true;
  coinGroup.visible = false;
  score += 10;

  const coinName = coinGroup.userData.label || '金幣';
  const note = `【${eaterName}】${methodText}吃了「${coinName}」(+10分)`;
  lastCoinNote = note;
  coinNotesLog.unshift(note);
  if (coinNotesLog.length > 3) coinNotesLog.pop();
}

// 更新可操控玩家移動、跳躍與吃金幣
function updatePlayerMovement() {
  if (!player) return;

  // 讀取鍵盤 WASD 或方向鍵輸入
  let moveX = 0;
  let moveZ = 0;
  if (keyIsDown(87) || keyIsDown(UP_ARROW)) moveZ -= 1;    // W 或 上方向鍵：往前（-Z）
  if (keyIsDown(83) || keyIsDown(DOWN_ARROW)) moveZ += 1;  // S 或 下方向鍵：往後（+Z）
  if (keyIsDown(65) || keyIsDown(LEFT_ARROW)) moveX -= 1;  // A 或 左方向鍵：往左（-X）
  if (keyIsDown(68) || keyIsDown(RIGHT_ARROW)) moveX += 1; // D 或 右方向鍵：往右（+X）

  // 空白鍵 Space 觸發跳躍
  if (keyIsDown(32) && !playerJumping) {
    playerVy = 0.14;
    playerJumping = true;
  }

  // 套用跳躍垂直重力
  if (playerJumping || player.mesh.position.y > 0.25) {
    player.mesh.position.y += playerVy;
    playerVy -= 0.008;
    if (player.mesh.position.y <= 0.25) {
      player.mesh.position.y = 0.25;
      playerVy = 0;
      playerJumping = false;
    }
  }

  // 計算水平移動向量並套用速度（按 Shift 加速）
  const len = Math.hypot(moveX, moveZ);
  if (len > 0) {
    const speed = keyIsDown(SHIFT) ? 0.14 : 0.085;
    const nx = moveX / len;
    const nz = moveZ / len;
    player.mesh.position.x += nx * speed;
    player.mesh.position.z += nz * speed;
    player.mesh.rotation.y = Math.atan2(nx, nz);

    // 雙腿步行擺動動畫
    player.walkPhase += 0.22;
    player.leftLeg.rotation.x = Math.sin(player.walkPhase) * 0.65;
    player.rightLeg.rotation.x = -Math.sin(player.walkPhase) * 0.65;
  } else {
    player.leftLeg.rotation.x = 0;
    player.rightLeg.rotation.x = 0;
  }

  // 讓玩家頭頂指示球上下輕微浮動，更清楚標記是「玩家」
  if (player.markerBall) {
    player.markerBall.position.y = 0.25 + 1.55 + Math.sin(performance.now() * 0.006) * 0.08;
  }

  // 玩家與靜態障礙物（含湖泊）碰撞排除
  obstacles.forEach(obs => {
    const dx = player.mesh.position.x - obs.x;
    const dz = player.mesh.position.z - obs.z;
    const dist = Math.hypot(dx, dz);
    const minDist = player.radius + obs.radius;
    if (dist < minDist && dist > 0.0001) {
      const overlap = minDist - dist;
      player.mesh.position.x += (dx / dist) * overlap;
      player.mesh.position.z += (dz / dist) * overlap;
    }
  });

  // 嚴格禁止玩家走在水上（超出平台與橋樑範圍即拉回安全陸地/橋面）
  clampToWalkableLand(player.mesh.position);

  // 檢查玩家是否走到金幣旁並吃掉金幣，註記是「玩家」吃的
  coins.forEach(c => {
    if (!c.userData.collected) {
      const d = Math.hypot(player.mesh.position.x - c.position.x, player.mesh.position.z - c.position.z);
      if (d < 1.2) {
        recordCoinCollected(c, '玩家', '走近');
      }
    }
  });
}

// 延伸挑戰 1：切換晚上模式（按 N 鍵把天空變暗、lampHeads 路燈與台北 101 發光）
function toggleNightMode() {
  isNightMode = !isNightMode;
  const skyColor = isNightMode ? C.nightSky : C.daySky;
  if (scene) {
    scene.background = new THREE.Color(skyColor);
    scene.fog = new THREE.FogExp2(skyColor, isNightMode ? 0.014 : 0.01);
  }

  if (hemiLight) hemiLight.intensity = isNightMode ? 0.25 : 0.65;
  if (dirLight) dirLight.intensity = isNightMode ? 0.2 : 0.85;

  lampHeads.forEach(mat => {
    mat.emissiveIntensity = isNightMode ? 2.0 : 0.15;
  });
}

// 延伸挑戰 3：切換校園主題（按 T 鍵把平台名稱改為系館、圖書館、操場、學生活動中心）
function toggleCampusTheme() {
  isCampusTheme = !isCampusTheme;
}

// 處理畫面點擊：收集旋轉金幣加分並註記為「滑鼠點擊收集」，或點擊集章點完成集章
function handleSceneClick(clientX, clientY) {
  if (!sceneReady || !camera || !scene) return;
  pointerNDC.x = (clientX / window.innerWidth) * 2 - 1;
  pointerNDC.y = -(clientY / window.innerHeight) * 2 + 1;

  raycaster.setFromCamera(pointerNDC, camera);
  const targets = [
    ...coins.filter(c => !c.userData.collected).flatMap(c => c.children),
    ...platforms.map(p => p.stampOrb).filter(Boolean)
  ];

  const hits = raycaster.intersectObjects(targets, false);
  if (hits.length === 0) return;

  const hitObj = hits[0].object;
  if (hitObj.userData && hitObj.userData.coinGroup) {
    const coinGroup = hitObj.userData.coinGroup;
    recordCoinCollected(coinGroup, '玩家(點擊)', '點擊');
  }
  if (hitObj.userData && hitObj.userData.stampPlatformName) {
    const pName = hitObj.userData.stampPlatformName;
    stampedPlatforms.add(pName);
    hitObj.material.color.setHex(C.yellow);
  }
}

// 碰撞處理函式：偵測路人與靜態障礙物、水域、以及路人/玩家之間的碰撞並推開避讓
function resolveCollisions() {
  // 1. 路人與靜態障礙物（樹木、長椅、路燈、垃圾桶、台北 101、湖泊）碰撞排除
  travelers.forEach(t => {
    obstacles.forEach(obs => {
      const dx = t.mesh.position.x - obs.x;
      const dz = t.mesh.position.z - obs.z;
      const dist = Math.hypot(dx, dz);
      const minDist = t.radius + obs.radius;

      if (dist < minDist && dist > 0.0001) {
        const overlap = minDist - dist;
        const nx = dx / dist;
        const nz = dz / dist;
        t.mesh.position.x += nx * overlap;
        t.mesh.position.z += nz * overlap;
        t.mesh.position.x += -nz * 0.03;
        t.mesh.position.z += nx * 0.03;
      }
    });

    // 嚴格禁止路人走在水上（超出平台與橋樑範圍即拉回安全陸地/橋面）
    clampToWalkableLand(t.mesh.position);
  });

  // 2. 路人與路人之間的動態會車碰撞偵測與側向避讓
  for (let i = 0; i < travelers.length; i++) {
    for (let j = i + 1; j < travelers.length; j++) {
      const a = travelers[i];
      const b = travelers[j];
      const dx = a.mesh.position.x - b.mesh.position.x;
      const dz = a.mesh.position.z - b.mesh.position.z;
      const dist = Math.hypot(dx, dz);
      const minDist = a.radius + b.radius;

      if (dist < minDist && dist > 0.0001) {
        const overlap = (minDist - dist) * 0.5;
        const nx = dx / dist;
        const nz = dz / dist;

        a.mesh.position.x += nx * overlap - nz * 0.04;
        a.mesh.position.z += nz * overlap + nx * 0.04;
        b.mesh.position.x -= nx * overlap - nz * 0.04;
        b.mesh.position.z -= nz * overlap + nx * 0.04;

        // 避讓後仍確保不踩入水中
        clampToWalkableLand(a.mesh.position);
        clampToWalkableLand(b.mesh.position);

        if (a.collideCooldown <= 0 && b.collideCooldown <= 0) {
          collisionCount++;
          a.collideCooldown = 45;
          b.collideCooldown = 45;
        }
      }
    }
  }

  // 3. 玩家與各路人之間的碰撞推開
  if (player) {
    travelers.forEach(t => {
      const dx = player.mesh.position.x - t.mesh.position.x;
      const dz = player.mesh.position.z - t.mesh.position.z;
      const dist = Math.hypot(dx, dz);
      const minDist = player.radius + t.radius;
      if (dist < minDist && dist > 0.0001) {
        const overlap = (minDist - dist) * 0.5;
        const nx = dx / dist;
        const nz = dz / dist;
        player.mesh.position.x += nx * overlap;
        player.mesh.position.z += nz * overlap;
        t.mesh.position.x -= nx * overlap;
        t.mesh.position.z -= nz * overlap;
        clampToWalkableLand(player.mesh.position);
        clampToWalkableLand(t.mesh.position);
      }
    });
  }
}

// 檢查移動中的路人是否靠近金幣或集章點，自動收集與集章並註記是哪位路人吃的
function checkTravelerInteractions() {
  travelers.forEach(t => {
    if (t.collideCooldown > 0) t.collideCooldown--;

    coins.forEach(c => {
      if (!c.userData.collected) {
        const d = Math.hypot(t.mesh.position.x - c.position.x, t.mesh.position.z - c.position.z);
        if (d < 1.15) {
          recordCoinCollected(c, `路人(${t.name})`, '經過');
        }
      }
    });

    platforms.forEach(p => {
      if (p.stampOrb) {
        const d = Math.hypot(t.mesh.position.x - p.x, t.mesh.position.z - p.z);
        if (d < 2.3 && !stampedPlatforms.has(p.name)) {
          stampedPlatforms.add(p.name);
          p.stampOrb.material.color.setHex(C.yellow);
        }
      }
    });
  });
}

// 每幀更新水面、金幣旋轉、飛機飛行、玩家與路人移動、碰撞偵測與畫面渲染
function updateThreeScene() {
  if (!sceneReady || !renderer || !scene || !camera) return;

  if (waterMesh) {
    waterMesh.position.y = -0.6 + Math.sin(performance.now() * 0.002) * 0.03;
  }

  coins.forEach((c, idx) => {
    if (!c.userData.collected) {
      c.rotation.y += 0.04;
      c.position.y = 0.25 + 0.85 + Math.sin(performance.now() * 0.004 + idx) * 0.12;
    }
  });

  if (airplaneGroup) {
    flightAngle += 0.012;
    const nextX = Math.cos(flightAngle) * 16.5;
    const nextZ = Math.sin(flightAngle) * 14.0;
    const nextY = 14.5 + Math.sin(flightAngle * 2) * 0.75;

    const lookX = Math.cos(flightAngle + 0.05) * 16.5;
    const lookZ = Math.sin(flightAngle + 0.05) * 14.0;
    const lookY = 14.5 + Math.sin((flightAngle + 0.05) * 2) * 0.75;

    airplaneGroup.position.set(nextX, nextY, nextZ);
    airplaneGroup.lookAt(lookX, lookY, lookZ);
    airplaneGroup.rotateZ(-0.28);

    if (airplanePropeller) {
      airplanePropeller.rotation.z += 0.45;
    }
  }

  // 更新可操控玩家移動與吃金幣
  updatePlayerMovement();

  // 更新每一位路人與載具角色的位置與動作
  travelers.forEach(t => {
    let nextIndex = t.currentIndex + t.direction;
    if (t.pingPong) {
      if (nextIndex >= t.waypoints.length || nextIndex < 0) {
        t.direction *= -1;
        nextIndex = t.currentIndex + t.direction;
      }
    } else {
      nextIndex = nextIndex % t.waypoints.length;
    }

    const target = t.waypoints[nextIndex];
    const dirVec = new THREE.Vector3().subVectors(target, t.mesh.position);
    const dist = dirVec.length();

    if (dist < t.speed * 1.8) {
      t.currentIndex = nextIndex;
    } else {
      dirVec.normalize();
      t.mesh.position.addScaledVector(dirVec, t.speed);
      const targetAngle = Math.atan2(dirVec.x, dirVec.z);
      t.mesh.rotation.y = targetAngle;
    }

    t.animPhase += (t.type === 'cyclist' || t.type === 'scooter') ? 0.25 : 0.16;
    if (t.type === 'cyclist') {
      t.leftLeg.rotation.x = Math.sin(t.animPhase) * 0.5;
      t.rightLeg.rotation.x = -Math.sin(t.animPhase) * 0.5;
      if (t.frontWheel) t.frontWheel.rotation.x += 0.2;
      if (t.rearWheel) t.rearWheel.rotation.x += 0.2;
    } else if (t.type === 'scooter') {
      if (t.frontWheel) t.frontWheel.rotation.x += 0.28;
      if (t.rearWheel) t.rearWheel.rotation.x += 0.28;
    } else if (t.type === 'skateboard') {
      t.leftLeg.rotation.x = -0.15;
      t.rightLeg.rotation.x = 0.2;
    } else {
      t.leftLeg.rotation.x = Math.sin(t.animPhase) * 0.6;
      t.rightLeg.rotation.x = -Math.sin(t.animPhase) * 0.6;
      if (t.petObj) {
        t.petObj.tail.rotation.z = Math.sin(t.animPhase * 2.2) * 0.45;
        t.petObj.legs.forEach((leg, idx) => {
          leg.rotation.x = Math.sin(t.animPhase * 1.6 + (idx % 2 === 0 ? 0 : Math.PI)) * 0.55;
        });
      }
    }
  });

  // 執行碰撞偵測、水域邊界限制與避讓推開
  resolveCollisions();

  // 檢查路人是否靠近金幣或集章點
  checkTravelerInteractions();

  // 渲染 3D 場景
  renderer.render(scene, camera);
}

// 當視窗大小改變時同步更新攝影機與渲染器
function resizeThreeScene() {
  if (!camera || !renderer) return;
  const w = Math.max(1, window.innerWidth);
  const h = Math.max(1, window.innerHeight);
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
  renderer.setSize(w, h);
}