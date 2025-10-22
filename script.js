// Variables globales
let currentSection = "home"
let scene, camera, renderer, cushion
let currentColor = "#F5E6D3"
let currentTexture = "liso"
let currentPattern = "solido"
let autoRotate = true
let firstFrameRendered = false
const THREE = window.THREE

let currentFabricState = { type: "color", hex: currentColor }
const textureCache = new Map()
let sharedTextureLoader = null

if (THREE && THREE.ColorManagement && typeof THREE.ColorManagement.enabled !== "undefined") {
  THREE.ColorManagement.enabled = true
}

function getSelectedRoughness() {
  switch (currentTexture) {
    case "rugoso":
      return 0.82
    case "tejido":
      return 0.68
    default:
      return 0.55
  }
}

function getFabricMeshes() {
  if (!cushion) return []
  if (cushion.isMesh) return [cushion]

  const flagged = []
  const fallback = []

  if (typeof cushion.traverse === "function") {
    cushion.traverse((child) => {
      if (!child.isMesh) return
      if (child.userData && child.userData.isFabric) flagged.push(child)
      else fallback.push(child)
    })
  }

  return flagged.length ? flagged : fallback
}

function forEachFabricMaterial(callback) {
  const meshes = getFabricMeshes()
  if (!meshes.length) return

  meshes.forEach((mesh) => {
    if (!mesh.material || !mesh.material.isMeshStandardMaterial) {
      mesh.material = new THREE.MeshStandardMaterial({
        color: currentColor,
        roughness: getSelectedRoughness(),
        metalness: 0
      })
    }
    callback(mesh.material, mesh)
  })
}

function clearFabricTextures() {
  forEachFabricMaterial((material) => {
    if (material.map) {
      material.map = null
    }
    material.needsUpdate = true
  })
}

function applySolidColorToFabric(hex, roughness = getSelectedRoughness()) {
  currentFabricState = { type: "color", hex, roughness }
  if (!THREE) return
  const color = new THREE.Color(hex)

  forEachFabricMaterial((material) => {
    if (material.map) material.map = null
    material.color.copy(color)
    material.roughness = roughness
    material.metalness = 0
    material.needsUpdate = true
  })
}

function applyTextureToFabric(texture, { repeat = 1, roughness = getSelectedRoughness() } = {}) {
  if (!texture || !THREE) return

  if (texture.wrapS !== undefined) {
    texture.wrapS = THREE.RepeatWrapping
    texture.wrapT = THREE.RepeatWrapping
  }
  if (texture.repeat && texture.repeat.set) {
    texture.repeat.set(repeat, repeat)
  }
  if (renderer && renderer.capabilities && renderer.capabilities.getMaxAnisotropy) {
    texture.anisotropy = renderer.capabilities.getMaxAnisotropy()
  }
  if (texture.encoding !== undefined && THREE.sRGBEncoding !== undefined) {
    texture.encoding = THREE.sRGBEncoding
  }
  if (texture.flipY !== undefined) {
    texture.flipY = false
  }
  texture.needsUpdate = true

  forEachFabricMaterial((material) => {
    material.map = texture
    material.color.set("#ffffff")
    material.roughness = roughness
    material.metalness = 0
    material.needsUpdate = true
  })
}

function getTextureLoader() {
  if (sharedTextureLoader || !THREE || !THREE.TextureLoader) return sharedTextureLoader
  sharedTextureLoader = new THREE.TextureLoader()
  return sharedTextureLoader
}

function reapplyCurrentAppearance() {
  if (!cushion) return
  const roughness = getSelectedRoughness()

  switch (currentFabricState.type) {
    case "image":
    case "texture":
      if (currentFabricState.path) {
        const options = Object.assign({ repeat: currentFabricState.repeat || 1, roughness }, currentFabricState.options || {})
        options.roughness = roughness
        options.type = currentFabricState.type
        applyImageDirectly(currentFabricState.path, options)
      } else {
        applySolidColorToFabric(currentFabricState.hex || currentColor, roughness)
      }
      break
    case "generated-texture":
      if (currentFabricState.texture) {
        applyTextureToFabric(currentFabricState.texture, {
          repeat: currentFabricState.repeat || 1,
          roughness: roughness
        })
      } else if (currentFabricState.path) {
        applyImageDirectly(currentFabricState.path, {
          repeat: currentFabricState.repeat || 1,
          roughness,
          type: "generated-texture"
        })
      } else {
        applySolidColorToFabric(currentFabricState.hex || currentColor, roughness)
      }
      break
    default:
      applySolidColorToFabric(currentFabricState.hex || currentColor, roughness)
  }
}

// ====== Línea Fiore: define tus chips aquí ======
const FIORE_COLORS = [
  { src: "assets/Linea Fiore/telas/tela-1.jpeg", name: "Fiore Arena",   hex: "#DCC2A1", texture: "assets/Linea Fiore/telas/tela-1.jpeg" },
  { src: "assets/Linea Fiore/telas/tela-2.jpeg", name: "Fiore Latte",   hex: "#EFE5D6", texture: "assets/Linea Fiore/telas/tela-2.jpeg" },
  { src: "assets/Linea Fiore/telas/tela-3.jpeg", name: "Fiore Terracota", hex: "#B8734A", texture: "assets/Linea Fiore/telas/tela-3.jpeg" },
  { src: "assets/Linea Fiore/telas/tela-4.jpeg", name: "Fiore Nougat",  hex: "#A98667", texture: "assets/Linea Fiore/telas/tela-4.jpeg" },
  { src: "assets/Linea Fiore/telas/tela-5.jpeg", name: "Fiore Siena",   hex: "#964C2C", texture: "assets/Linea Fiore/telas/tela-5.jpeg" },
  { src: "assets/Linea Fiore/telas/tela-6.jpeg", name: "Fiore Coral",   hex: "#C67B5A", texture: "assets/Linea Fiore/telas/tela-6.jpeg" },
  { src: "assets/Linea Fiore/telas/tela-7.jpeg", name: "Fiore Beige",   hex: "#E5D4B1", texture: "assets/Linea Fiore/telas/tela-7.jpeg" },
  { src: "assets/Linea Fiore/telas/tela-8.jpeg", name: "Fiore Tierra",  hex: "#8B6F47", texture: "assets/Linea Fiore/telas/tela-8.jpeg" }
]

// ====== Colores extraídos del PDF LINEA_FIORE_ANTOJADAS ======
// Estos colores se actualizarán cuando procesemos el PDF
let PDF_COLORS = [
  // Colores de ejemplo - se reemplazarán con los reales del PDF
  { name: "Cargando...", hex: "#F5E6D3", loading: true }
]

// ====== Texturas de colores del PDF ======
let PDF_TEXTURES = [
  // Estas serán las capturas de cada color del PDF
  { name: "Cargando...", texture: null, loading: true }
]

document.addEventListener("DOMContentLoaded", () => {
  try { initNavigation() } catch(e){ console.error("initNavigation error:", e) }
  try { initFilters() } catch(e){ console.error("initFilters error:", e) }
  try { initCustomizer() } catch(e){ console.error("initCustomizer error:", e) }
  try { initContactForm() } catch(e){ console.error("initContactForm error:", e) }
  try { init3DViewer() } catch(e){ console.error("init3DViewer error:", e) }
  try { initNavbarEnhancements() } catch(e){ console.error("initNavbarEnhancements error:", e) }
  try { initScrollReveals() } catch(e){ console.error("initScrollReveals error:", e) }
  try { initColorSubtabs() } catch(e){ console.error("initColorSubtabs error:", e) }
  try { renderFioreGrid() } catch(e){ console.error("renderFioreGrid error:", e) }
  try { initPDFUpload() } catch(e){ console.error("initPDFUpload error:", e) }
  try { loadPDFColors() } catch(e){ console.error("loadPDFColors error:", e) }
})

// ---------------- Subtabs de Colores (Base / Fiore)
function initColorSubtabs() {
  const colorSubtabs = document.querySelector(".color-subtabs")
  if (colorSubtabs) {
    colorSubtabs.addEventListener("click", (e) => {
      const btn = e.target.closest(".subtab-btn")
      if (!btn) return
      const target = btn.getAttribute("data-subtab")
      document.querySelectorAll(".subtab-btn").forEach(b => b.classList.toggle("active", b === btn))
      document.querySelectorAll(".subtab-content").forEach(c => {
        c.classList.toggle("active", c.getAttribute("data-subtab-content") === target)
      })
    })
  }
}

// ---------------- Navegación
function initNavigation() {
  const navLinks = document.querySelectorAll(".nav-link")
  const hamburger = document.querySelector(".hamburger")
  const navMenu = document.querySelector(".nav-menu")

  navLinks.forEach((link) => {
    link.addEventListener("click", (e) => {
      e.preventDefault()
      const targetSection = link.getAttribute("href").substring(1)
      showSection(targetSection)
    })
  })

  if (hamburger && navMenu) {
    hamburger.addEventListener("click", () => {
      navMenu.classList.toggle("active")
      hamburger.classList.toggle("active")
      const expanded = hamburger.classList.contains("active")
      hamburger.setAttribute("aria-expanded", expanded ? "true" : "false")
    })
  }
}

function showSection(sectionName) {
  document.querySelectorAll(".section").forEach((s) => s.classList.remove("active"))
  const target = document.getElementById(sectionName)
  if (target) {
    target.classList.add("active")
    currentSection = sectionName
    document.querySelectorAll(".nav-link").forEach((l) => {
      l.classList.toggle("active", l.getAttribute("href") === `#${sectionName}`)
    })
    if (sectionName === "personalizar") {
      setTimeout(() => { try { init3DViewer() } catch(e){ console.error(e) } }, 100)
    }
  }
}

// Smooth scrolling para <a href="#...">
document.querySelectorAll('a[href^="#"]').forEach((anchor) => {
  anchor.addEventListener("click", function (e) {
    e.preventDefault()
    const target = document.querySelector(this.getAttribute("href"))
    if (target) target.scrollIntoView({ behavior: "smooth" })
  })
})

// ---------------- Filtros
function initFilters() {
  const catalogFilters = document.getElementById("catalogo-filters")
  if (catalogFilters) {
    catalogFilters.addEventListener("click", (e) => {
      const btn = e.target.closest(".filter-btn")
      if (!btn) return
      const category = btn.getAttribute("data-category") || "all"
      filterCatalog(category)
      catalogFilters.querySelectorAll(".filter-btn").forEach((b)=>b.classList.remove("active"))
      btn.classList.add("active")
    })
  }

  const inspirationFilters = document.getElementById("inspiracion-filters")
  if (inspirationFilters) {
    inspirationFilters.addEventListener("click", (e) => {
      const btn = e.target.closest(".filter-btn")
      if (!btn) return
      const category = btn.getAttribute("data-category") || "all"
      filterInspiration(category)
      inspirationFilters.querySelectorAll(".filter-btn").forEach((b)=>b.classList.remove("active"))
      btn.classList.add("active")
    })
  }
}

function filterCatalog(category) {
  document.querySelectorAll(".catalog-item").forEach((item) => {
    const match = category === "all" || item.getAttribute("data-category") === category
    item.classList.toggle("hidden", !match)
  })
}

function filterInspiration(category) {
  document.querySelectorAll(".inspiration-item").forEach((item) => {
    const match = category === "all" || item.getAttribute("data-category") === category
    item.classList.toggle("hidden", !match)
  })
}

// ---------------- Personalizador
function initCustomizer() {
  const tabs = document.querySelector(".customizer-tabs")
  if (tabs) {
    tabs.addEventListener("click", (e) => {
      const btn = e.target.closest(".tab-btn")
      if (!btn) return
      const targetTab = btn.getAttribute("data-tab")
      document.querySelectorAll(".tab-btn").forEach((b)=>b.classList.remove("active"))
      document.querySelectorAll(".tab-content").forEach((c)=>c.classList.remove("active"))
      btn.classList.add("active")
      const content = document.getElementById(targetTab)
      if (content) content.classList.add("active")
    })
  }

  // Colores
  document.querySelectorAll(".color-option").forEach((option) => {
    option.addEventListener("click", () => {
      document.querySelectorAll(".color-option").forEach((c)=>c.classList.remove("active"))
      option.classList.add("active")
      const selectedColor = option.getAttribute("data-color")
      if (!selectedColor) return
      currentColor = selectedColor
      currentFabricState = { type: "color", hex: currentColor }
      clearFabricTextures()
      update3DModel()
    })
  })

  // Texturas
  document.querySelectorAll(".texture-option").forEach((option) => {
    option.addEventListener("click", () => {
      document.querySelectorAll(".texture-option").forEach((t)=>t.classList.remove("active"))
      option.classList.add("active")
      currentTexture = option.getAttribute("data-texture")
      update3DModel()
    })
  })

  // Patrones
  document.querySelectorAll(".pattern-option").forEach((option) => {
    option.addEventListener("click", () => {
      document.querySelectorAll(".pattern-option").forEach((p)=>p.classList.remove("active"))
      option.classList.add("active")
      currentPattern = option.getAttribute("data-pattern")
      update3DModel()
    })
  })

  // Controles viewer
  const rotL = document.getElementById("rotate-left")
  const rotR = document.getElementById("rotate-right")
  const zoomIn = document.getElementById("zoom-in")
  const zoomOut = document.getElementById("zoom-out")
  const toggleAutorotateBtn = document.getElementById("toggle-autorotate")
  const resetViewBtn = document.getElementById("reset-view")

  if (rotL) rotL.addEventListener("click", () => { if (cushion) cushion.rotation.y -= 0.2 })
  if (rotR) rotR.addEventListener("click", () => { if (cushion) cushion.rotation.y += 0.2 })
  if (zoomIn) zoomIn.addEventListener("click", () => { if (camera) camera.position.z = Math.max(camera.position.z - 0.5, 2) })
  if (zoomOut) zoomOut.addEventListener("click", () => { if (camera) camera.position.z = Math.min(camera.position.z + 0.5, 10) })

  if (toggleAutorotateBtn) {
    toggleAutorotateBtn.addEventListener("click", () => {
      autoRotate = !autoRotate
      toggleAutorotateBtn.setAttribute("aria-pressed", String(autoRotate))
    })
  }

  if (resetViewBtn) {
    resetViewBtn.addEventListener("click", () => {
      if (!camera || !cushion) return
      camera.position.set(0, 0, 5)
      camera.lookAt(0, 0, 0)
      cushion.rotation.set(0, 0, 0)
    })
  }

  // Acciones
  const saveBtn = document.getElementById("save-design")
  const quoteBtn = document.getElementById("request-quote")
  if (saveBtn) saveBtn.addEventListener("click", saveDesign)
  if (quoteBtn) quoteBtn.addEventListener("click", requestQuote)
}

// ---------------- Visor 3D
function init3DViewer() {
  const container = document.getElementById("canvas-container")
  const canvas = document.getElementById("three-canvas")
  const loader = document.getElementById("viewer-loading")
  if (!container || !canvas) return

  if (renderer) {
    try { renderer.dispose() } catch(_) {}
    renderer = null; scene = null; camera = null; cushion = null
  }
  firstFrameRendered = false
  if (loader) loader.style.display = "flex"

  // Escena
  scene = new THREE.Scene()
  scene.background = new THREE.Color(0xf5f5f5)

  // Cámara
  camera = new THREE.PerspectiveCamera(75, container.offsetWidth / container.offsetHeight, 0.1, 1000)
  camera.position.set(0, 0, 5)

  // Renderer
  renderer = new THREE.WebGLRenderer({ canvas, antialias: true })
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2))
  renderer.setSize(container.offsetWidth, container.offsetHeight)
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = THREE.PCFSoftShadowMap
  if (renderer.outputEncoding !== undefined) renderer.outputEncoding = THREE.sRGBEncoding
  if ('gammaOutput' in renderer) renderer.gammaOutput = true
  if ('gammaFactor' in renderer) renderer.gammaFactor = 2.2
  if ('toneMappingExposure' in renderer) renderer.toneMappingExposure = 1.0

  // Almohadón con geometría más realista
  const geometry = new THREE.BoxGeometry(2.4, 0.8, 1.8, 16, 8, 12)

  // Aplicar deformación para forma más orgánica
  const vertices = geometry.attributes.position.array
  for (let i = 0; i < vertices.length; i += 3) {
    const x = vertices[i]
    const y = vertices[i + 1]
    const z = vertices[i + 2]
    
    // Crear bordes más redondeados
    const distance = Math.sqrt(x * x + z * z)
    const factor = Math.max(0, 1 - distance / 1.4)
    vertices[i + 1] = y * factor * 0.4
    
    // Añadir pequeñas variaciones para textura
    vertices[i] += (Math.random() - 0.5) * 0.02
    vertices[i + 2] += (Math.random() - 0.5) * 0.02
  }
  
  geometry.attributes.position.needsUpdate = true
  geometry.computeVertexNormals()

  const material = new THREE.MeshStandardMaterial({
    color: currentColor,
    roughness: getSelectedRoughness(),
    metalness: 0.0,
    side: THREE.DoubleSide
  })
  cushion = new THREE.Mesh(geometry, material)
  cushion.castShadow = true
  cushion.receiveShadow = true
  cushion.userData.isFabric = true
  scene.add(cushion)

  console.log("✅ Modelo 3D de almohadón mejorado creado")

  // Luces
  scene.add(new THREE.AmbientLight(0xffffff, 0.35))
  scene.add(new THREE.HemisphereLight(0xffffff, 0xdddddd, 0.55))
  const keyLight = new THREE.DirectionalLight(0xffffff, 0.75); keyLight.position.set(4,6,5); keyLight.castShadow = true; scene.add(keyLight)
  const rim = new THREE.DirectionalLight(0xffffff, 0.35); rim.position.set(-4,3,-6); scene.add(rim)

  // Suelo
  const floorGeometry = new THREE.PlaneGeometry(14, 14)
  const floorMaterial = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.9, metalness: 0 })
  const floor = new THREE.Mesh(floorGeometry, floorMaterial)
  floor.rotation.x = -Math.PI / 2; floor.position.y = -1; floor.receiveShadow = true
  scene.add(floor)

  reapplyCurrentAppearance()

  // Listeners
  window.addEventListener("resize", onWindowResize)
  animate()
}

function animate() {
  requestAnimationFrame(animate)
  if (cushion && autoRotate) cushion.rotation.y += 0.005
  if (renderer && scene && camera) {
    renderer.render(scene, camera)
    if (!firstFrameRendered) {
      const loader = document.getElementById("viewer-loading")
      if (loader) loader.style.display = "none"
      firstFrameRendered = true
    }
  }
}

function onWindowResize() {
  const container = document.getElementById("canvas-container")
  if (!container || !camera || !renderer) return
  camera.aspect = container.offsetWidth / container.offsetHeight
  camera.updateProjectionMatrix()
  renderer.setSize(container.offsetWidth, container.offsetHeight)
}

function update3DModel() {
  if (!cushion) return

  const roughness = getSelectedRoughness()
  let updatedExistingTexture = false
  let hasMaterial = false

  forEachFabricMaterial((material) => {
    hasMaterial = true
    if (material.map) {
      material.roughness = roughness
      material.needsUpdate = true
      updatedExistingTexture = true
    }
  })

  if (!hasMaterial) return

  if (updatedExistingTexture) {
    if (currentFabricState) {
      if (!currentFabricState.options) currentFabricState.options = {}
      currentFabricState.options.roughness = roughness
      if (currentFabricState.type === "generated-texture") {
        currentFabricState.roughness = roughness
      }
    }
    console.log("Manteniendo textura existente con nueva rugosidad")
    return
  }

  applySolidColorToFabric(currentColor, roughness)
  console.log(`[v2] Modelo actualizado: Color ${currentColor}, Textura ${currentTexture}, Patrón ${currentPattern}`)
}

// Nueva función para aplicar texturas de imagen al modelo 3D
function update3DModelWithTexture(texturePath) {
  if (!cushion || !texturePath) return
  applyImageDirectly(texturePath, { repeat: 2, type: "texture" })
  console.log(`Textura aplicada: ${texturePath}`)
}

// Nueva función para aplicar patrones generados al modelo 3D (fallback)
function update3DModelWithPattern(pattern, hex) {
  if (!cushion) return

  // Crear canvas para generar textura
  const canvas = document.createElement('canvas')
  canvas.width = 256
  canvas.height = 256
  const ctx = canvas.getContext('2d')

  // Generar patrón basado en el tipo
  generatePatternOnCanvas(ctx, pattern, hex, canvas.width, canvas.height)

  // Crear textura desde canvas
  const texture = new THREE.CanvasTexture(canvas)
  const repeat = 3
  currentColor = hex || currentColor
  currentFabricState = {
    type: "generated-texture",
    hex: currentColor,
    texture,
    repeat,
    pattern,
    roughness: getSelectedRoughness(),
    options: { repeat, roughness: getSelectedRoughness() }
  }

  applyTextureToFabric(texture, { repeat })

  console.log(`Patrón aplicado: ${pattern} (${currentColor})`)
}

// Nueva función para aplicar imágenes reales al modelo 3D - VERSIÓN SIMPLE
function update3DModelWithRealImage(imagePath, hex) {
  if (!cushion) {
    console.error("❌ No hay modelo 3D disponible")
    return
  }

  console.log(`🎨 APLICANDO IMAGEN REAL: ${imagePath}`)
  if (hex) currentColor = hex
  applyImageDirectly(imagePath)
}

// Función para generar patrones en canvas
function generatePatternOnCanvas(ctx, pattern, hex, width, height) {
  const baseColor = hex
  const darkerColor = darkenColor(hex, 20)
  const lighterColor = lightenColor(hex, 15)
  
  // Limpiar canvas
  ctx.clearRect(0, 0, width, height)
  
  switch(pattern) {
    case "arena":
      // Patrón de arena con líneas diagonales
      ctx.fillStyle = baseColor
      ctx.fillRect(0, 0, width, height)
      ctx.fillStyle = lighterColor
      for(let i = 0; i < width; i += 8) {
        ctx.fillRect(i, i % 16, 4, 4)
        ctx.fillRect(i + 4, (i + 8) % 16, 4, 4)
      }
      break
      
    case "latte":
      // Patrón latte con círculos
      ctx.fillStyle = baseColor
      ctx.fillRect(0, 0, width, height)
      ctx.fillStyle = lighterColor
      for(let x = 0; x < width; x += 12) {
        for(let y = 0; y < height; y += 12) {
          ctx.beginPath()
          ctx.arc(x, y, 3, 0, Math.PI * 2)
          ctx.fill()
        }
      }
      break
      
    case "terracota":
      // Patrón terracota con rayas
      ctx.fillStyle = baseColor
      ctx.fillRect(0, 0, width, height)
      ctx.fillStyle = darkerColor
      for(let y = 0; y < height; y += 6) {
        ctx.fillRect(0, y, width, 2)
      }
      break
      
    case "nougat":
      // Patrón nougat con cuadrados
      ctx.fillStyle = baseColor
      ctx.fillRect(0, 0, width, height)
      ctx.fillStyle = darkerColor
      for(let x = 0; x < width; x += 10) {
        for(let y = 0; y < height; y += 10) {
          if((x + y) % 20 === 0) {
            ctx.fillRect(x, y, 5, 5)
          }
        }
      }
      break
      
    case "siena":
      // Patrón siena con gradiente
      const gradient = ctx.createLinearGradient(0, 0, width, height)
      gradient.addColorStop(0, baseColor)
      gradient.addColorStop(0.5, darkerColor)
      gradient.addColorStop(1, baseColor)
      ctx.fillStyle = gradient
      ctx.fillRect(0, 0, width, height)
      break
      
    case "coral":
      // Patrón coral con puntos
      ctx.fillStyle = baseColor
      ctx.fillRect(0, 0, width, height)
      ctx.fillStyle = lighterColor
      for(let x = 0; x < width; x += 14) {
        for(let y = 0; y < height; y += 14) {
          ctx.beginPath()
          ctx.arc(x, y, 2, 0, Math.PI * 2)
          ctx.fill()
        }
      }
      break
      
    case "beige":
      // Patrón beige con líneas cruzadas
      ctx.fillStyle = baseColor
      ctx.fillRect(0, 0, width, height)
      ctx.strokeStyle = lighterColor
      ctx.lineWidth = 1
      for(let i = 0; i < width; i += 6) {
        ctx.beginPath()
        ctx.moveTo(i, 0)
        ctx.lineTo(i, height)
        ctx.stroke()
        ctx.beginPath()
        ctx.moveTo(0, i)
        ctx.lineTo(width, i)
        ctx.stroke()
      }
      break
      
    case "tierra":
      // Patrón tierra con textura orgánica
      ctx.fillStyle = baseColor
      ctx.fillRect(0, 0, width, height)
      ctx.fillStyle = darkerColor
      for(let x = 0; x < width; x += 8) {
        for(let y = 0; y < height; y += 8) {
          if(Math.random() > 0.5) {
            ctx.fillRect(x, y, 3, 3)
          }
        }
      }
      break
      
    default:
      ctx.fillStyle = baseColor
      ctx.fillRect(0, 0, width, height)
  }
}

function saveDesign() {
  const fabricForStorage = {
    type: currentFabricState?.type || "color",
    hex: currentFabricState?.hex || currentColor,
    path: currentFabricState?.path || null,
    repeat: currentFabricState?.repeat ?? null,
    pattern: currentFabricState?.pattern || (currentFabricState?.type === "generated-texture" ? currentPattern : null),
    roughness: currentFabricState?.options?.roughness ?? currentFabricState?.roughness ?? getSelectedRoughness()
  }

  const design = {
    color: currentColor,
    texture: currentTexture,
    pattern: currentPattern,
    fabric: fabricForStorage,
    timestamp: new Date().toISOString()
  }
  localStorage.setItem("antojas_design", JSON.stringify(design))
  alert("¡Diseño guardado exitosamente!")
}

function requestQuote() {
  let fabricReference = ""
  if (currentFabricState?.type === "image" || currentFabricState?.type === "texture") {
    fabricReference = currentFabricState.path ? `\nReferencia visual: ${currentFabricState.path}` : ""
  } else if (currentFabricState?.type === "generated-texture") {
    const patternName = currentFabricState.pattern || currentPattern
    fabricReference = patternName ? `\nPatrón aplicado: ${patternName}` : ""
  }

  const message = `Hola! Me interesa solicitar un presupuesto para un almohadón personalizado:

Color: ${currentColor}
Textura: ${currentTexture}
Patrón: ${currentPattern}${fabricReference}

¿Podrían enviarme información sobre precios y tiempos de entrega?`
  const whatsappUrl = `https://wa.me/5491123456789?text=${encodeURIComponent(message)}`
  window.open(whatsappUrl, "_blank")
}

// ---------------- Formulario de contacto
function initContactForm() {
  const form = document.getElementById("contact-form")
  if (!form) return
  form.addEventListener("submit", handleContactSubmit)
}

function handleContactSubmit(e) {
  e.preventDefault()
  const formData = new FormData(e.target)
  const data = {
    name: formData.get("name"),
    email: formData.get("email"),
    phone: formData.get("phone"),
    projectType: formData.get("project-type"),
    message: formData.get("message"),
  }
  console.log("[contact]", data)
  alert("¡Gracias! Te contactaremos a la brevedad.")
  e.target.reset()
}

// ---------------- Navbar pequeñas mejoras (sombra al scroll)
function initNavbarEnhancements() {
  const nav = document.querySelector(".navbar")
  if (!nav) return
  const toggleShadow = () => {
    const scrolled = window.scrollY > 4
    nav.style.boxShadow = scrolled ? "0 6px 18px rgba(0,0,0,.06)" : "0 4px 14px rgba(0,0,0,.04)"
  }
  window.addEventListener("scroll", toggleShadow)
  toggleShadow()
}

// ---------------- Scroll Reveal + Parallax ligero
function initScrollReveals() {
  const observer = new IntersectionObserver((entries)=>{
    entries.forEach(entry=>{
      if (entry.isIntersecting) entry.target.classList.add("in-view")
      else entry.target.classList.remove("in-view")
    })
  }, { threshold: 0.15 })

  document.querySelectorAll(".reveal").forEach(el=>observer.observe(el))

  // Parallax suave respecto al viewport
  const onScroll = ()=>{
    const y = window.scrollY || 0
    document.querySelectorAll("[data-parallax]").forEach(el=>{
      const speed = parseFloat(el.getAttribute("data-parallax")) || 0.1
      el.style.transform = `translateY(${y * speed * -0.05}px)`
    })
  }
  window.addEventListener("scroll", onScroll, { passive:true })
  onScroll()
}


function renderFioreGrid() {
  const grid = document.getElementById("fiore-grid")
  if (!grid) return
  grid.innerHTML = FIORE_COLORS.map((c) => `
    <button class="fiore-swatch" type="button" data-hex="${c.hex}" data-image="${c.texture || ""}" aria-label="${c.name}">
      <img src="${c.src}" alt="${c.name}">
      <span class="fiore-badge">${c.name}</span>
    </button>
  `).join("")

  grid.addEventListener("click", (e) => {
    const sw = e.target.closest(".fiore-swatch")
    if (!sw) return
    document.querySelectorAll(".color-option, .fiore-swatch, .custom-texture-option").forEach(x => x.classList.remove("active"))
    sw.classList.add("active")
    const hex = sw.getAttribute("data-hex")
    const image = sw.getAttribute("data-image")
    if (hex) currentColor = hex

    if (image) {
      applyImageDirectly(image)
    } else {
      currentFabricState = { type: "color", hex: currentColor }
      clearFabricTextures()
      update3DModel()
    }
  })
}

// ---------------- Sistema de carga de PDF
function initPDFUpload() {
  const uploadArea = document.getElementById("upload-area")
  const pdfInput = document.getElementById("pdf-input")
  
  if (!uploadArea) return

  // Limpiar event listeners anteriores
  uploadArea.replaceWith(uploadArea.cloneNode(true))
  const newUploadArea = document.getElementById("upload-area")
  const newPdfInput = document.getElementById("pdf-input")

  // Drag and drop
  newUploadArea.addEventListener("dragover", (e) => {
    e.preventDefault()
    e.stopPropagation()
    newUploadArea.classList.add("dragover")
  })

  newUploadArea.addEventListener("dragenter", (e) => {
    e.preventDefault()
    e.stopPropagation()
    newUploadArea.classList.add("dragover")
  })

  newUploadArea.addEventListener("dragleave", (e) => {
    e.preventDefault()
    e.stopPropagation()
    if (!newUploadArea.contains(e.relatedTarget)) {
      newUploadArea.classList.remove("dragover")
    }
  })

  newUploadArea.addEventListener("drop", (e) => {
    e.preventDefault()
    e.stopPropagation()
    newUploadArea.classList.remove("dragover")
    
    const files = e.dataTransfer.files
    console.log("Archivos arrastrados:", files)
    
    if (files.length > 0) {
      const file = files[0]
      console.log("Tipo de archivo:", file.type)
      
      if (file.type === "application/pdf" || file.name.toLowerCase().endsWith('.pdf')) {
        handlePDFFile(file)
      } else {
        alert("Por favor, selecciona un archivo PDF válido.")
      }
    }
  })

  // Click to upload
  newUploadArea.addEventListener("click", (e) => {
    e.preventDefault()
    if (newPdfInput) {
      newPdfInput.click()
    }
  })

  if (newPdfInput) {
    newPdfInput.addEventListener("change", (e) => {
      if (e.target.files.length > 0) {
        const file = e.target.files[0]
        if (file.type === "application/pdf" || file.name.toLowerCase().endsWith('.pdf')) {
          handlePDFFile(file)
        } else {
          alert("Por favor, selecciona un archivo PDF válido.")
        }
      }
    })
  }
}

function handlePDFFile(file) {
  console.log("Procesando PDF:", file.name)
  
  // Mostrar loading
  const uploadArea = document.getElementById("upload-area")
  uploadArea.innerHTML = `
    <div class="upload-icon">⏳</div>
    <h4>Procesando PDF...</h4>
    <p>Extrayendo colores de ${file.name}</p>
  `

  // Simular procesamiento (en una implementación real usarías PDF.js)
  setTimeout(() => {
    // Colores de ejemplo extraídos del PDF
    const extractedColors = [
      { name: "Azul Marino", hex: "#1E3A8A" },
      { name: "Verde Oliva", hex: "#6B7C32" },
      { name: "Rosa Suave", hex: "#F8BBD9" },
      { name: "Gris Perla", hex: "#E5E7EB" },
      { name: "Dorado", hex: "#D97706" },
      { name: "Burgundy", hex: "#7C2D12" },
      { name: "Turquesa", hex: "#0891B2" },
      { name: "Lavanda", hex: "#A78BFA" }
    ]
    
    displayExtractedColors(extractedColors)
  }, 2000)
}

// Función de prueba para simular carga de PDF
function testPDFUpload() {
  console.log("Probando carga de PDF...")
  const mockFile = {
    name: "colores-telas.pdf",
    type: "application/pdf"
  }
  handlePDFFile(mockFile)
}

// Función de prueba para verificar que las imágenes se cargan
function testImageLoading() {
  console.log("🧪 PROBANDO CARGA DE IMÁGENES...")
  
  // Lista de las 8 imágenes disponibles
  const testImages = [
    "assets/Linea Fiore/telas/tela-1.jpeg",
    "assets/Linea Fiore/telas/tela-2.jpeg",
    "assets/Linea Fiore/telas/tela-3.jpeg",
    "assets/Linea Fiore/telas/tela-4.jpeg",
    "assets/Linea Fiore/telas/tela-5.jpeg",
    "assets/Linea Fiore/telas/tela-6.jpeg",
    "assets/Linea Fiore/telas/tela-7.jpeg",
    "assets/Linea Fiore/telas/tela-8.jpeg"
  ]
  
  if (cushion) {
    console.log("✅ Modelo 3D disponible")
    console.log("🔄 Probando primera imagen...")
    update3DModelWithRealImage(testImages[0], "#DCC2A1")
  } else {
    console.error("❌ No hay modelo 3D disponible para la prueba")
  }
}

// Función para probar todas las 8 imágenes secuencialmente
function testAll8Images() {
  console.log("🧪 PROBANDO TODAS LAS 8 IMÁGENES...")
  
  const testImages = [
    { path: "assets/Linea Fiore/telas/tela-1.jpeg", name: "Fiore Arena", color: "#DCC2A1" },
    { path: "assets/Linea Fiore/telas/tela-2.jpeg", name: "Fiore Latte", color: "#EFE5D6" },
    { path: "assets/Linea Fiore/telas/tela-3.jpeg", name: "Fiore Terracota", color: "#B8734A" },
    { path: "assets/Linea Fiore/telas/tela-4.jpeg", name: "Fiore Nougat", color: "#A98667" },
    { path: "assets/Linea Fiore/telas/tela-5.jpeg", name: "Fiore Siena", color: "#964C2C" },
    { path: "assets/Linea Fiore/telas/tela-6.jpeg", name: "Fiore Coral", color: "#C67B5A" },
    { path: "assets/Linea Fiore/telas/tela-7.jpeg", name: "Fiore Beige", color: "#E5D4B1" },
    { path: "assets/Linea Fiore/telas/tela-8.jpeg", name: "Fiore Tierra", color: "#8B6F47" }
  ]
  
  if (cushion) {
    let currentIndex = 0
    
    function testNextImage() {
      if (currentIndex < testImages.length) {
        const img = testImages[currentIndex]
        console.log(`🔄 Probando ${img.name} (${currentIndex + 1}/8): ${img.path}`)
        update3DModelWithRealImage(img.path, img.color)
        currentIndex++
        setTimeout(testNextImage, 2000) // Esperar 2 segundos entre pruebas
      } else {
        console.log("✅ Pruebas de las 8 imágenes completadas")
      }
    }
    
    testNextImage()
  } else {
    console.error("❌ No hay modelo 3D disponible")
  }
}

// Función para aplicar imagen de forma más directa - VERSIÓN MEJORADA
function applyImageDirectly(imagePath, options = {}) {
  console.log(`🎯 APLICANDO IMAGEN DIRECTAMENTE: ${imagePath}`)

  if (!imagePath) {
    console.error("❌ Ruta de imagen no válida")
    return
  }

  const roughness = options.roughness ?? getSelectedRoughness()
  const repeat = options.repeat ?? 1
  const type = options.type || "image"

  currentFabricState = {
    type,
    hex: currentColor,
    path: imagePath,
    repeat,
    options: { repeat, roughness }
  }

  if (!cushion) {
    console.error("❌ No hay modelo 3D (cushion) disponible")
    return
  }

  if (!THREE) {
    console.error("❌ THREE.js no está cargado")
    return
  }

  const loader = getTextureLoader()
  if (!loader) {
    console.error("❌ No se pudo crear un TextureLoader")
    return
  }

  const applyLoadedTexture = (texture) => {
    if (!texture) return
    if (texture.minFilter !== undefined) texture.minFilter = THREE.LinearFilter
    if (texture.magFilter !== undefined) texture.magFilter = THREE.LinearFilter
    applyTextureToFabric(texture, { repeat, roughness })
    console.log(`🎉 MATERIAL APLICADO AL MODELO 3D! (${imagePath})`)
  }

  if (textureCache.has(imagePath)) {
    console.log(`♻️ Reutilizando textura en caché: ${imagePath}`)
    applyLoadedTexture(textureCache.get(imagePath))
    return
  }

  loader.load(
    imagePath,
    (texture) => {
      console.log(`✅ TEXTURA CARGADA EXITOSAMENTE: ${imagePath}`)
      textureCache.set(imagePath, texture)
      applyLoadedTexture(texture)
    },
    (progress) => {
      if (progress && progress.total > 0) {
        const percent = Math.round((progress.loaded / progress.total) * 100)
        console.log(`📊 Cargando textura: ${percent}%`)
      }
    },
    (error) => {
      console.error(`❌ ERROR CARGANDO TEXTURA:`, error)
      console.error(`❌ RUTA FALLIDA: ${imagePath}`)
      currentFabricState = { type: "color", hex: currentColor }
      applySolidColorToFabric(currentColor, roughness)
      console.log("🔄 Aplicado material de fallback")
    }
  )
}

// Función de prueba para verificar que las imágenes se aplican
function testImageApplication() {
  console.log("🧪 PROBANDO APLICACIÓN DE IMÁGENES...")
  
  if (!cushion) {
    console.error("❌ No hay modelo 3D disponible")
    return
  }
  
  // Probar con la primera imagen
  const firstImage = "assets/Linea Fiore/telas/tela-1.jpeg"
  console.log(`🎯 Probando con: ${firstImage}`)
  
  applyImageDirectly(firstImage)
}

// Función para crear un modelo 3D alternativo más realista
function createRealisticCushion() {
  console.log("🎨 Creando modelo 3D más realista...")
  
  if (!scene) {
    console.error("❌ No hay escena 3D disponible")
    return
  }
  
  // Remover modelo anterior si existe
  if (cushion) {
    scene.remove(cushion)
  }
  
  // Crear geometría de almohadón más realista usando múltiples esferas
  const group = new THREE.Group()
  
  // Cuerpo principal del almohadón
  const mainGeometry = new THREE.SphereGeometry(1.2, 32, 16)
  const mainMaterial = new THREE.MeshStandardMaterial({
    color: currentColor,
    roughness: getSelectedRoughness(),
    metalness: 0.0
  })
  const mainCushion = new THREE.Mesh(mainGeometry, mainMaterial)
  mainCushion.scale.set(1.8, 0.4, 1.3)
  mainCushion.position.y = 0
  mainCushion.castShadow = true
  mainCushion.receiveShadow = true
  mainCushion.userData.isFabric = true
  group.add(mainCushion)
  
  // Añadir detalles de costura (bordes)
  const edgeGeometry = new THREE.TorusGeometry(1.1, 0.05, 8, 32)
  const edgeMaterial = new THREE.MeshStandardMaterial({ 
    color: 0x654321, 
    roughness: 0.9, 
    metalness: 0.0 
  })
  
  // Bordes horizontales
  for (let i = 0; i < 4; i++) {
    const edge = new THREE.Mesh(edgeGeometry, edgeMaterial)
    edge.rotation.x = Math.PI / 2
    edge.position.y = -0.3 + (i * 0.2)
    edge.scale.set(1.8, 1, 1.3)
    group.add(edge)
  }
  
  // Añadir sombras y profundidad
  const shadowGeometry = new THREE.SphereGeometry(1.25, 16, 8)
  const shadowMaterial = new THREE.MeshBasicMaterial({ 
    color: 0x000000, 
    transparent: true, 
    opacity: 0.1 
  })
  const shadow = new THREE.Mesh(shadowGeometry, shadowMaterial)
  shadow.scale.set(1.9, 0.1, 1.4)
  shadow.position.y = -0.5
  group.add(shadow)
  
  // Posicionar y rotar el grupo
  group.position.set(0, 0, 0)
  group.rotation.x = 0.1
  group.rotation.y = 0.2
  
  // Asignar el grupo como el nuevo cushion
  cushion = group
  scene.add(cushion)

  console.log("✅ Modelo 3D realista creado con detalles de costura")
  reapplyCurrentAppearance()
}

// Función para cambiar entre modelos
function switchCushionModel() {
  console.log("🔄 Cambiando modelo de almohadón...")
  
  if (cushion && cushion.children && cushion.children.length > 1) {
    // Si es el modelo realista, volver al simple
    init3DViewer()
  } else {
    // Si es el modelo simple, cambiar al realista
    createRealisticCushion()
  }
}

// ---------------- Cargar colores desde PDF local
function loadPDFColors() {
  console.log("Cargando colores desde LINEA_FIORE_ANTOJADAS.pdf...")
  
  // Simular carga de colores desde el PDF
  // En una implementación real, aquí usarías PDF.js para leer el archivo
  setTimeout(() => {
    // Colores extraídos del PDF LINEA_FIORE_ANTOJADAS con imágenes reales - 8 telas
    PDF_COLORS = [
      { name: "Fiore Arena", hex: "#DCC2A1", image: "assets/Linea Fiore/telas/tela-1.jpeg" },
      { name: "Fiore Latte", hex: "#EFE5D6", image: "assets/Linea Fiore/telas/tela-2.jpeg" },
      { name: "Fiore Terracota", hex: "#B8734A", image: "assets/Linea Fiore/telas/tela-3.jpeg" },
      { name: "Fiore Nougat", hex: "#A98667", image: "assets/Linea Fiore/telas/tela-4.jpeg" },
      { name: "Fiore Siena", hex: "#964C2C", image: "assets/Linea Fiore/telas/tela-5.jpeg" },
      { name: "Fiore Coral", hex: "#C67B5A", image: "assets/Linea Fiore/telas/tela-6.jpeg" },
      { name: "Fiore Beige", hex: "#E5D4B1", image: "assets/Linea Fiore/telas/tela-7.jpeg" },
      { name: "Fiore Tierra", hex: "#8B6F47", image: "assets/Linea Fiore/telas/tela-8.jpeg" }
    ]
    
    console.log("✅ 8 colores con imágenes reales cargados:", PDF_COLORS)
    updatePDFColorsDisplay()
  }, 1000)
}

function updatePDFColorsDisplay() {
  const customColorGrid = document.getElementById("custom-color-grid")
  if (!customColorGrid) return
  
  // Mostrar colores con imágenes reales de las telas
  customColorGrid.innerHTML = PDF_COLORS.map(color => `
    <div class="custom-texture-option" 
         data-color="${color.hex}" 
         data-image="${color.image}"
         data-name="${color.name}"
         title="${color.name}"
         aria-label="${color.name}">
      <div class="texture-preview" style="background-image: url('${color.image}'); background-size: cover; background-position: center;"></div>
      <div class="color-name">${color.name}</div>
    </div>
  `).join("")

  // Agregar event listeners a los colores del PDF
  customColorGrid.addEventListener("click", (e) => {
    const colorOption = e.target.closest(".custom-texture-option")
    if (!colorOption) return
    
    // Remover active de todos los colores
    document.querySelectorAll(".color-option, .fiore-swatch, .custom-texture-option").forEach(el => {
      el.classList.remove("active")
    })
    
    // Activar el color seleccionado
    colorOption.classList.add("active")
    
    // Aplicar color e imagen real al modelo 3D
    const hex = colorOption.getAttribute("data-color")
    const image = colorOption.getAttribute("data-image")
    const name = colorOption.getAttribute("data-name")

    console.log(`🎨 SELECCIONADO: ${name}`)
    console.log(`🎨 Color: ${hex}`)
    console.log(`🎨 Imagen: ${image}`)

    if (hex) currentColor = hex

    if (image) {
      console.log(`🔄 Aplicando imagen real al modelo 3D...`)
      applyImageDirectly(image)
      console.log(`✅ Imagen aplicada: ${image}`)
    } else {
      currentFabricState = { type: "color", hex: currentColor }
      clearFabricTextures()
      update3DModel()
    }
  })

  // Mostrar la sección de colores extraídos
  const extractedSection = document.getElementById("extracted-colors")
  if (extractedSection) {
    extractedSection.style.display = "block"
  }
}

// Función para generar estilos de textura basados en el patrón del PDF
function generateTextureStyle(color) {
  const baseColor = color.hex
  const darkerColor = darkenColor(baseColor, 20)
  const lighterColor = lightenColor(baseColor, 15)
  
  switch(color.pattern) {
    case "arena":
      return `background: linear-gradient(45deg, ${baseColor} 25%, ${lighterColor} 25%, ${lighterColor} 50%, ${baseColor} 50%, ${baseColor} 75%, ${lighterColor} 75%); background-size: 8px 8px;`
    case "latte":
      return `background: radial-gradient(circle at 20% 20%, ${lighterColor} 0%, ${baseColor} 50%, ${darkerColor} 100%); background-size: 12px 12px;`
    case "terracota":
      return `background: repeating-linear-gradient(90deg, ${baseColor}, ${baseColor} 2px, ${darkerColor} 2px, ${darkerColor} 4px); background-size: 6px 6px;`
    case "nougat":
      return `background: conic-gradient(from 0deg, ${baseColor}, ${darkerColor}, ${baseColor}, ${lighterColor}, ${baseColor}); background-size: 10px 10px;`
    case "siena":
      return `background: linear-gradient(135deg, ${baseColor} 0%, ${darkerColor} 50%, ${baseColor} 100%); background-size: 8px 8px;`
    case "coral":
      return `background: radial-gradient(ellipse at center, ${lighterColor} 0%, ${baseColor} 70%, ${darkerColor} 100%); background-size: 14px 14px;`
    case "beige":
      return `background: repeating-conic-gradient(from 0deg, ${baseColor} 0deg 90deg, ${lighterColor} 90deg 180deg); background-size: 6px 6px;`
    case "tierra":
      return `background: linear-gradient(45deg, ${baseColor} 25%, transparent 25%), linear-gradient(-45deg, ${darkerColor} 25%, transparent 25%); background-size: 8px 8px;`
    default:
      return `background-color: ${baseColor};`
  }
}

// Funciones auxiliares para manipular colores
function darkenColor(hex, percent) {
  const num = parseInt(hex.replace("#", ""), 16)
  const amt = Math.round(2.55 * percent)
  const R = (num >> 16) - amt
  const G = (num >> 8 & 0x00FF) - amt
  const B = (num & 0x0000FF) - amt
  return "#" + (0x1000000 + (R < 255 ? R < 1 ? 0 : R : 255) * 0x10000 +
    (G < 255 ? G < 1 ? 0 : G : 255) * 0x100 +
    (B < 255 ? B < 1 ? 0 : B : 255)).toString(16).slice(1)
}

function lightenColor(hex, percent) {
  const num = parseInt(hex.replace("#", ""), 16)
  const amt = Math.round(2.55 * percent)
  const R = (num >> 16) + amt
  const G = (num >> 8 & 0x00FF) + amt
  const B = (num & 0x0000FF) + amt
  return "#" + (0x1000000 + (R < 255 ? R < 1 ? 0 : R : 255) * 0x10000 +
    (G < 255 ? G < 1 ? 0 : G : 255) * 0x100 +
    (B < 255 ? B < 1 ? 0 : B : 255)).toString(16).slice(1)
}

function displayExtractedColors(colors) {
  const uploadArea = document.getElementById("upload-area")
  const extractedSection = document.getElementById("extracted-colors")
  const colorGrid = document.getElementById("custom-color-grid")
  
  // Restaurar upload area con mejor estructura
  uploadArea.innerHTML = `
    <div class="upload-icon">📄</div>
    <h4>Sube tu PDF de colores</h4>
    <p>Arrastra tu PDF aquí o haz clic para seleccionar</p>
    <input type="file" id="pdf-input" accept=".pdf" style="display: none;">
    <button type="button" class="btn-outline" onclick="document.getElementById('pdf-input').click()">Seleccionar PDF</button>
  `
  
  // Mostrar colores extraídos
  extractedSection.style.display = "block"
  colorGrid.innerHTML = colors.map(color => `
    <div class="custom-color-option" 
         data-color="${color.hex}" 
         style="background-color: ${color.hex}"
         title="${color.name}"
         aria-label="${color.name}">
    </div>
  `).join("")

  // Agregar event listeners a los colores
  colorGrid.addEventListener("click", (e) => {
    const colorOption = e.target.closest(".custom-color-option")
    if (!colorOption) return
    
    // Remover active de todos los colores
    document.querySelectorAll(".color-option, .fiore-swatch, .custom-color-option").forEach(el => {
      el.classList.remove("active")
    })
    
    // Activar el color seleccionado
    colorOption.classList.add("active")

    // Aplicar color al modelo 3D
    const hex = colorOption.getAttribute("data-color")
    if (hex) {
      currentColor = hex
      currentFabricState = { type: "color", hex: currentColor }
      clearFabricTextures()
      update3DModel()
    }
  })

  // Re-inicializar el sistema de upload después de un pequeño delay
  setTimeout(() => {
    initPDFUpload()
  }, 100)
}
