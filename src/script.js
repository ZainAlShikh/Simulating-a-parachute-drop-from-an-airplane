import * as THREE from 'three'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import GUI from 'lil-gui'


const scene = new THREE.Scene()
const canvas = document.querySelector('canvas.webgl')

const sizes = {
  width: window.innerWidth,
  height: window.innerHeight
}

const camera = new THREE.PerspectiveCamera(75, sizes.width / sizes.height, 0.1, 20000)
camera.position.set(0, 1800, 5400)
scene.add(camera)

const renderer = new THREE.WebGLRenderer({ canvas, antialias: true })
renderer.setSize(sizes.width, sizes.height)
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
renderer.setClearColor(0xeeeeee)
renderer.shadowMap.enabled = true
renderer.shadowMap.type = THREE.VSMShadowMap


const light = new THREE.AmbientLight(0xffffff, 0.4)
scene.add(light)

const directionalLight = new THREE.DirectionalLight(0xffffff, 1)
directionalLight.position.set(5000, 10000, 5000)
directionalLight.castShadow = true
directionalLight.shadow.mapSize.set(4096, 4096)

directionalLight.shadow.camera.left = -10000
directionalLight.shadow.camera.right = 10000
directionalLight.shadow.camera.top = 10000
directionalLight.shadow.camera.bottom = -10000
directionalLight.shadow.camera.near = 0.5
directionalLight.shadow.camera.far = 20000
scene.add(directionalLight)


const gltfLoader = new GLTFLoader()


gltfLoader.load('./Models/model1/scene.gltf', (gltf) => {
  const environment = gltf.scene
  environment.scale.set(150, 150, 150)
  environment.traverse(child => {
    if (child.isMesh) {
      child.castShadow = true
      child.receiveShadow = true
      child.material.side = THREE.DoubleSide
      if (child.geometry) child.geometry.computeVertexNormals()
    }
  })
  scene.add(environment)
})


let helicopter = null
let rotors = []
gltfLoader.load('./Models/model2/Helocoptir.gltf', (gltf) => {
  helicopter = gltf.scene
  helicopter.position.set(0, 1500, 0)
  helicopter.scale.set(2.1, 2.1, 2.1)
  helicopter.traverse(child => {
    if (child.isMesh) {
      child.castShadow = true
      child.receiveShadow = true
    }
    if (child.name.toLowerCase().includes('rotor')) rotors.push(child)
  })
  scene.add(helicopter)
})


let parachutist = null
let parachute = null

gltfLoader.load('./Models/model3/parachutist.gltf', (gltf) => {
  parachutist = gltf.scene
  parachutist.scale.set(0.009, 0.0079, 0.009)
  parachutist.position.set(1, 0.2, 0)

  if (parachute) {
    parachute.position.set(0, 160, 2)
    parachutist.add(parachute)
  }

  if (helicopter) helicopter.add(parachutist)
  else {
    const interval = setInterval(() => {
      if (helicopter) {
        helicopter.add(parachutist)
        clearInterval(interval)
      }
    }, 100)
  }
})

gltfLoader.load('./Models/model4/parachute.gltf', (gltf) => {
  parachute = gltf.scene
  parachute.scale.set(80, 80, 80)
  parachute.visible = false
  if (parachutist) {
    parachute.position.set(0, 160, -1)
    parachutist.add(parachute)
  }
})

// Audio 
const listener = new THREE.AudioListener()
camera.add(listener)

const audioLoader = new THREE.AudioLoader()

const helicopterSound = new THREE.Audio(listener)
audioLoader.load('Sound/helicopter-sound-effect-241421.mp3', (buffer) => {
  helicopterSound.setBuffer(buffer)
  helicopterSound.setLoop(true)
  helicopterSound.setVolume(0.4)
})

const windSound = new THREE.Audio(listener)
audioLoader.load('Sound/wind-sound-301491.mp3', (buffer) => {
  windSound.setBuffer(buffer)
  windSound.setLoop(true)
  windSound.setVolume(0.3)
})

const parachuteSound = new THREE.Audio(listener)
audioLoader.load('Sound/138976__huggy13ear__parachute-2.wav', (buffer) => {
  parachuteSound.setBuffer(buffer)
  parachuteSound.setLoop(false)
  parachuteSound.setVolume(1)
})

const jumpSound = new THREE.Audio(listener)
audioLoader.load('Sound/9999.wav', (buffer) => {
  jumpSound.setBuffer(buffer)
  jumpSound.setLoop(false)
  jumpSound.setVolume(1)
}, undefined, (err) => {
  console.error('فشل تحميل صوت الهبوط:', err)
})

const LoadedSound = new THREE.Audio(listener)
audioLoader.load('Sound/paracaidas-101520.mp3', (buffer) => {
  LoadedSound.setBuffer(buffer)
  LoadedSound.setLoop(false)
  LoadedSound.setVolume(1)
}, undefined, (err) => {
  console.error('فشل تحميل صوت الهبوط:', err)
})


const moveSpeed = 0.2
const rotateSpeed = 0.02
const keysPressed = {}

window.addEventListener('keydown', (e) => {
  const key = e.key.toLowerCase()
  keysPressed[key] = true
  if (key === '1') cameraMode = 'firstPerson'
  if (key === '2') cameraMode = 'follow'
  if (key === 'f') {
    startFall = true
    if (!windSound.isPlaying) windSound.play()
    jumpSound.play()
    if (helicopterSound.isPlaying) {
      let fadeInterval = setInterval(() => {
        const currentVolume = helicopterSound.getVolume()
        if (currentVolume > 0.01) helicopterSound.setVolume(currentVolume - 0.01)
        else { helicopterSound.stop(); clearInterval(fadeInterval) }
      }, 100)
    }
  }
  if (key === 'p') {
    parachuteBroken = physicsParams.mass > physicsParams.maxLoad
    if (!parachuteBroken && parachute) {
      deployParachute = true
      parachute.visible = true
      parachuteSound.play()
    }
  }
})

window.addEventListener('keyup', (e) => {
  keysPressed[e.key.toLowerCase()] = false
})

const btnUp = document.getElementById('btnUp')
const btnDown = document.getElementById('btnDown')
if (btnUp && btnDown) {
  btnUp.addEventListener('mousedown', () => keysPressed['u'] = true)
  btnUp.addEventListener('mouseup', () => keysPressed['u'] = false)
  btnDown.addEventListener('mousedown', () => keysPressed['j'] = true)
  btnDown.addEventListener('mouseup', () => keysPressed['j'] = false)
}

let cameraMode = 'follow'
const followCamera = new THREE.Object3D()
scene.add(followCamera)

//  Physics 
let velocity = new THREE.Vector3(0, 0, 0)     //السرعة الحالية للمظلي
let acceleration = new THREE.Vector3(0, 0, 0)     //التسارع الحالي للمظلي 
let isLanded = false                  // هل المظلي قام بالهبوط ؟
let startFall = false             // بدء السقوط
let deployParachute = false         // فتح المظلة 
let parachuteBroken = false           // هل المظلة انفجرت او تلفت ؟
let parachuteDetached = false;            //     نزول المظلة للأرض لحظة الوصول للأرض 

let Ep_initial = 0               // الطاقة الأبتدائية

const physicsParams = {
  area: 25,
  cd: 2,
  g: 9.81,
  windSpeed: 5,
  windAngle: 70,
  mass: 100,
  maxLoad: 150,
  groundY: -721,
  rho: 1.2
}

//              حالات المظلي لحظة الوصول للأرض................
const outcomeParams = {
  
  safeThreshold: 3,      
  minorInjury: 8,       
  injuredLow: 15,        
  injuredHigh: 20        
}


//  GUI 
const guiLeft = new GUI({ width: 300 })
guiLeft.domElement.style.position = 'fixed'
guiLeft.domElement.style.left = '3px'
guiLeft.domElement.style.top = '3px'
guiLeft.domElement.style.zIndex = '999'

const stats = {
  السرعة: 0,
  التسارع: 0,
  "المسافة المقطوعة": 0,
}

const statsFolder = guiLeft.addFolder('معلومات المحاكاة :')
statsFolder.add(stats, 'السرعة').listen()
statsFolder.add(stats, 'التسارع').listen()
statsFolder.add(stats, 'المسافة المقطوعة').listen()
statsFolder.open()


const guiRight = new GUI({ width: 310 })
guiRight.domElement.style.position = 'fixed'
guiRight.domElement.style.right = '3px'
guiRight.domElement.style.top = '3px'
guiRight.domElement.style.zIndex = '999'

const physicsFolder = guiRight.addFolder(' الخصائص الفيزيائية')
physicsFolder.add(physicsParams, 'area', 0, 50, 1).name('A :مساحة المظلة')
physicsFolder.add(physicsParams, 'cd', 0.1, 5, 0.1).name(' cd :  معامل السحب')
physicsFolder.add(physicsParams, 'rho', 1, 10, 0.1).name('ρ : كثافة الهواء ')
physicsFolder.add(physicsParams, 'g', 0, 20, 0.01).name('g : الجاذبية')
physicsFolder.add(physicsParams, 'windSpeed', 0, 40, 0.1).name('WS : سرعة الرياح')
physicsFolder.add(physicsParams, 'windAngle', 0, 360, 1).name('WA : زاوية الرياح')
physicsFolder.add(physicsParams, 'maxLoad', 50, 200, 1).name(' Ml: أقصى تحميل')
physicsFolder.open()


const massController = physicsFolder.add(physicsParams, 'mass', 10, 200, 1).name('الكتلة')



let tiltAngle = 0
let targetTilt = 0
let tiltSpeed = 1

let rollAngle = 0
let targetRoll = 0
let rollSpeed = 5

function animate() {
  requestAnimationFrame(animate)

  //  Camera 
  const moveVector = new THREE.Vector3()
  const cameraDirection = new THREE.Vector3()
  camera.getWorldDirection(cameraDirection)
  camera.fov = 75
  camera.updateProjectionMatrix()

  if (keysPressed['w']) moveVector.add(cameraDirection.clone().multiplyScalar(moveSpeed))
  if (keysPressed['s']) moveVector.add(cameraDirection.clone().multiplyScalar(-moveSpeed))
  if (keysPressed['a'] || keysPressed['d']) {
    const sideVector = new THREE.Vector3().crossVectors(cameraDirection, camera.up).normalize()
    if (keysPressed['a']) moveVector.add(sideVector.clone().multiplyScalar(-moveSpeed))
    if (keysPressed['d']) moveVector.add(sideVector.clone().multiplyScalar(moveSpeed))
  }
  if (keysPressed['u']) moveVector.y += moveSpeed
  if (keysPressed['j']) moveVector.y -= moveSpeed
  camera.position.add(moveVector)

  if (cameraMode !== 'firstPerson') {
    const pivot = new THREE.Vector3(0, 0, 0)
    const offset = camera.position.clone().sub(pivot)
    if (keysPressed['arrowleft'] || keysPressed['arrowright']) {
      const angle = keysPressed['arrowleft'] ? rotateSpeed : -rotateSpeed
      const q = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), angle)
      offset.applyQuaternion(q)
    }
    if (keysPressed['arrowup'] || keysPressed['arrowdown']) {
      const axis = new THREE.Vector3().crossVectors(offset, camera.up).normalize()
      const angle = keysPressed['arrowup'] ? rotateSpeed : -rotateSpeed
      const q = new THREE.Quaternion().setFromAxisAngle(axis, angle)
      offset.applyQuaternion(q)
    }
    camera.position.copy(pivot).add(offset)
    camera.lookAt(pivot)
  }

  if (parachutist) {
    const worldPos = new THREE.Vector3()
    parachutist.getWorldPosition(worldPos)

    if (cameraMode === 'firstPerson') {
      const targetPos = new THREE.Vector3(worldPos.x, worldPos.y + 7, worldPos.z - 9)
      camera.position.lerp(targetPos, 0.1)
      const lookTarget = new THREE.Vector3(worldPos.x, worldPos.y + 4, worldPos.z)
      camera.lookAt(lookTarget)
    }

    if (cameraMode === 'follow') {
      const followPos = new THREE.Vector3(worldPos.x, worldPos.y + 10, worldPos.z + 11)
      followCamera.position.lerp(followPos, 0.1)
      camera.position.copy(followCamera.position)
      camera.lookAt(worldPos)
    }
  }

  //  Physics  Siml
  if (startFall && parachutist && !isLanded) {
    // حساب الطاقة الكامنة 
    if (Ep_initial === 0) Ep_initial = physicsParams.mass * physicsParams.g * parachutist.position.y

    // القوى المؤثرة 
    const dt = 0.016
    const rho = physicsParams.rho
    let netForce = new THREE.Vector3()       // محصلة القوى 

    if (!deployParachute) {                 //قبل فتح المظلة 

      const area = 1.5, cd = 0.6
      //           متجه الرياح  و اتجاهها  
      const windRad = physicsParams.windAngle * Math.PI / 180
      const windVector = new THREE.Vector3(physicsParams.windSpeed * Math.cos(windRad), 0, physicsParams.windSpeed * Math.sin(windRad))
      //                         الفرق بين سرعة المظلي و سرعة الرياح
      const relativeVelocity = velocity.clone().sub(windVector)
      const vMag = relativeVelocity.length()       //      مقدار السرعة النسبية   
      const dragMag = 0.5 * rho * vMag ** 2 * cd * area       //                مقدار قوة السحب 
      const dragForce = relativeVelocity.clone().normalize().multiplyScalar(-dragMag)       //         قوة السحب (الهوائي)
      const gravity = new THREE.Vector3(0, -physicsParams.mass * physicsParams.g, 0)
      netForce.copy(gravity).add(dragForce)
    } else {//                                        بعد فتح المظلة 
      //نحسب قوة السحب على الاتجاه Y 
      const area = physicsParams.area, cd = physicsParams.cd
      const vY = velocity.y
      const dragY = 0.5 * rho * vY ** 2 * cd * area * (vY < 0 ? 1 : -1)
      const dragVertical = new THREE.Vector3(0, dragY, 0)
      //       قوة السحب الجانبي بسبب الرياح 
      const windRad = physicsParams.windAngle * Math.PI / 180
      const windVector = new THREE.Vector3(physicsParams.windSpeed * Math.cos(windRad), 0, physicsParams.windSpeed * Math.sin(windRad))
      const lateralVelocity = new THREE.Vector3(velocity.x, 0, velocity.z)
      const relativeLateral = lateralVelocity.clone().sub(windVector)
      const vLateral = relativeLateral.length()
      //             اذا كان هناك حركة جانبية 
      let dragLateral = new THREE.Vector3()
      if (vLateral > 0) {
        const dragMag = 0.5 * rho * vLateral ** 2 * cd * area
        dragLateral.copy(relativeLateral.normalize().multiplyScalar(-dragMag))
      }

      if (startFall && massController.disable) massController.disable()

      const gravity = new THREE.Vector3(0, -physicsParams.mass * physicsParams.g, 0)

      //         قوة التحكم بالمظلة يمين يسار .....
      const controlForce = new THREE.Vector3()
      const forward = new THREE.Vector3(0, 0, -1).applyEuler(parachutist.rotation)
      const right = new THREE.Vector3(1, 0, 0).applyEuler(parachutist.rotation)
      const controlStrength = 200
      if (keysPressed['arrowdown']) controlForce.add(forward.clone().multiplyScalar(controlStrength))
      if (keysPressed['arrowup']) controlForce.add(forward.clone().multiplyScalar(-controlStrength))
      if (keysPressed['arrowright']) controlForce.add(right.clone().multiplyScalar(-controlStrength))
      if (keysPressed['arrowleft']) controlForce.add(right.clone().multiplyScalar(controlStrength))

      netForce.copy(gravity).add(dragVertical).add(dragLateral).add(controlForce)
    }

    acceleration.copy(netForce.divideScalar(physicsParams.mass))
    velocity.add(acceleration.clone().multiplyScalar(dt))
    parachutist.position.add(velocity.clone().multiplyScalar(dt))


    if (!deployParachute) targetTilt = Math.PI / 2
    else targetTilt = 0
    tiltAngle += (targetTilt - tiltAngle) * dt * tiltSpeed

    if (keysPressed['arrowleft']) targetRoll = -0.12
    else if (keysPressed['arrowright']) targetRoll = +0.12
    else targetRoll = 0
    rollAngle += (targetRoll - rollAngle) * dt * rollSpeed

    let yaw = 0, pitch = 0
    if (keysPressed['arrowup']) pitch += 0.081
    if (keysPressed['arrowdown']) pitch -= 0.091
    if (keysPressed['arrowleft']) yaw += 0.001
    if (keysPressed['arrowright']) yaw -= 0.001

    parachutist.rotation.set(tiltAngle + pitch, yaw, rollAngle)


    stats.السرعة = velocity.length().toFixed(2)
    stats.التسارع = acceleration.length().toFixed(2)
    stats["المسافة المقطوعة"] = (Ep_initial / physicsParams.g / physicsParams.mass - parachutist.position.y).toFixed(0)


    if (parachutist.position.y + velocity.y * dt <= physicsParams.groundY) {

      const vImpactVertical = Math.abs(velocity.y)
      const vImpactHorizontal = Math.sqrt(velocity.x * velocity.x + velocity.z * velocity.z)
      const vImpactTotal = velocity.length()

      stats['سرعة الاصطدام (رأسي)'] = vImpactVertical.toFixed(2)
      stats['سرعة الاصطدام (أفقي)'] = vImpactHorizontal.toFixed(2)
      stats['سرعة الاصطدام (كلية)'] = vImpactTotal.toFixed(2)

      parachutist.position.y = physicsParams.groundY

      if (!isLanded) {
        isLanded = true
        startFall = false

        if (LoadedSound.isPlaying) LoadedSound.stop()
        LoadedSound.play()
        if (windSound.isPlaying) windSound.stop()
        if (helicopterSound.isPlaying) helicopterSound.stop()


        const modal = document.getElementById('resultModal')
        const title = document.getElementById('resultTitle')
        const desc = document.getElementById('resultDesc')

        if (physicsParams.mass <= 0 || physicsParams.cd <= 0 || !isFinite(vImpactTotal)) {
          title.textContent = ' المظلي مات'
          desc.textContent = 'بسبب إدخال معلومات فيزيائية غير صالحة !!!.'

        } else if (!deployParachute || parachuteBroken) {
          title.textContent = ' المظلي مات'
          desc.textContent = 'بسبب عدم فتح المظلة أو انفجارها أثناء السقوط.'

        } else if (vImpactVertical > outcomeParams.injuredHigh ||
          vImpactHorizontal > outcomeParams.injuredHigh ||
          vImpactTotal > outcomeParams.injuredHigh) {
          title.textContent = ' المظلي مات'
          desc.textContent = `سرعة اصطدام عالية جداً  `

        } else if (vImpactVertical > outcomeParams.injuredLow ||
          vImpactHorizontal > outcomeParams.injuredLow ||
          vImpactTotal > outcomeParams.injuredLow) {
          title.textContent = ' المظلي مصاب بجروح خطيرة'
          desc.textContent = `سرعة اصطدام عالية جداً  `

        } else if (vImpactVertical > outcomeParams.minorInjury ||
          vImpactHorizontal > outcomeParams.minorInjury ||
          vImpactTotal > outcomeParams.minorInjury) {
          title.textContent = ' المظلي مصاب بجروح طفيفة'
          desc.textContent = `سرعة اصطدام  متوسطة   `

        } else {
          title.textContent = ' المظلي هبط بسلام'
          desc.textContent = `هبوط سليم.`
        }



        if (parachute && parachute.visible && !parachuteDetached) {
          parachuteDetached = true;

          const chuteWorldPos = new THREE.Vector3();
          parachute.getWorldPosition(chuteWorldPos);

          scene.add(parachute);
          parachute.position.copy(chuteWorldPos);

          const chuteFall = setInterval(() => {
            if (parachute.position.y > physicsParams.groundY + 5) {
              parachute.position.y -= 5;
              parachute.rotation.x += 0.02;
              parachute.rotation.z += 0.01;
            } else {
              parachute.position.y = physicsParams.groundY + 1;
              clearInterval(chuteFall);
            }
          }, 30);
        }

        if (modal) modal.style.display = 'flex'


        if (massController.enable) massController.enable()
      }
    }
  }


  rotors.forEach(rotor => rotor.rotation.y += 0.3)

  renderer.render(scene, camera)
}
animate()


const startButton = document.getElementById('startSim')
if (startButton) {
  startButton.addEventListener('click', () => {
    if (THREE.AudioContext.getContext().state === 'suspended') {
      THREE.AudioContext.getContext().resume()
    }
    if (!helicopterSound.isPlaying) helicopterSound.play()
    if (!windSound.isPlaying) windSound.play()
    startButton.style.display = 'none'
  })
}

const mainMenu = document.getElementById('mainMenu')
const startSimBtn = document.getElementById('startSimulation')
const exitBtn = document.getElementById('exitApp')

if (startSimBtn) {
  startSimBtn.addEventListener('click', () => {
    if (mainMenu) mainMenu.style.display = 'none'
    if (startButton) startButton.click()
  })
}

if (exitBtn) {
  exitBtn.addEventListener('click', () => {
    if (confirm('هل أنت متأكد أنك تريد الخروج؟')) {
      window.close()
    }
  })
}

window.addEventListener('resize', () => {
  sizes.width = window.innerWidth
  sizes.height = window.innerHeight
  camera.aspect = sizes.width / sizes.height
  camera.updateProjectionMatrix()
  renderer.setSize(sizes.width, sizes.height)
})
