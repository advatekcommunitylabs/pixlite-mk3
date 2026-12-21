'use strict'

const $ = selector => document.querySelector(selector)
const all = selector => [...document.querySelectorAll(selector)]
const icon = id => '<svg class="sm" aria-hidden="true"><use href="#' + id + '"/></svg>'

function labelButton(button, label, symbol) {
  button.setAttribute('aria-label', label)
  button.querySelector('use').setAttribute('href', '#' + symbol)
}

const nav = $('#nav')
function menu(open) {
  nav.classList.toggle('visible', open)
  $('#toggle').setAttribute('aria-expanded', open)
  labelButton($('#toggle'), open ? 'Close navigation' : 'Open navigation', open ? 'close' : 'menu')
}
$('#toggle').onclick = () => menu(!nav.classList.contains('visible'))
document.addEventListener('click', e => {
  if (!e.target.closest('#toggle') && nav.classList.contains('visible')) menu(false)
})
document.addEventListener('keydown', e => {
  if (e.key === 'Escape' && nav.classList.contains('visible')) {
    menu(false)
    $('#toggle').focus()
  }
})
function activeSection() {
  const bottom = window.scrollY + innerHeight >= document.documentElement.scrollHeight - 2
  const current = bottom ? 'faq' : all('main > section').filter(s => s.getBoundingClientRect().top < 115).pop()?.id
  for (const link of all('nav a')) {
    if (link.hash === '#' + current) link.setAttribute('aria-current','location')
    else link.removeAttribute('aria-current')
  }
}
window.addEventListener('scroll', activeSection, {passive:true})
activeSection()

function theme(mode) {
  const light = mode === 'light'
  document.documentElement.dataset.theme = light ? 'light' : 'dark'
  labelButton($('#theme'),light ? 'Switch to dark mode' : 'Switch to light mode', light ? 'moon' : 'sun')
  all('.brand img').forEach(img => img.src = light ? './assets/advatek-light.png' : './assets/advatek.png')
}
let preference
try { preference = localStorage.getItem('pixlite-theme') } catch {}
theme(preference || (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'))
$('#theme').onclick = () => {
  theme(document.documentElement.dataset.theme === 'light' ? 'dark' : 'light')
  try { localStorage.setItem('pixlite-theme',document.documentElement.dataset.theme) } catch {}
}


const take = $('#take')
const duration = 48
function watch(time) {
  take.scrollIntoView({block:'center',behavior:'instant'})
  if (Number.isFinite(time)) take.currentTime=time
  take.play().catch(()=>take.focus())
}
$('#demo').onclick=()=>watch(0)
take.onplay=()=>windowClip.pause()
for (const b of all('[data-burst]')) b.onclick=()=>watch(Number(b.dataset.burst))
const chapters=all('[data-time]')
for(const button of chapters) button.onclick=()=>watch(Number(button.dataset.time))
take.ontimeupdate=()=>{
  const current=chapters.filter(b=>Number(b.dataset.time)<=take.currentTime).pop()
  for (const b of chapters) {
    if (b===current) b.setAttribute('aria-current','time')
    else b.removeAttribute('aria-current')
  }
}
for(const button of all('[data-photo]')) button.onclick=()=>{
  const img=button.querySelector('img')
  openDialog('Waveform 14',button.innerText,'<img alt="'+img.alt+'" src="'+img.src+'">')
}
document.fonts.load('700 48px Forma').then(fonts => {
  if (fonts.length) document.documentElement.classList.add('forma')
}).catch(() => {})

// Links remain enquiries until a public GitHub Release has an approved installer.
const builds = [
  {name:'Windows x64', format:'VST3', status:'Private preview', asset:null},
  {name:'macOS', format:'VST3', status:'In development', asset:null},
  {name:'macOS', format:'AU', status:'In development', asset:null}
]
for (const build of builds) {
  const li = document.createElement('li')
  const title = build.name + ' · ' + build.format
  const subject = encodeURIComponent('PixLite Mk3 plug-in beta | ' + title)
  const body = encodeURIComponent('I would like to test PixLite Mk3 for ' + title + '.\n\nOperating system and version\n\nDAW and version\n\nPixLite model, if available\n')
  const link = build.asset || 'mailto:support@advateklighting.com?subject=' + subject + '&body=' + body
  const action = build.asset ? 'Download' : 'Help test'
  li.innerHTML = '<b>' + title + '</b><span>' + build.status + '</span>'
  const a = document.createElement('a')
  a.href = link
  a.setAttribute('aria-label',action + ' ' + title)
  a.innerHTML = action + icon(build.asset ? 'down' : 'ext')
  li.append(a)
  $('#builds').append(li)
}

// Play the real take once when it comes into view. Manual controls and
// reduced-motion preferences take precedence over automatic playback.
const windowClip = $('#windowClip')
windowClip.muted = true
windowClip.onplay = () => { seen=true; take.pause() }
let seen = false
const clipPlay = $('#clipPlay')
windowClip.controls = false
$('.clip-tools').hidden = false
function syncClip() {
  const position=windowClip.currentTime
  $('#clipSeek').value=position
  for(const button of all('[data-camera]')) {
    button.setAttribute('aria-pressed',String(button.dataset.camera===windowClip.dataset.track))
  }
}
function toggleClip() {
  if (windowClip.paused) windowClip.play().catch(()=>{windowClip.controls=true})
  else windowClip.pause()
}
clipPlay.onclick=toggleClip
windowClip.onclick=()=>{if(!windowClip.controls)toggleClip()}
windowClip.onplaying=()=>labelButton(clipPlay,'Pause editor recording','pause')
windowClip.onpause=()=>labelButton(clipPlay,'Play editor recording','play')
windowClip.ontimeupdate=syncClip
$('#clipSeek').oninput=e=>{seen=true;windowClip.currentTime=+e.target.value}
for(const button of all('[data-camera]')) button.onclick=()=>{
  windowClip.dataset.track=button.dataset.camera
  syncClip()
  if(windowClip.paused)toggleClip()
}
$('#expandClip').onclick=()=>{
  const editor=$('.editor')
  if(document.fullscreenElement)document.exitFullscreen()
  else if(editor.requestFullscreen)editor.requestFullscreen().catch(()=>$('[data-video=output]').click())
  else if(windowClip.webkitEnterFullscreen)windowClip.webkitEnterFullscreen()
  else $('[data-video=output]').click()
}
document.addEventListener('fullscreenchange',()=>{
  $('#expandClip').setAttribute('aria-label', document.fullscreenElement ? 'Exit full screen' : 'Enlarge recording')
})
$('.see-editor').onclick=()=>{
  take.pause()
  windowClip.currentTime=take.currentTime>=duration ? 0 : take.currentTime
  seen=true
  if(windowClip.paused)toggleClip()
}
syncClip()
const observer = new IntersectionObserver(([entry]) => {
  if (!entry.isIntersecting) {
    windowClip.pause()
  } else if (!seen && entry.intersectionRatio >= .55 && take.paused && !popup.open &&
             !matchMedia('(prefers-reduced-motion: reduce)').matches) {
    seen = true
    windowClip.play().catch(()=>{})
  }
}, {threshold:[0,.55]})
observer.observe(windowClip)

const popup = $('#popup')
const content = $('#popContent')
function openDialog(kind,title,body) {
  windowClip.pause()
  take.pause()
  $('#popKind').textContent = kind
  content.innerHTML = '<h2 id="popTitle">' + title + '</h2>' + body
  if (!popup.open) popup.showModal()
  $('#dismiss').focus({preventScroll:true})
  popup.scrollTop = 0
}
$('#dismiss').onclick = () => popup.close()
popup.addEventListener('click', e => {
  const box = popup.getBoundingClientRect()
  if (e.target === popup && (e.clientX < box.left || e.clientX > box.right || e.clientY < box.top || e.clientY > box.bottom)) popup.close()
})
popup.onclose = () => {
  $('dialog video')?.pause()
  content.replaceChildren()
}

for (const button of all('[data-video]')) {
  button.onclick = () => {
    const film = button.dataset.video === 'afterglow'
    openDialog('Waveform 14 · VST3',
      film ? 'Afterglow' : button.dataset.video==='hardware' ? 'E16-S and A4-S' : 'Fold and Dots',
      '<video playsinline controls preload="metadata" ' + (film ? 'poster="./assets/film.png"' : '') +
      ' src="./assets/' + button.dataset.video + '.mp4' + (button.dataset.video === 'output' ? '' : '?mix=grime') + '"></video><p>' +
      (film ? 'The live plug-in windows sit over a clean replay of the same Waveform edit. The LED preview is rendered from the Studio scenes with sampled controller levels. The grime instrumental was added after recording.' : button.dataset.video==='hardware' ? 'Both live plug-in windows over a clean replay of the Waveform timeline. Fold triggers eight cues on the E16-S and Dots triggers six on the A4-S. The grime instrumental was added after recording.' : 'The Fold and Dots plug-in windows are from the same hardware recording as the LED preview.') + '</p>')
    $('dialog video').play().catch(() => {})
  }
}

const projects = [
  ['sanctuary','Sanctuary, Adelaide Fringe','Mapped Studio','insights/mapped'],
  ['boogies','Boogie’s Nightclub, Dallas','Moore Lighting & Visuals','en-us/insights/advatek-x-moore-lighting-and-visuals'],
  ['clouseau','Clouseau, Antwerp','SoulMates Creative LED','insights/advatek-x-soulmates-creative-led']
]
for (const button of all('[data-projects]')) {
  button.onclick = () => openDialog('Live lighting inspiration','Behind the lights',
    '<p>Explore three independent PixLite installations from Advatek’s showcase. These photos illustrate the lighting designs. The plug-in demonstration uses a separate studio session.</p>' +
    projects.map(([file,title,credit,path]) =>
      '<a class="project" href="https://www.advateklighting.com/' + path + '" target="_blank" rel="noopener">' +
      '<img alt="" src="./assets/' + file + '.jpg"><span><b>' + title + ' ' + icon('ext') + '</b>' +
      credit + '</span></a>').join(''))
}

const guides = [
  {
    title:'Make a scene for the verse',
    image:'menu', alt:'Scene and playlist menu in the Windows plug-in.',
    steps:[
      'In <a href="https://www.advateklighting.com/en-us/tools/showtime-studio">SHOWTime Studio</a>, map your pixels. Make a slow chase and preview the direction. At 120 BPM in 4/4, eight seconds covers four bars.',
      'Render the effect as a scene. Name it Verse.scn and put it in the root of the controller’s microSD card. Check it in the controller’s SHOWTime interface at a suitable low level.',
      'Close Studio. In the disarmed plug-in, choose Find, select your controller and Connect. Pick Verse.scn. Without a controller, use Intro.scn on Stage left (mock) for the next guide.'
    ]
  },
  {
    title:'Drop a scene on the downbeat',
    image:'scene', alt:'Scene selector and MIDI drag handle in the VST3 editor.',
    steps:[
      'For the VST3 preview, use a dedicated track that routes MIDI to the effect. Turn off live MIDI input. Choose Cue + intensity, a file and Once. Set a low level with output disarmed.',
      'Drag the MIDI handle beside the file to bar 2 on the same track. Repeat with the next scene at bar 6. Keep the original notes and save the project.',
      'Arm and play from bar 1. The first note starts the file. The end of a clip does not stop it. If your host cannot route notes to an effect, or for AU, use the Trigger lane in Getting started.'
    ]
  },
  {
    title:'Draw a brightness envelope',
    image:'tracks', alt:'Two Waveform lighting tracks showing scene clips and intensity curves.',
    steps:[
      'On the mock, choose Cue + intensity. Use a Trigger step at bar 2. Open the Intensity automation lane on the same track.',
      'Draw straight lines through three points. Set 20% at bar 2, 60% at bar 4 and 20% at bar 5. Start playback one bar early.',
      'Watch the accepted level rise and fall. Move the peak one beat earlier to lead into the chorus. Keep rapid effects inside the scene, as fast automation changes can merge.'
    ]
  },
  {
    title:'Loop the chorus and repeat a cue',
    image:'armed', alt:'An armed controller showing accepted cues and level.',
    steps:[
      'Set the mock to Once. Create a four-bar DAW loop from bar 1 to bar 5. Draw Trigger off at the start, on at bar 2 and off one beat later.',
      'Arm the mock. Play two passes from the start. Check for one accepted cue, then two. If you miss the second cue, check the loop includes the initial off step.',
      'To repeat just the lighting file, use Loop in the plug-in. That repeats the file on the controller independently of your music. Stop and disarm after rehearsal.'
    ]
  },
  {
    title:'Run two PixLites from one set',
    image:'waveform', alt:'Afterglow’s arrangement in Waveform 14.',
    steps:[
      'Create two dedicated lighting tracks and add one plug-in to each. Name them Fold and Dots. For rehearsal use Stage left (mock) and Stage right (mock).',
      'Bring in Fold at bar 2 and Dots at bar 3. At bar 5, change both scenes together. Try a gradual intensity rise on Fold and a single level change on Dots.',
      'For a live rig, connect each instance to a different controller before creating its final clips. Changing controllers clears the note assignments. Check the full envelopes and arm each separately.'
    ]
  },
  {
    title:'Fade to colour and back to a scene',
    steps:[
      'Choose Cue + intensity on the mock. Select Intro.scn and Loop. At 120 BPM, start with Trigger and Colour Active off. Set Intensity to 20%. Pulse Trigger at 2 seconds, then return it to off.',
      'At 4 seconds turn Colour Active on. Red replaces the scene. Over the next three seconds draw Red from 255 to 0 and Blue from 0 to 255. Leave Green, White and Extra at 0.',
      'Turn Colour Active off at 7 seconds. The blue holds. At 8 seconds pulse Trigger again to restart the scene. Intensity can continue across both looks.',
      'For manual fades instead, use Colour mode. Apply a starting colour, choose a fade time and select another swatch. Check the extra channels against your fixtures when using device presets.'
    ]
  }
]
function guide(i) {
  const entry = guides[i]
  openDialog('Tutorial 0' + (i+1) + ' / 06 · 1 min read',entry.title,
    (entry.image ? '<img src="./assets/' + entry.image + '.png" alt="' + entry.alt + '">' : '') +
    '<ol>' + entry.steps.map(s => '<li>' + s + '</li>').join('') + '</ol>' +
    '<button class="btn" id="next">' + (i+1 < guides.length ? 'Next guide ' + icon('arr') : 'Finish') + '</button>')
  $('#next').onclick = () => i+1 < guides.length ? guide(i+1) : popup.close()
}
guides.forEach((item,i) => {
  const button = document.createElement('button')
  button.className = 'guide'
  button.innerHTML = '<span>0' + (i+1) + '</span><b>' + item.title + '</b>' + icon('arr')
  button.onclick = () => guide(i)
  $('#guides').append(button)
})
