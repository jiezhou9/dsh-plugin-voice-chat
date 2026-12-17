const fs = require('node:fs')
const path = require('node:path')
const vm = require('node:vm')

let loaded
const storage = new Map()
const fakeContexts = []
let nextAudioContextSampleRate = 16000
let nextProcessorId = 1
let nextAudioContextMode = 'running'
class FakeAudioContext {
  constructor() {
    this.resumeMode = nextAudioContextMode
    this.state = nextAudioContextMode === 'hanging' ? 'suspended' : 'running'
    this.startedAt = Date.now()
    this.destination = {}
    this.sampleRate = nextAudioContextSampleRate
    this.processors = []
    fakeContexts.push(this)
  }
  get currentTime() { return (Date.now() - this.startedAt) / 1000 }
  resume() {
    if (this.resumeMode === 'hanging') return new Promise(() => {})
    this.state = 'running'
    return Promise.resolve()
  }
  close() { this.state = 'closed'; return Promise.resolve() }
  createBuffer(_channels, length) {
    return { duration: 0, getChannelData() { return new Float32Array(length) } }
  }
  createBufferSource() {
    return { buffer: null, connect() {}, addEventListener() {}, start() {}, stop() {} }
  }
  createMediaStreamSource() {
    return { connect() {}, disconnect() {} }
  }
  createScriptProcessor() {
    const node = { id: nextProcessorId, onaudioprocess: null, connect() {}, disconnect() {} }
    nextProcessorId += 1
    this.processors.push(node)
    return node
  }
  createGain() {
    return { gain: { value: 1 }, connect() {}, disconnect() {} }
  }
}
class FakeAudioBuffer {
  constructor({ length, numberOfChannels, sampleRate }) {
    this.length = length
    this.numberOfChannels = numberOfChannels
    this.sampleRate = sampleRate
    this.data = new Float32Array(length)
  }
  copyToChannel(source) { this.data.set(source) }
  getChannelData() { return this.data }
}
class FakeBlob {
  constructor(parts = [], options = {}) {
    this.type = options && options.type ? options.type : ''
    this.size = parts.reduce((sum, part) => {
      if (part && typeof part.size === 'number') return sum + part.size
      if (part && typeof part.byteLength === 'number') return sum + part.byteLength
      if (part && typeof part.length === 'number') return sum + part.length
      return sum
    }, 0)
  }
  async arrayBuffer() { return new ArrayBuffer(this.size) }
}
class FakeMediaRecorder {
  constructor(stream) {
    this.stream = stream
    this.state = 'inactive'
    this.mimeType = 'audio/webm'
    this.ondataavailable = null
    this.onerror = null
    this.onstop = null
  }
  start() { this.state = 'recording' }
  stop() {
    this.state = 'inactive'
    if (this.ondataavailable) {
      this.ondataavailable({ data: new FakeBlob([new Uint8Array([1, 2, 3, 4])], { type: 'audio/webm' }) })
    }
    if (this.onstop) this.onstop()
  }
}
class FakeOfflineAudioContext {
  constructor(channels, length, sampleRate) {
    this.length = length
    this.sampleRate = sampleRate
    this.destination = {}
  }
  async decodeAudioData() {
    return { duration: 0.25, length: 4000, getChannelData() { return new Float32Array(4000) } }
  }
  createBufferSource() { return { buffer: null, connect() {}, start() {} } }
  async startRendering() {
    const samples = new Float32Array(this.length).fill(0.5)
    return { getChannelData() { return samples } }
  }
}
const mediaTracks = []
const makeGetUserMedia = async () => {
  const track = {
    stopped: false,
    stop() { this.stopped = true },
    addEventListener() {},
  }
  mediaTracks.push(track)
  return { getTracks() { return [track] } }
}
const sandbox = {
  window: {
    __ModuleLoader__: { load(definition) { loaded = definition } },
    AudioContext: FakeAudioContext,
    AudioBuffer: FakeAudioBuffer,
    MediaRecorder: FakeMediaRecorder,
    OfflineAudioContext: FakeOfflineAudioContext,
    localStorage: {
      getItem(key) { return storage.has(key) ? storage.get(key) : null },
      setItem(key, value) { storage.set(key, value) },
    },
    addEventListener() {},
    removeEventListener() {},
  },
  document: {
    hidden: false,
    addEventListener() {},
    removeEventListener() {},
  },
  console,
  setTimeout,
  clearTimeout,
  AbortController,
  atob,
  btoa,
  Uint8Array,
  DataView,
  ArrayBuffer,
  Blob: FakeBlob,
  navigator: {
    mediaDevices: {
      getUserMedia: makeGetUserMedia,
    },
  },
}
vm.createContext(sandbox)
const clientPath = path.join(__dirname, '..', 'client.js')
vm.runInContext(fs.readFileSync(clientPath, 'utf8'), sandbox, { filename: clientPath })
if (!loaded || loaded.id !== 'dsh-plugin-voice-chat') throw new Error('module did not register with the expected id')

const fakeReact = {
  createElement(type, props, ...children) {
    const next = { ...(props || {}) }
    if (children.length > 0) next.children = children.length === 1 ? children[0] : children
    return { type, props: next }
  },
  useState(initial) { return [typeof initial === 'function' ? initial() : initial, () => {}] },
  useEffect() {},
  useRef(value) { return { current: value } },
}
const plugin = loaded.factory((name) => {
  if (name === 'react') return fakeReact
  throw new Error('unexpected require: ' + name)
})
if (!Array.isArray(plugin.inject) || typeof plugin.apply !== 'function') throw new Error('invalid plugin export')

const registrations = []
let localeDictionaries
let composerBlock
const modelSelectionRequests = []
const modelCancelRequests = []
let cancelResult = { ok: true, value: { accepted: true } }
let modelCatalogGate = null
let modelSelectGate = null
let selectModelFailureCount = 0
const modelCatalogFixture = {
  default: { provider: 'deepseek-account', model: 'deepseek-flash', reasoningEffort: 'max' },
  groups: [{
    id: 'deepseek-account',
    name: 'DeepSeek Account',
    models: [{
      id: 'deepseek-flash',
      name: 'DeepSeek Flash',
      reasoning: {
        defaultEffort: 'max',
        efforts: [
          { id: 'off', name: 'Off' },
          { id: 'low', name: 'Low' },
          { id: 'high', name: 'High' },
          { id: 'max', name: 'Max' },
        ],
      },
    }],
  }],
}
const fakeReadAloud = {
  plan: async () => ({ ok: true, value: { segments: [] } }),
  synthesize: async function* () {},
}
const fakeCtx = {
  effect(callback) {
    callback()
    return () => {}
  },
  locale: {
    register(ns, dictionaries) {
      localeDictionaries = dictionaries
      return () => {}
    },
  },
  inject(dependencies, callback) {
    const scope = fakeCtx
    scope.remote = {
      speech: {
        catalog: async () => ({ ok: true, value: { maxDurationSeconds: 90, maxAudioBytes: 1000000 } }),
        transcribe: async () => ({ ok: true, value: { text: '' } }),
      },
      readAloud: fakeReadAloud,
      session: {
        selectModel: async (request) => {
          modelSelectionRequests.push(request)
          if (modelSelectGate) await modelSelectGate
          if (selectModelFailureCount > 0) {
            selectModelFailureCount -= 1
            return { ok: false, error: { code: 'session/agent-busy', message: 'busy' } }
          }
          return { ok: true, value: { selected: request } }
        },
        cancel: async (request) => {
          modelCancelRequests.push(request)
          if (cancelResult instanceof Error) throw cancelResult
          return cancelResult
        },
      },
      models: {
        catalog: async () => {
          if (modelCatalogGate) await modelCatalogGate
          return { ok: true, value: modelCatalogFixture }
        },
      },
    }
    scope.conversation = {
      blocks: {
        storeFor() {
          return { getSnapshot: () => composerBlock }
        },
      },
    }
    callback(scope)
    return scope
  },
  slots: {
    inject(key, callback) { callback() },
    register(options, component) {
      registrations.push({ options, component })
      return () => {}
    },
  },
  remote: {},
}
plugin.apply(fakeCtx)
if (!localeDictionaries) throw new Error('locale dictionary was not registered')
const zhKeys = Object.keys(localeDictionaries.zh).sort()
const enKeys = Object.keys(localeDictionaries.en).sort()
if (JSON.stringify(zhKeys) !== JSON.stringify(enKeys)) throw new Error('zh and en dictionaries differ')
if (registrations.length !== 2) throw new Error('expected two slot registrations, got ' + registrations.length)
const summary = registrations.map(({ options }) => ({ name: options.name, id: options.id, order: options.order, locale: options.locale }))

const injected = registrations.find(({ options }) => options.id === 'dsh-plugin-voice-chat-call').options.inject('session-1')
const controller = injected.voiceController
if (!controller) throw new Error('controller was not injected')
if (controller.state.get().phase !== 'idle') throw new Error('initial phase is not idle')
if (controller.state.get().handsFree !== true) throw new Error('hands-free should default to true')
if (controller.state.get().fastChat !== true) throw new Error('fast chat should default to true')
if (controller.state.get().bargeSensitive !== true) throw new Error('sensitive barge-in should default to true')
controller.setOptions({ handsFree: false, bargeSensitive: false })
controller.startCall('session-1')
if (controller.state.get().phase !== 'ready' || controller.state.get().sessionId !== 'session-1') throw new Error('call did not start')
controller.setOptions({ autoRead: false })
if (controller.state.get().autoRead !== false) throw new Error('option was not updated')
if (!storage.get('dsh.voice-chat.options.v1').includes('"autoRead":false')) throw new Error('option was not persisted')
if (!storage.get('dsh.voice-chat.options.v1').includes('"bargeSensitive":false')) throw new Error('sensitive barge-in was not persisted')
controller.setOptions({ bargeSensitive: true })
controller.toggleCall('session-1')
if (controller.state.get().phase !== 'idle') throw new Error('call did not hang up')
if (registrations.some(({ options }) => options.name === 'conversation.input.activity')) throw new Error('call UI must not occupy input.activity')
controller.startCall('session-1')
controller.startTurn()
if (controller.state.get().phase !== 'ready') throw new Error('Talk was allowed before the speech limits loaded')

let capturedChatSelector
const inputState = { phase: 'plain', draft: '', draftRev: 0, attachmentIds: [], queue: [], occurrences: [] }
const t = (key) => key
const projectionKeys = []
const inputActions = {
  captureInsertion() { return { draftRev: 0 } },
  insertText() { return true },
  setDraft() {},
  submit() {},
}
const activeProps = {
  sessionId: 'session-1',
  voiceController: controller,
  t,
  inputActions,
  useInput(selector) { return selector(inputState) },
  useChat(selector) { capturedChatSelector = selector; return selector({ timeline: { turnOrder: [] } }) },
  useSession(selector) { return selector({ removed: false }) },
  useProjection(key) { projectionKeys.push(key); return undefined },
  useSessionStatus(selector) { return selector(new Map()) },
  useAccess() { return true },
}
const callBar = registrations.find(({ options }) => options.id === 'dsh-plugin-voice-chat-status').component
const activeBar = callBar(activeProps)
if (!activeBar || typeof activeBar.type !== 'function') throw new Error('active call bar was not rendered while in a call')
activeBar.type(activeProps)
if (!projectionKeys.includes('modelSelection')) throw new Error('active call bar did not read the modelSelection projection')
if (typeof capturedChatSelector !== 'function') throw new Error('useChat selector was not captured')
const latest = capturedChatSelector
const snapshot = (turns, turnNodes, nodes) => ({
  timeline: { turnOrder: turns },
  locations: { getTurn: (turn) => turnNodes[turn] || [] },
  nodes: { get: (key) => nodes[key] },
})
if (latest(null) !== '') throw new Error('empty chat snapshot must produce an empty latest key')
if (latest(snapshot([1], { 1: ['tail-1'] }, {
  'tail-1': { kind: 'turn-tail', data: { turn: 1, closing: { finalNode: { messageId: 'm1' } } } },
})) !== '1|m1') throw new Error('closing assistant message id was not selected')
if (latest(snapshot([1, 2], { 1: ['tail-1'], 2: ['assistant-2'] }, {
  'tail-1': { kind: 'turn-tail', data: { turn: 1, closing: { finalNode: { messageId: 'm1' } } } },
  'assistant-2': { kind: 'assistant-step', data: {} },
})) !== '1|m1') throw new Error('an open latest turn must fall back to the latest completed turn')
if (latest(snapshot([1], { 1: ['tail-1'] }, {
  'tail-1': { kind: 'turn-tail', data: { turn: 1, closing: null } },
})) !== '1|') throw new Error('a completed turn without a closing reply must still be reported')
if (latest(snapshot([1, 2], { 1: ['tail-1'], 2: ['tail-2'] }, {
  'tail-1': { kind: 'turn-tail', data: { turn: 1, closing: { status: 'settled', finalNode: { messageId: 'm1', seq: 8 } } } },
  'tail-2': {
    kind: 'turn-tail',
    data: { turn: 2, closing: { status: 'interrupted', finalNode: { messageId: 'm-cancelled', seq: 20, interrupted: true } } },
  },
})) !== '1|m1') throw new Error('an interrupted closing reply must not trigger auto-read')
if (latest(snapshot([1, 2], { 1: ['tail-1'], 2: ['tail-2', 'assistant-2'] }, {
  'tail-1': { kind: 'turn-tail', data: { turn: 1, closing: { status: 'settled', finalNode: { messageId: 'm1', seq: 8 } } } },
  'tail-2': {
    kind: 'turn-tail',
    data: { turn: 2, closing: { status: 'settled', finalNode: { messageId: 'm2-partial', seq: 12 } } },
  },
  'assistant-2': {
    kind: 'assistant-step',
    data: { status: 'interrupted', finalNode: { seq: 18, interrupted: true } },
  },
})) !== '1|m1') throw new Error('a later interrupted assistant step must invalidate an earlier settled closing')
if (latest(snapshot([2], { 2: ['tail-2', 'assistant-2'] }, {
  'tail-2': {
    kind: 'turn-tail',
    data: { turn: 2, closing: { status: 'settled', finalNode: { messageId: 'm2', seq: 20 } } },
  },
  'assistant-2': {
    kind: 'assistant-step',
    data: { status: 'interrupted', finalNode: { seq: 12, interrupted: true } },
  },
})) !== '2|m2') throw new Error('an earlier interrupted step must not suppress a later settled closing')

const frame = Buffer.from([0, 0, 0, 0]).toString('base64')
;(async () => {
  let lastProcessorId = 0
  const waitTick = (ms = 5) => new Promise((resolve) => setTimeout(resolve, ms))
  const waitForPhase = async (expected, attempts = 400) => {
    for (let attempt = 0; attempt < attempts && controller.state.get().phase !== expected; attempt += 1) {
      await waitTick()
    }
    if (controller.state.get().phase !== expected) {
      throw new Error(`hands-free phase did not reach ${expected}: ` + JSON.stringify(controller.state.get()))
    }
  }
  const waitForNextProcessor = async () => {
    let context = null
    let processor = null
    for (let attempt = 0; attempt < 400 && !processor; attempt += 1) {
      for (const candidate of [...fakeContexts].reverse()) {
        if (candidate.state !== 'running') continue
        const latest = candidate.processors[candidate.processors.length - 1]
        if (latest && latest.id > lastProcessorId && typeof latest.onaudioprocess === 'function') {
          context = candidate
          processor = latest
          lastProcessorId = latest.id
          break
        }
      }
      if (!processor) await waitTick()
    }
    if (!processor) throw new Error('hands-free listener did not create an audio processor')
    return { context, processor }
  }
  const calibrateNextListener = async ({ calibrationFill = 0, calibrationPattern } = {}) => {
    const { context, processor } = await waitForNextProcessor()
    const frameLength = 2048
    const frameMs = frameLength / context.sampleRate * 1000
    const calibrationFrames = Math.max(4, Math.ceil(250 / frameMs))
    const calibrationFrame = new Float32Array(frameLength)
    for (let index = 0; index < calibrationFrames; index += 1) {
      const level = Array.isArray(calibrationPattern)
        ? (calibrationPattern[index] ?? 0)
        : calibrationFill
      calibrationFrame.fill(level)
      processor.onaudioprocess({ inputBuffer: { getChannelData: () => calibrationFrame } })
    }
    await waitForPhase('listening')
    return { context, processor }
  }
  const waitForNextListener = async () => {
    const { context, processor } = await waitForNextProcessor()
    await waitForPhase('listening')
    return { context, processor }
  }
  const waitForCondition = async (predicate, label, attempts = 400) => {
    for (let attempt = 0; attempt < attempts && !predicate(); attempt += 1) await waitTick()
    if (!predicate()) {
      throw new Error(`${label} did not happen: ` + JSON.stringify(controller.state.get()))
    }
  }
  const openCalibratedCall = async () => {
    controller.setOptions({ handsFree: true, autoSend: true, autoRead: true })
    controller.startCall('session-1')
    await calibrateNextListener()
    controller.cancelListening()
    if (controller.state.get().phase !== 'ready') {
      throw new Error('calibrated call did not return to ready: ' + JSON.stringify(controller.state.get()))
    }
  }
  const startBargeReading = async ({ turn, messageId }) => {
    let releaseTts
    let aborted = false
    const gate = new Promise((resolve) => { releaseTts = resolve })
    fakeReadAloud.plan = async () => ({
      ok: true,
      value: { seq: 42, segments: [{ start: 0, end: 4 }], dispatchBelowMs: 0, sampleRate: 16000, voice: 'test' },
    })
    fakeReadAloud.synthesize = async function* (request, signal) {
      yield { pcm: Buffer.from([0, 0, 0, 0]).toString('base64') }
      await new Promise((resolve, reject) => {
        const onAbort = () => { aborted = true; reject(new Error('aborted')) }
        if (signal?.aborted) { onAbort(); return }
        signal?.addEventListener('abort', onAbort, { once: true })
        gate.then(() => {
          signal?.removeEventListener('abort', onAbort)
          resolve()
        })
      })
    }
    controller.markThinking(0, 'seed')
    controller.onReply(turn, messageId)
    const processorInfo = await waitForNextProcessor()
    await waitForCondition(
      () => controller.state.get().phase === 'speaking'
        && controller.listener !== null && controller.listener.bargeIn && controller.listener.active,
      'barge-in monitor activation',
    )
    return { ...processorInfo, listener: controller.listener, releaseTts, isAborted: () => aborted }
  }

  fakeReadAloud.plan = async () => ({
    ok: true,
    value: { seq: 7, segments: [{ start: 0, end: 4 }], dispatchBelowMs: 0, sampleRate: 16000, voice: 'test' },
  })
  fakeReadAloud.synthesize = async function* () { yield { pcm: frame } }
  await controller.readMessage('session-1', 'message-1')
  if (controller.state.get().phase !== 'ready' || controller.state.get().error !== null) {
    throw new Error('read-aloud playback did not return to ready')
  }
  fakeReadAloud.plan = async () => ({ ok: true, value: { seq: 7, segments: [], dispatchBelowMs: 0, sampleRate: 16000, voice: 'test' } })
  await controller.readMessage('session-1', 'message-2')
  if (controller.state.get().phase !== 'ready' || controller.state.get().notice !== 'notice.noText') {
    throw new Error('empty read-aloud plan did not report no text')
  }
  controller.markThinking(3, 'hello world')
  if (controller.state.get().phase !== 'thinking' || controller.state.get().pendingSubmission !== 'hello world') {
    throw new Error('thinking state did not retain the submitted transcript')
  }
  controller.cancelWaiting()
  if (controller.state.get().phase !== 'ready' || controller.state.get().pendingSubmission !== null) {
    throw new Error('stop waiting did not return to ready')
  }
  controller.markThinking(3, 'hello world')
  controller.failWaiting('error.sendFailed')
  if (controller.state.get().phase !== 'ready' || controller.state.get().error?.key !== 'error.sendFailed') {
    throw new Error('failed submission did not return to ready with an error')
  }
  controller.requestFocus('talk')
  const focusSeq = controller.state.get().focusRequest?.seq
  if (typeof focusSeq !== 'number') throw new Error('focus request was not recorded')
  controller.consumeFocus(focusSeq)
  if (controller.state.get().focusRequest !== null) throw new Error('focus request was not consumed')

  const cleanInput = { phase: 'plain', draft: '', draftRev: 3, attachmentIds: [], queue: [] }
  const captured = { ...cleanInput }
  const idleStatus = { running: false, pendingInteraction: undefined }
  const allowed = controller.canAutoSend({
    captured, current: cleanInput, canSend: true, status: idleStatus, text: 'hello',
  })
  if (!allowed) throw new Error('a clean idle composer must allow auto-send')
  const denied = [
    controller.canAutoSend({ captured, current: cleanInput, canSend: false, status: idleStatus, text: 'hello' }),
    controller.canAutoSend({ captured, current: cleanInput, canSend: undefined, status: idleStatus, text: 'hello' }),
    controller.canAutoSend({ captured, current: cleanInput, canSend: true, status: { running: undefined }, text: 'hello' }),
    controller.canAutoSend({ captured, current: cleanInput, canSend: true, status: { running: true }, text: 'hello' }),
    controller.canAutoSend({ captured, current: cleanInput, canSend: true, status: { running: false, pendingInteraction: {} }, text: 'hello' }),
    controller.canAutoSend({ captured, current: cleanInput, canSend: true, status: null, text: 'hello' }),
    controller.canAutoSend({ captured, current: { ...cleanInput, draft: 'typed' }, canSend: true, status: idleStatus, text: 'hello' }),
    controller.canAutoSend({ captured, current: { ...cleanInput, phase: 'sending' }, canSend: true, status: idleStatus, text: 'hello' }),
    controller.canAutoSend({ captured, current: { ...cleanInput, draftRev: 4 }, canSend: true, status: idleStatus, text: 'hello' }),
    controller.canAutoSend({ captured, current: { ...cleanInput, attachmentIds: ['a'] }, canSend: true, status: idleStatus, text: 'hello' }),
    controller.canAutoSend({ captured, current: { ...cleanInput, queue: [{}] }, canSend: true, status: idleStatus, text: 'hello' }),
    controller.canAutoSend({ captured, current: cleanInput, canSend: true, status: idleStatus, text: ' /plan something' }),
    controller.canAutoSend({ captured, current: cleanInput, canSend: true, status: idleStatus, text: 'hello', removed: true }),
  ]
  composerBlock = { reason: 'test block' }
  denied.push(controller.canAutoSend({ captured, current: cleanInput, canSend: true, status: idleStatus, text: 'hello' }))
  composerBlock = undefined
  if (denied.some(Boolean)) throw new Error('an unsafe auto-send case was allowed')

  controller.setOptions({ autoSend: true, autoRead: true })
  await controller.loadLimits('session-1')
  if (!controller.state.get().limitsLoaded) throw new Error('speech limits were not marked loaded')
  const speech = fakeCtx.remote.speech
  let transcribeRequest
  speech.transcribe = async (request) => {
    transcribeRequest = request
    return { ok: true, value: { text: 'hello voice' } }
  }
  controller.startTurn()
  for (let attempt = 0; attempt < 50 && controller.state.get().phase !== 'recording'; attempt += 1) {
    await new Promise((resolve) => setTimeout(resolve, 5))
  }
  if (controller.state.get().phase !== 'recording') {
    throw new Error('microphone did not start recording: ' + controller.state.get().phase)
  }
  const transcript = await controller.stopTurn()
  if (transcript !== 'hello voice') throw new Error('microphone pipeline did not return the transcript')
  if (!transcribeRequest || typeof transcribeRequest.audioBase64 !== 'string') {
    throw new Error('transcription request did not carry audio')
  }
  const wav = Buffer.from(transcribeRequest.audioBase64, 'base64')
  if (wav.subarray(0, 4).toString() !== 'RIFF' || wav.subarray(8, 12).toString() !== 'WAVE') {
    throw new Error('transcription audio is not a WAV')
  }
  if (wav.readUInt16LE(22) !== 1 || wav.readUInt32LE(24) !== 16000 || wav.readUInt16LE(34) !== 16) {
    throw new Error('transcription audio is not 16 kHz mono PCM16')
  }
  if (wav.length !== 44 + 4000 * 2) throw new Error('transcription audio has an unexpected length: ' + wav.length)
  if (wav.readInt16LE(44) !== 16384) throw new Error('WAV sample data was not encoded from the resampled audio')
  if (controller.state.get().phase !== 'transcribing') throw new Error('successful transcription did not stay transcribing')
  controller.markReady(null)

  controller.startTurn()
  for (let attempt = 0; attempt < 50 && controller.state.get().phase !== 'recording'; attempt += 1) {
    await new Promise((resolve) => setTimeout(resolve, 5))
  }
  if (controller.state.get().phase !== 'recording') throw new Error('second recording did not start')
  const activeTrack = mediaTracks[mediaTracks.length - 1]
  controller.hangUp()
  if (controller.state.get().phase !== 'idle' || controller.state.get().sessionId !== null) {
    throw new Error('hang-up during recording did not return to idle')
  }
  if (!activeTrack || activeTrack.stopped !== true) throw new Error('hang-up did not stop the microphone track')

  controller.startCall('session-1')
  await controller.loadLimits('session-1')
  sandbox.navigator.mediaDevices.getUserMedia = async () => {
    const error = new Error('denied')
    error.name = 'NotAllowedError'
    throw error
  }
  controller.startTurn()
  for (let attempt = 0; attempt < 50 && controller.state.get().phase === 'requesting'; attempt += 1) {
    await new Promise((resolve) => setTimeout(resolve, 5))
  }
  if (controller.state.get().error?.key !== 'error.micPermission') {
    throw new Error('microphone permission denial was not reported: ' + JSON.stringify(controller.state.get()))
  }

  controller.markReady(null)
  controller.setOptions({ autoRead: false })
  controller.markThinking(3, 'voice')
  controller.onReply(3, 'm3')
  if (controller.state.get().phase !== 'thinking') throw new Error('a stale reply turn was accepted')
  controller.onReply(4, 'm4')
  if (controller.state.get().phase !== 'ready' || controller.state.get().awaitingTurn !== null) {
    throw new Error('a completed reply did not return to ready with Read replies off')
  }
  controller.setOptions({ autoRead: true })
  fakeReadAloud.plan = async () => ({
    ok: true,
    value: { seq: 8, segments: [], dispatchBelowMs: 0, sampleRate: 16000, voice: 'test' },
  })
  controller.markThinking(4, 'voice')
  controller.onReply(5, 'm5')
  for (let attempt = 0; attempt < 50 && controller.state.get().phase !== 'ready'; attempt += 1) {
    await new Promise((resolve) => setTimeout(resolve, 5))
  }
  if (controller.state.get().phase !== 'ready' || controller.state.get().notice !== 'notice.noText') {
    throw new Error('auto-read did not run for the new completed turn')
  }
  controller.hangUp()

  sandbox.navigator.mediaDevices.getUserMedia = makeGetUserMedia
  controller.setOptions({ handsFree: true, autoSend: true, autoRead: true })
  let handsFreeText = null
  controller.setTranscriptHandler((text) => {
    handsFreeText = text
    controller.markThinking(0, text)
    return true
  })
  let handsFreeRequest
  speech.transcribe = async (request) => {
    handsFreeRequest = request
    return { ok: true, value: { text: 'hands free hello' } }
  }
  controller.startCall('session-1')
  const { processor } = await calibrateNextListener()
  const frameLength = 2048
  const silentFrame = new Float32Array(frameLength)
  const speechFrame = new Float32Array(frameLength).fill(0.2)
  const feed = (frame) => processor.onaudioprocess({ inputBuffer: { getChannelData: () => frame } })

  feed(silentFrame)
  feed(speechFrame)
  if (controller.state.get().phase !== 'recording') throw new Error('speech onset did not enter recording for discard')
  controller.discardListeningUtterance()
  if (controller.state.get().phase !== 'listening') {
    throw new Error('discarding a hands-free utterance did not return to listening: ' + controller.state.get().phase)
  }
  if (handsFreeText !== null) throw new Error('a discarded utterance produced a transcript')

  feed(silentFrame)
  feed(silentFrame)
  feed(speechFrame)
  if (controller.state.get().phase !== 'recording') throw new Error('speech onset did not enter recording')
  for (let index = 0; index < 7; index += 1) feed(silentFrame)
  if (controller.state.get().phase !== 'listening') {
    throw new Error('a short noise burst was not discarded: ' + controller.state.get().phase)
  }
  if (handsFreeText !== null) throw new Error('a short noise burst produced a transcript')

  for (let index = 0; index < 3; index += 1) feed(speechFrame)
  if (controller.state.get().phase !== 'recording') throw new Error('real speech did not enter recording')
  for (let index = 0; index < 7; index += 1) feed(silentFrame)
  for (let attempt = 0; attempt < 100 && controller.state.get().phase !== 'thinking'; attempt += 1) {
    await new Promise((resolve) => setTimeout(resolve, 5))
  }
  if (controller.state.get().phase !== 'thinking' || handsFreeText !== 'hands free hello') {
    throw new Error('hands-free utterance did not reach the transcript handler: ' + JSON.stringify(controller.state.get()))
  }
  if (!handsFreeRequest || typeof handsFreeRequest.audioBase64 !== 'string') {
    throw new Error('hands-free transcription did not send audio')
  }
  const handsFreeWav = Buffer.from(handsFreeRequest.audioBase64, 'base64')
  if (handsFreeWav.subarray(0, 4).toString() !== 'RIFF' || handsFreeWav.readUInt32LE(24) !== 16000) {
    throw new Error('hands-free audio is not a 16 kHz WAV')
  }
  if (!mediaTracks[mediaTracks.length - 1].stopped) {
    throw new Error('hands-free utterance did not release the microphone track')
  }

  fakeReadAloud.plan = async () => ({
    ok: true,
    value: { seq: 42, segments: [{ start: 0, end: 4 }], dispatchBelowMs: 0, sampleRate: 16000, voice: 'test' },
  })
  fakeReadAloud.synthesize = async function* () {
    yield { pcm: Buffer.from([0, 0, 0, 0]).toString('base64') }
  }
  controller.onReply(1, 'reply-1')
  const { processor: resumedProcessor } = await waitForNextListener()
  resumedProcessor.onaudioprocess({ inputBuffer: { getChannelData: () => speechFrame } })
  if (controller.state.get().phase !== 'recording') {
    throw new Error('resumed listening did not detect speech')
  }
  controller.stopListeningUtterance()
  for (let attempt = 0; attempt < 100 && controller.state.get().phase !== 'thinking'; attempt += 1) {
    await new Promise((resolve) => setTimeout(resolve, 5))
  }
  if (controller.state.get().phase !== 'thinking') {
    throw new Error('forcing the end of a hands-free utterance did not transcribe')
  }
  controller.hangUp()

  nextAudioContextSampleRate = 48000
  let wideText = null
  let wideRequest
  controller.setTranscriptHandler((text) => {
    wideText = text
    controller.markThinking(0, text)
    return true
  })
  speech.transcribe = async (request) => {
    wideRequest = request
    return { ok: true, value: { text: 'wide hello' } }
  }
  controller.startCall('session-1')
  const { context: wideContext, processor: wideProcessor } = await calibrateNextListener()
  if (wideContext.sampleRate !== 48000) throw new Error('hands-free capture did not use the 48 kHz context')
  const wideSilence = new Float32Array(2048)
  const wideSpeech = new Float32Array(2048).fill(0.2)
  const feedWide = (frame) => wideProcessor.onaudioprocess({ inputBuffer: { getChannelData: () => frame } })
  feedWide(wideSilence)
  feedWide(wideSilence)
  for (let index = 0; index < 5; index += 1) feedWide(wideSpeech)
  if (controller.state.get().phase !== 'recording') throw new Error('48 kHz speech onset was not detected')
  for (let index = 0; index < 19; index += 1) feedWide(wideSilence)
  for (let attempt = 0; attempt < 100 && controller.state.get().phase !== 'thinking'; attempt += 1) {
    await new Promise((resolve) => setTimeout(resolve, 5))
  }
  if (controller.state.get().phase !== 'thinking' || wideText !== 'wide hello') {
    throw new Error('48 kHz hands-free utterance did not transcribe')
  }
  if (!wideRequest || typeof wideRequest.audioBase64 !== 'string') {
    throw new Error('48 kHz utterance did not send audio')
  }
  const wideWav = Buffer.from(wideRequest.audioBase64, 'base64')
  if (wideWav.subarray(0, 4).toString() !== 'RIFF' || wideWav.readUInt32LE(24) !== 16000 || wideWav.length <= 44) {
    throw new Error('48 kHz audio was not resampled to a 16 kHz WAV')
  }
  controller.hangUp()

  nextAudioContextSampleRate = 16000
  const workingCatalog = speech.catalog
  speech.catalog = async () => { throw new Error('catalog unavailable') }
  controller.setOptions({ handsFree: true, autoSend: true, autoRead: true })
  const tracksBeforeCatalogFailure = mediaTracks.length
  controller.startCall('session-1')
  for (let attempt = 0; attempt < 100 && !controller.state.get().limitsLoaded; attempt += 1) {
    await new Promise((resolve) => setTimeout(resolve, 5))
  }
  if (!controller.state.get().limitsLoaded || controller.state.get().error?.key !== 'error.limits') {
    throw new Error('speech catalog failure was not reported: ' + JSON.stringify(controller.state.get()))
  }
  if (controller.state.get().phase !== 'ready' || mediaTracks.length !== tracksBeforeCatalogFailure) {
    throw new Error('speech catalog failure still auto-started hands-free listening')
  }
  controller.hangUp()
  speech.catalog = workingCatalog

  controller.setOptions({ handsFree: true, autoSend: true, autoRead: true })
  controller.startCall('session-1')
  const { processor: toggleProcessor } = await calibrateNextListener()
  const toggleSilence = new Float32Array(2048)
  const toggleSpeech = new Float32Array(2048).fill(0.2)
  toggleProcessor.onaudioprocess({ inputBuffer: { getChannelData: () => toggleSilence } })
  toggleProcessor.onaudioprocess({ inputBuffer: { getChannelData: () => toggleSpeech } })
  if (controller.state.get().phase !== 'recording') throw new Error('toggle test did not enter recording')
  const toggleTrack = mediaTracks[mediaTracks.length - 1]
  controller.setOptions({ handsFree: false })
  if (controller.state.get().phase !== 'ready' || !toggleTrack.stopped) {
    throw new Error('unchecking Hands-free while hearing did not release the microphone and return to ready: '
      + controller.state.get().phase)
  }
  controller.setOptions({ handsFree: true })
  await waitForNextListener()
  controller.hangUp()

  const quietSilence = new Float32Array(2048)
  const quietSpeech = new Float32Array(2048).fill(0.05)
  let quietText = null
  speech.transcribe = async () => ({ ok: true, value: { text: 'quiet hello' } })
  controller.setTranscriptHandler((text) => {
    quietText = text
    controller.markThinking(0, text)
    return true
  })
  controller.setOptions({ handsFree: true, autoSend: true, autoRead: true })
  controller.startCall('session-1')
  const { processor: quietProcessor } = await calibrateNextListener()
  const feedQuiet = (frame) => quietProcessor.onaudioprocess({ inputBuffer: { getChannelData: () => frame } })
  feedQuiet(quietSpeech)
  feedQuiet(quietSpeech)
  if (controller.state.get().phase !== 'recording') {
    throw new Error('quiet speech after calibration was not detected: ' + controller.state.get().phase)
  }
  for (let index = 0; index < 7; index += 1) feedQuiet(quietSilence)
  for (let attempt = 0; attempt < 100 && controller.state.get().phase !== 'thinking'; attempt += 1) {
    await waitTick()
  }
  if (controller.state.get().phase !== 'thinking' || quietText !== 'quiet hello') {
    throw new Error('quiet speech was not transcribed: ' + JSON.stringify(controller.state.get()))
  }
  controller.hangUp()

  const noiseFrame = new Float32Array(2048).fill(0.07)
  const noisySpeech = new Float32Array(2048).fill(0.2)
  let noiseText = null
  speech.transcribe = async () => ({ ok: true, value: { text: 'noise hello' } })
  controller.setTranscriptHandler((text) => {
    noiseText = text
    controller.markThinking(0, text)
    return true
  })
  controller.startCall('session-1')
  const { processor: noiseProcessor } = await calibrateNextListener({ calibrationFill: 0.07 })
  const feedNoise = (frame) => noiseProcessor.onaudioprocess({ inputBuffer: { getChannelData: () => frame } })
  for (let index = 0; index < 10; index += 1) feedNoise(noiseFrame)
  if (controller.state.get().phase !== 'listening') {
    throw new Error('steady calibrated room noise falsely triggered recording: ' + controller.state.get().phase)
  }
  for (let index = 0; index < 5; index += 1) feedNoise(noisySpeech)
  if (controller.state.get().phase !== 'recording') throw new Error('speech over calibrated room noise was not detected')
  for (let index = 0; index < 7; index += 1) feedNoise(noiseFrame)
  for (let attempt = 0; attempt < 100 && controller.state.get().phase !== 'thinking'; attempt += 1) {
    await waitTick()
  }
  if (controller.state.get().phase !== 'thinking' || noiseText !== 'noise hello') {
    throw new Error('speech over room noise did not endpoint and transcribe: ' + JSON.stringify(controller.state.get()))
  }
  controller.hangUp()

  let transientText = null
  speech.transcribe = async () => ({ ok: true, value: { text: 'transient hello' } })
  controller.setTranscriptHandler((text) => {
    transientText = text
    controller.markThinking(0, text)
    return true
  })
  controller.startCall('session-1')
  const { processor: transientProcessor } = await calibrateNextListener({ calibrationPattern: [0.2, 0, 0, 0] })
  const transientSpeech = new Float32Array(2048).fill(0.2)
  const transientSilence = new Float32Array(2048)
  const feedTransient = (frame) => transientProcessor.onaudioprocess({ inputBuffer: { getChannelData: () => frame } })
  feedTransient(transientSpeech)
  feedTransient(transientSpeech)
  if (controller.state.get().phase !== 'recording') {
    throw new Error('a transient in silent calibration suppressed later speech: ' + controller.state.get().phase)
  }
  for (let index = 0; index < 7; index += 1) feedTransient(transientSilence)
  for (let attempt = 0; attempt < 100 && controller.state.get().phase !== 'thinking'; attempt += 1) {
    await waitTick()
  }
  if (controller.state.get().phase !== 'thinking' || transientText !== 'transient hello') {
    throw new Error('speech after a transient calibration was not transcribed: ' + JSON.stringify(controller.state.get()))
  }
  controller.hangUp()

  nextAudioContextSampleRate = 48000
  let halfText = null
  speech.transcribe = async () => ({ ok: true, value: { text: 'half hello' } })
  controller.setTranscriptHandler((text) => {
    halfText = text
    controller.markThinking(0, text)
    return true
  })
  controller.startCall('session-1')
  const { context: halfContext, processor: halfProcessor } = await calibrateNextListener({
    calibrationPattern: [0.2, 0.2, 0.2, 0, 0, 0],
  })
  if (halfContext.sampleRate !== 48000) throw new Error('half-calibration test did not use the 48 kHz context')
  const halfSpeech = new Float32Array(2048).fill(0.2)
  const halfSilence = new Float32Array(2048)
  const feedHalf = (frame) => halfProcessor.onaudioprocess({ inputBuffer: { getChannelData: () => frame } })
  for (let index = 0; index < 5; index += 1) feedHalf(halfSpeech)
  if (controller.state.get().phase !== 'recording') {
    throw new Error('half-speech calibration suppressed later speech: ' + controller.state.get().phase)
  }
  for (let index = 0; index < 19; index += 1) feedHalf(halfSilence)
  for (let attempt = 0; attempt < 100 && controller.state.get().phase !== 'thinking'; attempt += 1) {
    await waitTick()
  }
  if (controller.state.get().phase !== 'thinking' || halfText !== 'half hello') {
    throw new Error('speech after a half-speech calibration was not transcribed: ' + JSON.stringify(controller.state.get()))
  }
  controller.hangUp()
  nextAudioContextSampleRate = 16000

  controller.setOptions({ handsFree: true, autoSend: true, autoRead: true })
  controller.startCall('session-1')
  const { processor: lowNoiseProcessor } = await calibrateNextListener()
  const lowNoise = new Float32Array(2048).fill(0.03)
  const feedLowNoise = (frame) => lowNoiseProcessor.onaudioprocess({ inputBuffer: { getChannelData: () => frame } })
  for (let index = 0; index < 10; index += 1) feedLowNoise(lowNoise)
  if (controller.state.get().phase !== 'listening') {
    throw new Error('post-calibration low-level noise triggered recording: ' + controller.state.get().phase)
  }
  controller.hangUp()

  let startupText = null
  speech.transcribe = async () => ({ ok: true, value: { text: 'startup hello' } })
  controller.setTranscriptHandler((text) => {
    startupText = text
    controller.markThinking(0, text)
    return true
  })
  controller.startCall('session-1')
  const { processor: startupProcessor } = await calibrateNextListener({ calibrationPattern: [0, 0, 0.07, 0.07] })
  const startupNoise = new Float32Array(2048).fill(0.07)
  const startupSpeech = new Float32Array(2048).fill(0.2)
  const feedStartup = (frame) => startupProcessor.onaudioprocess({ inputBuffer: { getChannelData: () => frame } })
  for (let index = 0; index < 10; index += 1) feedStartup(startupNoise)
  if (controller.state.get().phase !== 'listening') {
    throw new Error('quiet-start calibration failed to learn room noise: ' + controller.state.get().phase)
  }
  feedStartup(startupSpeech)
  feedStartup(startupSpeech)
  if (controller.state.get().phase !== 'recording') {
    throw new Error('speech after quiet-start calibration was not detected')
  }
  for (let index = 0; index < 7; index += 1) feedStartup(startupNoise)
  for (let attempt = 0; attempt < 100 && controller.state.get().phase !== 'thinking'; attempt += 1) {
    await waitTick()
  }
  if (controller.state.get().phase !== 'thinking' || startupText !== 'startup hello') {
    throw new Error('quiet-start calibration speech was not endpointed and transcribed: ' + JSON.stringify(controller.state.get()))
  }
  controller.hangUp()

  nextAudioContextSampleRate = 48000
  controller.startCall('session-1')
  const { processor: startup48Processor } = await calibrateNextListener({
    calibrationPattern: [0, 0, 0.07, 0.07, 0.07, 0.07],
  })
  const startup48Noise = new Float32Array(2048).fill(0.07)
  for (let index = 0; index < 10; index += 1) {
    startup48Processor.onaudioprocess({ inputBuffer: { getChannelData: () => startup48Noise } })
  }
  if (controller.state.get().phase !== 'listening') {
    throw new Error('48 kHz quiet-start calibration failed to learn room noise: ' + controller.state.get().phase)
  }
  controller.hangUp()
  nextAudioContextSampleRate = 16000

  let cappedText = null
  speech.transcribe = async () => ({ ok: true, value: { text: 'capped hello' } })
  controller.setTranscriptHandler((text) => {
    cappedText = text
    controller.markThinking(0, text)
    return true
  })
  controller.startCall('session-1')
  const { processor: cappedProcessor } = await calibrateNextListener({ calibrationPattern: [0.2, 0.2, 0.2, 0.2] })
  const cappedSpeech = new Float32Array(2048).fill(0.2)
  const cappedSilence = new Float32Array(2048)
  const feedCapped = (frame) => cappedProcessor.onaudioprocess({ inputBuffer: { getChannelData: () => frame } })
  feedCapped(cappedSpeech)
  feedCapped(cappedSpeech)
  if (controller.state.get().phase !== 'recording') {
    throw new Error('speech was suppressed by an all-speech calibration: ' + controller.state.get().phase)
  }
  for (let index = 0; index < 7; index += 1) feedCapped(cappedSilence)
  for (let attempt = 0; attempt < 100 && controller.state.get().phase !== 'thinking'; attempt += 1) {
    await waitTick()
  }
  if (controller.state.get().phase !== 'thinking' || cappedText !== 'capped hello') {
    throw new Error('speech after an all-speech calibration was not transcribed: ' + JSON.stringify(controller.state.get()))
  }
  controller.hangUp()

  let bandText = null
  speech.transcribe = async () => ({ ok: true, value: { text: 'band hello' } })
  controller.setTranscriptHandler((text) => {
    bandText = text
    controller.markThinking(0, text)
    return true
  })
  controller.startCall('session-1')
  const { processor: bandProcessor } = await calibrateNextListener()
  const bandNoise = new Float32Array(2048).fill(0.025)
  const bandSpeech = new Float32Array(2048).fill(0.2)
  const feedBand = (frame) => bandProcessor.onaudioprocess({ inputBuffer: { getChannelData: () => frame } })
  for (let index = 0; index < 10; index += 1) feedBand(bandNoise)
  if (controller.state.get().phase !== 'listening') {
    throw new Error('sub-threshold room noise triggered recording: ' + controller.state.get().phase)
  }
  feedBand(bandSpeech)
  feedBand(bandSpeech)
  if (controller.state.get().phase !== 'recording') throw new Error('band test speech was not detected')
  for (let index = 0; index < 7; index += 1) feedBand(bandNoise)
  for (let attempt = 0; attempt < 100 && controller.state.get().phase !== 'thinking'; attempt += 1) {
    await waitTick()
  }
  if (controller.state.get().phase !== 'thinking' || bandText !== 'band hello') {
    throw new Error('sub-threshold ambient noise blocked endpointing: ' + JSON.stringify(controller.state.get()))
  }
  controller.hangUp()

  let reuseHandlerCalls = 0
  speech.transcribe = async () => ({ ok: true, value: { text: '' } })
  controller.setTranscriptHandler(() => {
    reuseHandlerCalls += 1
    return false
  })
  controller.setOptions({ handsFree: true, autoSend: true, autoRead: true })
  controller.startCall('session-1')
  const { processor: reuseProcessor } = await calibrateNextListener({ calibrationFill: 0.07 })
  const reuseNoise = new Float32Array(2048).fill(0.07)
  const reuseSpeech = new Float32Array(2048).fill(0.2)
  const feedReuse = (frame) => reuseProcessor.onaudioprocess({ inputBuffer: { getChannelData: () => frame } })
  for (let index = 0; index < 5; index += 1) feedReuse(reuseSpeech)
  if (controller.state.get().phase !== 'recording') throw new Error('non-zero floor reuse test did not enter recording')
  for (let index = 0; index < 7; index += 1) feedReuse(reuseNoise)
  const { processor: reuseRetryProcessor } = await waitForNextListener()
  const feedReuseRetry = (frame) => reuseRetryProcessor.onaudioprocess({ inputBuffer: { getChannelData: () => frame } })
  for (let index = 0; index < 10; index += 1) feedReuseRetry(reuseNoise)
  if (controller.state.get().phase !== 'listening') {
    throw new Error('carried non-zero noise floor was not applied to the next listening window: ' + controller.state.get().phase)
  }
  if (reuseHandlerCalls !== 0) throw new Error('empty automatic transcript should not call the handler')
  controller.hangUp()

  let resetText = null
  speech.transcribe = async () => ({ ok: true, value: { text: 'reset hello' } })
  controller.setTranscriptHandler((text) => {
    resetText = text
    controller.markThinking(0, text)
    return true
  })
  controller.startCall('session-1')
  const { processor: resetProcessor } = await calibrateNextListener()
  const resetQuiet = new Float32Array(2048).fill(0.05)
  const resetSilence = new Float32Array(2048)
  const feedReset = (frame) => resetProcessor.onaudioprocess({ inputBuffer: { getChannelData: () => frame } })
  feedReset(resetQuiet)
  feedReset(resetQuiet)
  if (controller.state.get().phase !== 'recording') {
    throw new Error('a new call inherited the previous call noise floor: ' + controller.state.get().phase)
  }
  for (let index = 0; index < 7; index += 1) feedReset(resetSilence)
  for (let attempt = 0; attempt < 100 && controller.state.get().phase !== 'thinking'; attempt += 1) {
    await waitTick()
  }
  if (controller.state.get().phase !== 'thinking' || resetText !== 'reset hello') {
    throw new Error('quiet speech after a floor reset was not transcribed: ' + JSON.stringify(controller.state.get()))
  }
  controller.hangUp()

  let emptyHandlerCalls = 0
  speech.transcribe = async () => ({ ok: true, value: { text: '' } })
  controller.setTranscriptHandler(() => {
    emptyHandlerCalls += 1
    return false
  })
  controller.setOptions({ handsFree: true, autoSend: true, autoRead: true })
  controller.startCall('session-1')
  let { processor: emptyProcessor } = await calibrateNextListener()
  const emptySpeech = new Float32Array(2048).fill(0.2)
  const emptySilence = new Float32Array(2048)
  const feedEmptyRound = async () => {
    const feed = (frame) => emptyProcessor.onaudioprocess({ inputBuffer: { getChannelData: () => frame } })
    feed(emptySpeech)
    feed(emptySpeech)
    if (controller.state.get().phase !== 'recording') throw new Error('empty-result test did not enter recording')
    for (let index = 0; index < 7; index += 1) feed(emptySilence)
  }
  await feedEmptyRound()
  let nextEmpty = await waitForNextListener()
  emptyProcessor = nextEmpty.processor
  if (controller.state.get().phase !== 'listening' || controller.state.get().error !== null) {
    throw new Error('an empty automatic transcript did not resume listening: ' + JSON.stringify(controller.state.get()))
  }
  if (controller.emptyAutoTurns !== 1 || emptyHandlerCalls !== 0) {
    throw new Error('empty automatic transcript handling was incorrect')
  }
  await feedEmptyRound()
  nextEmpty = await waitForNextListener()
  emptyProcessor = nextEmpty.processor
  if (controller.emptyAutoTurns !== 2) throw new Error('second empty automatic transcript did not auto-continue')
  await feedEmptyRound()
  for (let attempt = 0; attempt < 100; attempt += 1) {
    const current = controller.state.get()
    if (current.phase === 'ready' && current.error?.key === 'error.emptyTranscript') break
    await waitTick()
  }
  if (controller.state.get().phase !== 'ready' || controller.state.get().error?.key !== 'error.emptyTranscript'
    || controller.emptyAutoTurns !== 3) {
    throw new Error('three empty automatic transcripts did not stop with an error: ' + JSON.stringify(controller.state.get()))
  }
  controller.retryListening()
  const retriedEmpty = await waitForNextListener()
  emptyProcessor = retriedEmpty.processor
  if (controller.state.get().phase !== 'listening' || controller.emptyAutoTurns !== 0) {
    throw new Error('Listen after the empty-transcript limit did not reset and resume')
  }
  controller.hangUp()

  controller.setOptions({ handsFree: true, autoSend: true, autoRead: true })
  const tracksBeforeCalibrationTimeout = mediaTracks.length
  controller.startCall('session-1')
  for (let attempt = 0; attempt < 700; attempt += 1) {
    const current = controller.state.get()
    if (current.phase === 'ready' && current.error) break
    await waitTick()
  }
  if (controller.state.get().phase !== 'ready' || controller.state.get().error?.key !== 'error.audioUnavailable') {
    throw new Error('calibration timeout did not surface an audio error: ' + JSON.stringify(controller.state.get()))
  }
  if (controller.listener !== null || mediaTracks.length <= tracksBeforeCalibrationTimeout
    || !mediaTracks[mediaTracks.length - 1].stopped) {
    throw new Error('calibration timeout did not release the listener and microphone')
  }
  controller.hangUp()

  nextAudioContextMode = 'hanging'
  const tracksBeforeResumeTimeout = mediaTracks.length
  controller.startCall('session-1')
  for (let attempt = 0; attempt < 500; attempt += 1) {
    const current = controller.state.get()
    if (current.phase === 'ready' && current.error) break
    await waitTick()
  }
  if (controller.state.get().phase !== 'ready' || controller.state.get().error?.key !== 'error.audioUnavailable') {
    throw new Error('suspended AudioContext resume timeout was not reported: ' + JSON.stringify(controller.state.get()))
  }
  if (controller.listener !== null || mediaTracks.length !== tracksBeforeResumeTimeout) {
    throw new Error('resume timeout acquired a microphone or left the listener active')
  }
  controller.hangUp()
  nextAudioContextMode = 'running'

  speech.catalog = async () => ({ ok: true, value: { maxDurationSeconds: 0.5, maxAudioBytes: 1000000 } })
  let maxText = null
  speech.transcribe = async () => ({ ok: true, value: { text: 'max hello' } })
  controller.setTranscriptHandler((text) => {
    maxText = text
    controller.markThinking(0, text)
    return true
  })
  controller.setOptions({ handsFree: true, autoSend: true, autoRead: true })
  controller.startCall('session-1')
  const { processor: maxProcessor } = await calibrateNextListener()
  const maxSpeech = new Float32Array(2048).fill(0.2)
  for (let index = 0; index < 4; index += 1) {
    maxProcessor.onaudioprocess({ inputBuffer: { getChannelData: () => maxSpeech } })
  }
  for (let attempt = 0; attempt < 100 && controller.state.get().phase !== 'thinking'; attempt += 1) {
    await waitTick()
  }
  if (controller.state.get().phase !== 'thinking' || maxText !== 'max hello') {
    throw new Error('max-duration speech end was not transcribed: ' + JSON.stringify(controller.state.get()))
  }
  controller.hangUp()

  let maxBlipTranscribeCalls = 0
  let maxBlipHandlerCalls = 0
  speech.transcribe = async () => {
    maxBlipTranscribeCalls += 1
    return { ok: true, value: { text: 'should not happen' } }
  }
  controller.setTranscriptHandler(() => {
    maxBlipHandlerCalls += 1
    return false
  })
  controller.startCall('session-1')
  const { processor: maxBlipProcessor } = await calibrateNextListener()
  const maxBlipSpeech = new Float32Array(2048).fill(0.2)
  const maxBlipSilence = new Float32Array(2048)
  maxBlipProcessor.onaudioprocess({ inputBuffer: { getChannelData: () => maxBlipSpeech } })
  if (controller.state.get().phase !== 'recording') throw new Error('max-duration blip test did not enter recording')
  for (let index = 0; index < 3; index += 1) {
    maxBlipProcessor.onaudioprocess({ inputBuffer: { getChannelData: () => maxBlipSilence } })
  }
  for (let attempt = 0; attempt < 100 && controller.state.get().phase !== 'listening'; attempt += 1) {
    await waitTick()
  }
  if (controller.state.get().phase !== 'listening' || maxBlipTranscribeCalls !== 0 || maxBlipHandlerCalls !== 0) {
    throw new Error('max-duration short speech was not discarded: ' + JSON.stringify(controller.state.get()))
  }
  controller.hangUp()
  speech.catalog = workingCatalog

  let cap30Text = null
  let cap30Request = null
  speech.transcribe = async (request) => {
    cap30Request = request
    return { ok: true, value: { text: 'cap30 hello' } }
  }
  controller.setTranscriptHandler((text) => {
    cap30Text = text
    controller.markThinking(0, text)
    return true
  })
  controller.setOptions({ handsFree: true, autoSend: true, autoRead: true })
  controller.startCall('session-1')
  const { processor: cap30Processor } = await calibrateNextListener()
  const cap30Speech = new Float32Array(2048).fill(0.2)
  for (let index = 0; index < 235; index += 1) {
    cap30Processor.onaudioprocess({ inputBuffer: { getChannelData: () => cap30Speech } })
  }
  for (let attempt = 0; attempt < 100 && controller.state.get().phase !== 'thinking'; attempt += 1) {
    await waitTick()
  }
  if (controller.state.get().phase !== 'thinking' || cap30Text !== 'cap30 hello') {
    throw new Error('30s local capture cap did not transcribe: ' + JSON.stringify(controller.state.get()))
  }
  if (!cap30Request || typeof cap30Request.audioBase64 !== 'string') {
    throw new Error('30s local capture did not send audio')
  }
  const cap30Wav = Buffer.from(cap30Request.audioBase64, 'base64')
  if (cap30Wav.length !== 44 + 30 * 16000 * 2) {
    throw new Error('30s local capture was not capped to 30 seconds: ' + cap30Wav.length)
  }
  controller.hangUp()

  // Voice barge-in: require sustained speech, abort TTS, and capture the new utterance.
  const bargeSpeech = new Float32Array(2048).fill(0.2)
  const bargeSilence = new Float32Array(2048)
  let shortBargeHandlerCalls = 0
  speech.transcribe = async () => ({ ok: true, value: { text: 'should not be sent' } })
  controller.setTranscriptHandler(() => {
    shortBargeHandlerCalls += 1
    return true
  })
  await openCalibratedCall()
  const shortBargeReading = await startBargeReading({ turn: 1, messageId: 'reply-short-barge' })
  if (controller.state.get().bargeArmed !== true) throw new Error('barge-in monitor was not marked armed')
  const feedShortBarge = (frame) => shortBargeReading.processor.onaudioprocess({ inputBuffer: { getChannelData: () => frame } })
  feedShortBarge(bargeSpeech)
  feedShortBarge(bargeSilence)
  feedShortBarge(bargeSilence)
  feedShortBarge(bargeSpeech)
  feedShortBarge(bargeSpeech)
  if (controller.state.get().phase !== 'recording') {
    throw new Error('sustained speech did not barge in for the short-utterance check: ' + controller.state.get().phase)
  }
  if (controller.state.get().bargeArmed !== false) throw new Error('barge-in stayed armed after onset')
  await waitForCondition(() => shortBargeReading.isAborted(), 'TTS abort on short barge-in')
  for (let index = 0; index < 7; index += 1) feedShortBarge(bargeSilence)
  await waitForCondition(() => controller.state.get().phase === 'listening', 'short barge-in discard')
  if (shortBargeHandlerCalls !== 0) throw new Error('a barge-in that stopped immediately still produced a transcript')
  if (controller.state.get().notice !== 'notice.replyStopped') {
    throw new Error('the interrupted reading was not reported as stopped: ' + JSON.stringify(controller.state.get()))
  }
  // A later short blip in the promoted listening window must not repeat the stopped notice.
  feedShortBarge(bargeSpeech)
  if (controller.state.get().phase !== 'recording') throw new Error('promoted listener did not detect the follow-up blip')
  for (let index = 0; index < 7; index += 1) feedShortBarge(bargeSilence)
  await waitForCondition(() => controller.state.get().phase === 'listening', 'follow-up short blip discard')
  if (controller.state.get().notice !== null) {
    throw new Error('the reading-stopped notice repeated for a later short blip: ' + JSON.stringify(controller.state.get()))
  }
  controller.hangUp()

  const bargeHandlerTexts = []
  speech.transcribe = async () => ({ ok: true, value: { text: 'barge followup' } })
  controller.setTranscriptHandler((text) => {
    bargeHandlerTexts.push(text)
    controller.markThinking(1, text)
    return true
  })
  await openCalibratedCall()
  const bargeReading = await startBargeReading({ turn: 1, messageId: 'reply-barge' })
  if (controller.state.get().bargeArmed !== true) throw new Error('barge-in monitor was not armed during TTS')
  const feedBarge = (frame) => bargeReading.processor.onaudioprocess({ inputBuffer: { getChannelData: () => frame } })
  feedBarge(bargeSpeech)
  feedBarge(bargeSilence)
  feedBarge(bargeSilence)
  if (controller.state.get().phase !== 'speaking') {
    throw new Error('a short loud burst interrupted TTS before barge-in confirmation: ' + controller.state.get().phase)
  }
  feedBarge(bargeSpeech)
  if (controller.state.get().phase !== 'speaking') {
    throw new Error('barge-in fired before the sustained-speech threshold: ' + controller.state.get().phase)
  }
  feedBarge(bargeSpeech)
  if (controller.state.get().phase !== 'recording') {
    throw new Error('sustained speech did not barge in during TTS: ' + controller.state.get().phase)
  }
  await waitForCondition(() => bargeReading.isAborted(), 'TTS abort on barge-in')
  // The onset confirmation is not enough by itself: post-onset speech must reach the normal minimum.
  feedBarge(bargeSpeech)
  feedBarge(bargeSpeech)
  for (let index = 0; index < 7; index += 1) feedBarge(bargeSilence)
  await waitForCondition(
    () => controller.state.get().phase === 'thinking' && bargeHandlerTexts.includes('barge followup'),
    'barge-in utterance transcription',
  )
  if (controller.listener !== null) throw new Error('barge-in listener survived its utterance')
  if (!mediaTracks[mediaTracks.length - 1].stopped) throw new Error('barge-in utterance did not release the microphone')
  controller.hangUp()

  // TTS finishing promotes the live barge-in listener instead of reacquiring the microphone.
  await openCalibratedCall()
  const ttsHandlerTexts = []
  let afterTtsRequest = null
  speech.transcribe = async (request) => {
    afterTtsRequest = request
    return { ok: true, value: { text: 'after tts' } }
  }
  controller.setTranscriptHandler((text) => {
    ttsHandlerTexts.push(text)
    controller.markThinking(1, text)
    return true
  })
  const finishReading = await startBargeReading({ turn: 2, messageId: 'reply-finish' })
  if (controller.state.get().bargeArmed !== true) throw new Error('barge-in monitor was not armed before TTS finish')
  const promotedListener = finishReading.listener
  finishReading.releaseTts()
  await waitForCondition(() => controller.state.get().phase === 'listening', 'listening after TTS promotion')
  if (controller.state.get().bargeArmed !== false) throw new Error('barge-in stayed armed after promotion to listening')
  if (controller.listener !== promotedListener) {
    throw new Error('TTS finish replaced the barge-in listener instead of promoting it')
  }
  if (controller.listener.bargeIn !== false || controller.listener.active !== true) {
    throw new Error('promoted barge-in listener is not in normal listening state')
  }
  finishReading.processor.onaudioprocess({ inputBuffer: { getChannelData: () => bargeSpeech } })
  if (controller.state.get().phase !== 'recording') {
    throw new Error('promoted barge-in listener did not detect speech: ' + controller.state.get().phase)
  }
  controller.stopListeningUtterance()
  await waitForCondition(
    () => controller.state.get().phase === 'thinking' && ttsHandlerTexts.includes('after tts'),
    'transcription from promoted barge-in listener',
  )
  if (!afterTtsRequest || typeof afterTtsRequest.audioBase64 !== 'string') {
    throw new Error('promoted barge-in listener did not send audio for transcription')
  }
  controller.hangUp()

  // Stop speaking while TTS is active promotes the barge-in listener and aborts playback.
  await openCalibratedCall()
  const stopReading = await startBargeReading({ turn: 3, messageId: 'reply-stop' })
  if (controller.state.get().bargeArmed !== true) throw new Error('barge-in monitor was not armed before Stop speaking')
  const stopListener = stopReading.listener
  controller.interruptSpeech()
  if (controller.state.get().phase !== 'listening') {
    throw new Error('Stop speaking did not return to listening: ' + controller.state.get().phase)
  }
  if (controller.state.get().bargeArmed !== false) throw new Error('barge-in stayed armed after Stop speaking')
  if (controller.listener !== stopListener || controller.listener.bargeIn !== false || controller.listener.active !== true) {
    throw new Error('Stop speaking did not promote the live barge-in listener')
  }
  if (!stopReading.isAborted()) throw new Error('Stop speaking did not abort TTS')
  controller.hangUp()

  // Turning Hands-free off while TTS is active releases the barge-in listener and finishes reading.
  await openCalibratedCall()
  const offReading = await startBargeReading({ turn: 4, messageId: 'reply-hf-off' })
  if (controller.state.get().bargeArmed !== true) throw new Error('barge-in monitor was not armed before Hands-free off')
  controller.setOptions({ handsFree: false })
  if (controller.state.get().phase !== 'speaking') {
    throw new Error('turning Hands-free off cancelled the current reply: ' + controller.state.get().phase)
  }
  if (controller.listener !== null) throw new Error('barge-in listener survived turning Hands-free off')
  if (controller.state.get().bargeArmed !== false) throw new Error('barge-in stayed armed after Hands-free off')
  offReading.releaseTts()
  await waitForCondition(() => controller.state.get().phase === 'ready', 'ready after TTS with Hands-free off')
  controller.hangUp()
  controller.setOptions({ handsFree: true })

  // Enabling Hands-free during a reply arms a fresh barge-in monitor for that same reply.
  await openCalibratedCall()
  const rearmTexts = []
  speech.transcribe = async () => ({ ok: true, value: { text: 'mid reply' } })
  controller.setTranscriptHandler((text) => {
    rearmTexts.push(text)
    controller.markThinking(1, text)
    return true
  })
  await startBargeReading({ turn: 1, messageId: 'reply-rearm' })
  if (controller.state.get().bargeArmed !== true) throw new Error('barge-in monitor was not armed before mid-reply toggle')
  controller.setOptions({ handsFree: false })
  if (controller.state.get().phase !== 'speaking' || controller.listener !== null
    || controller.state.get().bargeArmed !== false) {
    throw new Error('turning Hands-free off did not disarm the mid-reply barge-in monitor')
  }
  controller.setOptions({ handsFree: true })
  const { processor: rearmProcessor } = await waitForNextProcessor()
  await waitForCondition(
    () => controller.state.get().bargeArmed === true && controller.listener !== null
      && controller.listener.bargeIn && controller.listener.active,
    'barge-in re-arm after Hands-free on',
  )
  const feedRearm = (frame) => rearmProcessor.onaudioprocess({ inputBuffer: { getChannelData: () => frame } })
  feedRearm(bargeSpeech)
  feedRearm(bargeSpeech)
  if (controller.state.get().phase !== 'recording') {
    throw new Error('re-armed barge-in monitor did not detect speech: ' + controller.state.get().phase)
  }
  feedRearm(bargeSpeech)
  feedRearm(bargeSpeech)
  for (let index = 0; index < 7; index += 1) feedRearm(bargeSilence)
  await waitForCondition(
    () => controller.state.get().phase === 'thinking' && rearmTexts.includes('mid reply'),
    'transcription after mid-reply re-arm',
  )
  controller.hangUp()

  // Barge sensitivity: standard ignores quieter speech; sensitive lets normal volume interrupt.
  await openCalibratedCall()
  controller.setOptions({ bargeSensitive: false })
  const quietReading = await startBargeReading({ turn: 1, messageId: 'reply-sensitivity' })
  if (controller.state.get().bargeArmed !== true) throw new Error('barge-in monitor was not armed for the sensitivity check')
  const feedSensitive = (frame) => quietReading.processor.onaudioprocess({ inputBuffer: { getChannelData: () => frame } })
  const sensitivitySpeech = new Float32Array(2048).fill(0.04)
  feedSensitive(sensitivitySpeech)
  feedSensitive(sensitivitySpeech)
  if (controller.state.get().phase !== 'speaking') {
    throw new Error('standard barge sensitivity accepted quiet speech: ' + controller.state.get().phase)
  }
  controller.setOptions({ bargeSensitive: true })
  feedSensitive(sensitivitySpeech)
  feedSensitive(sensitivitySpeech)
  if (controller.state.get().phase !== 'recording') {
    throw new Error('sensitive barge-in did not accept quiet speech: ' + controller.state.get().phase)
  }
  controller.hangUp()
  controller.setOptions({ bargeSensitive: true })

  // Switching to conservative sensitivity resets an in-progress onset candidate.
  await openCalibratedCall()
  controller.setOptions({ bargeSensitive: true })
  const resetBargeReading = await startBargeReading({ turn: 1, messageId: 'reply-sensitivity-reset' })
  const feedSensitivityReset = (frame) => resetBargeReading.processor.onaudioprocess({ inputBuffer: { getChannelData: () => frame } })
  const quietResetSpeech = new Float32Array(2048).fill(0.04)
  const louderResetSpeech = new Float32Array(2048).fill(0.07)
  feedSensitivityReset(quietResetSpeech)
  controller.setOptions({ bargeSensitive: false })
  feedSensitivityReset(louderResetSpeech)
  if (controller.state.get().phase !== 'speaking') {
    throw new Error('switching to standard sensitivity did not reset the onset candidate: ' + controller.state.get().phase)
  }
  feedSensitivityReset(louderResetSpeech)
  if (controller.state.get().phase !== 'recording') {
    throw new Error('standard barge-in did not trigger after the reset: ' + controller.state.get().phase)
  }
  controller.hangUp()
  controller.setOptions({ bargeSensitive: true })

  // Voice interruption during thinking cancels the Host turn and transcribes the new utterance.
  await openCalibratedCall()
  controller.setThinkingBargeAllowed(true)
  controller.setOptions({ fastChat: false })
  const thinkingTexts = []
  speech.transcribe = async () => ({ ok: true, value: { text: 'thinking interrupt' } })
  controller.setTranscriptHandler((text) => {
    thinkingTexts.push(text)
    controller.markThinking(1, text)
    return true
  })
  controller.markThinking(0, 'original')
  controller.armThinkingBargeIn()
  const { processor: thinkingProcessor } = await waitForNextProcessor()
  await waitForCondition(
    () => controller.state.get().phase === 'thinking' && controller.state.get().bargeArmed === true
      && controller.listener !== null && controller.listener.bargeIn && controller.listener.active,
    'thinking barge-in monitor activation',
  )
  modelCancelRequests.length = 0
  const feedThinking = (frame) => thinkingProcessor.onaudioprocess({ inputBuffer: { getChannelData: () => frame } })
  feedThinking(bargeSpeech)
  feedThinking(bargeSpeech)
  if (controller.state.get().phase !== 'recording') {
    throw new Error('speech during thinking did not enter recording: ' + controller.state.get().phase)
  }
  await waitForCondition(() => modelCancelRequests.length === 1, 'thinking barge-in Host cancel')
  if (controller.state.get().bargeArmed !== false) throw new Error('thinking barge-in stayed armed after onset')
  feedThinking(bargeSpeech)
  feedThinking(bargeSpeech)
  for (let index = 0; index < 7; index += 1) feedThinking(bargeSilence)
  await waitForCondition(
    () => controller.state.get().phase === 'thinking' && thinkingTexts.includes('thinking interrupt'),
    'thinking barge-in transcription',
  )
  if (controller.state.get().awaitingTurn !== 1) {
    throw new Error('thinking barge-in did not advance the reply floor: ' + JSON.stringify(controller.state.get()))
  }
  controller.hangUp()

  // A confirmed but immediately-ending thinking barge is discarded and reports that thinking stopped.
  await openCalibratedCall()
  controller.setThinkingBargeAllowed(true)
  let discardedThinkingHandlerCalls = 0
  speech.transcribe = async () => ({ ok: true, value: { text: 'should not be sent' } })
  controller.setTranscriptHandler(() => {
    discardedThinkingHandlerCalls += 1
    return true
  })
  controller.markThinking(0, 'original short')
  controller.armThinkingBargeIn()
  const { processor: discardThinkingProcessor } = await waitForNextProcessor()
  await waitForCondition(
    () => controller.state.get().phase === 'thinking' && controller.state.get().bargeArmed === true
      && controller.listener !== null && controller.listener.bargeIn && controller.listener.active,
    'thinking barge-in monitor activation for discard',
  )
  modelCancelRequests.length = 0
  const feedDiscardThinking = (frame) => discardThinkingProcessor.onaudioprocess({ inputBuffer: { getChannelData: () => frame } })
  feedDiscardThinking(bargeSpeech)
  feedDiscardThinking(bargeSpeech)
  if (controller.state.get().phase !== 'recording') {
    throw new Error('thinking barge-in discard check did not record: ' + controller.state.get().phase)
  }
  await waitForCondition(() => modelCancelRequests.length === 1, 'thinking barge-in discard Host cancel')
  for (let index = 0; index < 7; index += 1) feedDiscardThinking(bargeSilence)
  await waitForCondition(() => controller.state.get().phase === 'listening', 'thinking barge-in discard')
  if (discardedThinkingHandlerCalls !== 0) throw new Error('a discarded thinking barge produced a transcript')
  if (controller.state.get().notice !== 'notice.thinkingStopped') {
    throw new Error('the interrupted thinking was not reported: ' + JSON.stringify(controller.state.get()))
  }
  controller.hangUp()

  // Thinking barge permission/hands-free changes disarm the monitor; Interrupt reply disposes it and resumes listening.
  await openCalibratedCall()
  controller.setThinkingBargeAllowed(true)
  controller.setOptions({ fastChat: false })
  controller.markThinking(0, 'lifecycle thinking')
  controller.armThinkingBargeIn()
  await waitForNextProcessor()
  await waitForCondition(
    () => controller.state.get().phase === 'thinking' && controller.state.get().bargeArmed === true
      && controller.listener !== null && controller.listener.bargeIn,
    'thinking monitor activation for lifecycle',
  )
  controller.setThinkingBargeAllowed(false)
  await waitForCondition(
    () => controller.listener === null && controller.state.get().bargeArmed === false
      && controller.state.get().phase === 'thinking',
    'thinking monitor disarm after permission loss',
  )
  controller.setThinkingBargeAllowed(true)
  controller.armThinkingBargeIn()
  await waitForNextProcessor()
  await waitForCondition(
    () => controller.listener !== null && controller.listener.bargeIn && controller.state.get().bargeArmed === true,
    'thinking monitor re-arm after permission return',
  )
  controller.setOptions({ handsFree: false })
  await waitForCondition(
    () => controller.listener === null && controller.state.get().bargeArmed === false
      && controller.state.get().phase === 'thinking',
    'thinking monitor disposal when Hands-free is turned off',
  )
  controller.setOptions({ handsFree: true })
  const { processor: rearmedThinkingProcessor } = await waitForNextProcessor()
  await waitForCondition(
    () => controller.listener !== null && controller.listener.bargeIn && controller.state.get().bargeArmed === true,
    'thinking monitor re-arm when Hands-free is turned back on',
  )
  controller.setThinkingBargeGuard(() => false)
  modelCancelRequests.length = 0
  const feedGuardedThinking = (frame) => rearmedThinkingProcessor.onaudioprocess({ inputBuffer: { getChannelData: () => frame } })
  feedGuardedThinking(bargeSpeech)
  feedGuardedThinking(bargeSpeech)
  await waitForCondition(
    () => controller.listener === null && controller.state.get().phase === 'thinking'
      && controller.state.get().bargeArmed === false,
    'thinking monitor guard dropping a barge when cancellation is no longer permitted',
  )
  if (modelCancelRequests.length !== 0) throw new Error('the thinking barge guard still cancelled the turn')
  controller.setThinkingBargeGuard(null)
  controller.setThinkingBargeAllowed(true)
  controller.armThinkingBargeIn()
  await waitForNextProcessor()
  await waitForCondition(
    () => controller.listener !== null && controller.listener.bargeIn && controller.state.get().bargeArmed === true,
    'thinking monitor re-arm after guard clearance',
  )
  modelCancelRequests.length = 0
  controller.cancelWaiting()
  await waitForCondition(() => modelCancelRequests.length === 1, 'Interrupt reply cancel with a thinking monitor')
  await waitForPhase('listening')
  if (controller.listener === null || controller.listener.bargeIn || controller.state.get().bargeArmed) {
    throw new Error('Interrupt reply did not dispose the thinking monitor and start normal listening')
  }
  controller.hangUp()
  controller.setThinkingBargeGuard(null)

  // Fast chat: lower reasoning effort for the call, then restore the prior selection.
  modelSelectionRequests.length = 0
  modelCancelRequests.length = 0
  controller.setOptions({ handsFree: false, autoSend: true, autoRead: true, fastChat: true })
  controller.startCall('session-1')
  await waitForCondition(() => controller.state.get().limitsLoaded, 'speech limits before Fast chat')
  const maxSelection = { provider: 'deepseek-account', model: 'deepseek-flash', reasoningEffort: 'max' }
  controller.setCurrentModelSelection(maxSelection)
  controller.ensureFastChat('session-1')
  await waitForCondition(() => controller.state.get().fastChatState === 'applied', 'Fast chat application')
  if (modelSelectionRequests.length !== 1) {
    throw new Error('Fast chat did not send exactly one model-selection request: ' + JSON.stringify(modelSelectionRequests))
  }
  const appliedRequest = modelSelectionRequests[0]
  if (appliedRequest.sessionId !== 'session-1' || appliedRequest.provider !== 'deepseek-account'
    || appliedRequest.model !== 'deepseek-flash' || appliedRequest.reasoningEffort !== 'low') {
    throw new Error('Fast chat did not pick the lowest offered reasoning effort: ' + JSON.stringify(appliedRequest))
  }
  controller.setCurrentModelSelection({ ...maxSelection, reasoningEffort: 'low' })
  controller.restoreFastChat()
  await waitForCondition(
    () => modelSelectionRequests.length === 2 && controller.fastChatRestorePending === null,
    'Fast chat restore request',
  )
  if (modelSelectionRequests[1].sessionId !== 'session-1' || modelSelectionRequests[1].reasoningEffort !== 'max') {
    throw new Error('Fast chat did not restore the prior reasoning effort: ' + JSON.stringify(modelSelectionRequests[1]))
  }
  if (controller.state.get().fastChatState !== 'idle') throw new Error('Fast chat state did not reset after restore')

  const requestCountBeforeLow = modelSelectionRequests.length
  controller.setCurrentModelSelection({ ...maxSelection, reasoningEffort: 'low' })
  controller.ensureFastChat('session-1')
  await waitForCondition(() => controller.state.get().fastChatState === 'applied', 'Fast chat already-lowest check')
  if (modelSelectionRequests.length !== requestCountBeforeLow) {
    throw new Error('Fast chat changed the model even though it was already at the lowest offered effort')
  }
  controller.setCurrentModelSelection({ ...maxSelection, reasoningEffort: 'high' })
  if (controller.state.get().fastChatState !== 'paused') {
    throw new Error('Fast chat did not report paused after a manual effort change: ' + controller.state.get().fastChatState)
  }
  controller.restoreFastChat()

  controller.setCurrentModelSelection(maxSelection)
  controller.ensureFastChat('session-1')
  await waitForCondition(
    () => controller.state.get().fastChatState === 'applied' && controller.fastChatApplied !== null,
    'Fast chat re-application',
  )
  const requestCountBeforeOverride = modelSelectionRequests.length
  controller.setCurrentModelSelection({ provider: 'deepseek-account', model: 'deepseek-flash', reasoningEffort: 'high' })
  if (controller.state.get().fastChatState !== 'paused') {
    throw new Error('Fast chat did not pause after a manual model change during the call')
  }
  controller.restoreFastChat()
  await waitTick(20)
  if (modelSelectionRequests.length !== requestCountBeforeOverride) {
    throw new Error('Fast chat restore overrode a manual model change during the call')
  }

  // Interrupt reply cancels the Host turn as well as the local wait.
  controller.setOptions({ fastChat: false })
  controller.markThinking(0, 'thinking')
  controller.cancelWaiting()
  await waitForCondition(() => modelCancelRequests.length === 1, 'host turn cancellation')
  if (modelCancelRequests[0].sessionId !== 'session-1' || controller.state.get().phase !== 'ready') {
    throw new Error('Interrupt reply did not cancel the active turn and return to ready')
  }
  controller.hangUp()

  // Interrupt reply resumes listening when Hands-free is on.
  await openCalibratedCall()
  controller.setOptions({ fastChat: false })
  controller.markThinking(0, 'thinking again')
  modelCancelRequests.length = 0
  controller.cancelWaiting()
  await waitForNextListener()
  if (modelCancelRequests.length !== 1 || modelCancelRequests[0].sessionId !== 'session-1'
    || controller.state.get().phase !== 'listening') {
    throw new Error('Interrupt reply did not cancel the turn and resume listening')
  }
  controller.hangUp()

  // A failed cancellation is reported, and listening is not restarted as if it succeeded.
  await openCalibratedCall()
  controller.setOptions({ fastChat: false })
  controller.markThinking(0, 'thinking again')
  cancelResult = { ok: false, error: { code: 'session/not-found', message: 'session not attached' } }
  modelCancelRequests.length = 0
  controller.cancelWaiting()
  await waitForCondition(() => controller.state.get().error?.key === 'error.cancelFailed', 'cancel failure feedback')
  if (controller.state.get().phase !== 'ready' || controller.listener !== null || controller.state.get().bargeArmed) {
    throw new Error('a failed cancellation still restarted listening or armed barge-in: ' + JSON.stringify(controller.state.get()))
  }
  if (modelCancelRequests.length !== 1) throw new Error('a failed cancellation was not attempted exactly once')
  cancelResult = { ok: true, value: { accepted: true } }
  controller.hangUp()

  // A cancelled turn's late completion must not be mistaken for the next voice turn's reply.
  controller.setOptions({ handsFree: false, autoSend: true, autoRead: true, fastChat: false })
  controller.startCall('session-1')
  await waitForCondition(() => controller.state.get().limitsLoaded, 'limits before interrupted-turn check')
  controller.markThinking(1, 'interrupted')
  const cancelCountBeforeFloor = modelCancelRequests.length
  controller.cancelWaiting()
  await waitForCondition(
    () => modelCancelRequests.length === cancelCountBeforeFloor + 1 && controller.state.get().phase === 'ready',
    'cancelled turn acknowledged',
  )
  controller.markThinking(1, 'next voice turn')
  controller.onReply(2, '')
  await waitTick(20)
  if (controller.state.get().phase !== 'thinking') {
    throw new Error('the cancelled turn was mistaken for the next reply: ' + JSON.stringify(controller.state.get()))
  }
  fakeReadAloud.plan = async () => ({
    ok: true,
    value: { seq: 77, segments: [{ start: 0, end: 4 }], dispatchBelowMs: 0, sampleRate: 16000, voice: 'test' },
  })
  fakeReadAloud.synthesize = async function* () {
    yield { pcm: Buffer.from([0, 0, 0, 0]).toString('base64') }
  }
  // If the interrupted prompt never consumed a turn number, the real next reply can arrive at the floor.
  controller.onReply(2, 'm-at-floor')
  await waitForCondition(() => controller.state.get().phase === 'ready', 'read after interrupted turn')
  if (controller.state.get().error) throw new Error('reading the new reply failed after the interrupted turn')
  controller.hangUp()

  // Hang-up restores an applied Fast chat selection, and a repeat hang-up does not duplicate the request.
  modelSelectionRequests.length = 0
  controller.setOptions({ handsFree: false, autoSend: true, autoRead: true, fastChat: true })
  controller.startCall('session-1')
  await waitForCondition(() => controller.state.get().limitsLoaded, 'limits before Fast chat hang-up')
  controller.setCurrentModelSelection(maxSelection)
  controller.ensureFastChat('session-1')
  await waitForCondition(
    () => controller.state.get().fastChatState === 'applied' && controller.fastChatApplied !== null,
    'Fast chat before hang-up',
  )
  if (modelSelectionRequests.length !== 1 || modelSelectionRequests[0].reasoningEffort !== 'low') {
    throw new Error('Fast chat did not apply before hang-up: ' + JSON.stringify(modelSelectionRequests))
  }
  controller.hangUp()
  await waitForCondition(() => modelSelectionRequests.length === 2, 'Fast chat restore on hang-up')
  if (modelSelectionRequests[1].reasoningEffort !== 'max') {
    throw new Error('hang-up did not restore the prior effort: ' + JSON.stringify(modelSelectionRequests[1]))
  }
  controller.hangUp()
  await waitTick(20)
  if (modelSelectionRequests.length !== 2) throw new Error('a repeat hang-up duplicated the Fast chat restore')

  // A manual model change during a deferred catalog call preserves the paused state and avoids selectModel.
  controller.setOptions({ handsFree: false, autoSend: true, autoRead: true, fastChat: true })
  controller.startCall('session-1')
  await waitForCondition(() => controller.state.get().limitsLoaded, 'limits before deferred catalog')
  modelSelectionRequests.length = 0
  controller.setCurrentModelSelection(maxSelection)
  let releaseCatalog
  modelCatalogGate = new Promise((resolve) => { releaseCatalog = resolve })
  controller.ensureFastChat('session-1')
  await waitForCondition(() => controller.state.get().fastChatState === 'applying', 'deferred catalog apply')
  controller.setCurrentModelSelection({ ...maxSelection, reasoningEffort: 'high' })
  if (controller.state.get().fastChatState !== 'paused') {
    throw new Error('Fast chat did not pause during the deferred catalog call')
  }
  releaseCatalog()
  modelCatalogGate = null
  await waitTick(40)
  if (controller.state.get().fastChatState !== 'paused') {
    throw new Error('deferred catalog completion erased the paused state: ' + controller.state.get().fastChatState)
  }
  if (modelSelectionRequests.length !== 0) {
    throw new Error('deferred catalog apply still changed the model after a manual override')
  }
  controller.restoreFastChat()
  controller.hangUp()

  // A failed hang-up restore is retried; duplicate hang-ups do not invalidate the retry.
  controller.setOptions({ handsFree: false, autoSend: true, autoRead: true, fastChat: true })
  controller.startCall('session-1')
  await waitForCondition(() => controller.state.get().limitsLoaded, 'limits before restore retry')
  modelSelectionRequests.length = 0
  controller.setCurrentModelSelection(maxSelection)
  controller.ensureFastChat('session-1')
  await waitForCondition(
    () => controller.state.get().fastChatState === 'applied' && controller.fastChatApplied !== null,
    'Fast chat before restore retry',
  )
  selectModelFailureCount = 1
  controller.hangUp()
  controller.hangUp()
  await waitForCondition(() => modelSelectionRequests.length === 2, 'failed restore request')
  if (controller.fastChatRestorePending === null) {
    throw new Error('a failed restore did not keep a pending retry')
  }
  await waitForCondition(() => modelSelectionRequests.length === 3, 'restore retry request', 1000)
  if (modelSelectionRequests[2].reasoningEffort !== 'max') {
    throw new Error('restore retry did not use the prior effort: ' + JSON.stringify(modelSelectionRequests[2]))
  }
  selectModelFailureCount = 0
  controller.hangUp()
  await waitTick(20)
  if (modelSelectionRequests.length !== 3) throw new Error('a later hang-up duplicated the retried Fast chat restore')

  // Access and subagent gating in the rendered bar: unsupported controls are hidden.
  const collectText = (node, out = []) => {
    if (node === null || node === undefined || node === false) return out
    if (typeof node === 'string' || typeof node === 'number') {
      out.push(String(node))
      return out
    }
    if (Array.isArray(node)) {
      for (const child of node) collectText(child, out)
      return out
    }
    if (typeof node === 'object' && node.props) collectText(node.props.children, out)
    return out
  }
  controller.setOptions({ handsFree: false, autoSend: true, autoRead: true, fastChat: true })
  controller.startCall('session-1')
  controller.markThinking(0, 'gating')
  const gatingProps = (overrides = {}) => ({
    ...activeProps,
    useSession(selector) {
      return selector({ removed: false, subagent: overrides.subagent ? { address: {} } : null })
    },
    useAccess(action) {
      return overrides.deny !== action
    },
  })
  const gatingText = (overrides) => collectText(activeBar.type(gatingProps(overrides))).join(' ')
  const fullGatingText = gatingText({})
  if (!fullGatingText.includes('option.fastChat') || !fullGatingText.includes('action.stopWaiting')
    || !fullGatingText.includes('hint.interruptReply') || !fullGatingText.includes('option.bargeSensitive')) {
    throw new Error('allowed controls were not rendered: ' + fullGatingText)
  }
  const noSelectText = gatingText({ deny: 'session/selectModel' })
  if (noSelectText.includes('option.fastChat') || !noSelectText.includes('action.stopWaiting')) {
    throw new Error('model-selection denial hid the wrong controls: ' + noSelectText)
  }
  const noCancelText = gatingText({ deny: 'session/cancel' })
  if (noCancelText.includes('action.stopWaiting') || noCancelText.includes('hint.interruptReply')
    || !noCancelText.includes('option.fastChat')) {
    throw new Error('cancel denial hid the wrong controls: ' + noCancelText)
  }
  const subagentGatingText = gatingText({ subagent: true })
  if (subagentGatingText.includes('option.fastChat') || subagentGatingText.includes('action.stopWaiting')
    || subagentGatingText.includes('hint.interruptReply')) {
    throw new Error('subagent session still offered unsupported controls: ' + subagentGatingText)
  }
  const pendingGatingText = collectText(activeBar.type({
    ...gatingProps({}),
    useSessionStatus(selector) {
      return selector(new Map([['session-1', { pendingInteraction: { kind: 'approval' } }]]))
    },
  })).join(' ')
  if (pendingGatingText.includes('action.stopWaiting') || pendingGatingText.includes('hint.interruptReply')) {
    throw new Error('pending interaction did not hide Interrupt reply: ' + pendingGatingText)
  }
  controller.ensureFastChat('session-1')
  await waitForCondition(() => controller.state.get().fastChatState === 'applied', 'gating Fast chat applied')
  if (!gatingText({}).includes('hint.fastChat')) {
    throw new Error('the applied Fast chat hint was not rendered')
  }
  controller.setCurrentModelSelection({ provider: 'deepseek-account', model: 'deepseek-flash', reasoningEffort: 'high' })
  if (!gatingText({}).includes('hint.fastChatPaused')) {
    throw new Error('the paused Fast chat hint was not rendered')
  }
  controller.setState({ fastChatState: 'unavailable' })
  if (!gatingText({}).includes('hint.fastChatUnavailable')) {
    throw new Error('the unavailable Fast chat hint was not rendered')
  }
  controller.setOptions({ handsFree: true })
  controller.setState({ bargeArmed: true })
  if (!gatingText({}).includes('hint.interruptReplyVoice')) {
    throw new Error('the thinking voice-interrupt hint was not rendered while armed')
  }
  controller.setState({ bargeArmed: false })
  if (gatingText({}).includes('hint.interruptReplyVoice') || !gatingText({}).includes('hint.interruptReply')) {
    throw new Error('the thinking interrupt hint did not fall back to button-only when unarmed')
  }
  controller.setState({ phase: 'speaking', bargeArmed: true })
  if (!gatingText({}).includes('hint.bargeIn')) {
    throw new Error('the barge-in hint was not rendered while armed')
  }
  controller.setState({ bargeArmed: false })
  if (gatingText({}).includes('hint.bargeIn')) {
    throw new Error('the barge-in hint was rendered while not armed')
  }
  controller.hangUp()

  // The Host's projection echo can arrive before selectModel resolves; it must not look like a manual override.
  controller.setOptions({ handsFree: false, autoSend: true, autoRead: true, fastChat: true })
  controller.startCall('session-1')
  await waitForCondition(() => controller.state.get().limitsLoaded, 'limits before projection echo')
  modelSelectionRequests.length = 0
  controller.setCurrentModelSelection(maxSelection)
  let releaseSelectModel
  modelSelectGate = new Promise((resolve) => { releaseSelectModel = resolve })
  controller.ensureFastChat('session-1')
  await waitForCondition(() => modelSelectionRequests.length === 1, 'deferred selectModel request')
  controller.setCurrentModelSelection({ ...maxSelection, reasoningEffort: 'low' })
  if (controller.state.get().fastChatState === 'paused' || controller.fastChatUserChanged) {
    throw new Error('projection echo was mistaken for a manual override: ' + JSON.stringify(controller.state.get()))
  }
  modelSelectGate = null
  releaseSelectModel()
  await waitForCondition(() => controller.state.get().fastChatState === 'applied', 'Fast chat applied after projection echo')
  if (controller.fastChatUserChanged) throw new Error('projection echo left Fast chat flagged as user-changed')
  controller.fastChatUserChanged = true
  controller.hangUp()
  await waitForCondition(
    () => modelSelectionRequests.length === 2 && controller.fastChatRestorePending === null,
    'restore after projection echo',
  )
  if (modelSelectionRequests[1].reasoningEffort !== 'max') {
    throw new Error('hang-up did not restore after projection echo: ' + JSON.stringify(modelSelectionRequests[1]))
  }

  // A real manual model change while selectModel is in flight is preserved and never restored over.
  controller.setOptions({ handsFree: false, autoSend: true, autoRead: true, fastChat: true })
  controller.startCall('session-1')
  await waitForCondition(() => controller.state.get().limitsLoaded, 'limits before deferred manual override')
  modelSelectionRequests.length = 0
  controller.setCurrentModelSelection(maxSelection)
  let releaseManualOverride
  modelSelectGate = new Promise((resolve) => { releaseManualOverride = resolve })
  controller.ensureFastChat('session-1')
  await waitForCondition(() => modelSelectionRequests.length === 1, 'deferred selectModel request for manual override')
  controller.setCurrentModelSelection({ ...maxSelection, reasoningEffort: 'high' })
  if (controller.state.get().fastChatState !== 'paused' || !controller.fastChatUserChanged) {
    throw new Error('a manual change during apply did not pause Fast chat: ' + JSON.stringify(controller.state.get()))
  }
  modelSelectGate = null
  releaseManualOverride()
  await waitForCondition(
    () => modelSelectionRequests.length === 2,
    'correction to the manual selection during apply',
  )
  if (modelSelectionRequests[1].reasoningEffort !== 'high') {
    throw new Error('manual change during apply was not corrected: ' + JSON.stringify(modelSelectionRequests[1]))
  }
  await waitForCondition(() => controller.state.get().fastChatState === 'paused', 'Fast chat paused after correction')
  controller.hangUp()
  await waitTick(30)
  if (modelSelectionRequests.length !== 2) {
    throw new Error('hang-up restored over a manual change made during apply: ' + JSON.stringify(modelSelectionRequests))
  }

  // Hanging up while selectModel(low) is still in flight restores the prior selection; a late resolution must not win.
  controller.setOptions({ handsFree: false, autoSend: true, autoRead: true, fastChat: true })
  controller.startCall('session-1')
  await waitForCondition(() => controller.state.get().limitsLoaded, 'limits before in-flight hang-up')
  modelSelectionRequests.length = 0
  controller.setCurrentModelSelection(maxSelection)
  let releaseInFlightHangup
  modelSelectGate = new Promise((resolve) => { releaseInFlightHangup = resolve })
  controller.ensureFastChat('session-1')
  await waitForCondition(() => modelSelectionRequests.length === 1, 'deferred selectModel for in-flight hang-up')
  modelSelectGate = null
  controller.hangUp()
  await waitForCondition(
    () => modelSelectionRequests.length === 2 && modelSelectionRequests[1].reasoningEffort === 'max'
      && controller.fastChatRestorePending === null,
    'restore while Fast chat apply is in flight',
  )
  releaseInFlightHangup()
  await waitTick(30)
  if (modelSelectionRequests[modelSelectionRequests.length - 1].reasoningEffort !== 'max') {
    throw new Error('a late Fast chat apply overrode the hang-up restore: ' + JSON.stringify(modelSelectionRequests))
  }
  if (controller.state.get().phase !== 'idle') throw new Error('in-flight hang-up restore left the call active')

  // If selectModel fails after the Host echoed the lowered target, treat it as applied and restore on hang-up.
  controller.setOptions({ handsFree: false, autoSend: true, autoRead: true, fastChat: true })
  controller.startCall('session-1')
  await waitForCondition(() => controller.state.get().limitsLoaded, 'limits before failed apply with echo')
  modelSelectionRequests.length = 0
  controller.setCurrentModelSelection(maxSelection)
  let releaseFailedApply
  modelSelectGate = new Promise((resolve) => { releaseFailedApply = resolve })
  controller.ensureFastChat('session-1')
  await waitForCondition(() => modelSelectionRequests.length === 1, 'deferred selectModel for failed apply with echo')
  controller.setCurrentModelSelection({ ...maxSelection, reasoningEffort: 'low' })
  selectModelFailureCount = 1
  modelSelectGate = null
  releaseFailedApply()
  await waitForCondition(
    () => controller.state.get().fastChatState === 'applied',
    'salvaged Fast chat apply after failure with echo',
  )
  controller.hangUp()
  await waitForCondition(
    () => modelSelectionRequests.length === 2 && modelSelectionRequests[1].reasoningEffort === 'max'
      && controller.fastChatRestorePending === null,
    'restore after failed apply with echo',
  )
  selectModelFailureCount = 0

  // Hanging up after a manual change during a deferred apply keeps the user's choice instead of a stale rollback.
  controller.setOptions({ handsFree: false, autoSend: true, autoRead: true, fastChat: true })
  controller.startCall('session-1')
  await waitForCondition(() => controller.state.get().limitsLoaded, 'limits before deferred override hang-up')
  modelSelectionRequests.length = 0
  controller.setCurrentModelSelection(maxSelection)
  let releaseDeferredOverrideHangup
  modelSelectGate = new Promise((resolve) => { releaseDeferredOverrideHangup = resolve })
  controller.ensureFastChat('session-1')
  await waitForCondition(() => modelSelectionRequests.length === 1, 'deferred selectModel for override hang-up')
  controller.setCurrentModelSelection({ ...maxSelection, reasoningEffort: 'high' })
  if (!controller.fastChatUserChanged) throw new Error('deferred manual override was not detected')
  modelSelectGate = null
  controller.hangUp()
  releaseDeferredOverrideHangup()
  await waitForCondition(
    () => modelSelectionRequests.length === 2,
    'correction after hanging up an in-flight apply with a manual change',
    800,
  )
  if (modelSelectionRequests[1].reasoningEffort !== 'high') {
    throw new Error('stale apply rollback overwrote a manual choice made before hang-up: ' + JSON.stringify(modelSelectionRequests))
  }
  await waitTick(30)
  if (modelSelectionRequests.length !== 2) {
    throw new Error('a manual change during an in-flight apply was restored over after hang-up: ' + JSON.stringify(modelSelectionRequests))
  }

  // Toggling Fast chat off and on while the first apply is in flight serializes a new apply instead of a stale rollback.
  controller.setOptions({ handsFree: false, autoSend: true, autoRead: true, fastChat: true })
  controller.startCall('session-1')
  await waitForCondition(() => controller.state.get().limitsLoaded, 'limits before toggle-during-apply')
  modelSelectionRequests.length = 0
  controller.setCurrentModelSelection(maxSelection)
  let releaseToggleApply
  modelSelectGate = new Promise((resolve) => { releaseToggleApply = resolve })
  controller.ensureFastChat('session-1')
  await waitForCondition(() => modelSelectionRequests.length === 1, 'deferred selectModel for toggle-during-apply')
  modelSelectGate = null
  controller.setOptions({ fastChat: false })
  controller.setOptions({ fastChat: true })
  controller.ensureFastChat('session-1')
  await waitForCondition(
    () => modelSelectionRequests.length >= 3
      && modelSelectionRequests.slice(2).some(request => request.reasoningEffort === 'low'),
    'queued re-apply after toggling Fast chat during apply',
    800,
  )
  if (modelSelectionRequests[1].reasoningEffort !== 'max') {
    throw new Error('Fast chat off during an in-flight apply did not start the restore: ' + JSON.stringify(modelSelectionRequests))
  }
  releaseToggleApply()
  await waitForCondition(
    () => controller.state.get().fastChatState === 'applied',
    're-applied Fast chat after toggle during apply',
  )
  await waitTick(30)
  if (modelSelectionRequests[modelSelectionRequests.length - 1].reasoningEffort !== 'low') {
    throw new Error('the stale apply rollback overrode the queued re-apply: ' + JSON.stringify(modelSelectionRequests))
  }
  controller.hangUp()
  await waitForCondition(() => controller.fastChatRestorePending === null, 'restore after toggle-during-apply test')

  console.log(JSON.stringify({
    id: loaded.id,
    inject: plugin.inject,
    localeKeys: zhKeys.length,
    registrations: summary,
    stateMachine: 'ok',
    latestReplyTrigger: 'ok',
    playbackFlow: 'ok',
    controllerGuards: 'ok',
    autoSendGate: 'ok',
    micPipeline: 'ok',
    micCleanup: 'ok',
    micPermissionError: 'ok',
    replyTrigger: 'ok',
    handsFreeVad: 'ok',
    handsFreeLoop: 'ok',
    handsFree48k: 'ok',
    handsFreeCatalog: 'ok',
    handsFreeToggle: 'ok',
    handsFreeQuiet: 'ok',
    handsFreeNoise: 'ok',
    handsFreeEmptyRetry: 'ok',
    handsFreeCalibrationTimeout: 'ok',
    handsFreeResumeTimeout: 'ok',
    handsFreeMaxCap: 'ok',
    handsFreeCalibrationRobust: 'ok',
    handsFreeLowNoise: 'ok',
    handsFreeFloorReuse: 'ok',
    handsFreeStartupCalibration: 'ok',
    handsFreeCalibrationCap: 'ok',
    handsFreeEndpointBand: 'ok',
    handsFreeNonzeroFloorReuse: 'ok',
    handsFreeFloorReset: 'ok',
    handsFreeLocal30sCap: 'ok',
    bargeInAbort: 'ok',
    bargeInShortDiscard: 'ok',
    bargeInPromotion: 'ok',
    bargeInStopSpeaking: 'ok',
    bargeInHandsFreeOff: 'ok',
    bargeInMidReplyRearm: 'ok',
    bargeInSensitivity: 'ok',
    thinkingBargeIn: 'ok',
    thinkingBargeDiscard: 'ok',
    thinkingBargeLifecycle: 'ok',
    fastChatApplyRestore: 'ok',
    fastChatAlreadyLowest: 'ok',
    fastChatUserOverride: 'ok',
    fastChatPaused: 'ok',
    fastChatRestoreOnHangup: 'ok',
    fastChatPausedDuringCatalog: 'ok',
    fastChatRestoreRetry: 'ok',
    fastChatProjectionEcho: 'ok',
    fastChatUserChangeDuringApply: 'ok',
    fastChatHangupDuringApply: 'ok',
    fastChatTimeoutAfterEcho: 'ok',
    fastChatDeferredUserOverride: 'ok',
    fastChatToggleDuringApply: 'ok',
    cancelWaitingHost: 'ok',
    cancelWaitingResume: 'ok',
    cancelWaitingFailure: 'ok',
    interruptReplyAtFloor: 'ok',
  }, null, 2))
})().catch((error) => { console.error(error); process.exitCode = 1 })
